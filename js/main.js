import { state } from './state.js';
import { siapkanAudio, bunyiSalah, bunyiPindahKolom, bunyiTikPeringatan } from './audio.js';
import { ambilRiwayat, hapusSemuaRiwayat } from './storage.js';
import {
  renderSemuaKolom,
  perbaruiPosisiHorizontal,
  perbaruiPosisiVertikal,
  tampilkanBadgeJawaban,
  efekSalahFocusBox,
  resetEfekFocusBox,
  renderRiwayat,
} from './ui.js';
import { hitungDanTampilkanAnalisis } from './analysis.js';

// Elemen layar & pengaturan
const setupScreen = document.getElementById('setup-screen');
const testScreen = document.getElementById('test-screen');
const resultScreen = document.getElementById('result-screen');

const inputKolom = document.getElementById('input-kolom');
const inputBaris = document.getElementById('input-baris');
const inputWaktu = document.getElementById('input-waktu');
const selectKesalahan = document.getElementById('select-kesalahan');
const selectPindah = document.getElementById('select-pindah');

const presetButtons = document.querySelectorAll('.preset-btn');
const btnMulai = document.getElementById('btn-mulai');
const btnUlang = document.getElementById('btn-ulang');
const btnKeluar = document.getElementById('btn-keluar');
const btnMute = document.getElementById('btn-mute');
const btnHapusRiwayat = document.getElementById('btn-hapus-riwayat');

const displayWaktu = document.getElementById('display-waktu');
const timerPill = document.getElementById('timer-pill');
const statusBadge = document.getElementById('status-badge');
const numpadButtons = document.querySelectorAll('.numpad-btn');

// Helper untuk mematikan semua timer/timeout agar tidak bentrok
function bersihkanSemuaTimer() {
  clearInterval(state.timerId);
  clearInterval(state.countdownId);
  clearTimeout(state.transitionTimeoutId);
  clearTimeout(state.hideStatusTimeoutId);
}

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
    state.riwayatKolom.push({ terjawab: 0, benar: 0, salah: 0, detailSalah: [] });
  }
}

// 2. Hitung Mundur Persiapan & Timer Kolom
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

  if (state.kolomAktif + 1 >= state.config.jumlahKolom) {
    selesaikanTes();
    return;
  }

  // Kunci input 350ms saat kolom bergeser agar ketukan sisa tidak nyasar
  state.status = 'transitioning';
  state.kolomAktif++;
  state.barisAktif = state.config.jumlahAngka - 1;

  perbaruiPosisiHorizontal();
  mulaiTimer(); // Timer selalu reset penuh ke durasi awal kolom baru

  state.transitionTimeoutId = setTimeout(() => {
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

  const modeLangsung = state.config.modeKesalahan === 'langsung';
  const tandaiSalahSekarang = !isBenar && modeLangsung;

  tampilkanBadgeJawaban(state.kolomAktif, state.barisAktif, inputUser, tandaiSalahSekarang);

  if (isBenar) {
    dataKolom.benar++;
  } else {
    dataKolom.salah++;
    // Selalu catat detail kesalahan untuk ditampilkan saat tes selesai
    dataKolom.detailSalah.push({
      baris: state.config.jumlahAngka - state.barisAktif,
      angkaBawah,
      angkaAtas,
      kunciJawaban,
      inputUser,
    });

    // Umpan balik merah & bunyi salah hanya aktif di mode 'langsung'
    if (modeLangsung) {
      bunyiSalah();
      efekSalahFocusBox();
    }
  }

  state.barisAktif--;

  if (state.barisAktif <= 0) {
    if (state.config.pindahOtomatis === 'langsung') {
      // Jeda 150ms agar jawaban terakhir sempat terbaca lalu langsung pindah & reset timer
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

// 4. Alur Mulai, Keluar & Selesai
function mulaiTes() {
  siapkanAudio();
  bersihkanSemuaTimer();

  // Batasi angka agar tidak error kalau user input nilai aneh
  const jumlahKolom = Math.min(50, Math.max(2, parseInt(inputKolom.value, 10) || 5));
  const jumlahAngka = Math.min(60, Math.max(2, parseInt(inputBaris.value, 10) || 15));
  const durasiDetik = Math.min(120, Math.max(3, parseInt(inputWaktu.value, 10) || 15));

  inputKolom.value = jumlahKolom;
  inputBaris.value = jumlahAngka;
  inputWaktu.value = durasiDetik;

  state.config.jumlahKolom = jumlahKolom;
  state.config.jumlahAngka = jumlahAngka;
  state.config.durasiDetik = durasiDetik;
  state.config.modeKesalahan = selectKesalahan.value;
  state.config.pindahOtomatis = selectPindah.value;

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

// Lepas highlight preset kalau user mengubah angka secara manual
[inputKolom, inputBaris, inputWaktu].forEach((input) => {
  input.addEventListener('input', () => {
    presetButtons.forEach((b) => b.classList.remove('active'));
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

// Tampilkan riwayat saat halaman pertama kali dibuka
renderRiwayat(ambilRiwayat());