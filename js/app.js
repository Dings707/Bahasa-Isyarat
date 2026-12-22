import { HURUF, BERGERAK, ANGKA, SAPAAN, VIDEO_URUTAN, LANGKAH, LANGKAH_UMUM } from "./katalog.js";
import { Pengenal, SesiKamera } from "./kamera.js";

// ===================== Util & pengaturan =====================
const $ = id => document.getElementById(id);
const KUNCI = "isyarat-pengaturan";
const DEFAULT = { mirror: true, gelap: false, suara: true, kecepatan: 1 };

function bacaPengaturan() {
  try { return { ...DEFAULT, ...(JSON.parse(localStorage.getItem(KUNCI)) || {}) }; }
  catch { return { ...DEFAULT }; }
}
const pengaturan = bacaPengaturan();
const simpanPengaturan = () => localStorage.setItem(KUNCI, JSON.stringify(pengaturan));
const terapkanGelap = () => document.body.classList.toggle("gelap", !!pengaturan.gelap);
terapkanGelap();

const st = {
  pengenal: new Pengenal({}),
  siap: false,
  target: "A",
  kategori: "alfabet",
  sesi: null,
  tantangan: null,
  tTimer: null,
  toastTimer: null
};

let audioCtx = null;
function bunyi() {
  if (!pengaturan.suara) return;
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    const t = audioCtx.currentTime;
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o.connect(g).connect(audioCtx.destination);
    o.start(t); o.stop(t + 0.3);
  } catch { /* suara opsional */ }
}

function toast(pesan, ms = 3200) {
  const el = $("toast");
  el.textContent = pesan;
  el.hidden = false;
  clearTimeout(st.toastTimer);
  st.toastTimer = setTimeout(() => (el.hidden = true), ms);
}

// ===================== Data gestur =====================
async function muatData() {
  try {
    const [resHuruf, resAngka, resSapaan] = await Promise.all([
      fetch("data/gestur-sibi.json", { cache: "no-store" }),
      fetch("data/angka-sibi.json", { cache: "no-store" }),
      fetch("data/sapaan-sibi.json", { cache: "no-store" }),
    ]);
    if (!resHuruf.ok) throw new Error("HTTP " + resHuruf.status);
    if (!resAngka.ok) throw new Error("HTTP " + resAngka.status);
    if (!resSapaan.ok) throw new Error("HTTP " + resSapaan.status);
    const [huruf, angka, sapaan] = await Promise.all([resHuruf.json(), resAngka.json(), resSapaan.json()]);
    st.pengenal = new Pengenal({ ...(huruf.data || {}), ...(angka.data || {}), ...(sapaan.data || {}) });
    st.siap = true;
  } catch {
    st.siap = false;
    toast("Data gestur tidak terbaca. Jalankan lewat Live Server, bukan double-click.", 6000);
  }
  renderMenu();
}

// ===================== Router =====================
const LAYAR = ["splash", "menu", "belajar", "detail", "praktik-pilih", "praktik", "tantangan", "soal", "hasil", "atur"];
const NAV = { menu: "menu", belajar: "belajar", detail: "belajar", "praktik-pilih": "praktik", praktik: "praktik", tantangan: "tantangan", soal: "tantangan", hasil: "tantangan", atur: "atur" };
const SEMBUNYI_NAV = ["splash", "detail", "soal"];

function namaAktif() {
  const h = location.hash.slice(1);
  return LAYAR.includes(h) ? h : "splash";
}
function go(nama) {
  if (location.hash.slice(1) === nama) tampil();
  else location.hash = nama;
}

function tampil() {
  const n = namaAktif();
  if (st.sesi && !["praktik", "soal"].includes(n)) hentikanKamera();
  if (n !== "soal") clearInterval(st.tTimer);

  document.querySelectorAll("[data-screen]").forEach(s => (s.hidden = s.dataset.screen !== n));
  const aktif = NAV[n];
  document.querySelectorAll("[data-nav]").forEach(b => b.setAttribute("aria-current", b.dataset.nav === aktif ? "page" : "false"));
  $("bottomnav").hidden = SEMBUNYI_NAV.includes(n);
  $("topbar").hidden = n === "splash";
  window.scrollTo({ top: 0 });

  if (n === "menu") renderMenu();
  if (n === "detail") isiDetail();
  if (n === "belajar") renderKatalog();
  if (n === "praktik-pilih") renderPilih();
  if (n === "praktik") renderPraktik();
  if (n === "tantangan") renderTantanganMulai();
  if (n === "atur") renderAtur();
}

