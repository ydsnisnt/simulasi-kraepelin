import { state } from './state.js';
import {
  siapkanAudio,
  bunyiSalah,
  bunyiPindahKolom,
  bunyiTikPeringatan,
  getarSalah,
  getarPindah,
} from './audio.js';
import {
  ambilRiwayat,
  hapusSemuaRiwayat,
  ambilHasilTerakhir,
  ambilStreak,
  ambilPengaturan,
  simpanPengaturan,
} from './storage.js';
import {
  renderSemuaKolom,
  perbaruiPosisiHorizontal,
  perbaruiPosisiVertikal,
  tampilkanBadgeJawaban,
  efekSalahFocusBox,
  resetEfekFocusBox,
  perbaruiTampilanKonfigurasi,
  renderStatistikDashboard,
  renderRiwayat,
  renderHasilAnalisis,
} from './ui.js';
import { hitungDanTampilkanAnalisis } from './analysis.js';

// Shell & Panel Utama
const dashboardShell = document.getElementById('dashboard-shell');
const testScreen = document.getElementById('test-screen');
const panelHome = document.getElementById('panel-home');
const panelSim = document.getElementById('panel-sim');
const panelResult = document.getElementById('panel-result');
const allNavButtons = document.querySelectorAll('.nav-pill-btn');

// Overlay / Bottom Sheets
const settingsOverlay = document.getElementById('settings-overlay');
const historyOverlay = document.getElementById('history-overlay');
const guideOverlay = document.getElementById('guide-overlay');

// Form Pengaturan
const inputNama = document.getElementById('input-nama');
const inputKolom = document.getElementById('input-kolom');
const inputBaris = document.getElementById('input-baris');
const inputWaktu = document.getElementById('input-waktu');
const selectKesalahan = document.getElementById('select-kesalahan');
const selectPindah = document.getElementById('select-pindah');
const toggleHaptic = document.getElementById('toggle-haptic');

// Tombol Panel Kiri & Tengah
const presetButtons = document.querySelectorAll('.preset-btn');
const durationChips = document.querySelectorAll('.duration-chip');
const quickErrorModeBtn = document.getElementById('quick-error-mode');
const quickSwitchModeBtn = document.getElementById('quick-switch-mode');
const btnMulai = document.getElementById('btn-mulai');
const btnQuickStartHero = document.getElementById('btn-quick-start-hero');
const btnUlangiTes = document.getElementById('btn-ulangi-tes');
const btnKembaliDashboard = document.getElementById('btn-kembali-dashboard');
const btnCopyResult = document.getElementById('btn-copy-result');

// Widget Pemanasan
const warmupBox = document.getElementById('warmup-box');
const warmupTop = document.getElementById('warmup-top');
const warmupBottom = document.getElementById('warmup-bottom');
const warmupAnswer = document.getElementById('warmup-answer');
const warmupStatus = document.getElementById('warmup-status');
const warmupKeys = document.querySelectorAll('.warmup-key');

// Kontrol Area Tes
const btnKeluar = document.getElementById('btn-keluar');
const btnMute = document.getElementById('btn-mute');
const displayWaktu = document.getElementById('display-waktu');
const timerPill = document.getElementById('timer-pill');
const statusBadge = document.getElementById('status-badge');
const numpadButtons = document.querySelectorAll('.numpad-btn');

const warmup = {
  atas: 7,
  bawah: 8,
  terkunci: false,
};

