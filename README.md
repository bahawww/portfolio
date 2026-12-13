# baharzqi.vercel.app

This is my personal site. I'm Bahar Rizqi Patria, a final-year Telecommunications Engineering student (D4) at Politeknik Negeri Semarang. Before that I worked on the network side at Weave, where I moved 17 station sites onto MPLS and kept 1,680 devices under monitoring. The site collects that work, the projects I build, and the notes I write about them.

Live: **https://baharzqi.vercel.app**

## What's on it

Three pages, switched from the dock at the bottom of the screen.

| Page | URL | Content |
|---|---|---|
| Work | `/` | A short intro, Experience (click a row for details), Projects, Get in touch |
| Writing | `/writing` | Three posts: how I work with coding agents, Sport Louvre, and Langit Jakarta |
| About & Contact | `/about` | Education, Toolkit, Certifications, and Links (CV, GitHub, LinkedIn, Instagram, email) |

Light and dark themes follow the system setting, and a visitor's choice is saved in their browser.

## Why it looks like this

The site has gone through six versions. Each one still lives in its own branch:

| Branch | Direction |
|---|---|
| `v1-classic`, `v1-classic-2026-12-07` | One column with a dock, a round photo and blur-in animations |
| `v2-editorial` | Magazine-style layout |
| `v3-personal` | An intro written as a chat |
| `v4-scroll-story` | Next.js + Three.js, a 3D story on scroll |
| `v5-network-log` | My history written as a `traceroute` |
| `v6-quiet` → `main` | One quiet column, one text size, one line per item (current) |

The current version comes from a style study kept in `taste/piyushraj/` (colour, type and layout rules are in the header of that file). The main rules:

- Almost all text is Inter 500 at 15.5/26. Hierarchy comes from ink colour (`#21201c` and `#63635e`), not from size.
- One 540 px column. Each section opens with a 0.8 px rule.
- One item per line: a 14 px icon, a name, a note, and a value on the right.
- A warm paper background, `#fdfdfc`. Colour only appears in the small icons.

The interactions are small and most of them are about networks:

- My name lifts letter by letter near the cursor and picks up a colour gradient.
- The Weave and Semarang State Polytechnic links get a dotted underline that flows like packets on hover.
- "17 station sites" opens a small map of Java with the backbone route through 9 cities.
- The Final project row opens a mini terminal that pings my thesis.
- The clock in the dock shows the time in Jakarta (WIB) and how far it is from the visitor. Keys `1` `2` `3` switch pages, `T` switches the theme, `/` opens the command line and `J` `K` move between rows (or between headings in a post).
- In a post, the Writing pill opens the list of sections, and `#` next to each heading copies a link to it.
- The hover background glides between rows, the bottom edge has a progressive blur, and page blocks rise in one after another when a page opens.

All motion is off for visitors who turn on *reduce motion*.

## Stack

Plain HTML (`index.html`), CSS (`assets/app.css`), and JavaScript (`assets/app.js`). No framework and no npm dependencies. It is deployed as a static site on Vercel, and every push to `main` goes to production. The only build step is `python3 scripts/build-pages.py` (Python 3 standard library only), which minifies and content-hashes `assets/app.css` and `assets/app.js`, emits route-specific static HTML and `sitemap.xml` into `dist/`, and runs a validation gate on every deploy (see `vercel.json`).

Fonts are self-hosted: a 19 KB Inter Latin variable subset, a 9 KB IBM Plex Mono subset for code blocks and the command line, and a 2 KB digits-only Plex Mono subset for the dock clock.

Last mobile Lighthouse run (local): Performance 99 to 100, Accessibility 100, SEO 100, CLS 0.

## Layout

```
index.html              site markup and content (the source of truth)
assets/
  app.css               site styles (minified + content-hashed into dist/assets/app.<hash>.css)
  app.js                site interactions and router (minified + content-hashed into dist/assets/app.<hash>.js)
  fonts/                Inter (19 KB subset), IBM Plex Mono (9 KB + 2 KB digits) and OFL licences
  logo/                 logos of workplaces, campus and certifications (WebP, 96 px)
  projects/             project images (1600 px and 800 px)
  blog/                 post images (1200 px, plus 600 px and 800 px versions)
scripts/build-pages.py  builds dist/ (hashed CSS/JS, per-route HTML, sitemap.xml) and validates links & CSP
dist/                   deployable static output (built at deploy time, gitignored)
taste/piyushraj/        the style study behind the design (not deployed)
404.html                not found page
vercel.json             build config, redirects, cache headers, and security headers (CSP, HSTS, etc.)
cv/                     my CV as a PDF
```

## Running it locally

```sh
python3 scripts/build-pages.py   # builds dist/ (hashed assets, /about, /writing, posts, sitemap.xml)
python3 -m http.server 8080 -d dist
```

Then open http://localhost:8080. Use a server, not `file://`, so fonts, the favicon and the `/cv/...` link load.

## Editing content

| To change | Look in `index.html` for |
|---|---|
| The intro | `<!-- HERO -->` |
| Work experience | `<!-- EXPERIENCE -->`, one `<div class="hop">` per place |
| Projects | `<!-- PROJECTS -->` |
| Education, toolkit, certifications | `<!-- EDUCATION -->`, `<!-- TOOLKIT -->`, `<!-- CERTIFICATIONS -->` |
| Links and email | `<!-- LINKS -->` |
| Post list and posts | `#view-blog` and `<article class="post" data-slug="...">` |
| Dock | `<nav class="dock"` |

After editing `index.html`, `assets/app.css`, or `assets/app.js`, run:

```sh
python3 scripts/build-pages.py
```

It rebuilds `dist/` and runs the validation gate (slug parity, local asset checks, `rel="noopener noreferrer"`, and boot-script CSP hash parity). Do not commit `dist/`: git ignores it, and Vercel builds it on each deploy.

To add a post, add a `post-item` with `data-post="<slug>"` to the Writing list, then an `<article class="post" data-slug="<slug>" hidden>` inside `#view-article`. Code blocks use `<pre class="code" data-lang="sh|text">` and get their colours automatically.

CSS and JS are content-hashed and cached as `immutable` for a year; when you replace an image or PDF, give it a new file name (or query version) because unhashed assets are cached for 7 days.

## Notes

- Company, campus and certification logos belong to their owners. They are used only to show my work history, education and certifications.
- The Louvre logo comes from [louvre-logo](https://github.com/bahawww/louvre-logo). Project screenshots come from [louvre-site](https://github.com/bahawww/louvre-site) and [langit-jakarta-ispu](https://github.com/bahawww/langit-jakarta-ispu).
- The CV PDF includes my phone number and anyone can download it from the site.
