import { STORAGE_KEY } from './state.js';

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
  const dibatasi = dataLama.slice(0, 10);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(dibatasi));
}

export function hapusSemuaRiwayat() {
  localStorage.removeItem(STORAGE_KEY);
}