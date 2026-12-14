// Daftar isyarat dan langkah pembentukan tangan.
// Isi langkah masih contoh; validasi oleh penutur atau guru SLB sebelum rilis.

export const HURUF = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
export const BERGERAK = new Set(["J", "Z"]);
export const ANGKA = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];

// Angka 1-10 (semua isyarat statis, bisa dinilai kamera)
export const STATIS = {
  alfabet: HURUF.filter(h => !BERGERAK.has(h)),
  angka: ANGKA
};
export const jenis = h => (ANGKA.includes(h) ? "angka" : "alfabet");
export const namaIsyarat = h => (jenis(h) === "angka" ? "Angka " : "Huruf ") + h;

export const LANGKAH = {
  A: [
    "Kepalkan tangan.",
    "Letakkan jempol di samping telunjuk.",
    "Telapak menghadap ke depan.",
  ],
  B: [
    "Tegakkan keempat jari rapat ke atas.",
    "Lipat jempol ke arah telapak.",
    "Jaga telapak tetap menghadap ke depan.",
  ],
  C: [
    "Bentuk tangan melengkung seperti huruf C.",
    "Jari dan jempol membentuk setengah lingkaran.",
    "Telapak menghadap samping.",
  ],
};

export const LANGKAH_UMUM = [
  "Perhatikan video peraga dari dua sudut.",
  "Tirukan perlahan, lalu naikkan kecepatan.",
  "Coba di Mode Praktik untuk mendapat umpan balik.",
];
