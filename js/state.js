// Konstanta ukuran (harus sama dengan CSS di css/test.css)
export const TINGGI_ANGKA = 60;
export const LEBAR_KOLOM = 100;
export const JARAK_KOLOM = 30;
export const STORAGE_KEY = 'kraepelin_riwayat_skor';

export const state = {
  config: {
    jumlahKolom: 5,
    jumlahAngka: 15,
    durasiDetik: 15,
    modeKesalahan: 'langsung',   // 'langsung' | 'akhir'
    pindahOtomatis: 'langsung',  // 'langsung' | 'tunggu'
  },
  soal: [],
  riwayatKolom: [],              // [{ terjawab, benar, salah, detailSalah: [] }]
  kolomAktif: 0,
  barisAktif: 0,
  sisaWaktu: 15,
  status: 'idle',                // 'idle' | 'countdown' | 'running' | 'transitioning' | 'waiting' | 'finished'
  isMuted: false,
  timerId: null,
  countdownId: null,
  transitionTimeoutId: null,
  hideStatusTimeoutId: null,
};