// ==========================================
// 1. NAVIGASI PANEL & BOTTOM SHEETS
// ==========================================
function aktifkanPanel(namaPanel) {
  const petaPanel = {
    home: panelHome,
    sim: panelSim,
    result: panelResult,
  };

  Object.entries(petaPanel).forEach(([key, el]) => {
    el.classList.toggle('is-active-mobile', key === namaPanel);
    el.classList.remove('panel-highlight');
  });

  allNavButtons.forEach((btn) => {
    if (btn.dataset.nav) {
      btn.classList.toggle('is-active', btn.dataset.nav === namaPanel);
    }
  });

  const targetEl = petaPanel[namaPanel];
  if (targetEl && window.innerWidth >= 768) {
    targetEl.classList.add('panel-highlight');
    targetEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    setTimeout(() => targetEl.classList.remove('panel-highlight'), 900);
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function bukaSheet(overlay) {
  tutupSemuaSheet();
  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden', 'false');
}

function tutupSemuaSheet() {
  [settingsOverlay, historyOverlay, guideOverlay].forEach((overlay) => {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
  });
}

function adaSheetTerbuka() {
  return [settingsOverlay, historyOverlay, guideOverlay].some((o) => o.classList.contains('open'));
}

// ==========================================
// 2. PENGATURAN, PRESET & SINKRONISASI UI
// ==========================================
function muatPengaturanTersimpan() {
  const tersimpan = ambilPengaturan();
  if (tersimpan) {
    Object.assign(state.config, tersimpan);
  }

  inputNama.value = state.config.namaPengguna || 'Peserta Latihan';
  inputKolom.value = state.config.jumlahKolom;
  inputBaris.value = state.config.jumlahAngka;
  inputWaktu.value = state.config.durasiDetik;
  selectKesalahan.value = state.config.modeKesalahan;
  selectPindah.value = state.config.pindahOtomatis;
  toggleHaptic.checked = state.config.haptic !== false;

  sinkronKontrolCepat();
  perbaruiTampilanKonfigurasi(state.config);
}

function bacaDanSimpanPengaturan() {
  state.config.namaPengguna = (inputNama.value || '').trim() || 'Peserta Latihan';
  state.config.jumlahKolom = Math.min(50, Math.max(2, parseInt(inputKolom.value, 10) || 5));
  state.config.jumlahAngka = Math.min(60, Math.max(2, parseInt(inputBaris.value, 10) || 15));
  state.config.durasiDetik = Math.min(120, Math.max(3, parseInt(inputWaktu.value, 10) || 15));
  state.config.modeKesalahan = selectKesalahan.value;
  state.config.pindahOtomatis = selectPindah.value;
  state.config.haptic = toggleHaptic.checked;

  simpanPengaturan(state.config);
  sinkronKontrolCepat();
  perbaruiTampilanKonfigurasi(state.config);
}

function sinkronKontrolCepat() {
  presetButtons.forEach((btn) => {
    const cocok =
      parseInt(btn.dataset.kolom, 10) === state.config.jumlahKolom &&
      parseInt(btn.dataset.baris, 10) === state.config.jumlahAngka;
    btn.classList.toggle('active', cocok);
  });

  durationChips.forEach((chip) => {
    chip.classList.toggle('active', parseInt(chip.dataset.waktu, 10) === state.config.durasiDetik);
  });
}

// ==========================================
// 3. WIDGET PEMANASAN INTERAKTIF
// ==========================================
function acakSoalWarmup() {
  warmup.atas = Math.floor(Math.random() * 10);
  warmup.bawah = Math.floor(Math.random() * 10);
  warmup.terkunci = false;

  warmupTop.textContent = String(warmup.atas);
  warmupBottom.textContent = String(warmup.bawah);
  warmupAnswer.textContent = '?';
  warmupBox.classList.remove('correct', 'wrong');
  warmupStatus.textContent = 'Ambil digit satuan';
  warmupStatus.className = 'warmup-hint';
}

function prosesWarmup(angka) {
  if (warmup.terkunci) return;
  siapkanAudio();

  const kunci = (warmup.atas + warmup.bawah) % 10;
  warmupAnswer.textContent = String(angka);

  if (angka === kunci) {
    warmup.terkunci = true;
    warmupBox.classList.remove('wrong');
    warmupBox.classList.add('correct');
    warmupStatus.textContent = `Tepat! (${warmup.bawah}+${warmup.atas}=${warmup.bawah + warmup.atas})`;
    warmupStatus.className = 'warmup-hint ok';
    setTimeout(acakSoalWarmup, 420);
  } else {
    warmupBox.classList.add('wrong');
    warmupStatus.textContent = 'Belum tepat, coba lagi';
    warmupStatus.className = 'warmup-hint err';
    bunyiSalah();
    getarSalah();
    setTimeout(() => warmupBox.classList.remove('wrong'), 220);
  }
}

// ==========================================
// 4. LOGIKA INTI SIMULASI KRAEPELIN
// ==========================================
function bersihkanSemuaTimer() {
  clearInterval(state.timerId);
  clearInterval(state.countdownId);
  clearTimeout(state.transitionTimeoutId);
  clearTimeout(state.hideStatusTimeoutId);
}

function generateSoal() {
  state.soal = [];
  state.riwayatKolom = [];

  for (let k = 0; k < state.config.jumlahKolom; k++) {
    const satuKolom = [];
    for (let b = 0; b < state.config.jumlahAngka; b++) {
      satuKolom.push(Math.floor(Math.random() * 10));
    }
    state.soal.push(satuKolom);
    state.riwayatKolom.push({ terjawab: 0, benar: 0, salah: 0, detailSalah: [] });
  }
}

function mulaiHitungMundurPersiapan() {
  bersihkanSemuaTimer();
  state.status = 'countdown';
  let hitungan = 3;

  statusBadge.textContent = `Bersiap: ${hitungan}`;
  statusBadge.classList.remove('hidden', 'waiting-badge');
  bunyiTikPeringatan();

  state.countdownId = setInterval(() => {
    hitungan--;
    if (hitungan > 0) {
      statusBadge.textContent = `Bersiap: ${hitungan}`;
      bunyiTikPeringatan();
    } else {
      clearInterval(state.countdownId);
      statusBadge.textContent = 'Mulai!';
      bunyiPindahKolom();

      state.waktuMulaiMs = Date.now();
      state.status = 'running';
      mulaiTimer();

      state.hideStatusTimeoutId = setTimeout(() => {
        if (state.status !== 'waiting') {
          statusBadge.classList.add('hidden');
        }
      }, 600);
    }
  }, 1000);
}

function mulaiTimer() {
  clearInterval(state.timerId);
  state.sisaWaktu = state.config.durasiDetik;
  displayWaktu.textContent = `${state.sisaWaktu}s`;
  timerPill.classList.remove('warning');

  state.timerId = setInterval(() => {
    state.sisaWaktu--;
    displayWaktu.textContent = `${state.sisaWaktu}s`;

    if (state.sisaWaktu > 0 && state.sisaWaktu <= 3) {
      timerPill.classList.add('warning');
      bunyiTikPeringatan();
    }

    if (state.sisaWaktu <= 0) {
      timerPill.classList.remove('warning');
      pindahKolom();
    }
  }, 1000);
}

function pindahKolom() {
  clearInterval(state.timerId);
  clearTimeout(state.transitionTimeoutId);
  timerPill.classList.remove('warning');
  statusBadge.classList.add('hidden');
  statusBadge.classList.remove('waiting-badge');

  bunyiPindahKolom();
  getarPindah();

  if (state.kolomAktif + 1 >= state.config.jumlahKolom) {
    selesaikanTes();
    return;
  }

  state.status = 'transitioning';
  state.kolomAktif++;
  state.barisAktif = state.config.jumlahAngka - 1;

  perbaruiPosisiHorizontal();
  mulaiTimer();

  state.transitionTimeoutId = setTimeout(() => {
    if (state.status === 'transitioning') {
      state.status = 'running';
    }
  }, 350);
}

function prosesInput(inputUser) {
  if (state.status !== 'running') return;

  const kolomIni = state.soal[state.kolomAktif];
  const angkaBawah = kolomIni[state.barisAktif];
  const angkaAtas = kolomIni[state.barisAktif - 1];
  const kunciJawaban = (angkaBawah + angkaAtas) % 10;
  const isBenar = inputUser === kunciJawaban;

  const dataKolom = state.riwayatKolom[state.kolomAktif];
  dataKolom.terjawab++;

  const modeLangsung = state.config.modeKesalahan === 'langsung';
  const tandaiSalahSekarang = !isBenar && modeLangsung;

  tampilkanBadgeJawaban(state.kolomAktif, state.barisAktif, inputUser, tandaiSalahSekarang);

  if (isBenar) {
    dataKolom.benar++;
  } else {
    dataKolom.salah++;
    dataKolom.detailSalah.push({
      baris: state.config.jumlahAngka - state.barisAktif,
      angkaBawah,
      angkaAtas,
      kunciJawaban,
      inputUser,
    });

    if (modeLangsung) {
      bunyiSalah();
      getarSalah();
      efekSalahFocusBox();
    }
  }

  state.barisAktif--;

  if (state.barisAktif <= 0) {
    if (state.config.pindahOtomatis === 'langsung') {
      state.status = 'transitioning';
      clearInterval(state.timerId);
      state.transitionTimeoutId = setTimeout(() => pindahKolom(), 150);
    } else {
      state.status = 'waiting';
      statusBadge.textContent = 'Baris selesai — tunggu waktu habis';
      statusBadge.classList.remove('hidden');
      statusBadge.classList.add('waiting-badge');
    }
  } else {
    perbaruiPosisiVertikal();
  }
}

// ==========================================
// 5. ALUR MULAI, KELUAR & SELESAI TES
// ==========================================
function mulaiTes() {
  siapkanAudio();
  bersihkanSemuaTimer();
  tutupSemuaSheet();
  bacaDanSimpanPengaturan();

  inputKolom.value = state.config.jumlahKolom;
  inputBaris.value = state.config.jumlahAngka;
  inputWaktu.value = state.config.durasiDetik;

  state.kolomAktif = 0;
  state.barisAktif = state.config.jumlahAngka - 1;

  generateSoal();
  renderSemuaKolom();
  perbaruiPosisiHorizontal();
  resetEfekFocusBox();
  displayWaktu.textContent = `${state.config.durasiDetik}s`;
  timerPill.classList.remove('warning');

  dashboardShell.classList.add('hidden');
  testScreen.classList.remove('hidden');

  mulaiHitungMundurPersiapan();
}

function keluarDariTes() {
  if (!confirm('Yakin ingin keluar dari tes? Progres saat ini tidak akan disimpan.')) return;

  bersihkanSemuaTimer();
  state.status = 'idle';
  statusBadge.classList.add('hidden');
  statusBadge.classList.remove('waiting-badge');
  timerPill.classList.remove('warning');
  resetEfekFocusBox();

  testScreen.classList.add('hidden');
  dashboardShell.classList.remove('hidden');
  aktifkanPanel('home');
}

function selesaikanTes() {
  bersihkanSemuaTimer();
  state.status = 'finished';
  statusBadge.classList.add('hidden');
  statusBadge.classList.remove('waiting-badge');
  timerPill.classList.remove('warning');
  resetEfekFocusBox();

  hitungDanTampilkanAnalisis();

  testScreen.classList.add('hidden');
  dashboardShell.classList.remove('hidden');
  aktifkanPanel('result');
}

// ==========================================
// 6. EVENT LISTENER (SEMUA KONTROL AKTIF)
// ==========================================
// Navigasi Bawah (Desktop & Mobile)
allNavButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    if (btn.dataset.nav) {
      aktifkanPanel(btn.dataset.nav);
    } else if (btn.dataset.action === 'history') {
      renderRiwayat(ambilRiwayat());
      bukaSheet(historyOverlay);
    } else if (btn.dataset.action === 'settings') {
      bukaSheet(settingsOverlay);
    }
  });
});

