import { state, TINGGI_ANGKA, LEBAR_KOLOM, JARAK_KOLOM } from './state.js';

const columnsWrapper = document.getElementById('columns-wrapper');
const displayKolom = document.getElementById('display-kolom');
const focusBox = document.getElementById('focus-box');
const historyList = document.getElementById('history-list');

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

export function tampilkanBadgeJawaban(kolom, baris, inputUser, isBenar) {
  const itemAktifEl = document.getElementById(`item-${kolom}-${baris}`);
  const badge = document.createElement('span');
  badge.className = isBenar ? 'answer-badge' : 'answer-badge wrong';
  badge.textContent = inputUser;
  itemAktifEl.appendChild(badge);
}

export function efekSalahFocusBox() {
  focusBox.classList.add('flash-wrong');
  setTimeout(() => focusBox.classList.remove('flash-wrong'), 180);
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