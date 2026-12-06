# portfolio

Web portfolio pribadi **Bahar Rizqi Patria**, Network Engineer dan mahasiswa D4 Teknik Telekomunikasi Politeknik Negeri Semarang.

Live: **https://baharzqi.vercel.app**

![Louvre Workspace](assets/projects/louvre-workspace-v5.webp)

## Isi

| Bagian | Isi |
|---|---|
| Hero | Status `link up`, tagline sebagai judul, foto kecil, link CV, blog, GitHub, LinkedIn |
| Angka | 17 site MPLS, 1,680 perangkat, 36 link fiber, IPK 3.70 |
| 01 / about | Ringkasan perjalanan singkat |
| 02 / route | Pendidikan dan kerja sebagai `traceroute`, urut dari hop 1 (SMK) ke hop 4 (Weave); klik hop untuk detail |
| 03 / work | Louvre Workspace, Langit Jakarta, Sport Louvre, tugas akhir |
| 04 / stack | Tabel skill per lapisan (transport, physical, monitoring, software) |
| 05 / certs | CCNA (Cisco NetAcad) dan BNSP |
| 06 / contact | Email besar (klik untuk menyalin), Instagram, LinkedIn, GitHub |
| Blog | 4 artikel tentang proyek: Louvre, Sport Louvre, logo Louvre, Langit Jakarta |

Konten dalam bahasa Inggris, dengan tema terang dan gelap yang mengikuti pengaturan sistem.

## Desain (v5, "network log")

- Font **IBM Plex Sans** (variable) untuk teks dan **IBM Plex Mono** untuk data (tanggal, angka, label). Di-host sendiri di `assets/fonts`.
- Layout dua kolom: label section `01 / about` di kiri (sticky), konten di kanan. Di HP jadi satu kolom.
- Satu warna aksen saja: hijau `link up` (`--accent`), hanya untuk titik status, fokus keyboard, dan diagram blog.
- Tanpa dock, tanpa blur fade, tanpa progress bar, tanpa tilt kartu, tanpa emoji. Navigasi berupa teks di bar atas.
- Animasi hanya: buka/tutup hop, ganti tema (crossfade View Transitions API). Semua mati kalau *reduce motion* aktif.

## Teknologi

- **Satu file `index.html`**: HTML, CSS, dan JavaScript biasa. Tanpa framework, tanpa build step, tanpa dependensi.
- Di-deploy di **Vercel** sebagai situs statis. Setiap push ke `main` otomatis deploy ke production.

## Fitur interaktif

- **Blog** dengan URL asli per artikel (`/blog/<slug>`), masing-masing punya halaman statis dengan judul dan deskripsi sendiri agar bisa diindeks Google. Link lama `#blog/<slug>` otomatis dialihkan. Tombol back browser kembali ke menu sebelumnya, dan posisi scroll daftar blog dipulihkan.
- **Blok kode** dengan nomor baris, bingkai terminal, dan warna sintaks VS Code (Dark+ / Light+). Gambar artikel bisa diklik untuk diperbesar.
- Pilihan tema disimpan di browser pengunjung (`localStorage`) dan dipasang sebelum halaman tampil, jadi tidak berkedip.

## Struktur

```
index.html              seluruh halaman: konten, gaya, dan skrip (sumber utama)
blog/                   salinan index.html per halaman blog, DIBUAT oleh scripts/build-pages.py
scripts/build-pages.py  pembuat halaman blog statis dan sitemap.xml
404.html                halaman tidak ditemukan
robots.txt, sitemap.xml file SEO
vercel.json             header cache (font 1 tahun, aset 7 hari) dan header keamanan dasar
favicon.svg, .ico       simbol Louvre (dari repo louvre-logo)
cv/                     CV PDF untuk tombol CV Review
assets/
  foto-bahar-light.webp foto profil (dipakai di kedua tema)
  fonts/                IBM Plex Sans variable + Plex Mono 400/500 (woff2) + lisensi OFL;
                        Inter hanya dipakai 404.html
  logo/                 logo tempat kerja, kampus, dan sertifikasi (WebP 96 px)
  projects/             ilustrasi kartu proyek (1600 px + versi 800 px untuk HP)
  blog/                 gambar artikel (WebP), screenshot versi gelap dan terang
```

## Menjalankan lokal

Tidak perlu install apa pun. Buka langsung atau pakai server statis:

```sh
python3 -m http.server 8080    # lalu buka http://localhost:8080
```

Pakai server (bukan `file://`) supaya `favicon.svg` dan link `/cv/...` ikut termuat.

## Mengubah konten

| Mau mengubah | Cari di `index.html` |
|---|---|
| Tagline, About | `<!-- HERO -->` dan `<!-- ABOUT -->` |
| Pendidikan dan kerja | `<!-- ROUTE -->`, satu `<li class="hop">` per hop |
| Angka | `<div class="stats"` |
| Skills | `<!-- STACK -->` |
| Proyek | `<!-- WORK -->` |
| Sertifikasi | `<!-- CERTIFICATIONS -->` |
| Artikel blog | `#view-blog` (daftar) dan `<article class="post" data-slug="...">` (isi) |
| Navigasi atas | `<header class="bar">` |

**Setiap selesai mengubah `index.html`, jalankan `python3 scripts/build-pages.py`** supaya halaman di `blog/` dan `sitemap.xml` ikut diperbarui, lalu commit semuanya.

Untuk artikel baru: tambah satu tombol `post-item` dengan `data-post="<slug>"` di daftar blog, lalu satu `<article class="post" data-slug="<slug>" hidden>` di `#view-article`. Blok kode pakai `<pre class="code" data-lang="sh|ts|text">`, warnanya diberi otomatis.

**Ganti gambar = ganti nama file**, misalnya `louvre-workspace-v5.webp` → `-v5.webp`. Aset di-cache 7 hari, jadi menimpa file lama dengan nama yang sama bisa membuat pengunjung masih melihat versi lama.

## Performa

Muatan halaman utama, tanpa kompresi: HTML 77 KB, font 75 KB (Plex Sans 46 KB + Plex Mono 2 × 15 KB), sisanya gambar WebP. Font dan foto profil di-preload, gambar proyek memakai `srcset` (800 px di HP), gambar blog `loading="lazy"`.

## Catatan

- Logo perusahaan, kampus, dan lembaga sertifikasi adalah milik masing-masing pemiliknya, dipakai hanya untuk menunjukkan riwayat kerja, pendidikan, dan sertifikasi.
- Logo dan aset merek Louvre berasal dari [louvre-logo](https://github.com/bahawww/louvre-logo); screenshot proyek dari [louvre-site](https://github.com/bahawww/louvre-site) dan [langit-jakarta-ispu](https://github.com/bahawww/langit-jakarta-ispu).
- CV PDF memuat nomor HP dan bisa diunduh publik dari situs.
