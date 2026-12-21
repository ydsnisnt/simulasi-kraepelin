import { STORAGE_KEY } from './state.js';

export function ambilRiwayat() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
}

export function simpanRiwayat(dataBaru) {
  const dataLama = ambilRiwayat();
  dataLama.unshift(dataBaru); // Taruh di urutan paling atas
  const dibatasi = dataLama.slice(0, 10); // Maksimal 10 riwayat terakhir
  localStorage.setItem(STORAGE_KEY, JSON.stringify(dibatasi));
}

export function hapusSemuaRiwayat() {
  localStorage.removeItem(STORAGE_KEY);
}