# portfolio

Web portfolio pribadi **Bahar Rizqi Patria**, Network Engineer dan mahasiswa D4 Teknik Telekomunikasi Politeknik Negeri Semarang.

Live: **https://baharzqi.vercel.app**

![Louvre Workspace](assets/projects/louvre-workspace-v5.webp)

## Isi

| Bagian | Isi |
|---|---|
| Hero | Tagline besar, intro singkat, foto, tombol CV dan email, lalu *fiber breakout* sebagai indeks halaman |
| Selected work | Studi kasus migrasi MPLS di Weave (dengan tabel spesifikasi) dan Louvre Workspace |
| Experience | Riwayat kerja dan pendidikan, plus daftar perangkat yang dipakai |
| Certifications | CCNA (Cisco NetAcad) dan BNSP |
| Writing | Daftar artikel terbaru, diambil otomatis dari daftar blog |
| Contact | Email besar (klik untuk menyalin), LinkedIn, GitHub, Instagram |
| Blog | 4 artikel tentang proyek: Louvre, Sport Louvre, logo Louvre, Langit Jakarta |

Konten dalam bahasa Inggris, dengan tema terang dan gelap yang mengikuti pengaturan sistem.

Versi desain sebelumnya (v1, gaya minimal dengan dock) disimpan di branch `v1-classic`.

## Desain

Warna tiap section mengikuti kode warna serat optik TIA-598: biru (Selected work), oranye (Experience), hijau (Certifications), cokelat (Writing), abu (Contact). Di hero, satu kabel pecah menjadi lima strand berwarna yang masing-masing berakhir di link section tersebut. Strand digambar sekali saat halaman dibuka, dan menyala (ada pulsa cahaya berjalan) saat link-nya disorot.

## Teknologi

- **Satu file `index.html`**: HTML, CSS, dan JavaScript biasa. Tanpa framework, tanpa build step, tanpa dependensi.
- Font di-host sendiri (`assets/fonts`): **Source Serif 4** untuk judul dan **IBM Plex Sans** untuk teks, masing-masing satu file variable (sekitar 50 KB); kode memakai monospace sistem.
- Di-deploy di **Vercel** sebagai situs statis. Setiap push ke `main` otomatis deploy ke production.

## Fitur interaktif

- **Fiber breakout** di hero: digambar ulang lewat JS sesuai lebar layar, jadi garisnya tidak gepeng. Di HP berubah menjadi daftar biasa.
- **Motion blur** saat ganti tema dan saat pindah halaman (View Transitions API).
- **Garis progres baca** di bawah top bar, dan garis batas top bar muncul saat halaman di-scroll.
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
  fonts/                Source Serif 4 + IBM Plex Sans variable (woff2) + lisensi OFL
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
| Tagline, intro | `<section class="hero` |
| Studi kasus | `<!-- SELECTED WORK -->`, satu `<article class="case">` per studi kasus |
| Pengalaman, pendidikan, perangkat | `<!-- EXPERIENCE AND EDUCATION -->` |
| Sertifikasi | `<!-- CERTIFICATIONS -->` |
| Artikel blog | `#view-blog` (daftar) dan `<article class="post" data-slug="...">` (isi) |
| Warna dan font | blok `:root` di awal `<style>` |

**Setiap selesai mengubah `index.html`, jalankan `python3 scripts/build-pages.py`** supaya halaman di `blog/` dan `sitemap.xml` ikut diperbarui, lalu commit semuanya.

Untuk artikel baru: tambah satu tombol `post-item` dengan `data-post="<slug>"` di daftar blog, lalu satu `<article class="post" data-slug="<slug>" hidden>` di `#view-article`. Blok kode pakai `<pre class="code" data-lang="sh|ts|text">`, warnanya diberi otomatis.

**Ganti gambar = ganti nama file**, misalnya `louvre-workspace-v5.webp` → `-v5.webp`. Aset di-cache 7 hari, jadi menimpa file lama dengan nama yang sama bisa membuat pengunjung masih melihat versi lama.

## Performa

Muatan halaman utama: HTML sekitar 84 KB (sekitar 20 KB setelah kompresi Vercel), dua font sekitar 97 KB, sisanya gambar WebP. Tanpa canvas animasi. Lighthouse mobile lokal: Performance 100, Accessibility 100, SEO 100. Font dan foto profil di-preload, gambar proyek memakai `srcset` (800 px di HP), gambar blog `loading="lazy"`.

## Catatan

- Logo perusahaan, kampus, dan lembaga sertifikasi adalah milik masing-masing pemiliknya, dipakai hanya untuk menunjukkan riwayat kerja, pendidikan, dan sertifikasi.
- Logo dan aset merek Louvre berasal dari [louvre-logo](https://github.com/bahawww/louvre-logo); screenshot proyek dari [louvre-site](https://github.com/bahawww/louvre-site) dan [langit-jakarta-ispu](https://github.com/bahawww/langit-jakarta-ispu).
- CV PDF memuat nomor HP dan bisa diunduh publik dari situs.
