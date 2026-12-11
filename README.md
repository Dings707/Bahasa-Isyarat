# Isyarat — Belajar Bahasa Isyarat (SIBI)

Aplikasi web statis. Semua pemrosesan kamera berjalan di browser, gambar tidak dikirim ke server.

## Cara menjalankan di VS Code

1. Buka folder `isyarat-app` di VS Code (File → Open Folder).
2. Pasang ekstensi **Live Server** (ikon Extensions → cari "Live Server" → Install).
3. Klik kanan `index.html` → **Open with Live Server**.
4. Browser terbuka di `http://127.0.0.1:5500`.
5. Klik **Aktifkan kamera** dan izinkan akses kamera.

Alternatif tanpa ekstensi: buka terminal di folder ini, jalankan `python -m http.server 8000`, lalu buka `http://localhost:8000` di Chrome.

Jangan membuka `index.html` dengan double-click, karena data gestur dan modul JavaScript tidak akan terbaca.

## Struktur

- `index.html`: kerangka semua layar
- `css/style.css`: tampilan
- `js/app.js`: navigasi, belajar, praktik, tantangan, pengaturan
- `js/kamera.js`: kamera, MediaPipe, normalisasi, klasifikasi (sama dengan prototipe SIBI)
- `js/katalog.js`: daftar huruf dan langkah pembentukan tangan
- `data/gestur-sibi.json`: data gestur hasil rekaman dari prototipe SIBI

## Video dan audio peraga

Letakkan berkas berikut:
- `assets/video/A_depan.mp4`, `assets/video/B_depan.mp4`, dan seterusnya untuk setiap huruf
- `assets/audio/A.mp3` untuk pelafalan

Jika berkas belum ada, aplikasi menampilkan placeholder dan tidak error.

## Catatan

- MediaPipe dan model tangan dimuat dari internet pada kunjungan pertama.
- Huruf J dan Z dipelajari lewat video (isyarat bergerak), tidak dinilai kamera.
- Isi langkah pembentukan tangan masih contoh dan perlu divalidasi penutur atau guru SLB.
- Ambang kecocokan ada di `js/kamera.js` (konstanta `AMBANG`). Ubah jika terlalu mudah atau terlalu sulit diterima.