document.addEventListener("click", e => {
  const t = e.target.closest("[data-go]");
  if (t) { e.preventDefault(); go(t.dataset.go); }
});

// ===================== Menu =====================
function renderMenu() {
  $("m-lanjut-huruf").textContent = st.target;
  $("m-lanjut-huruf").classList.toggle("frasa", st.target.length > 3);
  $("m-lanjut-judul").textContent = "Huruf " + st.target;
  const ada = st.pengenal.adaHuruf(st.target);
  const jumlah = HURUF.filter(h => !BERGERAK.has(h) && st.pengenal.adaHuruf(h)).length;
  $("m-siap").textContent = !st.siap
    ? "Data gestur belum terbaca"
    : `${jumlah} huruf siap dinilai kamera${ada ? "" : " · huruf ini belum punya data"}`;
}
$("m-lanjut-btn").addEventListener("click", () => bukaDetail(st.target));

// ===================== Belajar =====================
function daftarKategori() {
  if (st.kategori === "alfabet") return HURUF;
  if (st.kategori === "angka") return ANGKA;
  if (st.kategori === "sapaan") return SAPAAN;
  return [];
}

function renderKatalog() {
  document.querySelectorAll("[data-kat]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.kat === st.kategori)));
  const kisi = $("kisi");
  const daftar = daftarKategori();
  if (!daftar.length) {
    kisi.innerHTML = `<div class="kartu" style="grid-column:1/-1;text-align:center"><h3>Segera hadir</h3><p class="muted">Isyarat sapaan akan ditambahkan setelah videonya direkam.</p></div>`;
    return;
  }
  kisi.innerHTML = daftar.map(h => {
    const gerak = BERGERAK.has(h);
    const siap = st.pengenal.adaHuruf(h);
    const frasa = h.length > 3;
    return `<button class="kartu-huruf ${gerak ? "gerak" : ""} ${frasa ? "frasa" : ""}" data-huruf="${h}" aria-label="Huruf ${h}${gerak ? ", bergerak" : ""}">
      <span class="glyph">${h}</span>
      <span class="meta">${gerak ? "Bergerak" : siap ? "Siap dinilai" : "Peraga"}</span>
    </button>`;
  }).join("");
}
document.querySelectorAll("[data-kat]").forEach(b => b.addEventListener("click", () => { st.kategori = b.dataset.kat; renderKatalog(); }));
$("kisi").addEventListener("click", e => {
  const b = e.target.closest("[data-huruf]");
  if (b) bukaDetail(b.dataset.huruf);
});

// ===================== Detail =====================
function bukaDetail(h) {
  st.target = h;
  isiDetail();
  go("detail");
}

// Mengisi layar detail dari st.target (juga dipanggil saat layar dibuka lewat alamat)
function isiDetail() {
  const h = st.target;
  const gerak = BERGERAK.has(h);
  $("d-judul").textContent = "Huruf " + h;
  $("d-glyph").textContent = h;
  $("d-glyph").classList.toggle("frasa", h.length > 3);
  $("d-glyph-kosong").textContent = h;
  $("d-nama").textContent = "Isyarat " + h;
  $("d-sub").textContent = gerak ? "Isyarat bergerak · dipelajari lewat video" : "Isyarat statis · bisa dinilai kamera";
  $("d-langkah").innerHTML = (LANGKAH[h] || LANGKAH_UMUM).map(l => `<li>${l}</li>`).join("");
  $("btn-coba").hidden = gerak;
  $("note-gerak").hidden = !gerak;
  setVideo();
  setKecepatan(pengaturan.kecepatan);
}

// Video peraga tampak depan: assets/video/HURUF_depan.mp4
function setVideo() {
  const v = $("d-video");
  const kosong = $("d-video-kosong");
  v.hidden = false;
  kosong.hidden = true;
  const urutan = VIDEO_URUTAN[st.target];
  let idx = 0;
  v.onerror = () => { v.hidden = true; kosong.hidden = false; };
  v.onended = urutan ? () => {
    idx = (idx + 1) % urutan.length;
    v.src = `assets/video/${urutan[idx]}_depan.mp4`;
    v.load();
    v.play().catch(() => {});
  } : null;
  v.src = `assets/video/${urutan ? urutan[0] : st.target}_depan.mp4`;
  v.load();
}
function setKecepatan(k) {
  pengaturan.kecepatan = k;
  simpanPengaturan();
  $("d-video").playbackRate = k;
  document.querySelectorAll("[data-speed]").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.speed === k)));
}
document.querySelectorAll("[data-speed]").forEach(b => b.addEventListener("click", () => setKecepatan(+b.dataset.speed)));
$("d-video").addEventListener("loadedmetadata", () => { $("d-video").playbackRate = pengaturan.kecepatan; });
$("d-audio").addEventListener("click", () => {
  const a = new Audio(`assets/audio/${st.target}.mp3`);
  a.playbackRate = 1;
  a.play().catch(() => toast("Audio pelafalan belum tersedia untuk huruf ini."));
});

