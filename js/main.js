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
  ambilStreak,
  ambilRekorPanker,
  ambilPengaturan,
  simpanPengaturan,
  ambilTema,
  simpanTema,
} from './storage.js';
import {
  renderSemuaKolom,
  perbaruiPosisiHorizontal,
  perbaruiPosisiVertikal,
  tampilkanBadgeJawaban,
  efekSalahFocusBox,
  resetEfekFocusBox,
  renderStatistikUtama,
  perbaruiRingkasanMode,
  renderRiwayat,
} from './ui.js';
import { hitungDanTampilkanAnalisis } from './analysis.js';

// Layar utama
const setupScreen = document.getElementById('setup-screen');
const testScreen = document.getElementById('test-screen');
const resultScreen = document.getElementById('result-screen');

// Top bar & Bottom Sheets
const btnTheme = document.getElementById('btn-theme');
const iconMoon = document.getElementById('icon-moon');
const iconSun = document.getElementById('icon-sun');
const btnOpenHistory = document.getElementById('btn-open-history');
const btnOpenSettings = document.getElementById('btn-open-settings');
const modeSummaryBtn = document.getElementById('mode-summary-btn');
const settingsOverlay = document.getElementById('settings-overlay');
const historyOverlay = document.getElementById('history-overlay');
const btnCloseSettings = document.getElementById('btn-close-settings');
const btnCloseHistory = document.getElementById('btn-close-history');

// Form Pengaturan
const inputKolom = document.getElementById('input-kolom');
const inputBaris = document.getElementById('input-baris');
const inputWaktu = document.getElementById('input-waktu');
const selectKesalahan = document.getElementById('select-kesalahan');
const selectPindah = document.getElementById('select-pindah');
const toggleHaptic = document.getElementById('toggle-haptic');
const presetButtons = document.querySelectorAll('.preset-btn');

// Widget Pemanasan
const warmupBox = document.getElementById('warmup-box');
const warmupTop = document.getElementById('warmup-top');
const warmupBottom = document.getElementById('warmup-bottom');
const warmupAnswer = document.getElementById('warmup-answer');
const warmupStatus = document.getElementById('warmup-status');
const warmupKeys = document.querySelectorAll('.warmup-key');

// Kontrol Tes & Hasil
const btnMulai = document.getElementById('btn-mulai');
const btnUlang = document.getElementById('btn-ulang');
const btnKeluar = document.getElementById('btn-keluar');
const btnMute = document.getElementById('btn-mute');
const btnHapusRiwayat = document.getElementById('btn-hapus-riwayat');
const displayWaktu = document.getElementById('display-waktu');
const timerPill = document.getElementById('timer-pill');
const statusBadge = document.getElementById('status-badge');
const numpadButtons = document.querySelectorAll('.numpad-btn');

// Data sementara untuk widget pemanasan
const warmup = {
  atas: 7,
  bawah: 8,
  terkunci: false,
};

// ==========================================
// 1. TEMA (DARK MODE) & BOTTOM SHEETS
// ==========================================
function terapkanTema(tema) {
  document.documentElement.setAttribute('data-theme', tema);
  const isDark = tema === 'dark';
  iconMoon.classList.toggle('hidden', isDark);
  iconSun.classList.toggle('hidden', !isDark);
  simpanTema(tema);
}

function bukaSheet(overlay) {
  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden', 'false');
}

function tutupSemuaSheet() {
  [settingsOverlay, historyOverlay].forEach((overlay) => {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
  });
}

function adaSheetTerbuka() {
  return settingsOverlay.classList.contains('open') || historyOverlay.classList.contains('open');
}

// ==========================================
// 2. AUTO-SAVE PENGATURAN & PRESET
// ==========================================
function muatPengaturanTersimpan() {
  const tersimpan = ambilPengaturan();
  if (tersimpan) {
    Object.assign(state.config, tersimpan);
  }

  inputKolom.value = state.config.jumlahKolom;
  inputBaris.value = state.config.jumlahAngka;
  inputWaktu.value = state.config.durasiDetik;
  selectKesalahan.value = state.config.modeKesalahan;
  selectPindah.value = state.config.pindahOtomatis;
  toggleHaptic.checked = state.config.haptic !== false;

  sinkronHighlightPreset();
  perbaruiRingkasanMode(state.config);
}

function bacaDanSimpanPengaturan() {
  state.config.jumlahKolom = Math.min(50, Math.max(2, parseInt(inputKolom.value, 10) || 5));
  state.config.jumlahAngka = Math.min(60, Math.max(2, parseInt(inputBaris.value, 10) || 15));
  state.config.durasiDetik = Math.min(120, Math.max(3, parseInt(inputWaktu.value, 10) || 15));
  state.config.modeKesalahan = selectKesalahan.value;
  state.config.pindahOtomatis = selectPindah.value;
  state.config.haptic = toggleHaptic.checked;

  simpanPengaturan(state.config);
  sinkronHighlightPreset();
  perbaruiRingkasanMode(state.config);
}

