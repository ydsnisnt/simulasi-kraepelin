export const TINGGI_ANGKA = 60;
export const LEBAR_KOLOM = 100;
export const JARAK_KOLOM = 30;

export const STORAGE_KEY = 'kraepelin_riwayat_skor';
export const LAST_RESULT_KEY = 'kraepelin_hasil_terakhir';
export const CONFIG_KEY = 'kraepelin_pengaturan';
export const STREAK_KEY = 'kraepelin_streak';

export const state = {
  config: {
    namaPengguna: 'Peserta Latihan',
    jumlahKolom: 5,
    jumlahAngka: 15,
    durasiDetik: 15,
    modeKesalahan: 'langsung',   // 'langsung' | 'akhir'
    pindahOtomatis: 'langsung',  // 'langsung' | 'tunggu'
    haptic: true,
  },
  soal: [],
  riwayatKolom: [],
  kolomAktif: 0,
  barisAktif: 0,
  sisaWaktu: 15,
  status: 'idle',                // 'idle' | 'countdown' | 'running' | 'transitioning' | 'waiting' | 'finished'
  isMuted: false,
  waktuMulaiMs: 0,
  timerId: null,
  countdownId: null,
  transitionTimeoutId: null,
  hideStatusTimeoutId: null,
};