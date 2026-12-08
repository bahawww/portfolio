#!/usr/bin/env python3
"""Build static copies of index.html for /about, /writing and every /writing/<slug>.

Each copy is the same single-page site, but with its own <title>, description,
canonical URL and Open Graph tags, so search engines and link previews see the
right page. The client-side router reads location.pathname and opens the
matching view.

Run after editing index.html:  python3 scripts/build-pages.py
"""
import html
import re
from datetime import date
from pathlib import Path

SITE = "https://baharzqi.vercel.app"
ROOT = Path(__file__).resolve().parent.parent
src = (ROOT / "index.html").read_text(encoding="utf-8")


def text(fragment: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", fragment)).strip()


def clip(s: str, n: int = 155) -> str:
    s = re.sub(r"\s+", " ", s)
    return s if len(s) <= n else s[: n - 1].rsplit(" ", 1)[0] + "…"


def with_meta(page: str, title: str, desc: str, url: str) -> str:
    t, d, u = html.escape(title), html.escape(desc, quote=True), html.escape(url, quote=True)
    page = re.sub(r"<title>.*?</title>", f"<title>{t}</title>", page, count=1)
    page = re.sub(r'(<meta name="description" content=")[^"]*(")', rf"\g<1>{d}\2", page, count=1)
    page = re.sub(r'(<meta property="og:title" content=")[^"]*(")', rf"\g<1>{t}\2", page, count=1)
    page = re.sub(r'(<meta property="og:description" content=")[^"]*(")', rf"\g<1>{d}\2", page, count=1)
    page = re.sub(r'(<meta property="og:url" content=")[^"]*(")', rf"\g<1>{u}\2", page, count=1)
    page = re.sub(r'(<link rel="canonical" href=")[^"]*(")', rf"\g<1>{u}\2", page, count=1)
    return page


def write(rel: str, content: str) -> None:
    path = ROOT / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    print("wrote", rel)


posts = []
for m in re.finditer(r'<article class="post" data-slug="([^"]+)"[^>]*>(.*?)</article>', src, re.S):
    slug, body = m.group(1), m.group(2)
    title = text(re.search(r"<h1>(.*?)</h1>", body, re.S).group(1))
    date_iso = re.search(r'data-date="([\d-]+)"', body).group(1)
    first_p = re.search(r'<div class="article-body">\s*<p>(.*?)</p>', body, re.S)
    posts.append((slug, title, date_iso, clip(text(first_p.group(1))) if first_p else title))

write("writing/index.html", with_meta(src, "Writing | Bahar Rizqi Patria",
      "Notes on the things Bahar Rizqi Patria builds, from networks to the apps that run on them.", f"{SITE}/writing"))
write("about/index.html", with_meta(src, "About & Contact | Bahar Rizqi Patria",
      "Education, toolkit, certifications and contact details of Bahar Rizqi Patria, network engineer.", f"{SITE}/about"))
def eager_first_figure(page: str, slug: str) -> str:
    """On an article page, the article's first figure is the LCP image: load it eagerly."""
    m = re.search(r'<article class="post" data-slug="%s".*?</article>' % re.escape(slug), page, re.S)
    if not m:
        return page
    art = m.group(0)
    f = re.search(r'<figure class="fig.*?</figure>', art, re.S)
    if not f:
        return page
    if 'class="fig themed"' not in f.group(0):
        fig = f.group(0).replace(' loading="lazy"', ' fetchpriority="high"')
        return page[: m.start()] + art.replace(f.group(0), fig, 1) + page[m.end():]
    # A themed figure has a light and a dark image; only one is shown. Eager loading would download both,
    # so keep both lazy (a hidden lazy image is never fetched) and preload only the one for the theme
    # chosen in the <head> script, before the body is parsed.
    def pick(cls):
        img = re.search(r'<img class="%s"[^>]*>' % cls, f.group(0)).group(0)
        return re.search(r'srcset="([^"]+)"', img).group(1), re.search(r'sizes="([^"]+)"', img).group(1)
    (ls, lz), (ds, dz) = pick("only-light"), pick("only-dark")
    pre = ('<script>(function(){var d=document.documentElement.getAttribute("data-theme")==="dark",l=document.createElement("link");'
           'l.rel="preload";l.as="image";l.fetchPriority="high";l.setAttribute("imagesrcset",d?%r:%r);l.setAttribute("imagesizes",d?%r:%r);'
           'document.head.appendChild(l);})();</script>\n    ' % (ds, ls, dz, lz)).replace("'", '"')
    fig = f.group(0).replace('<img class=', '<img fetchpriority="high" class=')
    page = page[: m.start()] + art.replace(f.group(0), fig, 1) + page[m.end():]
    # after the viewport meta: before it, a phone still reports a 980 px layout width and the preload would pick the 1200 px file
    return page.replace("    <meta name=\"color-scheme\"", "    " + pre + "<meta name=\"color-scheme\"", 1)


for slug, title, _, desc in posts:
    write(f"writing/{slug}/index.html", eager_first_figure(with_meta(src, f"{title} | Bahar Rizqi Patria", desc, f"{SITE}/writing/{slug}"), slug))

today = date.today().isoformat()
urls = [(f"{SITE}/", today), (f"{SITE}/about", today), (f"{SITE}/writing", today)] + [(f"{SITE}/writing/{s}", d) for s, _, d, _ in posts]
sitemap = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
sitemap += [f"  <url><loc>{u}</loc><lastmod>{d}</lastmod></url>" for u, d in urls]
sitemap.append("</urlset>")
write("sitemap.xml", "\n".join(sitemap) + "\n")
