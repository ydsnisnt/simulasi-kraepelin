// ==========================================
// 1. MENGAMBIL ELEMEN HTML (DOM)
// ==========================================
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
const historyList = document.getElementById('history-list');

const displayKolom = document.getElementById('display-kolom');
const displayWaktu = document.getElementById('display-waktu');
const timerPill = document.getElementById('timer-pill');
const countdownBadge = document.getElementById('countdown-badge');
const focusBox = document.getElementById('focus-box');
const columnsWrapper = document.getElementById('columns-wrapper');
const numpadButtons = document.querySelectorAll('.numpad-btn');

const TINGGI_ANGKA = 60;
const LEBAR_KOLOM = 100;
const JARAK_KOLOM = 30;
const STORAGE_KEY = 'kraepelin_riwayat_skor';

// ==========================================
// 2. SISTEM EFEK SUARA & MUTE
// ==========================================
let audioCtx = null;

function siapkanAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

// Fungsi pembantu untuk membuat bunyi nada singkat
function mainkanNada(tipe, frekuensi, durasi, volume) {
  if (state.isMuted || !audioCtx) return; // Abaikan jika sedang di-mute

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = tipe;
  osc.frequency.setValueAtTime(frekuensi, audioCtx.currentTime);
  gain.gain.setValueAtTime(volume, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + durasi);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + durasi);
}

function bunyiSalah() {
  mainkanNada('sawtooth', 160, 0.15, 0.12); // Nada rendah kasar
}

function bunyiPindahKolom() {
  mainkanNada('sine', 660, 0.2, 0.15); // Nada tinggi bersih
}

function bunyiTikPeringatan() {
  mainkanNada('sine', 440, 0.07, 0.08); // Bunyi tik pelan untuk 3 detik terakhir / persiapan
}

// ==========================================
// 3. STATE (INGATAN APLIKASI)
// ==========================================
const state = {
  config: {
    jumlahKolom: 5,
    jumlahAngka: 15,
    durasiDetik: 15,
  },
  soal: [],
  riwayatKolom: [],
  kolomAktif: 0,
  barisAktif: 0,
  sisaWaktu: 15,
  status: 'idle',        // 'idle' | 'countdown' | 'running' | 'transitioning' | 'waiting' | 'finished'
  isMuted: false,
  timerId: null,
  countdownId: null,
};

// ==========================================
// 4. GENERATE SOAL & RENDER KOLOM
// ==========================================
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

function renderSemuaKolom() {
  columnsWrapper.innerHTML = '';

  state.soal.forEach((isiKolom, indeksKolom) => {
    const track = document.createElement('div');
    track.className = 'column-track';
    track.id = `kolom-${indeksKolom}`;

    isiKolom.forEach((angka, indeksBaris) => {
      const item = document.createElement('div');
      item.className = 'number-item';
      item.id = `item-${indeksKolom}-${indeksBaris}`;
      item.textContent = angka;
      track.appendChild(item);
    });

    const posisiAwalY = (state.config.jumlahAngka - 1) * TINGGI_ANGKA;
    track.style.transform = `translateY(-${posisiAwalY}px)`;
    columnsWrapper.appendChild(track);
  });
}

// ==========================================
// 5. PERGESERAN HORIZONTAL & VERTIKAL
// ==========================================
function perbaruiPosisiHorizontal() {
  const langkahX = LEBAR_KOLOM + JARAK_KOLOM;
  const geserX = (LEBAR_KOLOM / 2) + (state.kolomAktif * langkahX);
  columnsWrapper.style.transform = `translateX(-${geserX}px)`;

  document.querySelectorAll('.column-track').forEach((el, idx) => {
    el.classList.toggle('active', idx === state.kolomAktif);
  });

  displayKolom.textContent = `${state.kolomAktif + 1} / ${state.config.jumlahKolom}`;
}

function perbaruiPosisiVertikal() {
  const kolomAktifEl = document.getElementById(`kolom-${state.kolomAktif}`);
  const geserY = state.barisAktif * TINGGI_ANGKA;
  kolomAktifEl.style.transform = `translateY(-${geserY}px)`;
}

