// ==========================================
// 1. MENGAMBIL ELEMEN HTML (DOM)
// ==========================================
const setupScreen = document.getElementById('setup-screen');
const testScreen = document.getElementById('test-screen');
const resultScreen = document.getElementById('result-screen');

const inputKolom = document.getElementById('input-kolom');
const inputBaris = document.getElementById('input-baris');
const inputWaktu = document.getElementById('input-waktu');
const btnMulai = document.getElementById('btn-mulai');
const btnUlang = document.getElementById('btn-ulang');

const displayKolom = document.getElementById('display-kolom');
const displayWaktu = document.getElementById('display-waktu');
const focusBox = document.getElementById('focus-box');
const columnsWrapper = document.getElementById('columns-wrapper');
const numpadButtons = document.querySelectorAll('.numpad-btn');

const TINGGI_ANGKA = 60;
const LEBAR_KOLOM = 100;
const JARAK_KOLOM = 30;

// ==========================================
// 2. SISTEM EFEK SUARA (WEB AUDIO API)
// ==========================================
// AudioContext dibuat sekali untuk menghasilkan gelombang suara langsung dari browser
let audioCtx = null;

function siapkanAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

// Efek suara saat jawaban SALAH (nada rendah pendek)
function bunyiSalah() {
  // Catatan: Nanti jika sudah punya file audio sendiri, cukup ganti isi fungsi ini dengan:
  // new Audio('assets/salah.mp3').play();
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator(); // Pembangkit gelombang suara
  const gain = audioCtx.createGain();      // Pengatur volume

  osc.type = 'sawtooth';                   // Karakter suara sedikit kasar (khas error)
  osc.frequency.setValueAtTime(160, audioCtx.currentTime); // Frekuensi rendah 160 Hz
  gain.gain.setValueAtTime(0.12, audioCtx.currentTime);    // Volume pelan agar tidak kaget
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.15);   // Durasi 0.15 detik
}

// Efek suara saat PINDAH KOLOM (bunyi bip bersih)
function bunyiPindahKolom() {
  // Nanti bisa diganti dengan: new Audio('assets/pindah.mp3').play();
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = 'sine';                       // Karakter suara halus & bersih
  osc.frequency.setValueAtTime(660, audioCtx.currentTime); // Nada tinggi 660 Hz
  gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.2);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.2);    // Durasi 0.2 detik
}

