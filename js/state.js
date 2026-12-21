export const TINGGI_ANGKA = 60;
export const LEBAR_KOLOM = 100;
export const JARAK_KOLOM = 30;

// Kunci penyimpanan di localStorage
export const STORAGE_KEY = 'kraepelin_riwayat_skor';
export const CONFIG_KEY = 'kraepelin_pengaturan';
export const THEME_KEY = 'kraepelin_tema';
export const STREAK_KEY = 'kraepelin_streak';

export const state = {
  config: {
    jumlahKolom: 5,
    jumlahAngka: 15,
    durasiDetik: 15,
    modeKesalahan: 'langsung',   // 'langsung' | 'akhir'
    pindahOtomatis: 'langsung',  // 'langsung' | 'tunggu'
    haptic: true,                // Getar halus di HP Android
  },
  soal: [],
  riwayatKolom: [],
  kolomAktif: 0,
  barisAktif: 0,
  sisaWaktu: 15,
  status: 'idle',
  isMuted: false,
  timerId: null,
  countdownId: null,
  transitionTimeoutId: null,
  hideStatusTimeoutId: null,
};