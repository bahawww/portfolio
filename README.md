# portfolio

Web portfolio pribadi **Bahar Rizqi Patria**, Network Engineer dan mahasiswa D4 Teknik Telekomunikasi Politeknik Negeri Semarang.

Live: **https://baharzqi.vercel.app**

![Louvre Workspace](assets/projects/louvre-workspace-v5.webp)

## Isi

| Bagian | Isi |
|---|---|
| Atas | Foto kecil di tile (link ke home) |
| Dock (bawah) | Jam WIB (titik dua berkedip), tab Work · Writing · About & Contact, tombol tema. Tab aktif melebar dengan label, pill bergeser 380 ms |
| Surat pembuka | 3 paragraf pendek: sapaan, tagline, angka (17 site MPLS, 1,680 perangkat) |
| Experience | Weave, Telkom Indonesia; klik baris untuk detail tugas |
| About & Contact (`/about`) | Paragraf singkat, Education, Toolkit, Certifications, Links (CV, GitHub, LinkedIn, Instagram, email yang bisa disalin) |
| Projects | Louvre, Langit Jakarta, Sport Louvre, tugas akhir |

Konten dalam bahasa Inggris, dengan tema terang dan gelap yang mengikuti pengaturan sistem.

## Desain (v6, "quiet")

Diambil dari canvas taste di `taste/piyushraj/` (nilai di `:root`, aturan di header file itu).

- Hampir semua teks satu ukuran: Inter 500, 15.5/26 (baris 15/24). Hierarki dari warna tinta (`#21201c` vs `#63635e`), bukan dari ukuran.
- Satu kolom 540 px, rata kiri. Section dipisah garis tipis 0.8 px (8% tinta), jarak 48 px.
- Satu baris per item: ikon 14 px, nama, keterangan, nilai di kanan. Hover = isi 3% hitam, radius 8.
- Kertas hangat `#fdfdfc`; warna hanya di ikon kecil. Tanpa kartu.
- Interaksi hover (versi kita dari pola di piyushraj.site):
  - Nama "Bahar": huruf di dekat kursor naik maks 8 px (falloff Gauss, sigma 0.65 huruf) dan berwarna gradien fiber. Di HP: gelombang sekali saat disentuh.
  - Link Weave dan Polines: garis bawah titik-titik berubah jadi garis putus yang mengalir seperti paket data.
  - "17 station sites": peta Jawa kecil (SVG) dengan 8 kota, jalur backbone tergambar, titik muncul satu per satu. HP: tap untuk buka.
  - Jam di dock: tooltip zona waktu dan selisih jam dengan pengunjung. Shortcut keyboard: 1, 2, 3 pindah tab; T ganti tema.
- Hover halus (hanya di perangkat dengan mouse, kelas `html.hv`): satu latar abu tipis per daftar meluncur ke baris yang di-hover (340 ms); di dock ada pill hover tipis yang meluncur antar tab dan ikon naik 1 px. Di layar sentuh: latar muncul saat baris ditekan.
- Masuk halaman dan pindah halaman: halaman lama memudar naik 6 px (160 ms), lalu blok halaman baru naik 10 px dari blur 4 px satu per satu (620 ms, jeda 55 ms). Keyframe mulai dari opacity .01 agar LCP tidak tertunda.
- Blur progresif di bawah layar: 6 lapisan `backdrop-filter` (0.5 → 16 px) dengan mask bertingkat, ditambah gradasi tipis ke warna latar.
- Animasi di dock: masuk dengan blur 6 px + naik 8 px (700 ms), pill dan label tab (380 ms, `cubic-bezier(.32,.72,0,1)`).
- `taste/` tidak ikut di-deploy (`.vercelignore`).

## Teknologi

- **Satu file `index.html`**: HTML, CSS, dan JavaScript biasa. Tanpa framework, tanpa build step, tanpa dependensi.
- Di-deploy di **Vercel** sebagai situs statis. Setiap push ke `main` otomatis deploy ke production.

## Fitur interaktif

