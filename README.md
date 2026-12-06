# baharzqi.vercel.app

Ini situs pribadi saya, Bahar Rizqi Patria. Saya mahasiswa D4 Teknik Telekomunikasi di Politeknik Negeri Semarang dan sebelumnya bekerja di sisi jaringan: migrasi MPLS di 17 site dan monitoring 1.680 perangkat di Weave. Situs ini tempat saya merangkum pekerjaan itu, proyek yang saya bangun, dan catatan yang saya tulis.

Live: **https://baharzqi.vercel.app**

## Isinya

Ada tiga halaman, dipindah lewat dock di bawah layar.

| Halaman | URL | Isi |
|---|---|---|
| Work | `/` | Surat pembuka singkat, Experience (klik baris untuk detail tugas), Projects |
| Writing | `/blog` | Empat artikel tentang proyek: Louvre, Sport Louvre, logo Louvre, Langit Jakarta |
| About & Contact | `/about` | Education, Toolkit, Certifications, dan Links (CV, GitHub, LinkedIn, Instagram, email) |

Konten ditulis dalam bahasa Inggris. Tema terang dan gelap mengikuti sistem, dan pilihan pengunjung disimpan di browser.

## Kenapa tampilannya begini

Situs ini sudah lewat enam versi, dan setiap versi masih ada di branch sendiri:

| Branch | Arah |
|---|---|
| `v1-classic`, `v1-classic-2026-12-07` | Satu kolom dengan dock, foto bulat, dan animasi blur |
| `v2-editorial` | Gaya majalah |
| `v3-personal` | Pembuka berbentuk chat |
| `v4-scroll-story` | Next.js + Three.js, cerita 3D saat scroll |
| `v5-network-log` | Riwayat ditulis sebagai `traceroute` |
| `v6-quiet` → `main` | Satu kolom tenang, satu ukuran teks, baris satu garis (versi sekarang) |

Versi sekarang saya bangun dari studi gaya yang tersimpan di `taste/piyushraj/` (nilai warna, tipografi, dan aturan desain ada di header file itu). Aturan utamanya:

- Hampir semua teks memakai Inter 500 di 15.5/26. Hierarki dibuat dengan warna tinta (`#21201c` dan `#63635e`), bukan dengan ukuran.
- Satu kolom 540 px. Setiap section dibuka garis 0.8 px.
- Satu item = satu baris: ikon 14 px, nama, keterangan, nilai di kanan.
- Latar kertas hangat `#fdfdfc`. Warna hanya muncul di ikon kecil.

Interaksinya sengaja kecil dan berhubungan dengan jaringan:

- Nama "Bahar": huruf di dekat kursor naik dan berubah warna.
- Link Weave dan Polines: garis bawah titik-titik mengalir seperti paket data saat di-hover.
- "17 station sites": peta Jawa kecil dengan jalur backbone ke 8 kota.
- Final project: terminal mini yang menjalankan `ping` ke tugas akhir saya.
- Jam di dock menunjukkan waktu Semarang dan selisihnya dengan pengunjung. Shortcut: `1` `2` `3` untuk pindah halaman, `T` untuk tema.
- Latar hover meluncur antar baris, ada blur progresif di bawah layar, dan blok halaman muncul satu per satu saat halaman dibuka.

Semua animasi mati kalau pengunjung memakai pengaturan *reduce motion*.

## Teknologi

Satu file `index.html` berisi HTML, CSS, dan JavaScript biasa. Tidak ada framework, build step, atau dependensi npm. Situs di-deploy sebagai situs statis di Vercel, dan setiap push ke `main` langsung masuk production.

Font di-host sendiri: Inter (variable, 48 KB) dan IBM Plex Mono untuk jam dan blok kode.

Lighthouse mobile terakhir (diukur lokal): Performance 99 sampai 100, Accessibility 100, SEO 100, CLS 0.

## Struktur

```
index.html              seluruh situs: konten, gaya, dan skrip (sumber utama)
about/, blog/           salinan index.html per halaman, dibuat oleh scripts/build-pages.py
scripts/build-pages.py  membuat halaman statis per URL dan sitemap.xml
taste/piyushraj/        studi gaya yang jadi dasar desain (tidak ikut deploy)
404.html                halaman tidak ditemukan
vercel.json             header cache dan header keamanan dasar
cv/                     CV dalam PDF
assets/
  fonts/                Inter, IBM Plex Mono, dan lisensi OFL
  logo/                 logo tempat kerja, kampus, dan sertifikasi (WebP 96 px)
  projects/             gambar proyek (1600 px dan 800 px)
  blog/                 gambar artikel (1200 px dan versi 600 px untuk HP)
```

## Menjalankan di lokal

```sh
python3 -m http.server 8080
```

Lalu buka http://localhost:8080. Pakai server, bukan `file://`, supaya font, favicon, dan link `/cv/...` ikut termuat.

## Mengubah konten

| Yang diubah | Cari di `index.html` |
|---|---|
| Surat pembuka | `<!-- HERO -->` |
| Pengalaman kerja | `<!-- EXPERIENCE -->`, satu `<div class="hop">` per tempat |
| Proyek | `<!-- PROJECTS -->` |
| Pendidikan, toolkit, sertifikasi | `<!-- EDUCATION -->`, `<!-- TOOLKIT -->`, `<!-- CERTIFICATIONS -->` |
| Links dan email | `<!-- LINKS -->` |
| Daftar dan isi artikel | `#view-blog` dan `<article class="post" data-slug="...">` |
| Dock | `<nav class="dock"` |

Setelah mengubah `index.html`, jalankan:

```sh
python3 scripts/build-pages.py
```

Script ini memperbarui halaman di `about/` dan `blog/` serta `sitemap.xml`. Commit semua hasilnya.

Untuk artikel baru: tambah satu `post-item` dengan `data-post="<slug>"` di daftar Writing, lalu satu `<article class="post" data-slug="<slug>" hidden>` di `#view-article`. Blok kode ditulis dengan `<pre class="code" data-lang="sh|ts|text">`, dan warnanya diberi otomatis.

Kalau mengganti gambar, pakai nama file baru. Aset di-cache 7 hari, jadi file dengan nama lama bisa tetap tampil versi lama di browser pengunjung.

## Catatan

- Logo perusahaan, kampus, dan lembaga sertifikasi milik pemiliknya masing-masing. Logo hanya dipakai untuk menunjukkan riwayat kerja, pendidikan, dan sertifikasi.
- Logo Louvre berasal dari [louvre-logo](https://github.com/bahawww/louvre-logo). Screenshot proyek berasal dari [louvre-site](https://github.com/bahawww/louvre-site) dan [langit-jakarta-ispu](https://github.com/bahawww/langit-jakarta-ispu).
- CV PDF memuat nomor HP dan bisa diunduh siapa saja dari situs.
