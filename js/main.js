import { state } from './state.js';
import { siapkanAudio, bunyiSalah, bunyiPindahKolom, bunyiTikPeringatan } from './audio.js';
import { ambilRiwayat, hapusSemuaRiwayat } from './storage.js';
import {
  renderSemuaKolom,
  perbaruiPosisiHorizontal,
  perbaruiPosisiVertikal,
  tampilkanBadgeJawaban,
  efekSalahFocusBox,
  renderRiwayat,
} from './ui.js';
import { hitungDanTampilkanAnalisis } from './analysis.js';

// Elemen HTML kontrol utama
const setupScreen = document.getElementById('setup-screen');
const testScreen = document.getElementById('test-screen');
const resultScreen = document.getElementById('result-screen');

const inputKolom = document.getElementById('input-kolom');
const inputBaris = document.getElementById('input-baris');
const inputWaktu = document.getElementById('input-waktu');
const presetButtons = document.querySelectorAll('.preset-btn');
const btnMulai = document.getElementById('btn-mulai');
const btnUlang = document.getElementById('btn-ulang');
const btnKeluar = document.getElementById('btn-keluar');
const btnMute = document.getElementById('btn-mute');
const btnHapusRiwayat = document.getElementById('btn-hapus-riwayat');

const displayWaktu = document.getElementById('display-waktu');
const timerPill = document.getElementById('timer-pill');
const countdownBadge = document.getElementById('countdown-badge');
const numpadButtons = document.querySelectorAll('.numpad-btn');

// 1. Generate Soal
function generateSoal() {
  state.soal = [];
  state.riwayatKolom = [];

  for (let k = 0; k < state.config.jumlahKolom; k++) {
    const satuKolom = [];
    for (let b = 0; b < state.config.jumlahAngka; b++) {
      satuKolom.push(Math.floor(Math.random() * 10));
    }
    state.soal.push(satuKolom);
    state.riwayatKolom.push({ terjawab: 0, benar: 0, salah: 0 });
  }
}

// 2. Hitung Mundur & Timer
function mulaiHitungMundurPersiapan() {
  clearInterval(state.countdownId);
  state.status = 'countdown';
  let hitungan = 3;

  countdownBadge.textContent = `Bersiap: ${hitungan}`;
  countdownBadge.classList.remove('hidden');
  bunyiTikPeringatan();

  state.countdownId = setInterval(() => {
    hitungan--;
    if (hitungan > 0) {
      countdownBadge.textContent = `Bersiap: ${hitungan}`;
      bunyiTikPeringatan();
    } else {
      clearInterval(state.countdownId);
      countdownBadge.textContent = 'Mulai!';
      bunyiPindahKolom();

      state.status = 'running';
      mulaiTimer();

      setTimeout(() => countdownBadge.classList.add('hidden'), 600);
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
  bunyiPindahKolom();

  if (state.kolomAktif + 1 >= state.config.jumlahKolom) {
    selesaikanTes();
    return;
  }

  state.status = 'transitioning';
  state.kolomAktif++;
  state.barisAktif = state.config.jumlahAngka - 1;

  perbaruiPosisiHorizontal();
  mulaiTimer();

  setTimeout(() => {
    if (state.status === 'transitioning') {
      state.status = 'running';
    }
  }, 350);
}

// 3. Proses Input Jawaban
function prosesInput(inputUser) {
  if (state.status !== 'running') return;

  const kolomIni = state.soal[state.kolomAktif];
  const angkaBawah = kolomIni[state.barisAktif];
  const angkaAtas = kolomIni[state.barisAktif - 1];
  const kunciJawaban = (angkaBawah + angkaAtas) % 10;
  const isBenar = inputUser === kunciJawaban;

  const dataKolom = state.riwayatKolom[state.kolomAktif];
  dataKolom.terjawab++;

  tampilkanBadgeJawaban(state.kolomAktif, state.barisAktif, inputUser, isBenar);

  if (isBenar) {
    dataKolom.benar++;
  } else {
    dataKolom.salah++;
    bunyiSalah();
    efekSalahFocusBox();
  }

  state.barisAktif--;

  if (state.barisAktif <= 0) {
    state.status = 'waiting';
  } else {
    perbaruiPosisiVertikal();
  }
}

// 4. Alur Mulai, Keluar & Selesai
function mulaiTes() {
  siapkanAudio();

  state.config.jumlahKolom = parseInt(inputKolom.value, 10) || 5;
  state.config.jumlahAngka = parseInt(inputBaris.value, 10) || 15;
  state.config.durasiDetik = parseInt(inputWaktu.value, 10) || 15;

  state.kolomAktif = 0;
  state.barisAktif = state.config.jumlahAngka - 1;

  generateSoal();
  renderSemuaKolom();
  perbaruiPosisiHorizontal();
  displayWaktu.textContent = `${state.config.durasiDetik}s`;
  timerPill.classList.remove('warning');

  setupScreen.classList.add('hidden');
  resultScreen.classList.add('hidden');
  testScreen.classList.remove('hidden');

  mulaiHitungMundurPersiapan();
}

function keluarDariTes() {
  if (!confirm('Yakin ingin keluar dari tes? Progres saat ini tidak akan disimpan.')) return;

  clearInterval(state.timerId);
  clearInterval(state.countdownId);
  state.status = 'idle';
  countdownBadge.classList.add('hidden');
  timerPill.classList.remove('warning');

  testScreen.classList.add('hidden');
  setupScreen.classList.remove('hidden');
}

function selesaikanTes() {
  clearInterval(state.timerId);
  clearInterval(state.countdownId);
  state.status = 'finished';

  hitungDanTampilkanAnalisis();

  testScreen.classList.add('hidden');
  resultScreen.classList.remove('hidden');
}

// 5. Event Listener
presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    presetButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    inputKolom.value = btn.dataset.kolom;
    inputBaris.value = btn.dataset.baris;
    inputWaktu.value = btn.dataset.waktu;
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
  }
});

btnMulai.addEventListener('click', mulaiTes);
btnKeluar.addEventListener('click', keluarDariTes);

btnUlang.addEventListener('click', () => {
  resultScreen.classList.add('hidden');
  setupScreen.classList.remove('hidden');
});

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.key >= '0' && e.key <= '9') {
    prosesInput(parseInt(e.key, 10));
  }
});

numpadButtons.forEach((btn) => {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    prosesInput(parseInt(btn.dataset.value, 10));
  });
});

// Jalankan saat halaman pertama kali dibuka
renderRiwayat(ambilRiwayat());