# portfolio

Web portfolio pribadi **Bahar Rizqi Patria**, Network Engineer dan mahasiswa D4 Teknik Telekomunikasi Politeknik Negeri Semarang.

Live: **https://baharzqi.vercel.app**

Versi ini (branch `v4-scroll-story`) adalah scroll story 3D: satu kabel fiber menyambungkan lima diorama low-poly perjalanan karier, dan kamera bergerak mengikuti scroll. Versi desain sebelumnya disimpan di branch `v1-classic`, `v2-editorial`, dan `v3-personal`.

## Isi

| Bagian | Isi |
|---|---|
| Story | Scene 3D sticky dengan 6 kartu: intro, 2020 SMK Negeri 1 Bukateja, 2022 Telkom Indonesia, 2023 Politeknik Negeri Semarang, 2026 Weave (malam, saat cutover), sekarang (fajar di Jakarta) |
| Things I made | Louvre Workspace, Langit Jakarta, Sport Louvre, logo Louvre |
| Certified and equipped | CCNA, BNSP, dan perangkat yang dipakai |
| Say hi | Email besar (klik untuk menyalin), LinkedIn, GitHub, Instagram |
| Blog | `/blog` dan `/blog/<slug>`, 4 artikel |

## Teknologi

- **Next.js 16** (App Router) dan **React 19**. Semua halaman di-render statis saat build.
- **Three.js** lewat **React Three Fiber 9**. Scene dibuat dari geometri dasar dengan garis tepi tinta, tanpa file model 3D.
- Font **Plus Jakarta Sans** lewat `next/font/local` (27 KB).
- **Vercel Analytics** lewat `@vercel/analytics`.
- Gaya neo-brutal: beton, kuning safety, garis tepi tebal, bayangan keras, pita hazard sebagai pembatas section.

## Cara kerja scroll story

- `components/StoryStage.tsx`: panggung sticky setinggi layar. Scene 3D (sekitar 240 KB gzip) **baru dimuat setelah interaksi pertama** (scroll, sentuh, mouse, keyboard), supaya tampilan awal tetap cepat. Sebelum itu yang tampil gradien langit dan kartu intro.
- `components/StoryCanvas.tsx`: posisi scroll di dalam `#story` diubah jadi angka 0 sampai 5. Kamera, warna langit, kabut, dan cahaya diinterpolasi antar babak. Pulsa cahaya di kabel ikut berhenti di babak yang sedang dibaca.
- Render berhenti saat section story tidak terlihat. Animasi otomatis (LED, pulsa, lencana berputar) mati kalau pengunjung memakai *reduce motion*. Kalau WebGL tidak tersedia, gradien dan teks tetap tampil.

## Struktur

```
app/
  layout.tsx            font, meta, skrip tema, top bar, footer, analytics
  page.tsx              home: story, Things I made, sertifikasi, kontak
  blog/page.tsx         daftar artikel
  blog/[slug]/page.tsx  halaman artikel (statis, dari content/posts)
  not-found.tsx, sitemap.ts, robots.ts
  globals.css           semua gaya
components/             StoryStage, StoryCanvas, Topbar, NavLinks, ThemeToggle, CopyEmail, Lightbox
content/posts/          isi artikel (HTML) dan index.json (judul, tanggal, deskripsi)
lib/                    posts.ts (baca artikel), highlight.ts (warna kode VS Code saat build)
public/                 assets/, cv/, favicon
vercel.json             framework Next.js dan header cache/keamanan
```

## Menjalankan lokal

```sh
npm install
npm run dev      # http://localhost:3000
npm run build && npm start   # versi produksi
```

## Mengubah konten

| Mau mengubah | Tempat |
|---|---|
| Kartu cerita | array `chapters` di `app/page.tsx` |
| Diorama 3D | komponen `School`, `Office`, `Campus`, `NightShift`, `Jakarta` di `components/StoryCanvas.tsx` |
| Proyek | array `things` di `app/page.tsx` |
| Artikel baru | tambah `content/posts/<slug>.html` dan satu entri di `content/posts/index.json` |
| Warna | blok `:root` di `app/globals.css` |

Blok kode di artikel pakai `<pre class="code" data-lang="sh|ts|text">`. Warnanya diberikan otomatis saat build.

**Ganti gambar = ganti nama file.** Aset di-cache 7 hari.

## Performa (diukur lokal, Lighthouse mobile)

- Home: Performance 100, Accessibility 100, SEO 100, CLS 0. JS awal sekitar 181 KB gzip (React dan Next.js).
- Setelah interaksi pertama, chunk 3D sekitar 243 KB gzip dimuat. Dengan CPU diperlambat 4 kali dan render WebGL lewat software, total blokir sekitar 480 ms, task terpanjang sekitar 245 ms. Di perangkat dengan GPU biasanya lebih ringan.

## Catatan

- Logo perusahaan, kampus, dan lembaga sertifikasi milik masing-masing pemiliknya, dipakai hanya untuk menunjukkan riwayat.
- Diorama 3D adalah ilustrasi, bukan model bangunan asli.
- CV PDF memuat nomor HP dan bisa diunduh publik dari situs.
