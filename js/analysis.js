import { state } from './state.js';
import { simpanRiwayat, ambilRiwayat } from './storage.js';
import { renderRiwayat } from './ui.js';

export function hitungDanTampilkanAnalisis() {
  const jumlahKolom = state.riwayatKolom.length;
  const daftarTerjawab = state.riwayatKolom.map((k) => k.terjawab);

  const totalTerjawab = daftarTerjawab.reduce((acc, val) => acc + val, 0);
  const totalBenar = state.riwayatKolom.reduce((acc, k) => acc + k.benar, 0);
  const totalSalah = state.riwayatKolom.reduce((acc, k) => acc + k.salah, 0);

  // 1. Panker (Kecepatan)
  const panker = (totalTerjawab / jumlahKolom).toFixed(1);

  // 2. Tianker (Ketelitian)
  const akurasi = totalTerjawab > 0 ? Math.round((totalBenar / totalTerjawab) * 100) : 0;

  // 3. Janker (Keajegan)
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

  const rataAwal = paruhAwal.reduce((a, b) => a + b, 0) / (paruhAwal.length || 1);
  const rataAkhir = paruhAkhir.reduce((a, b) => a + b, 0) / (paruhAkhir.length || 1);
  const selisihTren = rataAkhir - rataAwal;

  let statusHanker = 'Stabil';
  if (selisihTren > 0.5) statusHanker = 'Meningkat';
  else if (selisihTren < -0.5) statusHanker = 'Menurun';

  // Tampilkan ke HTML
  document.getElementById('val-panker').textContent = panker;
  document.getElementById('desc-panker').textContent = `Total ${totalTerjawab} terjawab`;

  document.getElementById('val-tianker').textContent = `${akurasi}%`;
  document.getElementById('desc-tianker').textContent = `${totalSalah} kesalahan`;

  document.getElementById('val-janker').textContent = janker;
  document.getElementById('desc-janker').textContent = `${kategoriJanker} (Min ${minJawab}, Max ${maxJawab})`;

  document.getElementById('val-hanker').textContent = statusHanker;
  document.getElementById('desc-hanker').textContent = `Awal ${rataAwal.toFixed(1)} → Akhir ${rataAkhir.toFixed(1)}`;

  // Simpan ke localStorage & perbarui daftar di layar awal
  simpanRiwayat({
    tanggal: new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }),
    mode: `${state.config.jumlahKolom}K × ${state.config.jumlahAngka}B`,
    panker,
    akurasi,
    hanker: statusHanker,
  });
  renderRiwayat(ambilRiwayat());

  // Gambar Grafik Batang
  const chartContainer = document.getElementById('result-chart');
  chartContainer.innerHTML = '';
  const maksSoalPerKolom = state.config.jumlahAngka - 1;

  daftarTerjawab.forEach((jumlah, idx) => {
    const persentaseTinggi = Math.round((jumlah / maksSoalPerKolom) * 100);
    const wrap = document.createElement('div');
    wrap.className = 'chart-bar-wrap';

    const bar = document.createElement('div');
    bar.className = 'chart-bar';
    bar.style.height = `${persentaseTinggi}%`;
    bar.title = `Kolom ${idx + 1}: ${jumlah} terjawab`;

    const label = document.createElement('span');
    label.className = 'chart-bar-label';
    label.textContent = idx + 1;

    wrap.appendChild(bar);
    wrap.appendChild(label);
    chartContainer.appendChild(wrap);
  });
}