// Quick Access Panel Kiri
document.getElementById('qa-start').addEventListener('click', () => aktifkanPanel('sim'));
document.getElementById('qa-guide').addEventListener('click', () => bukaSheet(guideOverlay));
document.getElementById('qa-history').addEventListener('click', () => {
  renderRiwayat(ambilRiwayat());
  bukaSheet(historyOverlay);
});
document.getElementById('qa-settings').addEventListener('click', () => bukaSheet(settingsOverlay));

// Tombol Ikon & Pengaturan di Ketiga Panel
document.getElementById('btn-home-settings').addEventListener('click', () => bukaSheet(settingsOverlay));
document.getElementById('btn-sim-back').addEventListener('click', () => aktifkanPanel('home'));
document.getElementById('btn-sim-settings').addEventListener('click', () => bukaSheet(settingsOverlay));
document.getElementById('mode-summary-btn').addEventListener('click', () => bukaSheet(settingsOverlay));
document.getElementById('btn-sim-filter').addEventListener('click', () => bukaSheet(settingsOverlay));
document.getElementById('btn-open-guide-inline').addEventListener('click', () => bukaSheet(guideOverlay));
document.getElementById('btn-result-history').addEventListener('click', () => {
  renderRiwayat(ambilRiwayat());
  bukaSheet(historyOverlay);
});

