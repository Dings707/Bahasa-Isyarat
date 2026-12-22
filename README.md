# Isyarat — Belajar Bahasa Isyarat (SIBI)

Aplikasi web statis untuk belajar Bahasa Isyarat Indonesia (SIBI). Semua pemrosesan kamera berjalan di browser menggunakan MediaPipe, gambar tidak dikirim ke server.

> **Catatan:** Proyek ini dibuat untuk keperluan **tugas kuliah (pembelajaran non-komersial)**.

## Fitur Utama

- **Belajar**: Katalog isyarat dengan video peraga dan audio pelafalan untuk:
  - **Alfabet** (`A`–`Z`)
  - **Angka** (`1`–`10`)
  - **Sapaan** (*"Hai lagi sibuk apa"*, *"Terima kasih"*)
- **Praktik**: Latihan menirukan isyarat secara langsung dengan umpan balik kamera.
- **Tantangan**: Soal berwaktu untuk menguji pengenalan isyarat.
- **Atur**: Cermin kamera, **Mode gelap**, efek suara, kecepatan video, hapus progres belajar, dan reset pengaturan.

## Cara Menjalankan

1. Buka folder proyek di VS Code (`File → Open Folder`).
2. Pasang ekstensi **Live Server**, lalu klik kanan `index.html` → **Open with Live Server**.
3. Alternatif tanpa ekstensi: jalankan `python -m http.server 8000` di terminal, lalu buka `http://localhost:8000`.
4. Klik **Aktifkan kamera** dan izinkan akses kamera di browser.

> Jangan membuka `index.html` dengan *double-click* (`file://`), karena data JSON gestur dan modul JavaScript tidak akan terbaca.

## Struktur Proyek

- `index.html`: Kerangka seluruh layar aplikasi
- `css/style.css`: Tampilan antarmuka (termasuk mode gelap dan frasa panjang)
- `js/app.js`: Navigasi, belajar, praktik, tantangan, dan pengaturan
- `js/kamera.js`: Kamera, MediaPipe Hands, normalisasi landmark, dan klasifikasi
- `js/katalog.js`: Daftar alfabet, angka, sapaan, urutan video, dan langkah pembentukan tangan
- `data/gestur-sibi.json`: Data gestur alfabet (`A`–`Z`)
- `data/angka-sibi.json`: Data gestur angka (`1`–`10`)
- `data/sapaan-sibi.json`: Data gestur sapaan
- `assets/video/`: Video peraga (`<Nama>_depan.mp4`)
- `assets/audio/`: Audio pelafalan (`<Nama>.mp3`)

## Sumber & Catatan

- **Sumber video peraga angka & sapaan**: [Kemendikdasmen — SIBI PKPLK](https://pkplk.kemendikdasmen.go.id/sibi/)
- MediaPipe dan model tangan dimuat dari internet pada kunjungan pertama.
- Huruf bergerak (`J` dan `Z`) dipelajari lewat video, tidak dinilai kamera.
- Ambang kecocokan kamera dapat disesuaikan pada konstanta `AMBANG` di `js/kamera.js`.
