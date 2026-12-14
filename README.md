# Isyarat — Belajar Bahasa Isyarat (SIBI)

Aplikasi web statis. Semua pemrosesan kamera berjalan di browser, gambar tidak dikirim ke server.
Mencakup **Alfabet (A–Z)** dan **Angka 1–10**.

## Cara menjalankan (paling mudah)

1. Ekstrak zip ini.
2. **Windows:** klik dua kali `jalankan.bat`. **Mac/Linux:** jalankan `./jalankan.sh`.
   (Butuh Python 3. Browser terbuka otomatis di `http://localhost:8000`.)
3. Klik **Praktik** → pilih tab **Alfabet** atau **Angka 1-10** → **Aktifkan kamera**.

Alternatif: buka folder di VS Code, pasang ekstensi **Live Server**, klik kanan `index.html` → Open with Live Server.

Jangan membuka `index.html` dengan double-click: data gestur dan modul JavaScript tidak akan terbaca.
Jika tampilan terasa lama setelah mengganti berkas, tekan **Ctrl+F5**.

## Struktur

- `index.html`: kerangka semua layar
- `css/style.css`: tampilan
- `js/app.js`: navigasi, belajar, praktik, tantangan, pengaturan
- `js/kamera.js`: kamera, MediaPipe, normalisasi, klasifikasi
- `js/katalog.js`: daftar huruf, angka, dan langkah pembentukan tangan
- `data/gestur-sibi.json`: data gestur alfabet
- `data/angka-sibi.json`: data gestur angka 1–10
- `server.py`: server lokal tanpa cache

Alfabet dan angka memakai pengenal terpisah agar isyarat yang mirip (mis. 2 dan V) tidak tertukar.

## Video dan audio peraga

- `assets/video/A_depan.mp4`, `assets/video/1_depan.mp4`, dan seterusnya
- `assets/audio/A.mp3`, `assets/audio/1.mp3`

Jika berkas belum ada, aplikasi menampilkan placeholder dan tidak error.

## Catatan

- MediaPipe dan model tangan dimuat dari internet pada kunjungan pertama kamera.
- Huruf J dan Z dipelajari lewat video (isyarat bergerak), tidak dinilai kamera.
- Langkah pembentukan tangan (`js/katalog.js`) baru contoh untuk A–C dan angka belum diisi; validasi oleh penutur atau guru SLB.
- Ambang kecocokan ada di `js/kamera.js` (`AMBANG`, `YAKIN_MIN`). Naikkan `AMBANG` jika terlalu sulit diterima.
- Menambah akurasi: rekam lebih banyak sesi dari orang dan sudut berbeda.
