# portfolio

Web portfolio pribadi **Bahar Rizqi Patria**, Network Engineer dan mahasiswa D4 Teknik Telekomunikasi Politeknik Negeri Semarang.

Live: **https://baharzqi.vercel.app**

![Louvre Workspace](assets/projects/louvre-workspace-v5.webp)

## Isi

| Bagian | Isi |
|---|---|
| Hero | Nama, tagline, foto, tombol CV Review dan Personal Blog |
| About | Ringkasan perjalanan singkat |
| Work Experience | Weave dan Telkom Indonesia; klik baris untuk membuka detail tugas |
| Education | Politeknik Negeri Semarang, SMK Negeri 1 Bukateja |
| Skills | Jaringan, perangkat, monitoring, dan sistem |
| Projects | Louvre Workspace (louvre.my.id) |
| Certifications | CCNA (Cisco NetAcad) dan BNSP |
| Contact | Instagram dan email (klik email untuk menyalin) |
| Blog | 4 artikel tentang proyek: Louvre, Sport Louvre, logo Louvre, Langit Jakarta |

Konten dalam bahasa Inggris, dengan tema terang dan gelap yang mengikuti pengaturan sistem.

## Teknologi

- **Satu file `index.html`**: HTML, CSS, dan JavaScript biasa. Tanpa framework, tanpa build step, tanpa dependensi.
- Font **Inter** variable di-host sendiri (`assets/fonts`, 48 KB, satu file untuk semua ketebalan); kode memakai monospace sistem.
- Di-deploy di **Vercel** sebagai situs statis. Setiap push ke `main` otomatis deploy ke production.

## Fitur interaktif

- **Blur fade**: elemen muncul dengan blur 6px → jelas, berurutan 40ms, saat masuk layar.
- **Motion blur** saat halaman pertama dibuka dan saat ganti tema (lingkaran menyebar dari tombol tema, memakai View Transitions API).
- **Background jaringan** di canvas: node dan link bergerak pelan, menyala merah di dekat kursor. Diburamkan di area teks, dibatasi 26 node di HP, berhenti saat tab tidak aktif.
- **Dock** di bawah: ikon merenggang halus di sekitar kursor, dengan tooltip.
- **Tombol hover** gaya Magic UI, chevron di Work Experience, tilt 3D dan sorotan cahaya di kartu proyek.
- **Blog** dengan URL asli per artikel (`/blog/<slug>`), masing-masing punya halaman statis dengan judul dan deskripsi sendiri agar bisa diindeks Google. Link lama `#blog/<slug>` otomatis dialihkan. Tombol back browser kembali ke menu sebelumnya, dan posisi scroll daftar blog dipulihkan.
- **Blok kode** dengan nomor baris, bingkai terminal, dan warna sintaks VS Code (Dark+ / Light+). Gambar artikel bisa diklik untuk diperbesar.

Semua animasi dimatikan kalau pengunjung mengaktifkan *reduce motion*. Pilihan tema disimpan di browser pengunjung (`localStorage`) dan dipasang sebelum halaman tampil, jadi tidak berkedip.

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
  fonts/                Inter variable (woff2) + lisensi OFL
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
| Tagline, About | `<header class="hero` dan `<!-- ABOUT -->` |
| Pengalaman kerja | `<!-- WORK EXPERIENCE -->`, satu `row-item` per tempat kerja |
| Skills | `<div class="skills">` |
| Proyek | `<div class="project-grid">` |
| Sertifikasi | `<!-- CERTIFICATIONS -->` |
| Artikel blog | `#view-blog` (daftar) dan `<article class="post" data-slug="...">` (isi) |
| Link dock | `<nav class="dock"` |

**Setiap selesai mengubah `index.html`, jalankan `python3 scripts/build-pages.py`** supaya halaman di `blog/` dan `sitemap.xml` ikut diperbarui, lalu commit semuanya.

Untuk artikel baru: tambah satu tombol `post-item` dengan `data-post="<slug>"` di daftar blog, lalu satu `<article class="post" data-slug="<slug>" hidden>` di `#view-article`. Blok kode pakai `<pre class="code" data-lang="sh|ts|text">`, warnanya diberi otomatis.

**Ganti gambar = ganti nama file**, misalnya `louvre-workspace-v5.webp` → `-v5.webp`. Aset di-cache 7 hari, jadi menimpa file lama dengan nama yang sama bisa membuat pengunjung masih melihat versi lama.

## Performa

Muatan halaman utama sekitar 175 KB tanpa kompresi (10 request, satu domain): HTML 98 KB (sekitar 25 KB setelah kompresi Vercel), font 48 KB, sisanya gambar WebP. Font dan foto profil di-preload, gambar proyek memakai `srcset` (800 px di HP), gambar blog `loading="lazy"`.

## Catatan

- Logo perusahaan, kampus, dan lembaga sertifikasi adalah milik masing-masing pemiliknya, dipakai hanya untuk menunjukkan riwayat kerja, pendidikan, dan sertifikasi.
- Logo dan aset merek Louvre berasal dari [louvre-logo](https://github.com/bahawww/louvre-logo); screenshot proyek dari [louvre-site](https://github.com/bahawww/louvre-site) dan [langit-jakarta-ispu](https://github.com/bahawww/langit-jakarta-ispu).
- CV PDF memuat nomor HP dan bisa diunduh publik dari situs.
