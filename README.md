# portfolio

Web portfolio pribadi **Bahar Rizqi Patria**, Network Engineer dan mahasiswa D4 Teknik Telekomunikasi Politeknik Negeri Semarang.

Live: **https://baharzqi.vercel.app**

![Louvre Workspace](assets/projects/louvre-workspace-v5.webp)

## Isi

| Bagian | Isi |
|---|---|
| Hello | Foto, nama, dan percakapan pembuka bergaya chat yang mengetik sendiri, plus tombol balasan cepat |
| How I got here | Timeline 2020 sampai sekarang yang digeser ke samping (drag atau tombol panah) |
| Things I made | Louvre Workspace, Langit Jakarta, Sport Louvre, logo Louvre; kartu membuka artikelnya |
| Certified and equipped | CCNA, BNSP, dan perangkat yang dipakai |
| Say hi | Kotak chat: pesan dikirim lewat aplikasi email pengunjung, plus salin email dan link sosial |
| Blog | 4 artikel tentang proyek |

Konten dalam bahasa Inggris, dengan tema terang dan gelap yang mengikuti pengaturan sistem.

Versi desain sebelumnya disimpan di branch `v1-classic` (minimal dengan dock) dan `v2-editorial` (editorial dengan kode warna fiber).

## Desain

Motif chat dipakai di seluruh halaman, terinspirasi contoh portfolio di artikel Figma: form kontak bergaya pesan iOS (Marco Cornacchia), timeline karier menyamping (Mike Matas), dan elemen yang bisa digeser (Natalie Almosa). Font **Plus Jakarta Sans** dari foundry Indonesia Tokotype. Pesan pembuka hanya diputar sekali per sesi dan langsung tampil penuh kalau pengunjung memakai *reduce motion*.

## Teknologi

- **Satu file `index.html`**: HTML, CSS, dan JavaScript biasa. Tanpa framework, tanpa build step, tanpa dependensi.
- Font **Plus Jakarta Sans** variable di-host sendiri (`assets/fonts`, 27 KB, satu file untuk semua ketebalan); kode memakai monospace sistem.
- Di-deploy di **Vercel** sebagai situs statis. Setiap push ke `main` otomatis deploy ke production.

## Fitur interaktif

- **Chat pembuka** dengan indikator mengetik; tombol balasan cepat menambahkan bubble pengunjung lalu menggulir ke bagian yang dipilih.
- **Timeline** yang bisa di-drag dengan mouse, digeser di HP, atau dipindah dengan tombol panah.
- **Kotak kirim pesan** di kontak: validasi pesan kosong, Enter untuk kirim, lalu membuka email dengan isi pesan.
- **Motion blur** saat ganti tema dan pindah halaman (View Transitions API), plus garis progres baca di top bar.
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
  fonts/                Plus Jakarta Sans variable (woff2) + lisensi OFL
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
| Pesan pembuka | `<!-- HELLO` (satu `<p class="msg me">` per bubble) |
| Timeline | `<!-- STORY -->`, satu `<article class="chapter">` per tahun |
| Proyek | `<!-- THINGS I MADE -->` |
| Sertifikasi dan perangkat | `<!-- CERTIFICATIONS AND TOOLS -->` |
| Artikel blog | `#view-blog` (daftar) dan `<article class="post" data-slug="...">` (isi) |
| Warna dan font | blok `:root` di awal `<style>` |

**Setiap selesai mengubah `index.html`, jalankan `python3 scripts/build-pages.py`** supaya halaman di `blog/` dan `sitemap.xml` ikut diperbarui, lalu commit semuanya.

Untuk artikel baru: tambah satu tombol `post-item` dengan `data-post="<slug>"` di daftar blog, lalu satu `<article class="post" data-slug="<slug>" hidden>` di `#view-article`. Blok kode pakai `<pre class="code" data-lang="sh|ts|text">`, warnanya diberi otomatis.

**Ganti gambar = ganti nama file**, misalnya `louvre-workspace-v5.webp` → `-v5.webp`. Aset di-cache 7 hari, jadi menimpa file lama dengan nama yang sama bisa membuat pengunjung masih melihat versi lama.

## Performa

Muatan halaman utama: HTML sekitar 84 KB (sekitar 20 KB setelah kompresi Vercel), satu font 27 KB, sisanya gambar WebP yang di-lazy-load. Font dan foto profil di-preload, gambar proyek memakai `srcset` (800 px di HP), gambar blog `loading="lazy"`.

## Catatan

- Logo perusahaan, kampus, dan lembaga sertifikasi adalah milik masing-masing pemiliknya, dipakai hanya untuk menunjukkan riwayat kerja, pendidikan, dan sertifikasi.
- Logo dan aset merek Louvre berasal dari [louvre-logo](https://github.com/bahawww/louvre-logo); screenshot proyek dari [louvre-site](https://github.com/bahawww/louvre-site) dan [langit-jakarta-ispu](https://github.com/bahawww/langit-jakarta-ispu).
- CV PDF memuat nomor HP dan bisa diunduh publik dari situs.
