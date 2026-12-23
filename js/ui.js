import { state, TINGGI_ANGKA, LEBAR_KOLOM, JARAK_KOLOM } from './state.js';

// Elemen Dashboard Kiri
const userNameDisplay = document.getElementById('user-name-display');
const heroPresetPill = document.getElementById('hero-preset-pill');
const nextSimCount = document.getElementById('next-sim-count');
const nextSimMeta = document.getElementById('next-sim-meta');
const nextSimMode = document.getElementById('next-sim-mode');
const statStreakBadge = document.getElementById('stat-streak-badge');
const statTotalTests = document.getElementById('stat-total-tests');
const statAvgPanker = document.getElementById('stat-avg-panker');
const statAvgAccuracy = document.getElementById('stat-avg-accuracy');
const statSpeedSpm = document.getElementById('stat-speed-spm');

// Elemen Panel Tengah
const modeSummaryText = document.getElementById('mode-summary-text');
const presetDetailLabel = document.getElementById('preset-detail-label');
const quickErrorVal = document.getElementById('quick-error-val');
const quickSwitchVal = document.getElementById('quick-switch-val');
const btnMulaiSub = document.getElementById('btn-mulai-sub');

// Elemen Area Tes
const columnsWrapper = document.getElementById('columns-wrapper');
const displayKolom = document.getElementById('display-kolom');
const focusBox = document.getElementById('focus-box');
const progressBar = document.getElementById('test-progress-bar');

// Elemen Panel Kanan & Riwayat
const historyList = document.getElementById('history-list');
const errorReviewList = document.getElementById('error-review-list');
const errorReviewSubtitle = document.getElementById('error-review-subtitle');
const resultChart = document.getElementById('result-chart');
const chartCaption = document.getElementById('chart-caption');

