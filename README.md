# Wrapped Gabungan

**Rekap belanja Shopee + TikTok Shop dalam satu kartu, lengkap dengan "setara berapa jam kerja UMR". Diolah 100% di perangkatmu.**

**[Coba langsung di wrapped-gabungan.vercel.app](https://wrapped-gabungan.vercel.app/)**

<p align="center"><img src="docs/contoh-kartu.png" alt="Contoh resi Wrapped Gabungan: total Rp6.632.000, setara 200 jam kerja UMR Jakarta, tipe pembeli Penjelajah Dua Dunia" width="300"></p>

Setiap akhir tahun Shopee dan TikTok Shop membuat rekap belanja masing-masing. Kalau kamu belanja di dua tempat, total sebenarnya tidak pernah terlihat. Angka Rp6 juta juga terasa biasa saja, sampai kamu sadar itu **200 jam kerja** dengan gaji UMR Jakarta.

Wrapped Gabungan menggabungkan keduanya jadi satu kartu ukuran Story (1080x1920) yang siap dibagikan ke Instagram, TikTok, atau WhatsApp.

## Fitur

- **4 cara memasukkan data**, boleh digabung:
  1. **Ketik total.** Paling cepat. Total belanja Shopee ada di aplikasi: *Saya > Shopee Member*, ketuk panah kecil di banner (dibagi Jan–Jun dan Jul–Des).
  2. **Tempel teks dari Shopee.** Buka *Pesanan Saya* di shopee.co.id, tab *Selesai*, gulir sampai habis, salin semua teks, tempel. Aplikasi membaca baris "Total Pesanan" dan melewati pesanan yang dibatalkan.
  3. **Arsip TikTok.** *Profil > ☰ > Pengaturan dan privasi > Akun > Unduh data Anda*, pilih JSON. Unggah file ZIP-nya langsung, tidak perlu diekstrak.
  4. **CSV sendiri** dengan kolom `platform, tanggal, toko, produk, total`.
- **Rekap otomatis:** total gabungan, pembagian per platform, jumlah pesanan, rata-rata per pesanan, toko favorit, belanja termahal, bulan paling boros.
- **Setara jam kerja UMR.** Upah per jam = UMR bulanan / 173, sesuai cara hitung upah lembur di Kepmenakertrans No. 102/2004. Bawaan: UMP DKI Jakarta 2026 **Rp5.729.876** (ditetapkan Gubernur DKI 24 Desember 2025). Bisa diganti dengan UMR daerahmu.
- **Tipe pembeli** yang lucu: Loyalis Satu Toko, Pemburu Diskon Receh, Sultan Sekali Checkout, dan lainnya.
- **Unduh PNG** atau langsung **Bagikan** lewat menu share HP.

## Privasi

- Tidak ada server, akun, cookie, atau analitik.
- Semua file dibaca di browser. `index.html` memasang Content-Security-Policy `connect-src 'none'`, jadi halaman ini memang tidak bisa mengirim data ke mana pun.
- Tidak ada yang disimpan. Tutup tab, data hilang.

## Coba sekarang

- Demo online: [wrapped-gabungan.vercel.app](https://wrapped-gabungan.vercel.app/), di-hosting di Vercel.
- Jalankan lokal:

```bash
git clone https://github.com/billyaf/wrapped-gabungan.git
cd wrapped-gabungan
npm start          # sama dengan: python3 -m http.server 8080
# buka http://localhost:8080, data contoh langsung tampil
```

Tidak ada dependensi dan tidak ada build step. Cukup HTML, CSS, dan JavaScript modul.

## Tes

```bash
npm test           # node --test, butuh Node 18+
```

Tes mencakup parser harga Rupiah, tanggal, teks Shopee (web dan aplikasi), arsip TikTok (JSON, TXT, ZIP), CSV, dan hitungan UMR.

## Struktur

```
index.html            halaman utama
src/parsers.js        pembaca Shopee, TikTok, CSV
src/recap.js          hitungan rekap, UMR, tipe pembeli
src/card.js           gambar resi 1080x1920 (Canvas)
src/style.css         tampilan halaman
fonts/                Barlow dan Barlow Condensed (SIL OFL 1.1)
src/unzip.js          pembaca ZIP mini (DecompressionStream)
src/sample-data.js    data contoh karangan
samples/              file contoh tiap format
docs/SPEC.md          spesifikasi 1 halaman
docs/ISSUES.md        daftar issue
```

## Desain

Kartunya dibuat seperti resi paket yang ditempel di kardus: cetakan hitam putih ala printer thermal, total belanja sebagai "nilai isi paket", jam kerja UMR sebagai "berat paket", dan tipe pembeli sebagai stempel merah. Huruf memakai Barlow dan Barlow Condensed yang disimpan di folder `fonts/` dengan lisensi SIL Open Font License 1.1 (lihat `fonts/OFL.txt`), jadi halaman tidak memuat apa pun dari luar.

## Keterbatasan yang diketahui

- Shopee tidak punya ekspor riwayat pesanan untuk pembeli, jadi teks tempel bergantung pada tampilan halaman Shopee saat ini. Daftar pesanan Shopee umumnya tidak menampilkan tanggal.
- Bentuk persis arsip TikTok bisa berbeda per negara dan bisa berubah. Parser mencari objek yang mirip pesanan secara fleksibel. Kalau arsipmu tidak terbaca, buka issue (tanpa melampirkan data pribadi).
- Angka adalah perkiraan dari data yang kamu masukkan.

## Kontribusi

Issue dan pull request terbuka. Ide berikutnya: OCR tangkapan layar, preset UMR per provinsi, marketplace lain. Lihat [docs/ISSUES.md](docs/ISSUES.md).

Tidak berafiliasi dengan Shopee, TikTok, atau Tokopedia.

---

## English summary

**Wrapped Gabungan** ("Combined Wrapped") merges your yearly Shopee and TikTok Shop spending into one shareable 1080x1920 story card styled as a parcel shipping label, and translates the total into **hours of work at the regional minimum wage** (default: Jakarta 2026, Rp5,729,876/month; hourly = monthly / 173 per Indonesian regulation). Data can be entered by typing totals, pasting text from Shopee's order page, uploading TikTok's "Download your data" archive (ZIP/JSON/TXT, unzipped in-browser), or a CSV. Everything runs client-side with no network access (CSP `connect-src 'none'`), no build step and no dependencies. Run `npm test` for the parser tests. MIT licensed. Not affiliated with Shopee, TikTok or Tokopedia.