// ===================== Praktik: pilih =====================
function renderPilih() {
  $("kisi-pilih").innerHTML = HURUF.filter(h => !BERGERAK.has(h)).map(h => `
    <button class="kartu-huruf" data-pilih="${h}" aria-label="Latih huruf ${h}">
      <span class="glyph">${h}</span>
      <span class="titik ${st.pengenal.adaHuruf(h) ? "ada" : ""}" aria-hidden="true"></span>
    </button>`).join("");
}
$("kisi-pilih").addEventListener("click", e => {
  const b = e.target.closest("[data-pilih]");
  if (!b) return;
  st.target = b.dataset.pilih;
  go("praktik");
});

// ===================== Kamera: overlay & aksi =====================
const STATE_OVERLAY = {
  belum: { judul: "Aktifkan kamera", teks: "Izinkan akses kamera agar tangan Anda bisa dinilai. Gambar tidak dikirim ke mana pun.", tombol: "Aktifkan kamera" },
  memuat: { judul: "Menyiapkan kamera", teks: "Memuat model tangan. Pertama kali bisa butuh beberapa detik.", tombol: null },
  ditolak: { judul: "Kamera ditolak", teks: "Klik ikon gembok di alamat browser, ubah izin Kamera menjadi Izinkan, lalu coba lagi.", tombol: "Coba lagi" },
  gagal: { judul: "Model tangan belum bisa dimuat", teks: "Periksa koneksi internet. Model cukup dimuat sekali, lalu bisa dipakai lagi.", tombol: "Coba lagi" },
  tidakAda: { judul: "Kamera tidak ditemukan", teks: "Sambungkan kamera, lalu coba lagi.", tombol: "Coba lagi" }
};

function overlay(p, state) {
  const el = $(p + "-overlay");
  if (!state) { el.hidden = true; return; }
  const s = STATE_OVERLAY[state];
  el.hidden = false;
  $(p + "-ov-judul").textContent = s.judul;
  $(p + "-ov-teks").textContent = s.teks;
  const btn = $(p + "-ov-btn");
  btn.hidden = !s.tombol;
  btn.textContent = s.tombol || "";
}

function kodeGagal(e) {
  if (e?.name === "ModelGagal") return "gagal";
  if (e?.name === "NotAllowedError" || e?.name === "SecurityError") return "ditolak";
  if (e?.name === "NotFoundError" || e?.name === "OverconstrainedError") return "tidakAda";
  return "gagal";
}

function statusEl(p) { return $(p === "p" ? "p-status" : "s-status"); }
function setStatus(p, teks, kelas = "") {
  const el = statusEl(p);
  el.textContent = teks;
  el.className = "status " + kelas;
}

async function aktifkanKamera(p, onBenar) {
  hentikanKamera();
  overlay(p, "memuat");
  const video = $(p + "-video"), canvas = $(p + "-kanvas"), kamera = $(p + "-kamera");
  kamera.classList.toggle("cermin", pengaturan.mirror);
  const sesi = new SesiKamera({
    video, canvas,
    pengenal: st.pengenal,
    mirror: pengaturan.mirror,
    onFrame: s => frameMasuk(p, s),
    onBenar: () => onBenar?.()
  });
  st.sesi = sesi;
  st.sesiP = p;
  sesi.setTarget(st.target);
  try {
    await sesi.mulai();
    overlay(p, null);
    $(p + "-pill-kamera") && ($(p + "-pill-kamera").textContent = "Kamera aktif");
  } catch (e) {
    console.warn(e);
    hentikanKamera();
    overlay(p, kodeGagal(e));
    if (p === "p") $("p-pill-kamera").textContent = "Kamera belum aktif";
  }
}

function hentikanKamera() {
  if (st.sesi) st.sesi.berhenti();
  st.sesi = null;
  st.sesiP = null;
}