// Tutup Bottom Sheets
document.getElementById('btn-close-settings').addEventListener('click', tutupSemuaSheet);
document.getElementById('btn-close-history').addEventListener('click', tutupSemuaSheet);
document.getElementById('btn-close-guide').addEventListener('click', tutupSemuaSheet);

[settingsOverlay, historyOverlay, guideOverlay].forEach((overlay) => {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) tutupSemuaSheet();
  });
});

// Preset, Durasi & Toggle Cepat di Panel Tengah
presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    inputKolom.value = btn.dataset.kolom;
    inputBaris.value = btn.dataset.baris;
    bacaDanSimpanPengaturan();
  });
});

durationChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    inputWaktu.value = chip.dataset.waktu;
    bacaDanSimpanPengaturan();
  });
});

quickErrorModeBtn.addEventListener('click', () => {
  selectKesalahan.value = selectKesalahan.value === 'langsung' ? 'akhir' : 'langsung';
  bacaDanSimpanPengaturan();
});

quickSwitchModeBtn.addEventListener('click', () => {
  selectPindah.value = selectPindah.value === 'langsung' ? 'tunggu' : 'langsung';
  bacaDanSimpanPengaturan();
});

[inputNama, inputKolom, inputBaris, inputWaktu, selectKesalahan, selectPindah, toggleHaptic].forEach((el) => {
  el.addEventListener('change', bacaDanSimpanPengaturan);
});
inputNama.addEventListener('input', bacaDanSimpanPengaturan);

