// Konstanta ukuran (HARUS SAMA dengan nilai di CSS)
export const TINGGI_ANGKA = 60;
export const LEBAR_KOLOM = 100;
export const JARAK_KOLOM = 30;
export const STORAGE_KEY = 'kraepelin_riwayat_skor';

// Ingatan utama aplikasi
export const state = {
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
  status: 'idle', // 'idle' | 'countdown' | 'running' | 'transitioning' | 'waiting' | 'finished'
  isMuted: false,
  timerId: null,
  countdownId: null,
};