function sinkronHighlightPreset() {
  presetButtons.forEach((btn) => {
    const cocok =
      parseInt(btn.dataset.kolom, 10) === state.config.jumlahKolom &&
      parseInt(btn.dataset.baris, 10) === state.config.jumlahAngka &&
      parseInt(btn.dataset.waktu, 10) === state.config.durasiDetik;
    btn.classList.toggle('active', cocok);
  });
}

// ==========================================
// 3. WIDGET PEMANASAN INTERAKTIF
// ==========================================
function acakSoalWarmup() {
  warmup.atas = Math.floor(Math.random() * 10);
  warmup.bawah = Math.floor(Math.random() * 10);
  warmup.terkunci = false;

  warmupTop.textContent = warmup.atas;
  warmupBottom.textContent = warmup.bawah;
  warmupAnswer.textContent = '?';
  warmupBox.classList.remove('correct', 'wrong');
  warmupStatus.textContent = 'Jumlahkan lalu ambil digit satuan';
  warmupStatus.className = 'warmup-hint';
}

function prosesWarmup(angka) {
  if (warmup.terkunci) return;
  siapkanAudio();

  const kunci = (warmup.atas + warmup.bawah) % 10;
  warmupAnswer.textContent = angka;

  if (angka === kunci) {
    warmup.terkunci = true;
    warmupBox.classList.remove('wrong');
    warmupBox.classList.add('correct');
    warmupStatus.textContent = `Benar! (${warmup.bawah} + ${warmup.atas} = ${warmup.bawah + warmup.atas})`;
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
// 4. LOGIKA INTI TES KRAEPELIN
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

  setupScreen.classList.add('hidden');
  resultScreen.classList.add('hidden');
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
  setupScreen.classList.remove('hidden');
}

function selesaikanTes() {
  bersihkanSemuaTimer();
  state.status = 'finished';
  statusBadge.classList.add('hidden');
  statusBadge.classList.remove('waiting-badge');
  timerPill.classList.remove('warning');
  resetEfekFocusBox();

  hitungDanTampilkanAnalisis();
  renderStatistikUtama(ambilStreak(), ambilRekorPanker());

  testScreen.classList.add('hidden');
  resultScreen.classList.remove('hidden');
}

// ==========================================
// 6. EVENT LISTENER
// ==========================================
btnTheme.addEventListener('click', () => {
  const temaSekarang = document.documentElement.getAttribute('data-theme');
  terapkanTema(temaSekarang === 'dark' ? 'light' : 'dark');
});

btnOpenSettings.addEventListener('click', () => bukaSheet(settingsOverlay));
modeSummaryBtn.addEventListener('click', () => bukaSheet(settingsOverlay));
btnOpenHistory.addEventListener('click', () => {
  renderRiwayat(ambilRiwayat());
  bukaSheet(historyOverlay);
});

btnCloseSettings.addEventListener('click', tutupSemuaSheet);
btnCloseHistory.addEventListener('click', tutupSemuaSheet);

// Tutup Bottom Sheet saat area gelap di luar panel diklik
[settingsOverlay, historyOverlay].forEach((overlay) => {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) tutupSemuaSheet();
  });
});

// Preset & Auto-save pengaturan
presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    inputKolom.value = btn.dataset.kolom;
    inputBaris.value = btn.dataset.baris;
    inputWaktu.value = btn.dataset.waktu;
    bacaDanSimpanPengaturan();
  });
});

[inputKolom, inputBaris, inputWaktu, selectKesalahan, selectPindah, toggleHaptic].forEach((el) => {
  el.addEventListener('change', bacaDanSimpanPengaturan);
});

// Tombol angka di Widget Pemanasan
warmupKeys.forEach((btn) => {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    prosesWarmup(parseInt(btn.dataset.value, 10));
  });
});

btnMute.addEventListener('click', () => {
  state.isMuted = !state.isMuted;
  btnMute.textContent = state.isMuted ? 'Suara: OFF' : 'Suara: ON';
  btnMute.classList.toggle('muted', state.isMuted);
});

btnHapusRiwayat.addEventListener('click', () => {
  if (confirm('Hapus semua riwayat latihan?')) {
    hapusSemuaRiwayat();
    renderRiwayat([]);
    renderStatistikUtama(ambilStreak(), ambilRekorPanker());
  }
});

btnMulai.addEventListener('click', mulaiTes);
btnKeluar.addEventListener('click', keluarDariTes);

btnUlang.addEventListener('click', () => {
  resultScreen.classList.add('hidden');
  setupScreen.classList.remove('hidden');
});

// Keyboard fisik: jalan untuk Tes maupun Widget Pemanasan di layar awal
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
  if (!setupScreen.classList.contains('hidden') && !adaSheetTerbuka() && tagAktif !== 'INPUT' && tagAktif !== 'SELECT') {
    prosesWarmup(angka);
  }
});

numpadButtons.forEach((btn) => {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    prosesInput(parseInt(btn.dataset.value, 10));
  });
});

// Inisialisasi saat halaman pertama dibuka
terapkanTema(ambilTema());
muatPengaturanTersimpan();
renderRiwayat(ambilRiwayat());
renderStatistikUtama(ambilStreak(), ambilRekorPanker());
acakSoalWarmup();