// Aksi Mulai, Ulangi, Kembali & Salin Hasil
btnMulai.addEventListener('click', mulaiTes);
btnQuickStartHero.addEventListener('click', mulaiTes);
btnUlangiTes.addEventListener('click', mulaiTes);
btnKembaliDashboard.addEventListener('click', () => aktifkanPanel('home'));

btnCopyResult.addEventListener('click', async () => {
  const terakhir = ambilHasilTerakhir();
  if (!terakhir) {
    alert('Belum ada hasil simulasi untuk disalin.');
    return;
  }
  const teks = `Hasil Kraepelin Test (${terakhir.mode})\nSkor: ${terakhir.skorKeseluruhan}/100 (${terakhir.predikat})\nPanker: ${terakhir.panker} | Tianker: ${terakhir.akurasi}% | Janker: ${terakhir.janker} (${terakhir.kategoriJanker}) | Hanker: ${terakhir.statusHanker}`;
  try {
    await navigator.clipboard.writeText(teks);
    const badge = document.getElementById('res-grade-badge');
    const lama = badge.textContent;
    badge.textContent = 'Hasil Tersalin';
    setTimeout(() => { badge.textContent = lama; }, 1400);
  } catch {
    alert(teks);
  }
});

// Hapus Riwayat
document.getElementById('btn-hapus-riwayat').addEventListener('click', () => {
  if (confirm('Hapus semua riwayat latihan dan hasil terakhir?')) {
    hapusSemuaRiwayat();
    renderRiwayat([]);
    renderStatistikDashboard([], ambilStreak());
    renderHasilAnalisis(null);
  }
});

// Kontrol Tes & Mute
btnKeluar.addEventListener('click', keluarDariTes);

btnMute.addEventListener('click', () => {
  state.isMuted = !state.isMuted;
  btnMute.textContent = state.isMuted ? 'Suara: OFF' : 'Suara: ON';
  btnMute.classList.toggle('muted', state.isMuted);
});

// Input Pemanasan & Numpad Tes
warmupKeys.forEach((btn) => {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    prosesWarmup(parseInt(btn.dataset.value, 10));
  });
});

numpadButtons.forEach((btn) => {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    prosesInput(parseInt(btn.dataset.value, 10));
  });
});

// Keyboard Fisik (PC/Laptop)
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && adaSheetTerbuka()) {
    tutupSemuaSheet();
    return;
  }

  if (e.repeat) return;
  if (e.key < '0' || e.key > '9') return;

  const angka = parseInt(e.key, 10);

  if (!testScreen.classList.contains('hidden')) {
    prosesInput(angka);
    return;
  }

  const tagAktif = document.activeElement?.tagName;
  if (!adaSheetTerbuka() && tagAktif !== 'INPUT' && tagAktif !== 'SELECT') {
    prosesWarmup(angka);
  }
});

// ==========================================
// 7. INISIALISASI SAAT HALAMAN DIBUKA
// ==========================================
muatPengaturanTersimpan();
const riwayatAwal = ambilRiwayat();
renderRiwayat(riwayatAwal);
renderStatistikDashboard(riwayatAwal, ambilStreak());
renderHasilAnalisis(ambilHasilTerakhir());
acakSoalWarmup();