- **Writing** (dulu "Blog"; URL tetap `/blog` agar link lama tidak putus) dengan URL asli per artikel (`/blog/<slug>`), masing-masing punya halaman statis dengan judul dan deskripsi sendiri agar bisa diindeks Google. Link lama `#blog/<slug>` otomatis dialihkan. Tombol back browser kembali ke menu sebelumnya, dan posisi scroll daftar blog dipulihkan.
- **Blok kode** dengan nomor baris, bingkai terminal, dan warna sintaks VS Code (Dark+ / Light+). Gambar artikel bisa diklik untuk diperbesar.
- Pilihan tema disimpan di browser pengunjung (`localStorage`) dan dipasang sebelum halaman tampil, jadi tidak berkedip.

## Struktur

```
index.html              seluruh halaman: konten, gaya, dan skrip (sumber utama)
about/, blog/           salinan index.html per halaman, DIBUAT oleh scripts/build-pages.py
scripts/build-pages.py  pembuat halaman blog statis dan sitemap.xml
404.html                halaman tidak ditemukan
robots.txt, sitemap.xml file SEO
vercel.json             header cache (font 1 tahun, aset 7 hari) dan header keamanan dasar
favicon.svg, .ico       simbol Louvre (dari repo louvre-logo)
cv/                     CV PDF untuk tombol CV Review
assets/
  foto-bahar-light.webp foto profil (dipakai di kedua tema)
  fonts/                Inter variable + IBM Plex Mono 400/500 (blok kode) + lisensi OFL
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
| Pengalaman kerja | `<!-- EXPERIENCE -->`, satu `<div class="hop">` per tempat kerja |
| Pendidikan | `<!-- EDUCATION -->` |
| Skills | `<!-- TOOLKIT -->` |
| Proyek | `<!-- PROJECTS -->` |
| Halaman About | `<!-- ABOUT -->` (`#view-about`) |
| Dock | `<nav class="dock"` |
| Sertifikasi | `<!-- CERTIFICATIONS -->` |
| Artikel blog | `#view-blog` (daftar) dan `<article class="post" data-slug="...">` (isi) |
| Bagian atas | `<header class="top">` |

**Setiap selesai mengubah `index.html`, jalankan `python3 scripts/build-pages.py`** supaya halaman di `blog/` dan `sitemap.xml` ikut diperbarui, lalu commit semuanya.

Untuk artikel baru: tambah satu tombol `post-item` dengan `data-post="<slug>"` di daftar blog, lalu satu `<article class="post" data-slug="<slug>" hidden>` di `#view-article`. Blok kode pakai `<pre class="code" data-lang="sh|ts|text">`, warnanya diberi otomatis.

**Ganti gambar = ganti nama file**, misalnya `louvre-workspace-v5.webp` → `-v5.webp`. Aset di-cache 7 hari, jadi menimpa file lama dengan nama yang sama bisa membuat pengunjung masih melihat versi lama.

## Performa

Muatan halaman utama, tanpa kompresi: HTML 77 KB, font Inter 48 KB (+ Plex Mono 15 KB di artikel), sisanya gambar WebP. Font dan foto profil di-preload, gambar proyek memakai `srcset` (800 px di HP), gambar blog `loading="lazy"` dengan versi 600 px (`-600.webp`) lewat `srcset` untuk HP; gambar pertama tiap artikel dimuat langsung (`fetchpriority="high"`) di halaman artikelnya. Lighthouse mobile (lokal): Performance 99–100, Accessibility 100, SEO 100, CLS 0.

## Catatan

- Logo perusahaan, kampus, dan lembaga sertifikasi adalah milik masing-masing pemiliknya, dipakai hanya untuk menunjukkan riwayat kerja, pendidikan, dan sertifikasi.
- Logo dan aset merek Louvre berasal dari [louvre-logo](https://github.com/bahawww/louvre-logo); screenshot proyek dari [louvre-site](https://github.com/bahawww/louvre-site) dan [langit-jakarta-ispu](https://github.com/bahawww/langit-jakarta-ispu).
- CV PDF memuat nomor HP dan bisa diunduh publik dari situs.