// ==========================================
// 3. STATE (INGATAN APLIKASI)
// ==========================================
const state = {
  config: {
    jumlahKolom: 6,
    jumlahAngka: 15,
    durasiDetik: 15,
  },
  soal: [],
  riwayatKolom: [],  // Menyimpan data tiap kolom: [{ terjawab: 0, benar: 0, salah: 0 }, ...]
  kolomAktif: 0,
  barisAktif: 0,
  sisaWaktu: 15,
  status: 'idle',
  timerId: null,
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
    // Siapkan catatan skor kosong untuk setiap kolom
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
// 6. TIMER & PINDAH KOLOM OTOMATIS
// ==========================================
function mulaiTimer() {
  clearInterval(state.timerId);
  state.sisaWaktu = state.config.durasiDetik;
  displayWaktu.textContent = `${state.sisaWaktu}s`;

  state.timerId = setInterval(() => {
    state.sisaWaktu--;
    displayWaktu.textContent = `${state.sisaWaktu}s`;

    if (state.sisaWaktu <= 0) {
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

  // 1. KUNCI INPUT sementara agar ketukan sisa kolom lama diabaikan
  state.status = 'transitioning';

  // 2. Pindahkan data ke kolom baru & jalankan animasi geser
  state.kolomAktif++;
  state.barisAktif = state.config.jumlahAngka - 1;
  perbaruiPosisiHorizontal();
  mulaiTimer();

  // 3. BUKA KUNCI INPUT setelah 350ms (saat animasi geser selesai)
  setTimeout(() => {
    // Pastikan tes belum selesai sebelum membuka kunci kembali
    if (state.status === 'transitioning') {
      state.status = 'running';
    }
  }, 350);
}

// ==========================================
// 7. INPUT & EFEK JAWABAN SALAH
// ==========================================
function prosesInput(inputUser) {
  if (state.status !== 'running') return;

  const kolomIni = state.soal[state.kolomAktif];
  const angkaBawah = kolomIni[state.barisAktif];
  const angkaAtas = kolomIni[state.barisAktif - 1];
  const kunciJawaban = (angkaBawah + angkaAtas) % 10;
  const isBenar = inputUser === kunciJawaban;

  // Catat ke riwayat kolom yang sedang aktif
  const dataKolom = state.riwayatKolom[state.kolomAktif];
  dataKolom.terjawab++;

  // Tampilkan angka jawaban di kanan pasangan angka
  const itemAktifEl = document.getElementById(`item-${state.kolomAktif}-${state.barisAktif}`);
  const badge = document.createElement('span');
  badge.className = isBenar ? 'answer-badge' : 'answer-badge wrong';
  badge.textContent = inputUser;
  itemAktifEl.appendChild(badge);

  if (isBenar) {
    dataKolom.benar++;
  } else {
    dataKolom.salah++;
    // Putar efek suara salah & kedipkan kotak fokus warna merah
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
// 8. ANALISIS STANDAR KRAEPELIN & GRAFIK
// ==========================================
function hitungDanTampilkanAnalisis() {
  const jumlahKolom = state.riwayatKolom.length;
  const daftarTerjawab = state.riwayatKolom.map((k) => k.terjawab);

  const totalTerjawab = daftarTerjawab.reduce((acc, val) => acc + val, 0);
  const totalBenar = state.riwayatKolom.reduce((acc, k) => acc + k.benar, 0);
  const totalSalah = state.riwayatKolom.reduce((acc, k) => acc + k.salah, 0);

  // 1. PANKER (Kecepatan): Rata-rata soal terjawab per kolom
  const panker = (totalTerjawab / jumlahKolom).toFixed(1);

  // 2. TIANKER (Ketelitian): Persentase akurasi & total kesalahan
  const akurasi = totalTerjawab > 0 ? Math.round((totalBenar / totalTerjawab) * 100) : 0;

  // 3. JANKER (Keajegan/Stabilitas): Selisih kolom tertinggi & terendah (max - min)
  // Semakin kecil selisihnya, semakin ajeg/stabil ritme kerjanya
  const maxJawab = Math.max(...daftarTerjawab);
  const minJawab = Math.min(...daftarTerjawab);
  const janker = maxJawab - minJawab;
  let kategoriJanker = 'Stabil';
  if (janker > 5) kategoriJanker = 'Fluktuatif';
  else if (janker > 2) kategoriJanker = 'Cukup Stabil';

  // 4. HANKER (Ketahanan): Bandingkan rata-rata paruh pertama vs paruh kedua kolom
  const titikTengah = Math.floor(jumlahKolom / 2);
  const paruhAwal = daftarTerjawab.slice(0, titikTengah);
  const paruhAkhir = daftarTerjawab.slice(titikTengah);

  const rataAwal = paruhAwal.reduce((a, b) => a + b, 0) / (paruhAwal.length || 1);
  const rataAkhir = paruhAkhir.reduce((a, b) => a + b, 0) / (paruhAkhir.length || 1);
  const selisihTren = rataAkhir - rataAwal;

  let statusHanker = 'Stabil';
  if (selisihTren > 0.5) statusHanker = 'Meningkat';
  else if (selisihTren < -0.5) statusHanker = 'Menurun';

  // Tampilkan ke 4 kartu HTML
  document.getElementById('val-panker').textContent = panker;
  document.getElementById('desc-panker').textContent = `Total ${totalTerjawab} terjawab`;

  document.getElementById('val-tianker').textContent = `${akurasi}%`;
  document.getElementById('desc-tianker').textContent = `${totalSalah} kesalahan`;

  document.getElementById('val-janker').textContent = janker;
  document.getElementById('desc-janker').textContent = `${kategoriJanker} (Min ${minJawab}, Max ${maxJawab})`;

  document.getElementById('val-hanker').textContent = statusHanker;
  document.getElementById('desc-hanker').textContent = `Awal ${rataAwal.toFixed(1)} → Akhir ${rataAkhir.toFixed(1)}`;

  // Gambar Grafik Batang per Kolom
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

// ==========================================
// 9. ALUR MULAI & SELESAI TES
// ==========================================
function mulaiTes() {
  // Aktifkan AudioContext saat user mengklik tombol Mulai (aturan wajib browser)
  siapkanAudio();

  state.config.jumlahKolom = parseInt(inputKolom.value, 10) || 6;
  state.config.jumlahAngka = parseInt(inputBaris.value, 10) || 15;
  state.config.durasiDetik = parseInt(inputWaktu.value, 10) || 15;

  state.kolomAktif = 0;
  state.barisAktif = state.config.jumlahAngka - 1;
  state.status = 'running';

  generateSoal();
  renderSemuaKolom();
  perbaruiPosisiHorizontal();

  setupScreen.classList.add('hidden');
  resultScreen.classList.add('hidden');
  testScreen.classList.remove('hidden');

  mulaiTimer();
}

function selesaikanTes() {
  clearInterval(state.timerId);
  state.status = 'finished';

  hitungDanTampilkanAnalisis();

  testScreen.classList.add('hidden');
  resultScreen.classList.remove('hidden');
}

// ==========================================
// 10. EVENT LISTENER
// ==========================================
btnMulai.addEventListener('click', mulaiTes);

btnUlang.addEventListener('click', () => {
  resultScreen.classList.add('hidden');
  setupScreen.classList.remove('hidden');
});

window.addEventListener('keydown', (e) => {
  if (e.repeat) return; // Cegah input beruntun jika tombol tidak sengaja ditahan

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