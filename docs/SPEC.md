# Spesifikasi 1 halaman: Wrapped Gabungan

## Masalah
Setiap akhir tahun Shopee dan TikTok Shop membuat rekap belanja sendiri-sendiri. Pembeli yang belanja di dua tempat tidak pernah melihat total gabungannya, dan angka rupiah besar sering terasa abstrak. Shopee juga tidak punya tombol ekspor riwayat pesanan untuk pembeli.

## Untuk siapa
Pembeli online di Indonesia yang belanja di lebih dari satu marketplace dan ingin tahu (atau pamer) berapa total belanjanya setahun.

## Prinsip
1. **Data tidak keluar dari perangkat.** Tidak ada server, tidak ada analitik, tidak ada permintaan jaringan setelah halaman terbuka.
2. **Bisa dipakai dalam 1 menit**, bahkan tanpa file apa pun (cukup ketik totalnya).
3. **Kartu yang enak dibagikan** ukuran 1080x1920 untuk Story Instagram dan TikTok.

## 3 fitur inti (MVP)
1. **Masukkan data dari 4 jalur**
   - Ketik total cepat per platform (Shopee: menu Saya > Shopee Member menampilkan total belanja).
   - Tempel teks dari halaman Pesanan Saya Shopee; aplikasi membaca baris "Total Pesanan: Rp...".
   - Unggah arsip "Download your data" TikTok (JSON atau TXT); aplikasi mencari riwayat pesanan di dalamnya.
   - Unggah CSV sendiri (platform, tanggal, toko, produk, total).
2. **Rekap otomatis**: total gabungan, total per platform, jumlah pesanan, rata-rata per pesanan, toko paling sering, belanja termahal, bulan paling boros (kalau ada tanggal), dan **setara berapa jam / hari kerja UMR**. Upah per jam = UMR bulanan / 173 (aturan lembur Kepmenakertrans 102/2004). UMR bawaan DKI Jakarta 2026 Rp5.729.876 dan bisa diubah.
3. **Kartu share**: gambar PNG 1080x1920 yang bisa diunduh atau dibagikan langsung lewat menu share HP, dengan label "tipe pembeli" yang lucu.

## Di luar MVP
OCR tangkapan layar, marketplace lain (Lazada, Tokopedia lama, Blibli), tema kartu, bahasa Inggris.

## Ukuran sukses
Demo online berjalan dengan data contoh, parser lulus tes, kartu terunduh di Android dan iPhone.