function frameMasuk(p, s) {
  if (p === "p") {
    $("p-pill-kemiripan").textContent = s.kemiripan + "%";
    $("p-pct").textContent = s.kemiripan + "%";
    $("p-bilah").style.width = Math.round(s.progres * 100) + "%";
  }

  if (!s.adaData) {
    setStatus(p, "Belum ada data gestur untuk huruf ini. Rekam dulu lewat aplikasi perekaman.", "err");
    return;
  }
  if (!s.lm) {
    setStatus(p, "Tangan belum terlihat. Arahkan telapak ke kamera dan pastikan cahaya cukup.");
    return;
  }
  if (s.benar) {
    setStatus(p, `Benar! ${st.target} diterima.`, "ok");
    return;
  }
  if (s.progres > 0) {
    setStatus(p, `Tahan pose... ${Math.round(s.progres * 100)}%`, "ok");
    return;
  }
  if (s.huruf && s.huruf !== st.target) {
    setStatus(p, `Terdeteksi ${s.huruf}, belum ${st.target}. Atur posisi jari.`);
    return;
  }
  setStatus(p, "Mendekati. Atur posisi jari.");
}

// ===================== Praktik =====================
function tampilTarget() {
  $("p-target").textContent = st.target;
  $("p-nama").textContent = "Alfabet · Huruf " + st.target;
}

function renderPraktik() {
  hentikanKamera();
  tampilTarget();
  $("p-cermin").textContent = "Cermin: " + (pengaturan.mirror ? "aktif" : "mati");
  $("p-kamera").classList.toggle("cermin", pengaturan.mirror);
  $("p-pill-kamera").textContent = "Kamera belum aktif";
  $("p-pill-kemiripan").textContent = "0%";
  $("p-pct").textContent = "0%";
  $("p-bilah").style.width = "0%";
  $("p-berikut").disabled = false;
  overlay("p", "belum");
  setStatus("p", "Aktifkan kamera untuk mulai.");
}

$("p-ov-btn").addEventListener("click", () => aktifkanKamera("p", () => {
  bunyi();
  setStatus("p", `Benar! ${st.target} diterima.`, "ok");
}));

$("p-cermin").addEventListener("click", () => {
  pengaturan.mirror = !pengaturan.mirror;
  simpanPengaturan();
  $("p-cermin").textContent = "Cermin: " + (pengaturan.mirror ? "aktif" : "mati");
  $("p-kamera").classList.toggle("cermin", pengaturan.mirror);
  if (st.sesi) st.sesi.setMirror(pengaturan.mirror);
});

$("p-lihat").addEventListener("click", () => go("detail"));
$("p-berikut").addEventListener("click", () => {
  const daftar = HURUF.filter(h => !BERGERAK.has(h));
  const i = daftar.indexOf(st.target);
  st.target = daftar[(i + 1) % daftar.length];
  tampilTarget();
  $("p-pct").textContent = "0%";
  $("p-pill-kemiripan").textContent = "0%";
  $("p-bilah").style.width = "0%";
  if (st.sesi && st.sesiP === "p") {
    st.sesi.setTarget(st.target);
    setStatus("p", "Isyarat berikutnya. Tirukan pelan-pelan.");
  } else {
    setStatus("p", "Aktifkan kamera untuk mulai.");
  }
});

