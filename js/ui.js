import { state, TINGGI_ANGKA, LEBAR_KOLOM, JARAK_KOLOM } from './state.js';

const columnsWrapper = document.getElementById('columns-wrapper');
const displayKolom = document.getElementById('display-kolom');
const focusBox = document.getElementById('focus-box');
const historyList = document.getElementById('history-list');
const errorReviewList = document.getElementById('error-review-list');
const errorReviewSubtitle = document.getElementById('error-review-subtitle');
const statStreak = document.getElementById('stat-streak');
const statBestPanker = document.getElementById('stat-best-panker');
const modeSummaryText = document.getElementById('mode-summary-text');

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

export function renderStatistikUtama(streak, rekorPanker) {
  statStreak.textContent = `${streak} Hari`;
  statBestPanker.textContent = rekorPanker !== null ? rekorPanker : '-';
}

export function perbaruiRingkasanMode(config) {
  const labelSalah = config.modeKesalahan === 'langsung' ? 'Cek Langsung' : 'Cek Akhir';
  const labelPindah = config.pindahOtomatis === 'langsung' ? 'Pindah Langsung' : 'Tunggu Waktu';
  modeSummaryText.textContent = `${config.jumlahKolom}K × ${config.jumlahAngka}B • ${config.durasiDetik}dtk • ${labelSalah} • ${labelPindah}`;
}

export function renderRiwayat(daftar) {
  historyList.innerHTML = '';

  if (daftar.length === 0) {
    historyList.innerHTML = '<p class="history-empty">Belum ada riwayat latihan.</p>';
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
    mainStat.textContent = `Panker ${item.panker} • ${item.akurasi}%`;

    const subStat = document.createElement('span');
    subStat.className = 'history-date';
    subStat.textContent = `Ketahanan: ${item.hanker}`;

    stats.appendChild(mainStat);
    stats.appendChild(subStat);

    row.appendChild(meta);
    row.appendChild(stats);
    historyList.appendChild(row);
  });
}

export function renderRincianKesalahan(riwayatKolom) {
  errorReviewList.innerHTML = '';
  const totalSalah = riwayatKolom.reduce((acc, k) => acc + k.detailSalah.length, 0);

  errorReviewSubtitle.textContent = totalSalah > 0 ? `${totalSalah} kesalahan ditemukan` : 'Sempurna';

  if (totalSalah === 0) {
    const empty = document.createElement('p');
    empty.className = 'error-empty';
    empty.textContent = 'Tidak ada kesalahan! Semua jawaban benar.';
    errorReviewList.appendChild(empty);
    return;
  }

  riwayatKolom.forEach((kolom, idx) => {
    if (kolom.detailSalah.length === 0) return;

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
      jawabWrap.innerHTML = `Kamu: <span class="wrong-val">${d.inputUser}</span> | Benar: <span class="correct-val">${d.kunciJawaban}</span>`;

      item.appendChild(soalText);
      item.appendChild(jawabWrap);
      group.appendChild(item);
    });

    errorReviewList.appendChild(group);
  });
}