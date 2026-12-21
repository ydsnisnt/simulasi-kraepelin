import { STORAGE_KEY, CONFIG_KEY, THEME_KEY, STREAK_KEY } from './state.js';

function tanggalHariIni(geserHari = 0) {
  const d = new Date();
  d.setDate(d.getDate() + geserHari);
  const tahun = d.getFullYear();
  const bulan = String(d.getMonth() + 1).padStart(2, '0');
  const hari = String(d.getDate()).padStart(2, '0');
  return `${tahun}-${bulan}-${hari}`;
}

// 1. RIWAYAT SKOR
export function ambilRiwayat() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

export function simpanRiwayat(dataBaru) {
  const dataLama = ambilRiwayat();
  dataLama.unshift(dataBaru);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(dataLama.slice(0, 10)));
  perbaruiStreak(); // Otomatis tambah streak harian saat tes selesai
}

export function hapusSemuaRiwayat() {
  localStorage.removeItem(STORAGE_KEY);
}

// 2. STREAK HARIAN & REKOR PANKER
export function ambilStreak() {
  try {
    const data = JSON.parse(localStorage.getItem(STREAK_KEY) || 'null');
    if (!data) return 0;
    const hariIni = tanggalHariIni(0);
    const kemarin = tanggalHariIni(-1);
    if (data.lastDate === hariIni || data.lastDate === kemarin) {
      return data.count || 0;
    }
    return 0;
  } catch {
    return 0;
  }
}

function perbaruiStreak() {
  const hariIni = tanggalHariIni(0);
  const kemarin = tanggalHariIni(-1);
  let data = { count: 0, lastDate: '' };

  try {
    data = JSON.parse(localStorage.getItem(STREAK_KEY) || 'null') || data;
  } catch {
    // Gunakan nilai awal
  }

  if (data.lastDate === hariIni) return;
  const countBaru = data.lastDate === kemarin ? (data.count || 0) + 1 : 1;
  localStorage.setItem(STREAK_KEY, JSON.stringify({ count: countBaru, lastDate: hariIni }));
}

export function ambilRekorPanker() {
  const riwayat = ambilRiwayat();
  if (riwayat.length === 0) return null;
  const nilai = riwayat.map((item) => parseFloat(item.panker) || 0);
  return Math.max(...nilai).toFixed(1);
}

// 3. AUTO-SAVE PENGATURAN
export function ambilPengaturan() {
  try {
    return JSON.parse(localStorage.getItem(CONFIG_KEY) || 'null');
  } catch {
    return null;
  }
}

export function simpanPengaturan(config) {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}

// 4. TEMA (LIGHT / DARK)
export function ambilTema() {
  return localStorage.getItem(THEME_KEY) || 'light';
}

export function simpanTema(tema) {
  localStorage.setItem(THEME_KEY, tema);
}