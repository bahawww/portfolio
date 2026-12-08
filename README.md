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
- "17 station sites" opens a small map of Java with the backbone route through 8 cities.
- The Final project row opens a mini terminal that pings my thesis.
- The clock in the dock shows the time in Jakarta (WIB) and how far it is from the visitor. Keys `1` `2` `3` switch pages, `T` switches the theme, `/` opens the command line and `J` `K` move between rows (or between headings in a post).
- In a post, the Writing pill opens the list of sections, and `#` next to each heading copies a link to it.
- The hover background glides between rows, the bottom edge has a progressive blur, and page blocks rise in one after another when a page opens.

All motion is off for visitors who turn on *reduce motion*.

## Stack

One `index.html` file with plain HTML, CSS and JavaScript. No framework and no npm dependencies. It is deployed as a static site on Vercel, and every push to `main` goes to production. The only build step is `python3 scripts/build-pages.py`, which Vercel runs on each deploy (see `vercel.json`).

Fonts are self-hosted: Inter (variable, 48 KB) and IBM Plex Mono for the clock and code blocks.

Last mobile Lighthouse run (local): Performance 99 to 100, Accessibility 100, SEO 100, CLS 0.

## Layout

```
index.html              the whole site: content, styles and scripts (the source of truth)
scripts/build-pages.py  writes a copy of index.html per URL (about/, writing/) and sitemap.xml;
                        these are made at deploy time and are not in git (.gitignore)
taste/piyushraj/        the style study behind the design (not deployed)
404.html                not found page
vercel.json             cache headers and basic security headers
cv/                     my CV as a PDF
assets/
  fonts/                Inter, IBM Plex Mono and their OFL licences
  logo/                 logos of workplaces, campus and certifications (WebP, 96 px)
  projects/             project images (1600 px and 800 px)
  blog/                 post images (1200 px, plus 600 px versions for phones)
```

## Running it locally

```sh
python3 scripts/build-pages.py   # makes /about, /writing and the post pages
python3 -m http.server 8080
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

After editing `index.html`, run:

```sh
python3 scripts/build-pages.py
```

It refreshes the local pages in `about/` and `writing/` and `sitemap.xml`, so you can check them before you push. Do not commit them: git ignores them, and Vercel makes them again on each deploy.

To add a post, add a `post-item` with `data-post="<slug>"` to the Writing list, then an `<article class="post" data-slug="<slug>" hidden>` inside `#view-article`. Code blocks use `<pre class="code" data-lang="sh|text">` and get their colours automatically.

When you replace an image, give it a new file name. Assets are cached for 7 days, so a file with the old name can keep showing the old version in visitors' browsers.

## Notes

- Company, campus and certification logos belong to their owners. They are used only to show my work history, education and certifications.
- The Louvre logo comes from [louvre-logo](https://github.com/bahawww/louvre-logo). Project screenshots come from [louvre-site](https://github.com/bahawww/louvre-site) and [langit-jakarta-ispu](https://github.com/bahawww/langit-jakarta-ispu).
- The CV PDF includes my phone number and anyone can download it from the site.
