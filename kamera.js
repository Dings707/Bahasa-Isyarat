// Kamera, deteksi tangan (MediaPipe), normalisasi, dan klasifikasi.
// Normalisasi dan klasifikasi SAMA dengan prototipe SIBI, supaya data gestur yang sudah direkam bisa dipakai.

const MEDIAPIPE_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";
const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

export const K = 5;          // jumlah tetangga terdekat
export const AMBANG = 1.2;   // jarak maksimum agar diterima
export const YAKIN_MIN = 0.6; // keyakinan minimum
const TAHAN_MS = 500;        // pose harus bertahan selama ini
const RIWAYAT = 5;           // jumlah frame untuk penghalusan
const MIN_SETUJU = 3;        // minimal frame yang sepakat

// Garis penghubung 21 titik tangan
export const SAMBUNG = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]
];

// 21 titik -> 42 angka. Relatif pergelangan, dibagi rata-rata jarak pergelangan ke 4 pangkal jari.
export function fitur(lm, W, H, flip = false) {
  const w = lm[0];
  const v = lm.map(p => [(p.x - w.x) * W * (flip ? -1 : 1), (p.y - w.y) * H]);
  const s = ([5, 9, 13, 17].reduce((a, i) => a + Math.hypot(v[i][0], v[i][1]), 0) / 4) || 1;
  const out = [];
  for (const p of v) out.push(+(p[0] / s).toFixed(4), +(p[1] / s).toFixed(4));
  return out;
}

function jarak(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; s += d * d; }
  return Math.sqrt(s);
}

// Berisi semua contoh gestur dari JSON, lalu mengklasifikasikan fitur baru.
export class Pengenal {
  constructor(data = {}) {
    this.contoh = [];
    this.huruf = new Set();
    for (const h of Object.keys(data)) {
      (data[h] || []).forEach((sesi, sid) => (sesi || []).forEach(f => {
        if (Array.isArray(f) && f.length === 42) {
          this.contoh.push({ h, sid, f });
          this.huruf.add(h);
        }
      }));
    }
  }

  adaHuruf(h) { return this.huruf.has(h); }

  klasifikasi(f) {
    if (!this.contoh.length) return null;
    const top = [];
    for (const c of this.contoh) {
      const d = jarak(f, c.f);
      if (top.length < K || d < top[top.length - 1][0]) {
        top.push([d, c.h]);
        top.sort((x, y) => x[0] - y[0]);
        if (top.length > K) top.pop();
      }
    }
    const suara = {};
    let total = 0;
    for (const [d, h] of top) {
      const w = 1 / (d + 0.05);
      suara[h] = (suara[h] || 0) + w;
      total += w;
    }
    let best = null;
    for (const h in suara) if (best === null || suara[h] > suara[best]) best = h;
    return { huruf: best, jarak: top[0][0], yakin: suara[best] / total };
  }
}