// ==========================================
// 6. HITUNG MUNDUR PERSIAPAN & TIMER KOLOM
// ==========================================
function mulaiHitungMundurPersiapan() {
  clearInterval(state.countdownId);
  state.status = 'countdown'; // Input dikunci selama 3-2-1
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

      // Buka kunci input & mulai timer kolom pertama
      state.status = 'running';
      mulaiTimer();

      // Sembunyikan tulisan "Mulai!" setelah 0.6 detik
      setTimeout(() => {
        countdownBadge.classList.add('hidden');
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

    // Peringatan 3 detik terakhir (warna merah + bunyi tik pelan)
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

  // Kunci input sementara (350ms) agar ketukan sisa kolom lama tidak nyasar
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

// ==========================================
// 7. INPUT & PENJUMLAHAN
// ==========================================
function prosesInput(inputUser) {
  if (state.status !== 'running') return;

  const kolomIni = state.soal[state.kolomAktif];
  const angkaBawah = kolomIni[state.barisAktif];
  const angkaAtas = kolomIni[state.barisAktif - 1];
  const kunciJawaban = (angkaBawah + angkaAtas) % 10;
  const isBenar = inputUser === kunciJawaban;

  const dataKolom = state.riwayatKolom[state.kolomAktif];
  dataKolom.terjawab++;

  const itemAktifEl = document.getElementById(`item-${state.kolomAktif}-${state.barisAktif}`);
  const badge = document.createElement('span');
  badge.className = isBenar ? 'answer-badge' : 'answer-badge wrong';
  badge.textContent = inputUser;
  itemAktifEl.appendChild(badge);

  if (isBenar) {
    dataKolom.benar++;
  } else {
    dataKolom.salah++;
    bunyiSalah();
    focusBox.classList.add('flash-wrong');
    setTimeout(() => focusBox.classList.remove('flash-wrong'), 180);
  }

  state.barisAktif--;

  if (state.barisAktif <= 0) {
    state.status = 'waiting';
  } else {
    perbaruiPosisiVertikal();
  }
}

// ==========================================
// 8. ANALISIS KRAEPELIN & RIWAYAT (localStorage)
// ==========================================
function hitungDanTampilkanAnalisis() {
  const jumlahKolom = state.riwayatKolom.length;
  const daftarTerjawab = state.riwayatKolom.map((k) => k.terjawab);

  const totalTerjawab = daftarTerjawab.reduce((acc, val) => acc + val, 0);
  const totalBenar = state.riwayatKolom.reduce((acc, k) => acc + k.benar, 0);
  const totalSalah = state.riwayatKolom.reduce((acc, k) => acc + k.salah, 0);

  const panker = (totalTerjawab / jumlahKolom).toFixed(1);
  const akurasi = totalTerjawab > 0 ? Math.round((totalBenar / totalTerjawab) * 100) : 0;

  const maxJawab = Math.max(...daftarTerjawab);
  const minJawab = Math.min(...daftarTerjawab);
  const janker = maxJawab - minJawab;
  let kategoriJanker = 'Stabil';
  if (janker > 5) kategoriJanker = 'Fluktuatif';
  else if (janker > 2) kategoriJanker = 'Cukup Stabil';

  const titikTengah = Math.floor(jumlahKolom / 2);
  const paruhAwal = daftarTerjawab.slice(0, titikTengah);
  const paruhAkhir = daftarTerjawab.slice(titikTengah);

  const rataAwal = paruhAwal.reduce((a, b) => a + b, 0) / (paruhAwal.length || 1);
  const rataAkhir = paruhAkhir.reduce((a, b) => a + b, 0) / (paruhAkhir.length || 1);
  const selisihTren = rataAkhir - rataAwal;

  let statusHanker = 'Stabil';
  if (selisihTren > 0.5) statusHanker = 'Meningkat';
  else if (selisihTren < -0.5) statusHanker = 'Menurun';

  // Tampilkan ke layar hasil
  document.getElementById('val-panker').textContent = panker;
  document.getElementById('desc-panker').textContent = `Total ${totalTerjawab} terjawab`;

  document.getElementById('val-tianker').textContent = `${akurasi}%`;
  document.getElementById('desc-tianker').textContent = `${totalSalah} kesalahan`;

  document.getElementById('val-janker').textContent = janker;
  document.getElementById('desc-janker').textContent = `${kategoriJanker} (Min ${minJawab}, Max ${maxJawab})`;

  document.getElementById('val-hanker').textContent = statusHanker;
  document.getElementById('desc-hanker').textContent = `Awal ${rataAwal.toFixed(1)} → Akhir ${rataAkhir.toFixed(1)}`;

  // Simpan ke localStorage
  simpanRiwayat({
    tanggal: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
    mode: `${state.config.jumlahKolom}K × ${state.config.jumlahAngka}B`,
    panker,
    akurasi,
    hanker: statusHanker,
  });

  // Gambar Grafik Batang
  const chartContainer = document.getElementById('result-chart');
  chartContainer.innerHTML = '';
  const maksSoalPerKolom = state.config.jumlahAngka - 1;

  daftarTerjawab.forEach((jumlah, idx) => {
    const persentaseTinggi = Math.round((jumlah / maksSoalPerKolom) * 100);
    const wrap = document.createElement('div');
    wrap.className = 'chart-bar-wrap';

    const bar = document.createElement('div');
    bar.className = 'chart-bar';
    bar.style.height = `${persentaseTinggi}%`;
    bar.title = `Kolom ${idx + 1}: ${jumlah} terjawab`;

    const label = document.createElement('span');
    label.className = 'chart-bar-label';
    label.textContent = idx + 1;

    wrap.appendChild(bar);
    wrap.appendChild(label);
    chartContainer.appendChild(wrap);
  });
}

function simpanRiwayat(dataBaru) {
  const dataLama = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  dataLama.unshift(dataBaru); // Masukkan di urutan paling atas
  const dibatasi = dataLama.slice(0, 10); // Simpan maksimal 10 riwayat terakhir
  localStorage.setItem(STORAGE_KEY, JSON.stringify(dibatasi));
  renderRiwayat();
}

function renderRiwayat() {
  const daftar = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  historyList.innerHTML = '';

  if (daftar.length === 0) {
    historyList.innerHTML = '<p class="history-empty">Belum ada riwayat latihan.</p>';
    return;
  }

  daftar.forEach((item) => {
    const row = document.createElement('div');
    row.className = 'history-item';
    row.innerHTML = `
      <div class="history-meta">
        <strong>Mode ${item.mode}</strong>
        <span class="history-date">${item.tanggal}</span>
      </div>
      <div class="history-stats">
        <div>Panker ${item.panker} • ${item.akurasi}%</div>
        <span class="history-date">Ketahanan: ${item.hanker}</span>
      </div>
    `;
    historyList.appendChild(row);
  });
}

// ==========================================
// 9. ALUR MULAI, KELUAR & SELESAI TES
// ==========================================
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
  const yakin = confirm('Yakin ingin keluar dari tes? Progres saat ini tidak akan disimpan.');
  if (!yakin) return;

  // Hentikan semua timer agar tidak jalan di belakang layar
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

// ==========================================
// 10. EVENT LISTENER
// ==========================================
// Klik tombol Preset
presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    presetButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    inputKolom.value = btn.dataset.kolom;
    inputBaris.value = btn.dataset.baris;
    inputWaktu.value = btn.dataset.waktu;
  });
});

// Klik Mute / Unmute
btnMute.addEventListener('click', () => {
  state.isMuted = !state.isMuted;
  btnMute.textContent = state.isMuted ? 'Suara: OFF' : 'Suara: ON';
  btnMute.classList.toggle('muted', state.isMuted);
});

// Klik Hapus Riwayat
btnHapusRiwayat.addEventListener('click', () => {
  if (confirm('Hapus semua riwayat latihan?')) {
    localStorage.removeItem(STORAGE_KEY);
    renderRiwayat();
  }
});

btnMulai.addEventListener('click', mulaiTes);
btnKeluar.addEventListener('click', keluarDariTes);

btnUlang.addEventListener('click', () => {
  resultScreen.classList.add('hidden');
  setupScreen.classList.remove('hidden');
});

window.addEventListener('keydown', (e) => {
  if (e.repeat) return; // Cegah input beruntun jika tombol ditahan
  if (e.key >= '0' && e.key <= '9') {
    prosesInput(parseInt(e.key, 10));
  }
});

numpadButtons.forEach((btn) => {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const angka = parseInt(btn.dataset.value, 10);
    prosesInput(angka);
  });
});

// Tampilkan riwayat saat halaman pertama kali dibuka
renderRiwayat();