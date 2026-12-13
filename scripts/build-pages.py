#!/usr/bin/env python3
"""Build deployable static output in dist/ with minified/hashed assets, per-route SEO/SSR, and validation.

Runs with Python 3 standard library only (used as Vercel buildCommand):
    python3 scripts/build-pages.py
"""
from __future__ import annotations

import base64
import gzip
import hashlib
import html
import json
import re
import shutil
import subprocess
import sys
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from typing import Callable

SITE = "https://baharzqi.vercel.app"
ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"

RUNTIME_ROOT_FILES = (
    "404.html",
    "robots.txt",
    "llms.txt",
    "favicon.ico",
    "favicon.svg",
    "apple-touch-icon.png",
)

JS_REGEX_KEYWORDS = frozenset({
    "return",
    "case",
    "throw",
    "in",
    "instanceof",
    "typeof",
    "void",
    "delete",
    "new",
    "do",
    "else",
    "of",
    "yield",
    "await",
})
JS_CONTROL_KEYWORDS = frozenset({"if", "while", "for", "with"})


def text_only(fragment: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", fragment)).strip()


def clip(s: str, n: int = 155) -> str:
    s = re.sub(r"\s+", " ", s).strip()
    return s if len(s) <= n else s[: n - 1].rsplit(" ", 1)[0] + "…"


def sub_once(pattern: str, repl: str | Callable[[re.Match[str]], str], content: str, label: str, flags: int = 0) -> str:
    fn = repl if callable(repl) else (lambda _m: repl)
    updated, count = re.subn(pattern, fn, content, count=1, flags=flags)
    if count != 1:
        raise RuntimeError(f"Expected 1 match for {label}, found {count}")
    return updated


def minify_css(css: str) -> str:
    """Safe tokenizing CSS minifier preserving strings, url(...), calc(...) spacing, and media queries."""
    tokens: list[tuple[str, str]] = []
    i = 0
    n = len(css)

    while i < n:
        ch = css[i]
        # Block comment
        if ch == "/" and i + 1 < n and css[i + 1] == "*":
            end = css.find("*/", i + 2)
            i = n if end == -1 else end + 2
            tokens.append(("comment", " "))
            continue
        # Quoted string
        if ch in ('"', "'"):
            quote = ch
            j = i + 1
            while j < n:
                if css[j] == "\\" and j + 1 < n:
                    j += 2
                elif css[j] == quote:
                    j += 1
                    break
                else:
                    j += 1
            tokens.append(("literal", css[i:j]))
            i = j
            continue
        # url(...) literal
        if css[i : i + 4].lower() == "url(" and (i == 0 or not (css[i - 1].isalnum() or css[i - 1] in "-_")):
            j = i + 4
            while j < n and css[j].isspace():
                j += 1
            if j < n and css[j] in ('"', "'"):
                q = css[j]
                j += 1
                while j < n:
                    if css[j] == "\\" and j + 1 < n:
                        j += 2
                    elif css[j] == q:
                        j += 1
                        break
                    else:
                        j += 1
                while j < n and css[j] != ")":
                    j += 1
                if j < n:
                    j += 1
            else:
                while j < n:
                    if css[j] == "\\" and j + 1 < n:
                        j += 2
                    elif css[j] == ")":
                        j += 1
                        break
                    else:
                        j += 1
            tokens.append(("literal", css[i:j]))
            i = j
            continue

        # Collect plain CSS until next comment, string, or url(
        j = i
        while j < n:
            c = css[j]
            if c in ('"', "'"):
                break
            if c == "/" and j + 1 < n and css[j + 1] == "*":
                break
            if css[j : j + 4].lower() == "url(" and (j == 0 or not (css[j - 1].isalnum() or css[j - 1] in "-_")):
                break
            j += 1
        tokens.append(("code", css[i:j]))
        i = j

    # Reassemble while keeping literals protected via placeholders
    literals: list[str] = []
    parts: list[str] = []
    for kind, val in tokens:
        if kind == "literal":
            idx = len(literals)
            literals.append(val)
            parts.append(f"\x00LIT{idx}\x00")
        elif kind == "comment":
            parts.append(" ")
        else:
            parts.append(val)

    merged = "".join(parts)
    # Collapse whitespace runs to a single space
    merged = re.sub(r"[\t\r\n\f ]+", " ", merged)
    # Strip spaces around structural punctuation (NEVER before ':' or around '+'/'-'/'*'/'/' or before '(')
    merged = re.sub(r" ?([{};,]) ?", r"\1", merged)
    # Strip space after '(' and before ')'
    merged = re.sub(r"\( ", "(", merged)
    merged = re.sub(r" \)", ")", merged)
    # Strip space after ':' unless the property value is empty (followed by ';' or '}')
    merged = re.sub(r": ([^;}])", r":\1", merged)
    # Drop trailing semicolon before '}'
    merged = merged.replace(";}", "}")
    merged = merged.strip()

    # Restore literals verbatim
    return re.sub(r"\x00LIT(\d+)\x00", lambda m: literals[int(m.group(1))], merged)


def _is_js_ident_start(ch: str) -> bool:
    return ch.isalpha() or ch in ("_", "$")


def _is_js_ident_part(ch: str) -> bool:
    return ch.isalnum() or ch in ("_", "$")


def _scan_js_string(src: str, i: int) -> int:
    quote = src[i]
    n = len(src)
    i += 1
    while i < n:
        if src[i] == "\\" and i + 1 < n:
            i += 2
        elif src[i] == quote:
            return i + 1
        else:
            i += 1
    return n


def _scan_js_regex(src: str, i: int) -> int:
    n = len(src)
    i += 1  # skip opening '/'
    in_class = False
    while i < n:
        ch = src[i]
        if ch == "\\" and i + 1 < n:
            i += 2
            continue
        if ch == "[":
            in_class = True
        elif ch == "]":
            in_class = False
        elif ch == "/" and not in_class:
            i += 1
            while i < n and src[i].isalpha():
                i += 1
            return i
        elif ch in ("\n", "\r"):
            # Unterminated regex on line; bail cleanly
            return i
        i += 1
    return n


def _scan_js_template(src: str, i: int) -> int:
    """Scan a template literal verbatim, respecting escapes and nested ${...} expressions."""
    n = len(src)
    i += 1  # skip opening '`'
    while i < n:
        ch = src[i]
        if ch == "\\" and i + 1 < n:
            i += 2
            continue
        if ch == "`":
            return i + 1
        if ch == "$" and i + 1 < n and src[i + 1] == "{":
            i += 2
            depth = 1
            while i < n and depth > 0:
                c = src[i]
                if c in ('"', "'"):
                    i = _scan_js_string(src, i)
                elif c == "`":
                    i = _scan_js_template(src, i)
                elif c == "/" and i + 1 < n and src[i + 1] == "/":
                    nl = src.find("\n", i + 2)
                    i = n if nl == -1 else nl + 1
                elif c == "/" and i + 1 < n and src[i + 1] == "*":
                    end = src.find("*/", i + 2)
                    i = n if end == -1 else end + 2
                elif c == "{":
                    depth += 1
                    i += 1
                elif c == "}":
                    depth -= 1
                    i += 1
                else:
                    i += 1
            continue
        i += 1
    return n


def minify_js(js: str) -> str:
    """Conservative, lexical JS minifier.

    Strips comments, leading/trailing indentation, blank lines, and redundant horizontal
    spaces outside strings/templates/regexes while preserving newlines for 100% ASI safety.
    """
    out: list[str] = []
    i = 0
    n = len(js)
    # Track previous significant token to disambiguate regex literal vs division '/'
    prev_kind = "start"  # start | ident | num | str | regex | close | op
    prev_val = ""
    # Track whether each open '(' belongs to an if/while/for/with header
    paren_is_control: list[bool] = []
    last_close_was_control = False

    def can_start_regex() -> bool:
        if prev_kind in ("start", "op"):
            return True
        if prev_kind == "ident" and prev_val in JS_REGEX_KEYWORDS:
            return True
        if prev_kind == "close" and prev_val == ")" and last_close_was_control:
            return True
        if prev_kind == "close" and prev_val == "}":
            return True
        return False

    while i < n:
        ch = js[i]

        # Line comment
        if ch == "/" and i + 1 < n and js[i + 1] == "/":
            nl = js.find("\n", i + 2)
            i = n if nl == -1 else nl
            continue

        # Block comment
        if ch == "/" and i + 1 < n and js[i + 1] == "*":
            end = js.find("*/", i + 2)
            comment_body = js[i + 2 : n if end == -1 else end]
            i = n if end == -1 else end + 2
            out.append("\n" if "\n" in comment_body else " ")
            continue

        # Strings
        if ch in ('"', "'"):
            j = _scan_js_string(js, i)
            out.append(js[i:j])
            prev_kind, prev_val, last_close_was_control = "str", ch, False
            i = j
            continue

        # Template literals (kept verbatim, including embedded newlines)
        if ch == "`":
            j = _scan_js_template(js, i)
            out.append(js[i:j])
            prev_kind, prev_val, last_close_was_control = "str", "`", False
            i = j
            continue

        # Regex literal vs division operator
        if ch == "/":
            if can_start_regex():
                j = _scan_js_regex(js, i)
                out.append(js[i:j])
                prev_kind, prev_val, last_close_was_control = "regex", "/", False
                i = j
                continue
            out.append("/")
            prev_kind, prev_val, last_close_was_control = "op", "/", False
            i += 1
            continue

        # Newlines: keep a single '\n'
        if ch in ("\n", "\r"):
            if ch == "\r" and i + 1 < n and js[i + 1] == "\n":
                i += 2
            else:
                i += 1
            out.append("\n")
            continue

        # Horizontal whitespace outside literals
        if ch in (" ", "\t", "\f", "\v"):
            j = i + 1
            while j < n and js[j] in (" ", "\t", "\f", "\v"):
                j += 1
            out.append(" ")
            i = j
            continue

        # Identifiers / keywords
        if _is_js_ident_start(ch):
            j = i + 1
            while j < n and _is_js_ident_part(js[j]):
                j += 1
            word = js[i:j]
            out.append(word)
            prev_kind, prev_val, last_close_was_control = "ident", word, False
            i = j
            continue

        # Numbers
        if ch.isdigit() or (ch == "." and i + 1 < n and js[i + 1].isdigit()):
            j = i + 1
            while j < n and (js[j].isalnum() or js[j] in (".", "_")):
                if js[j] in ("e", "E") and j + 1 < n and js[j + 1] in ("+", "-"):
                    j += 2
                else:
                    j += 1
            out.append(js[i:j])
            prev_kind, prev_val, last_close_was_control = "num", js[i:j], False
            i = j
            continue

        # ++ and -- (postfix can precede division, so treat differently from + / -)
        if ch in ("+", "-") and i + 1 < n and js[i + 1] == ch:
            tok = ch * 2
            out.append(tok)
            prev_kind, prev_val, last_close_was_control = "close", tok, False
            i += 2
            continue

        # Brackets / parens
        if ch == "(":
            is_ctrl = prev_kind == "ident" and prev_val in JS_CONTROL_KEYWORDS
            paren_is_control.append(is_ctrl)
            out.append(ch)
            prev_kind, prev_val, last_close_was_control = "op", "(", False
            i += 1
            continue
        if ch == ")":
            last_close_was_control = paren_is_control.pop() if paren_is_control else False
            out.append(ch)
            prev_kind, prev_val = "close", ")"
            i += 1
            continue
        if ch in ("]", "}"):
            out.append(ch)
            prev_kind, prev_val, last_close_was_control = "close", ch, False
            i += 1
            continue

        # Other punctuators / operators
        out.append(ch)
        prev_kind, prev_val, last_close_was_control = "op", ch, False
        i += 1

    # Strip per-line leading/trailing spaces & blank lines while keeping template literals intact
    cleaned_lines: list[str] = []
    # Re-scan lines carefully: only strip lines outside template literals
    joined = "".join(out)
    # Since template literals might span lines, split by iterating chunks
    i = 0
    m = len(joined)
    line_buf: list[str] = []
    has_template_nl = False

    def flush_line() -> None:
        nonlocal has_template_nl
        line = "".join(line_buf)
        line_buf.clear()
        if not has_template_nl:
            line = line.strip(" \t")
            if line:
                cleaned_lines.append(line)
        else:
            cleaned_lines.append(line)
        has_template_nl = False

    while i < m:
        c = joined[i]
        if c in ('"', "'"):
            j = _scan_js_string(joined, i)
            line_buf.append(joined[i:j])
            i = j
        elif c == "`":
            j = _scan_js_template(joined, i)
            seg = joined[i:j]
            if "\n" in seg:
                has_template_nl = True
            line_buf.append(seg)
            i = j
        elif c == "\n":
            flush_line()
            i += 1
        else:
            line_buf.append(c)
            i += 1
    if line_buf:
        flush_line()

    return "\n".join(cleaned_lines) + "\n"


def with_meta(page: str, title: str, desc: str, url: str) -> str:
    t = html.escape(title)
    d = html.escape(desc, quote=True)
    u = html.escape(url, quote=True)

    page = sub_once(r"<title>.*?</title>", f"<title>{t}</title>", page, "<title>", flags=re.S)
    page = sub_once(
        r'(<meta\s+name="description"\s+content=")[^"]*(")',
        lambda m: f"{m.group(1)}{d}{m.group(2)}",
        page,
        'meta[name="description"]',
    )
    page = sub_once(
        r'(<meta\s+property="og:title"\s+content=")[^"]*(")',
        lambda m: f"{m.group(1)}{t}{m.group(2)}",
        page,
        'meta[property="og:title"]',
    )
    page = sub_once(
        r'(<meta\s+property="og:description"\s+content=")[^"]*(")',
        lambda m: f"{m.group(1)}{d}{m.group(2)}",
        page,
        'meta[property="og:description"]',
    )
    page = sub_once(
        r'(<meta\s+property="og:url"\s+content=")[^"]*(")',
        lambda m: f"{m.group(1)}{u}{m.group(2)}",
        page,
        'meta[property="og:url"]',
    )
    page = sub_once(
        r'(<link\s+rel="canonical"\s+href=")[^"]*(")',
        lambda m: f"{m.group(1)}{u}{m.group(2)}",
        page,
        'link[rel="canonical"]',
    )

    # Update optional twitter:title / twitter:description if present
    if re.search(r'<meta\s+name="twitter:title"\s+content="[^"]*"', page):
        page = sub_once(
            r'(<meta\s+name="twitter:title"\s+content=")[^"]*(")',
            lambda m: f"{m.group(1)}{t}{m.group(2)}",
            page,
            'meta[name="twitter:title"]',
        )
    if re.search(r'<meta\s+name="twitter:description"\s+content="[^"]*"', page):
        page = sub_once(
            r'(<meta\s+name="twitter:description"\s+content=")[^"]*(")',
            lambda m: f"{m.group(1)}{d}{m.group(2)}",
            page,
            'meta[name="twitter:description"]',
        )
    return page


def set_or_insert_meta(page: str, attr: str, name: str, content: str, anchor_pattern: str) -> str:
    esc = html.escape(content, quote=True)
    existing = rf'(<meta\s+{attr}="{re.escape(name)}"\s+content=")[^"]*(")'
    if re.search(existing, page):
        return sub_once(existing, lambda m: f"{m.group(1)}{esc}{m.group(2)}", page, f'meta[{attr}="{name}"]')
    tag = f'<meta {attr}="{name}" content="{esc}" />'
    return sub_once(
        rf"([ \t]*)({anchor_pattern})",
        lambda m: f"{m.group(1)}{m.group(2)}\n{m.group(1)}{tag}",
        page,
        f'insert meta[{attr}="{name}"]',
    )


def set_view_state(page: str, view: str, main_id: str) -> str:
    # Set data-view on <html lang="en" ...>
    page = sub_once(
        r'<html\s+lang="en"(?:\s+data-view="[^"]*")?>',
        f'<html lang="en" data-view="{view}">',
        page,
        '<html data-view>',
    )

    # Update all 4 <main> view elements
    matched_ids: set[str] = set()

    def repl_main(m: re.Match[str]) -> str:
        vid = m.group(1)
        matched_ids.add(vid)
        if vid == main_id:
            return f'<main class="view active" id="{vid}">'
        return f'<main class="view" id="{vid}" hidden>'

    page, count = re.subn(
        r'<main\b[^>]*\bid="(view-(?:home|about|blog|article))"[^>]*>',
        repl_main,
        page,
    )
    if count != 4 or matched_ids != {"view-home", "view-about", "view-blog", "view-article"}:
        raise RuntimeError(f"Expected 4 <main> views, updated {count} ({sorted(matched_ids)})")

    # Update #skip-link href to point to the active <main>
    def repl_skip(m: re.Match[str]) -> str:
        tag = m.group(0)
        updated_tag, c = re.subn(r'href="#[^"]*"', lambda _x: f'href="#{main_id}"', tag, count=1)
        if c != 1:
            raise RuntimeError("Could not update href on #skip-link")
        return updated_tag

    if 'id="skip-link"' in page:
        page = sub_once(r'<a\b[^>]*\bid="skip-link"[^>]*>', repl_skip, page, '#skip-link')

    return page


def set_article_state(page: str, slug: str) -> str:
    found = 0

    def repl_art(m: re.Match[str]) -> str:
        nonlocal found
        s = m.group(1)
        rest = re.sub(r'\s*\bhidden\b(?:="[^"]*")?', "", m.group(2))
        if s == slug:
            found += 1
            return f'<article class="post" data-slug="{s}"{rest}>'
        return f'<article class="post" data-slug="{s}"{rest} hidden>'

    page = re.sub(r'<article\s+class="post"\s+data-slug="([^"]+)"([^>]*)>', repl_art, page)
    if found != 1:
        raise RuntimeError(f"Expected 1 article with data-slug={slug!r}, found {found}")
    return page


def set_article_seo(page: str, slug: str, title: str, desc: str, date_iso: str, url: str) -> str:
    # og:type = article + article:published_time & article:author
    page = sub_once(
        r'([ \t]*)(<meta\s+property="og:type"\s+content=")[^"]*("[^>]*>)',
        lambda m: (
            f'{m.group(1)}{m.group(2)}article{m.group(3)}\n'
            f'{m.group(1)}<meta property="article:published_time" content="{html.escape(date_iso, quote=True)}" />\n'
            f'{m.group(1)}<meta property="article:author" content="Bahar Rizqi Patria" />'
        ),
        page,
        'meta[property="og:type"]',
    )

    og_file = f"og-{slug}.png" if (ROOT / "assets" / f"og-{slug}.png").is_file() else "og-default.png"
    og_image = f"{SITE}/assets/{og_file}"
    og_alt = f"{title} — Bahar Rizqi Patria"

    page = set_or_insert_meta(page, "property", "og:image", og_image, r'<meta\s+property="og:url"[^>]*>')
    page = set_or_insert_meta(page, "property", "og:image:alt", og_alt, r'<meta\s+property="og:image"[^>]*>')
    page = set_or_insert_meta(page, "name", "twitter:image", og_image, r'<meta\s+name="twitter:card"[^>]*>')

    posting_ld = {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        "headline": title,
        "description": desc,
        "datePublished": date_iso,
        "url": url,
        "image": og_image,
        "author": {
            "@type": "Person",
            "name": "Bahar Rizqi Patria",
            "url": f"{SITE}/",
        },
        "publisher": {
            "@type": "Person",
            "name": "Bahar Rizqi Patria",
            "url": f"{SITE}/",
        },
        "mainEntityOfPage": {
            "@type": "WebPage",
            "@id": url,
        },
    }
    ld_json = json.dumps(posting_ld, ensure_ascii=False).replace("</", "<\\/")
    page = sub_once(
        r'([ \t]*)(<script\s+type="application/ld\+json">.*?</script>)',
        lambda m: f'{m.group(1)}{m.group(2)}\n{m.group(1)}<script type="application/ld+json">{ld_json}</script>',
        page,
        "BlogPosting JSON-LD anchor",
        flags=re.S,
    )
    return page


def _extract_attr(tag: str, name: str) -> str:
    m = re.search(rf'\b{re.escape(name)}="([^"]*)"', tag)
    if not m:
        raise RuntimeError(f"Missing attribute {name!r} in tag: {tag}")
    return m.group(1)


def preload_first_figure(page: str, slug: str) -> str:
    """Preload the article's LCP figure cleanly without inline script injection or lazy+high conflict."""
    art_re = re.compile(rf'<article\s+class="post"\s+data-slug="{re.escape(slug)}"[^>]*>.*?</article>', re.S)
    m = art_re.search(page)
    if not m:
        raise RuntimeError(f"Article not found for preload_first_figure: {slug}")
    art = m.group(0)
    fig_m = re.search(r'<figure\s+class="fig[^"]*"[^>]*>.*?</figure>', art, re.S)
    if not fig_m:
        return page

    fig = fig_m.group(0)
    if re.search(r'<figure\s+class="[^"]*\bthemed\b[^"]*"', fig):
        light_m = re.search(r'<img\b[^>]*\bclass="[^"]*\bonly-light\b[^"]*"[^>]*>', fig)
        dark_m = re.search(r'<img\b[^>]*\bclass="[^"]*\bonly-dark\b[^"]*"[^>]*>', fig)
        if not light_m or not dark_m:
            raise RuntimeError(f"Themed figure in {slug} missing only-light or only-dark <img>")
        ls = _extract_attr(light_m.group(0), "srcset")
        lz = _extract_attr(light_m.group(0), "sizes")
        lh = _extract_attr(light_m.group(0), "src")
        ds = _extract_attr(dark_m.group(0), "srcset")
        dz = _extract_attr(dark_m.group(0), "sizes")
        dh = _extract_attr(dark_m.group(0), "src")

        meta_light = (
            f'<meta name="preload-fig-light" content="{html.escape(ls, quote=True)}" '
            f'data-sizes="{html.escape(lz, quote=True)}" data-href="{html.escape(lh, quote=True)}" />'
        )
        meta_dark = (
            f'<meta name="preload-fig-dark" content="{html.escape(ds, quote=True)}" '
            f'data-sizes="{html.escape(dz, quote=True)}" data-href="{html.escape(dh, quote=True)}" />'
        )
        # Inject right before the inline boot <script> so boot script reads them synchronously
        return sub_once(
            r"([ \t]*)(<script>\(function\(\)\{)",
            lambda bm: f"{bm.group(1)}{meta_light}\n{bm.group(1)}{meta_dark}\n{bm.group(1)}{bm.group(2)}",
            page,
            f"boot script preload anchor ({slug})",
        )

    # Non-themed figure: promote first <img> from loading="lazy" to fetchpriority="high"
    first_img = re.search(r"<img\b[^>]*>", fig)
    if first_img and 'loading="lazy"' in first_img.group(0):
        promoted = first_img.group(0).replace('loading="lazy"', 'fetchpriority="high"', 1)
        new_fig = fig[: first_img.start()] + promoted + fig[first_img.end() :]
        new_art = art[: fig_m.start()] + new_fig + art[fig_m.end() :]
        return page[: m.start()] + new_art + page[m.end() :]

    return page


def lazy_header_avatar(page: str) -> str:
    """Add loading='lazy' (and remove fetchpriority='high') on .tile img for /writing* routes."""

    def repl_tile(m: re.Match[str]) -> str:
        block = m.group(0)

        def repl_img(im: re.Match[str]) -> str:
            tag = re.sub(r'\s*\bfetchpriority="[^"]*"', "", im.group(0))
            if 'loading="lazy"' not in tag:
                tag = re.sub(r"\s*/?>$", lambda e: f' loading="lazy"{e.group(0)}', tag)
            return tag

        return re.sub(r"<img\b[^>]*>", repl_img, block, count=1)

    return sub_once(r'<a\b[^>]*\bclass="[^"]*\btile\b[^"]*"[^>]*>.*?</a>', repl_tile, page, ".tile avatar", flags=re.S)


def git_lastmod(rel_path: str) -> str:
    try:
        res = subprocess.run(
            ["git", "log", "-1", "--format=%cs", "--", rel_path],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=False,
        )
        out = res.stdout.strip()
        if re.fullmatch(r"\d{4}-\d{2}-\d{2}", out):
            return out
    except OSError:
        pass
    return date.today().isoformat()


def write_dist(rel: str, content: str) -> Path:
    path = DIST / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    return path


def copy_runtime_assets() -> int:
    copied = 0
    for name in RUNTIME_ROOT_FILES:
        src = ROOT / name
        if src.is_file():
            dst = DIST / name
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
            copied += 1

    cv_src = ROOT / "cv"
    if cv_src.is_dir():
        for f in sorted(cv_src.rglob("*")):
            if f.is_file() and not f.name.startswith("."):
                dst = DIST / f.relative_to(ROOT)
                dst.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(f, dst)
                copied += 1

    assets_src = ROOT / "assets"
    skip_assets = {assets_src / "app.css", assets_src / "app.js"}
    for f in sorted(assets_src.rglob("*")):
        if f.is_file() and f not in skip_assets and not f.name.startswith("."):
            dst = DIST / f.relative_to(ROOT)
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(f, dst)
            copied += 1
    return copied


class _HtmlInspector(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=False)
        self.refs: list[tuple[str, str]] = []  # (attr_desc, url)
        self.blank_links: list[tuple[str, str]] = []  # (href, rel)
        self.head_inline_scripts: list[str] = []
        self.body_inline_scripts: list[str] = []
        self._in_head = False
        self._in_script = False
        self._script_is_inline_js = False
        self._script_buf: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        amap = {k.lower(): (v or "") for k, v in attrs}

        if t == "head":
            self._in_head = True
        elif t == "script":
            self._in_script = True
            self._script_buf = []
            stype = amap.get("type", "").strip().lower()
            is_js = stype in ("", "text/javascript", "application/javascript", "module")
            self._script_is_inline_js = ("src" not in amap) and is_js

        for attr in ("src", "href", "data-peek", "data-peek-dark", "data-href"):
            if attr in amap and amap[attr]:
                self.refs.append((f"<{t} {attr}>", amap[attr]))

        if "srcset" in amap and amap["srcset"]:
            for part in amap["srcset"].split(","):
                cand = part.strip().split()
                if cand:
                    self.refs.append((f"<{t} srcset>", cand[0]))

        if t == "meta":
            prop = amap.get("property", "").lower()
            name = amap.get("name", "").lower()
            content = amap.get("content", "")
            if content and (prop == "og:image" or name == "twitter:image"):
                self.refs.append((f'<meta {prop or name}>', content))
            if content and name in ("preload-fig-light", "preload-fig-dark"):
                for part in content.split(","):
                    cand = part.strip().split()
                    if cand:
                        self.refs.append((f'<meta {name}>', cand[0]))

        if t == "a" and amap.get("target", "").lower() == "_blank":
            self.blank_links.append((amap.get("href", ""), amap.get("rel", "")))

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t == "head":
            self._in_head = False
        elif t == "script" and self._in_script:
            if self._script_is_inline_js:
                code = "".join(self._script_buf)
                if self._in_head:
                    self.head_inline_scripts.append(code)
                else:
                    self.body_inline_scripts.append(code)
            self._in_script = False
            self._script_is_inline_js = False
            self._script_buf = []

    def handle_data(self, data: str) -> None:
        if self._in_script and self._script_is_inline_js:
            self._script_buf.append(data)


def validate_build(src_html: str, post_slugs: list[str], js_out_path: Path) -> str:
    errors: list[str] = []

    # 1. Post list <-> article slug parity
    blog_m = re.search(r'<main\b[^>]*\bid="view-blog"[^>]*>(.*?)</main>', src_html, re.S)
    if not blog_m:
        errors.append("Missing <main id=\"view-blog\"> in index.html")
        link_slugs: list[str] = []
    else:
        link_slugs = re.findall(r'<(?:a|button)\b[^>]*\bdata-post="([^"]+)"', blog_m.group(1))

    if not link_slugs:
        errors.append("No data-post items found in #view-blog")
    if len(link_slugs) != len(set(link_slugs)):
        errors.append(f"Duplicate data-post slugs in #view-blog: {link_slugs}")
    if len(post_slugs) != len(set(post_slugs)):
        errors.append(f"Duplicate data-slug articles in #view-article: {post_slugs}")
    if set(link_slugs) != set(post_slugs):
        errors.append(
            f"Slug mismatch between #view-blog ({sorted(set(link_slugs))}) "
            f"and #view-article ({sorted(set(post_slugs))})"
        )

    valid_routes = {"/", "/about", "/writing"} | {f"/writing/{s}" for s in post_slugs}

    # 2. Local asset & link existence across all generated HTML in dist/
    for html_file in sorted(DIST.rglob("*.html")):
        rel_html = html_file.relative_to(DIST).as_posix()
        inspector = _HtmlInspector()
        inspector.feed(html_file.read_text(encoding="utf-8"))

        for ctx, raw_url in inspector.refs:
            url = raw_url.strip()
            if not url or url.startswith("#"):
                continue
            lower = url.lower()
            if lower.startswith(("mailto:", "tel:", "data:", "javascript:")):
                continue
            if url == SITE or url.startswith(SITE + "/"):
                local = url[len(SITE) :] or "/"
            elif lower.startswith(("http://", "https://", "//")):
                continue
            else:
                local = url

            if local.startswith("/_vercel/"):
                continue

            # Strip query and fragment
            path_only = local.split("#", 1)[0].split("?", 1)[0]
            if not path_only:
                continue

            if not path_only.startswith("/"):
                errors.append(f"{rel_html}: non-root-relative path in {ctx}: {raw_url!r}")
                continue

            clean = path_only.rstrip("/") or "/"
            if clean in valid_routes:
                target = DIST / "index.html" if clean == "/" else DIST / clean.lstrip("/") / "index.html"
                if not target.is_file():
                    errors.append(f"{rel_html}: route target missing for {raw_url!r} ({target})")
                continue

            target = DIST / path_only.lstrip("/")
            if not target.is_file():
                errors.append(f"{rel_html}: missing asset {raw_url!r} in {ctx}")

        if inspector.body_inline_scripts:
            errors.append(f"{rel_html}: unexpected inline <script> in <body> (violates CSP)")
        if len(inspector.head_inline_scripts) != 1:
            errors.append(
                f"{rel_html}: expected exactly 1 inline <head> boot <script>, found {len(inspector.head_inline_scripts)}"
            )

    # 3. Every <a target="_blank"> in index.html (and 404.html) has rel="noopener noreferrer"
    for fname in ("index.html", "404.html"):
        insp = _HtmlInspector()
        insp.feed((ROOT / fname).read_text(encoding="utf-8"))
        for href, rel in insp.blank_links:
            tokens = set(rel.lower().split())
            if not {"noopener", "noreferrer"}.issubset(tokens):
                errors.append(
                    f'{fname}: <a href="{href}" target="_blank"> missing rel="noopener noreferrer" (got rel={rel!r})'
                )

    # 4. Boot <script> parity between index.html and 404.html + SHA-256 presence in vercel.json CSP
    idx_insp = _HtmlInspector()
    idx_insp.feed(src_html)
    nf_insp = _HtmlInspector()
    nf_insp.feed((ROOT / "404.html").read_text(encoding="utf-8"))

    sha_token = ""
    if len(idx_insp.head_inline_scripts) != 1:
        errors.append(f"index.html: expected 1 inline <head> boot <script>, found {len(idx_insp.head_inline_scripts)}")
    if len(nf_insp.head_inline_scripts) != 1:
        errors.append(f"404.html: expected 1 inline <head> boot <script>, found {len(nf_insp.head_inline_scripts)}")

    if len(idx_insp.head_inline_scripts) == 1 and len(nf_insp.head_inline_scripts) == 1:
        boot_idx = idx_insp.head_inline_scripts[0]
        boot_nf = nf_insp.head_inline_scripts[0]
        if boot_idx != boot_nf:
            errors.append("Boot <script> in index.html and 404.html are NOT byte-for-byte identical")
        digest = base64.b64encode(hashlib.sha256(boot_idx.encode("utf-8")).digest()).decode("ascii")
        sha_token = f"'sha256-{digest}'"

        vercel_cfg = json.loads((ROOT / "vercel.json").read_text(encoding="utf-8"))
        csp_values = [
            h["value"]
            for rule in vercel_cfg.get("headers", [])
            for h in rule.get("headers", [])
            if h.get("key", "").lower() == "content-security-policy"
        ]
        if not csp_values:
            errors.append("vercel.json: missing Content-Security-Policy header")
        elif not any(sha_token in v for v in csp_values):
            errors.append(f"vercel.json: Content-Security-Policy does not contain boot script hash {sha_token}")

    # 5. Syntax-check minified JS with node if available
    node_bin = shutil.which("node")
    if node_bin:
        res = subprocess.run([node_bin, "--check", str(js_out_path)], capture_output=True, text=True, check=False)
        if res.returncode != 0:
            errors.append(f"node --check failed on {js_out_path.name}: {res.stderr.strip()}")

    if errors:
        print("BUILD VALIDATION FAILED:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        sys.exit(1)

    return sha_token


def fmt_sizes(data: bytes) -> str:
    gz = gzip.compress(data, compresslevel=9)
    return f"{len(data):,} B raw / {len(gz):,} B gzip"


def build() -> None:
    src_html = (ROOT / "index.html").read_text(encoding="utf-8")
    css_src = (ROOT / "assets" / "app.css").read_text(encoding="utf-8")
    js_src = (ROOT / "assets" / "app.js").read_text(encoding="utf-8")

    # Clean & recreate dist/
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir(parents=True, exist_ok=True)

    # Minify & content-hash CSS and JS
    css_min = minify_css(css_src)
    js_min = minify_js(js_src)
    css_hash = hashlib.sha256(css_min.encode("utf-8")).hexdigest()[:8]
    js_hash = hashlib.sha256(js_min.encode("utf-8")).hexdigest()[:8]

    css_rel = f"assets/app.{css_hash}.css"
    js_rel = f"assets/app.{js_hash}.js"
    css_out = write_dist(css_rel, css_min)
    js_out = write_dist(js_rel, js_min)

    # Copy all other runtime assets into dist/
    copied_count = copy_runtime_assets()

    # Rewrite asset URLs to content-hashed paths
    base_html, css_hits = re.subn(r"/assets/app\.css\b", f"/{css_rel}", src_html)
    if css_hits < 1:
        raise RuntimeError("index.html does not reference /assets/app.css")
    base_html, js_hits = re.subn(r"/assets/app\.js\b", f"/{js_rel}", base_html)
    if js_hits < 1:
        raise RuntimeError("index.html does not reference /assets/app.js")

    # Parse posts from index.html
    posts: list[tuple[str, str, str, str]] = []
    for m in re.finditer(r'<article\s+class="post"\s+data-slug="([^"]+)"[^>]*>(.*?)</article>', src_html, re.S):
        slug, body = m.group(1), m.group(2)
        h1_m = re.search(r"<h1>(.*?)</h1>", body, re.S)
        date_m = re.search(r'data-date="([\d-]+)"', body)
        if not h1_m or not date_m:
            raise RuntimeError(f"Post {slug!r} missing <h1> or data-date")
        title = text_only(h1_m.group(1))
        date_iso = date_m.group(1)
        first_p = re.search(r'<div\s+class="article-body">\s*<p>(.*?)</p>', body, re.S)
        desc = clip(text_only(first_p.group(1))) if first_p else title
        posts.append((slug, title, date_iso, desc))

    # 1) Home: dist/index.html
    home_html = set_view_state(base_html, "home", "view-home")
    index_out = write_dist("index.html", home_html)

    # 2) About: dist/about/index.html
    about_html = set_view_state(
        with_meta(
            base_html,
            "About & Contact | Bahar Rizqi Patria",
            "Education, toolkit, certifications and contact details of Bahar Rizqi Patria, network engineer.",
            f"{SITE}/about",
        ),
        "about",
        "view-about",
    )
    write_dist("about/index.html", about_html)

    # 3) Writing index: dist/writing/index.html
    writing_html = lazy_header_avatar(
        set_view_state(
            with_meta(
                base_html,
                "Writing | Bahar Rizqi Patria",
                "Notes on the things Bahar Rizqi Patria builds, from networks to the apps that run on them.",
                f"{SITE}/writing",
            ),
            "blog",
            "view-blog",
        )
    )
    write_dist("writing/index.html", writing_html)

    # 4) Writing articles: dist/writing/<slug>/index.html
    for slug, title, date_iso, desc in posts:
        url = f"{SITE}/writing/{slug}"
        page = with_meta(base_html, f"{title} | Bahar Rizqi Patria", desc, url)
        page = set_view_state(page, "article", "view-article")
        page = set_article_state(page, slug)
        page = set_article_seo(page, slug, title, desc, date_iso, url)
        page = preload_first_figure(page, slug)
        page = lazy_header_avatar(page)
        write_dist(f"writing/{slug}/index.html", page)

    # 5) Sitemap: dist/sitemap.xml
    site_lastmod = git_lastmod("index.html")
    urls = [
        (f"{SITE}/", site_lastmod),
        (f"{SITE}/about", site_lastmod),
        (f"{SITE}/writing", site_lastmod),
        *[(f"{SITE}/writing/{s}", d) for s, _, d, _ in posts],
    ]
    sitemap = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        *[f"  <url><loc>{u}</loc><lastmod>{d}</lastmod></url>" for u, d in urls],
        "</urlset>",
    ]
    write_dist("sitemap.xml", "\n".join(sitemap) + "\n")

    # 6) Built-in validation gate
    sha_token = validate_build(src_html, [s for s, _, _, _ in posts], js_out)

    # 7) Summary report
    print(f"Built dist/ ({3 + len(posts)} routes, {copied_count} copied assets, sitemap.xml)")
    print(f"  dist/index.html       : {fmt_sizes(index_out.read_bytes())}")
    print(f"  dist/{css_rel} : {fmt_sizes(css_out.read_bytes())} (from {len(css_src.encode()):,} B)")
    print(f"  dist/{js_rel}  : {fmt_sizes(js_out.read_bytes())} (from {len(js_src.encode()):,} B)")
    print(f"  CSP boot hash         : {sha_token}")
    print("VALIDATION PASS")


if __name__ == "__main__":
    build()