export function renderSemuaKolom() {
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

export function perbaruiPosisiHorizontal() {
  const langkahX = LEBAR_KOLOM + JARAK_KOLOM;
  const geserX = (LEBAR_KOLOM / 2) + (state.kolomAktif * langkahX);
  columnsWrapper.style.transform = `translateX(-${geserX}px)`;

  document.querySelectorAll('.column-track').forEach((el, idx) => {
    el.classList.toggle('active', idx === state.kolomAktif);
  });

  displayKolom.textContent = `${state.kolomAktif + 1} / ${state.config.jumlahKolom}`;
  const persenProgres = Math.round(((state.kolomAktif + 1) / state.config.jumlahKolom) * 100);
  progressBar.style.width = `${persenProgres}%`;
}

export function perbaruiPosisiVertikal() {
  const kolomAktifEl = document.getElementById(`kolom-${state.kolomAktif}`);
  const geserY = state.barisAktif * TINGGI_ANGKA;
  kolomAktifEl.style.transform = `translateY(-${geserY}px)`;
}

export function tampilkanBadgeJawaban(kolom, baris, inputUser, tandaiSalah) {
  const itemAktifEl = document.getElementById(`item-${kolom}-${baris}`);
  const badge = document.createElement('span');
  badge.className = tandaiSalah ? 'answer-badge wrong' : 'answer-badge';
  badge.textContent = inputUser;
  itemAktifEl.appendChild(badge);
}

export function efekSalahFocusBox() {
  focusBox.classList.add('flash-wrong');
  setTimeout(() => focusBox.classList.remove('flash-wrong'), 180);
}

export function resetEfekFocusBox() {
  focusBox.classList.remove('flash-wrong');
}

export function perbaruiTampilanKonfigurasi(config) {
  userNameDisplay.textContent = config.namaPengguna.trim() || 'Peserta Latihan';

  let namaMode = 'Mode Kustom';
  if (config.jumlahKolom === 5 && config.jumlahAngka === 15) namaMode = 'Mode Cepat';
  else if (config.jumlahKolom === 20 && config.jumlahAngka === 30) namaMode = 'Mode Menengah';
  else if (config.jumlahKolom === 50 && config.jumlahAngka === 45) namaMode = 'Mode Standar';

  const labelSalah = config.modeKesalahan === 'langsung' ? 'Cek Langsung' : 'Cek Akhir';
  const labelPindah = config.pindahOtomatis === 'langsung' ? 'Pindah Langsung' : 'Tunggu Waktu';

  heroPresetPill.textContent = namaMode;
  nextSimCount.textContent = String(config.jumlahKolom).padStart(2, '0');
  nextSimMeta.textContent = `${config.jumlahAngka} angka/kolom • ${config.durasiDetik} detik`;
  nextSimMode.textContent = `${labelSalah} • ${labelPindah}`;

  modeSummaryText.textContent = `${config.jumlahKolom}K × ${config.jumlahAngka}B • ${config.durasiDetik}dtk • ${labelSalah}`;
  presetDetailLabel.textContent = `${config.jumlahKolom} Kolom × ${config.jumlahAngka} Baris`;
  quickErrorVal.textContent = config.modeKesalahan === 'langsung' ? 'Langsung' : 'Di Akhir';
  quickSwitchVal.textContent = config.pindahOtomatis === 'langsung' ? 'Pindah' : 'Tunggu';
  btnMulaiSub.textContent = `${config.jumlahKolom} kolom • ${config.durasiDetik} detik/kolom`;
}

export function renderStatistikDashboard(riwayat, streak) {
  statStreakBadge.textContent = `${streak} Hari Streak`;
  statTotalTests.textContent = String(riwayat.length);

  if (riwayat.length === 0) {
    statAvgPanker.textContent = '-';
    statAvgAccuracy.textContent = '-';
    statSpeedSpm.textContent = '-';
    return;
  }

  const rataPanker = riwayat.reduce((s, r) => s + (parseFloat(r.panker) || 0), 0) / riwayat.length;
  const rataAkurasi = Math.round(riwayat.reduce((s, r) => s + (parseFloat(r.akurasi) || 0), 0) / riwayat.length);

  const daftarSpm = riwayat.filter((r) => typeof r.kecepatanPerMenit === 'number');
  const rataSpm = daftarSpm.length > 0
    ? Math.round(daftarSpm.reduce((s, r) => s + r.kecepatanPerMenit, 0) / daftarSpm.length)
    : Math.round(rataPanker * 4);

  statAvgPanker.textContent = rataPanker.toFixed(1);
  statAvgAccuracy.textContent = `${rataAkurasi}%`;
  statSpeedSpm.textContent = String(rataSpm);
}

export function renderRiwayat(daftar) {
  historyList.innerHTML = '';

  if (daftar.length === 0) {
    historyList.innerHTML = '<p class="history-empty">Belum ada riwayat latihan tersimpan.</p>';
    return;
  }

  daftar.forEach((item) => {
    const row = document.createElement('div');
    row.className = 'history-item';

    const meta = document.createElement('div');
    meta.className = 'history-meta';

    const title = document.createElement('strong');
    title.textContent = `Mode ${item.mode}`;

    const date = document.createElement('span');
    date.className = 'history-date';
    const labelModeSalah = item.modeSalah ? ` • ${item.modeSalah}` : '';
    date.textContent = `${item.tanggal}${labelModeSalah}`;

    meta.appendChild(title);
    meta.appendChild(date);

    const stats = document.createElement('div');
    stats.className = 'history-stats';

    const mainStat = document.createElement('div');
    mainStat.textContent = `Skor ${item.skorKeseluruhan ?? '-'} • ${item.akurasi}%`;

    const subStat = document.createElement('span');
    subStat.className = 'history-date';
    subStat.textContent = `Panker ${item.panker} • ${item.hanker}`;

    stats.appendChild(mainStat);
    stats.appendChild(subStat);

    row.appendChild(meta);
    row.appendChild(stats);
    historyList.appendChild(row);
  });
}

export function renderHasilAnalisis(hasil) {
  if (!hasil) {
    document.getElementById('res-overall-score').textContent = '--';
    document.getElementById('res-grade-badge').textContent = 'Siap Evaluasi';
    document.getElementById('res-benar-salah').textContent = '0 Benar • 0 Salah';
    document.getElementById('res-speed-detail').textContent = 'Kecepatan: -';
    document.getElementById('result-mode-info').textContent = 'Selesaikan 1 sesi untuk analisis lengkap';
    document.getElementById('res-accuracy-pill').textContent = '0%';
    document.getElementById('val-panker').textContent = '-';
    document.getElementById('desc-panker').textContent = 'Kecepatan';
    document.getElementById('val-tianker').textContent = '-';
    document.getElementById('desc-tianker').textContent = 'Ketelitian';
    document.getElementById('val-janker').textContent = '-';
    document.getElementById('desc-janker').textContent = 'Keajegan';
    document.getElementById('val-hanker').textContent = '-';
    document.getElementById('desc-hanker').textContent = 'Ketahanan';
    document.getElementById('res-evaluation-text').textContent =
      'Belum ada sesi simulasi yang diselesaikan. Tekan tombol Mulai Tes untuk melihat evaluasi kecepatan, ketelitian, keajegan, dan ketahanan kerja Anda.';
    chartCaption.textContent = 'Belum ada data';
    resultChart.innerHTML = '<div class="chart-empty">Grafik akan tampil otomatis setelah tes selesai.</div>';
    errorReviewSubtitle.textContent = '0 kesalahan';
    errorReviewList.innerHTML = '<p class="error-neutral">Daftar kesalahan per kolom akan muncul di sini setelah tes selesai.</p>';
    return;
  }

  document.getElementById('res-overall-score').textContent = String(hasil.skorKeseluruhan);
  document.getElementById('res-grade-badge').textContent = hasil.predikat;
  document.getElementById('res-benar-salah').textContent = `${hasil.totalBenar} Benar • ${hasil.totalSalah} Salah`;
  document.getElementById('res-speed-detail').textContent = `Kecepatan: ${hasil.kecepatanPerMenit} soal/mnt`;
  document.getElementById('result-mode-info').textContent = `${hasil.mode} • ${hasil.labelModeSalah} • ${hasil.tanggal}`;
  document.getElementById('res-accuracy-pill').textContent = `${hasil.akurasi}%`;

  document.getElementById('val-panker').textContent = hasil.panker;
  document.getElementById('desc-panker').textContent = `${hasil.totalTerjawab} terjawab`;

  document.getElementById('val-tianker').textContent = `${hasil.akurasi}%`;
  document.getElementById('desc-tianker').textContent = `${hasil.totalSalah} salah`;

  document.getElementById('val-janker').textContent = String(hasil.janker);
  document.getElementById('desc-janker').textContent = hasil.kategoriJanker;

  document.getElementById('val-hanker').textContent = hasil.statusHanker;
  document.getElementById('desc-hanker').textContent = `${hasil.rataAwal}→${hasil.rataAkhir}`;

  document.getElementById('res-evaluation-text').textContent = hasil.evaluasiTeks;

  // Render Grafik Performa per Kolom
  chartCaption.textContent = `${hasil.daftarTerjawab.length} kolom`;
  resultChart.innerHTML = '';
  const maks = Math.max(1, hasil.maksSoalPerKolom);

  hasil.daftarTerjawab.forEach((jumlah, idx) => {
    const tinggi = Math.round((jumlah / maks) * 100);
    const wrap = document.createElement('div');
    wrap.className = 'chart-bar-wrap';

    const bar = document.createElement('div');
    bar.className = 'chart-bar';
    bar.style.height = `${Math.max(6, tinggi)}%`;
    bar.title = `Kolom ${idx + 1}: ${jumlah} terjawab`;

    const label = document.createElement('span');
    label.className = 'chart-bar-label';
    label.textContent = String(idx + 1);

    wrap.appendChild(bar);
    wrap.appendChild(label);
    resultChart.appendChild(wrap);
  });

  renderRincianKesalahan(hasil.riwayatKolom);
}

export function renderRincianKesalahan(riwayatKolom) {
  errorReviewList.innerHTML = '';
  const totalSalah = riwayatKolom.reduce((acc, k) => acc + (k.detailSalah?.length || 0), 0);

  errorReviewSubtitle.textContent = totalSalah > 0 ? `${totalSalah} kesalahan` : 'Sempurna';

  if (totalSalah === 0) {
    const empty = document.createElement('p');
    empty.className = 'error-empty';
    empty.textContent = 'Tidak ada kesalahan. Semua jawaban tepat.';
    errorReviewList.appendChild(empty);
    return;
  }

  riwayatKolom.forEach((kolom, idx) => {
    if (!kolom.detailSalah || kolom.detailSalah.length === 0) return;

    const group = document.createElement('div');
    group.className = 'error-col-group';

    const heading = document.createElement('div');
    heading.className = 'error-col-title';
    heading.textContent = `Kolom ${idx + 1} (${kolom.detailSalah.length} salah)`;
    group.appendChild(heading);

    kolom.detailSalah.forEach((d) => {
      const item = document.createElement('div');
      item.className = 'error-item';

      const soalText = document.createElement('span');
      soalText.textContent = `Baris ${d.baris}: ${d.angkaBawah} + ${d.angkaAtas}`;

      const jawabWrap = document.createElement('span');
      jawabWrap.innerHTML = `Jawab: <span class="wrong-val">${d.inputUser}</span> • Kunci: <span class="correct-val">${d.kunciJawaban}</span>`;

      item.appendChild(soalText);
      item.appendChild(jawabWrap);
      group.appendChild(item);
    });

    errorReviewList.appendChild(group);
  });
}