let detektor = null;
export async function muatDetektor() {
  if (detektor) return detektor;
  try {
    // Dimuat saat dibutuhkan saja, agar menu Belajar tetap jalan tanpa internet
    const { FilesetResolver, HandLandmarker } = await import(MEDIAPIPE_URL);
    const vision = await FilesetResolver.forVisionTasks(WASM_URL);
    const opsi = { runningMode: "VIDEO", numHands: 1 };
    try {
      detektor = await HandLandmarker.createFromOptions(vision, { ...opsi, baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" } });
    } catch {
      detektor = await HandLandmarker.createFromOptions(vision, { ...opsi, baseOptions: { modelAssetPath: MODEL_URL, delegate: "CPU" } });
    }
    return detektor;
  } catch (e) {
    const err = new Error("Model tangan gagal dimuat");
    err.name = "ModelGagal";
    throw err;
  }
}

function pilih(a, b) {
  if (!a) return b;
  if (!b) return a;
  return a.jarak <= b.jarak ? a : b;
}

function mayoritas(riwayat) {
  const hitung = {};
  for (const h of riwayat) if (h) hitung[h] = (hitung[h] || 0) + 1;
  let best = null;
  for (const h in hitung) if (!best || hitung[h] > hitung[best]) best = h;
  return best && hitung[best] >= MIN_SETUJU ? best : null;
}

// Satu sesi kamera yang memakai video dan kanvas milik satu layar.
export class SesiKamera {
  constructor({ video, canvas, pengenal, mirror = true, onFrame, onBenar }) {
    Object.assign(this, { video, canvas, pengenal, mirror, onFrame, onBenar });
    this.ctx = canvas.getContext("2d");
    this.target = null;
    this.stream = null;
    this.aktif = false;
    this.riwayat = [];
    this.tahanSejak = 0;
    this.sudahBenar = false;
  }

  setTarget(h) {
    this.target = h;
    this.tahanSejak = 0;
    this.sudahBenar = false;
    this.riwayat = [];
  }

  setMirror(v) { this.mirror = v; }

  // Ganti set data (alfabet / angka) tanpa mematikan kamera
  setPengenal(p) { this.pengenal = p; }

  async mulai() {
    this.detektor = await muatDetektor();
    this.stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480, facingMode: "user" },
      audio: false
    });
    this.video.srcObject = this.stream;
    await this.video.play();
    this.aktif = true;
    this.loop();
  }

  berhenti() {
    this.aktif = false;
    this.stream?.getTracks().forEach(t => t.stop());
    this.stream = null;
    this.video.srcObject = null;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  loop = () => {
    if (!this.aktif) return;
    if (this.video.readyState >= 2 && this.video.videoWidth) this.proses();
    requestAnimationFrame(this.loop);
  };

  proses() {
    const W = this.video.videoWidth, H = this.video.videoHeight;
    if (this.canvas.width !== W) { this.canvas.width = W; this.canvas.height = H; }

    const hasil = this.detektor.detectForVideo(this.video, performance.now());
    const lm = hasil.landmarks?.[0] || null;

    let huruf = null, yakin = 0, valid = false;
    if (lm) {
      const a = this.pengenal.klasifikasi(fitur(lm, W, H, false));
      const b = this.mirror ? this.pengenal.klasifikasi(fitur(lm, W, H, true)) : null;
      const r = pilih(a, b);
      if (r) {
        huruf = r.huruf;
        yakin = r.yakin;
        valid = r.jarak <= AMBANG && r.yakin >= YAKIN_MIN;
      }
    }

    this.riwayat.push(valid ? huruf : null);
    if (this.riwayat.length > RIWAYAT) this.riwayat.shift();
    const stabil = mayoritas(this.riwayat);

    const sekarang = performance.now();
    let progres = 0, benar = false;
    if (stabil && stabil === this.target) {
      if (!this.tahanSejak) this.tahanSejak = sekarang;
      progres = Math.min(1, (sekarang - this.tahanSejak) / TAHAN_MS);
      if (progres >= 1 && !this.sudahBenar) { this.sudahBenar = true; benar = true; }
    } else {
      this.tahanSejak = 0;
      this.sudahBenar = false;
    }

    this.gambar(lm, W, H, progres >= 1);
    this.onFrame?.({
      lm,
      huruf: valid ? huruf : null,
      kemiripan: valid ? Math.round(yakin * 100) : 0,
      progres,
      benar,
      adaData: this.pengenal.adaHuruf(this.target)
    });
    if (benar) this.onBenar?.();
  }

  gambar(lm, W, H, ok) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (!lm) return;
    const tebal = Math.max(3, W / 160);
    ctx.lineWidth = tebal;
    ctx.lineCap = "round";
    ctx.strokeStyle = ok ? "#3DDC84" : "#FFFFFF";
    for (const [a, b] of SAMBUNG) {
      ctx.beginPath();
      ctx.moveTo(lm[a].x * W, lm[a].y * H);
      ctx.lineTo(lm[b].x * W, lm[b].y * H);
      ctx.stroke();
    }
    const ujung = [4, 8, 12, 16, 20];
    lm.forEach((p, i) => {
      ctx.fillStyle = ujung.includes(i) ? "#E8A317" : "#FFFFFF";
      ctx.beginPath();
      ctx.arc(p.x * W, p.y * H, Math.max(4, W / 120), 0, Math.PI * 2);
      ctx.fill();
    });
  }
}