// ===================== Tantangan =====================
let jumlahSoal = 5;
function renderTantanganMulai() {
  const siap = HURUF.filter(h => !BERGERAK.has(h) && st.pengenal.adaHuruf(h));
  $("t-peringatan").hidden = siap.length > 0;
  $("t-mulai").disabled = siap.length === 0;
}
document.querySelectorAll("[data-jumlah]").forEach(b => b.addEventListener("click", () => {
  jumlahSoal = +b.dataset.jumlah;
  document.querySelectorAll("[data-jumlah]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
}));

function mulaiTantangan() {
  const pool = HURUF.filter(h => !BERGERAK.has(h) && st.pengenal.adaHuruf(h));
  if (!pool.length) return;
  // acak, lalu ulangi jika jumlah soal melebihi pool
  const acak = [...pool].sort(() => Math.random() - 0.5);
  const soal = Array.from({ length: jumlahSoal }, (_, i) => acak[i % acak.length]);
  st.tantangan = { soal, i: 0, benar: 0, salah: [], kunci: false };
  go("soal");
  setTimeout(mulaiSoal, 0);
}
$("t-mulai").addEventListener("click", mulaiTantangan);
$("h-ulangi").addEventListener("click", mulaiTantangan);

async function mulaiSoal() {
  const t = st.tantangan;
  if (!t) return;
  t.kunci = false;
  st.target = t.soal[t.i];
  $("s-nomor").textContent = `Soal ${t.i + 1} dari ${t.soal.length}`;
  $("s-huruf").textContent = st.target;
  $("s-bilah").style.width = Math.round((t.i / t.soal.length) * 100) + "%";
  setStatus("s", "Tahan pose sampai bilah penuh.");

  if (!st.sesi || st.sesiP !== "s") {
    await aktifkanKamera("s", () => selesaiSoal(true));
  } else {
    st.sesi.setTarget(st.target);
  }
  mulaiTimer();
}

function mulaiTimer() {
  clearInterval(st.tTimer);
  let sisa = 10;
  const cincin = $("s-cincin"), isi = $("s-isi"), angka = $("s-sisa");
  const update = () => {
    angka.textContent = sisa;
    isi.style.strokeDashoffset = 276.46 * (1 - sisa / 10);
    cincin.classList.toggle("hampir", sisa <= 3);
  };
  update();
  st.tTimer = setInterval(() => {
    sisa--;
    update();
    if (sisa <= 0) { clearInterval(st.tTimer); selesaiSoal(false); }
  }, 1000);
}

function selesaiSoal(benar) {
  const t = st.tantangan;
  if (!t || t.kunci) return;
  t.kunci = true;
  clearInterval(st.tTimer);
  if (benar) {
    t.benar++;
    bunyi();
    setStatus("s", `Benar! ${st.target} diterima.`, "ok");
  } else {
    t.salah.push(st.target);
    setStatus("s", `Waktu habis. Coba lagi lain kali untuk ${st.target}.`, "err");
  }
  $("s-bilah").style.width = Math.round(((t.i + 1) / t.soal.length) * 100) + "%";
  setTimeout(() => {
    if (!st.tantangan || st.tantangan !== t) return;
    t.i++;
    if (t.i >= t.soal.length) tampilHasil();
    else mulaiSoal();
  }, benar ? 800 : 1200);
}

$("s-lewati").addEventListener("click", () => selesaiSoal(false));
$("s-ov-btn").addEventListener("click", () => aktifkanKamera("s", () => selesaiSoal(true)).then(() => { if (st.tantangan) mulaiTimer(); }));

function tampilHasil() {
  hentikanKamera();
  clearInterval(st.tTimer);
  const t = st.tantangan;
  const akurasi = Math.round((t.benar / t.soal.length) * 100);
  $("h-skor").textContent = `${t.benar}/${t.soal.length}`;
  $("h-akurasi").textContent = `Akurasi ${akurasi}%`;
  const salah = [...new Set(t.salah)];
  $("h-salah").innerHTML = salah.map(h => `<button data-h="${h}" aria-label="Pelajari huruf ${h}">${h}</button>`).join("");
  $("h-kosong").textContent = salah.length
    ? "Tidak apa-apa. Ulangi pelan-pelan, lalu lihat lagi peraga untuk huruf yang salah."
    : "Sempurna! Semua isyarat tepat.";
  go("hasil");
}
$("h-salah").addEventListener("click", e => {
  const b = e.target.closest("[data-h]");
  if (b) bukaDetail(b.dataset.h);
});

// ===================== Atur =====================
function renderAtur() {
  $("a-mirror").checked = pengaturan.mirror;
  $("a-gelap").checked = !!pengaturan.gelap;
  $("a-suara").checked = pengaturan.suara;
  $("a-kecepatan").value = String(pengaturan.kecepatan);
}
$("a-mirror").addEventListener("change", e => {
  pengaturan.mirror = e.target.checked; simpanPengaturan();
  if (st.sesi) st.sesi.setMirror(pengaturan.mirror);
});
$("a-gelap").addEventListener("change", e => {
  pengaturan.gelap = e.target.checked; simpanPengaturan();
  terapkanGelap();
});
$("a-suara").addEventListener("change", e => { pengaturan.suara = e.target.checked; simpanPengaturan(); if (e.target.checked) bunyi(); });
$("a-kecepatan").addEventListener("change", e => { pengaturan.kecepatan = +e.target.value; simpanPengaturan(); });
$("a-hapus-progres").addEventListener("click", () => {
  if (!confirm("Hapus semua progres belajar yang tersimpan?")) return;
  localStorage.removeItem("isyarat-progres");
  toast("Progres belajar dihapus.");
});
$("a-reset").addEventListener("click", () => {
  if (!confirm("Kembalikan semua pengaturan ke awal?")) return;
  Object.assign(pengaturan, DEFAULT);
  simpanPengaturan();
  terapkanGelap();
  renderAtur();
  toast("Pengaturan dikembalikan.");
});
$("a-keluar").addEventListener("click", () => {
  if (!confirm("Keluar dari sesi belajar?")) return;
  hentikanKamera();
  go("splash");
});

// ===================== Splash & mulai =====================
// Jika belum ada hash, buka layar pembuka.
window.addEventListener("hashchange", tampil);
if (!location.hash) history.replaceState(null, "", "#splash");

tampil();
muatData().then(() => tampil());
