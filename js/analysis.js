import { state } from './state.js';
import { simpanRiwayat, simpanHasilTerakhir, ambilRiwayat, ambilStreak } from './storage.js';
import { renderRiwayat, renderStatistikDashboard, renderHasilAnalisis } from './ui.js';

function buatTeksEvaluasi({ akurasi, kategoriJanker, statusHanker, kecepatanPerMenit, totalTerjawab }) {
  if (totalTerjawab === 0) {
    return 'Belum ada jawaban yang tercatat pada sesi ini. Coba ulangi tes dengan fokus penuh pada kotak angka tengah.';
  }

  const catatanAkurasi =
    akurasi >= 95 ? 'Ketelitian sangat tinggi' :
    akurasi >= 85 ? 'Ketelitian sudah baik' :
    'Ketelitian masih perlu ditingkatkan agar tidak terburu-buru';

  const catatanStabil =
    kategoriJanker === 'Stabil' ? 'ritme kerja terjaga stabil antar kolom' :
    kategoriJanker === 'Cukup Stabil' ? 'ritme kerja cukup stabil dengan sedikit variasi' :
    'ritme antar kolom masih fluktuatif';

  const catatanTahan =
    statusHanker === 'Meningkat' ? 'dan daya tahan meningkat menjelang akhir tes.' :
    statusHanker === 'Stabil' ? 'serta daya tahan konsisten dari awal hingga akhir.' :
    'namun kecepatan sedikit menurun di paruh akhir sehingga perlu menjaga stamina fokus.';

  return `${catatanAkurasi} (${akurasi}%) dengan kecepatan rata-rata ${kecepatanPerMenit} soal/menit. Secara keseluruhan, ${catatanStabil}, ${catatanTahan}`;
}

export function hitungDanTampilkanAnalisis() {
  const jumlahKolom = state.riwayatKolom.length;
  const daftarTerjawab = state.riwayatKolom.map((k) => k.terjawab);

  const totalTerjawab = daftarTerjawab.reduce((acc, val) => acc + val, 0);
  const totalBenar = state.riwayatKolom.reduce((acc, k) => acc + k.benar, 0);
  const totalSalah = state.riwayatKolom.reduce((acc, k) => acc + k.salah, 0);

  // 1. Panker (Kecepatan rata-rata per kolom)
  const panker = (totalTerjawab / Math.max(1, jumlahKolom)).toFixed(1);

  // Kecepatan aktual dalam soal/menit
  const durasiAktualDetik = Math.max(1, Math.round((Date.now() - state.waktuMulaiMs) / 1000));
  const kecepatanPerMenit = Math.round((totalTerjawab / durasiAktualDetik) * 60);

  // 2. Tianker (Ketelitian)
  const akurasi = totalTerjawab > 0 ? Math.round((totalBenar / totalTerjawab) * 100) : 0;

  // 3. Janker (Keajegan / Stabilitas)
  const maxJawab = Math.max(...daftarTerjawab);
  const minJawab = Math.min(...daftarTerjawab);
  const janker = maxJawab - minJawab;
  let kategoriJanker = 'Stabil';
  if (janker > 5) kategoriJanker = 'Fluktuatif';
  else if (janker > 2) kategoriJanker = 'Cukup Stabil';

  // 4. Hanker (Ketahanan)
  const titikTengah = Math.floor(jumlahKolom / 2);
  const paruhAwal = daftarTerjawab.slice(0, titikTengah);
  const paruhAkhir = daftarTerjawab.slice(titikTengah);

  const rataAwal = (paruhAwal.reduce((a, b) => a + b, 0) / (paruhAwal.length || 1)).toFixed(1);
  const rataAkhir = (paruhAkhir.reduce((a, b) => a + b, 0) / (paruhAkhir.length || 1)).toFixed(1);
  const selisihTren = parseFloat(rataAkhir) - parseFloat(rataAwal);

  let statusHanker = 'Stabil';
  if (selisihTren > 0.5) statusHanker = 'Meningkat';
  else if (selisihTren < -0.5) statusHanker = 'Menurun';

  // Skor Keseluruhan (0 - 100)
  const maksSoalPerKolom = Math.max(1, state.config.jumlahAngka - 1);
  const rasioKecepatan = Math.min(1, totalTerjawab / (jumlahKolom * maksSoalPerKolom));
  const skorKecepatan = rasioKecepatan * 50;
  const skorAkurasi = (akurasi / 100) * 35;
  const skorStabilitas = totalTerjawab > 0 ? Math.max(0, 15 - janker * 2) : 0;
  const skorKeseluruhan = totalTerjawab > 0 ? Math.min(100, Math.round(skorKecepatan + skorAkurasi + skorStabilitas)) : 0;

  let predikat = 'Perlu Latihan';
  if (skorKeseluruhan >= 85) predikat = 'Sangat Baik';
  else if (skorKeseluruhan >= 70) predikat = 'Baik';
  else if (skorKeseluruhan >= 50) predikat = 'Cukup';

  const tanggal = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
  const mode = `${state.config.jumlahKolom}K × ${state.config.jumlahAngka}B`;
  const labelModeSalah = state.config.modeKesalahan === 'langsung' ? 'Cek Langsung' : 'Cek Akhir';

  const hasilLengkap = {
    tanggal,
    mode,
    labelModeSalah,
    skorKeseluruhan,
    predikat,
    totalTerjawab,
    totalBenar,
    totalSalah,
    panker,
    akurasi,
    janker,
    kategoriJanker,
    statusHanker,
    rataAwal,
    rataAkhir,
    kecepatanPerMenit,
    maksSoalPerKolom,
    daftarTerjawab,
    riwayatKolom: state.riwayatKolom,
    evaluasiTeks: buatTeksEvaluasi({
      akurasi,
      kategoriJanker,
      statusHanker,
      kecepatanPerMenit,
      totalTerjawab,
    }),
  };

  simpanHasilTerakhir(hasilLengkap);
  simpanRiwayat({
    tanggal,
    mode,
    modeSalah: labelModeSalah,
    skorKeseluruhan,
    panker,
    akurasi,
    hanker: statusHanker,
    kecepatanPerMenit,
  });

  const riwayatTerbaru = ambilRiwayat();
  renderHasilAnalisis(hasilLengkap);
  renderRiwayat(riwayatTerbaru);
  renderStatistikDashboard(riwayatTerbaru, ambilStreak());
}