import { state } from './state.js';

let audioCtx = null;

export function siapkanAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  // Wajib di browser HP agar audio tidak nyangkut dalam kondisi suspended
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function mainkanNada(tipe, frekuensi, durasi, volume) {
  if (state.isMuted || !audioCtx) return;

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = tipe;
  osc.frequency.setValueAtTime(frekuensi, audioCtx.currentTime);
  gain.gain.setValueAtTime(volume, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + durasi);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + durasi);
}

export function bunyiSalah() {
  mainkanNada('sawtooth', 160, 0.15, 0.12);
}

export function bunyiPindahKolom() {
  mainkanNada('sine', 660, 0.2, 0.15);
}

export function bunyiTikPeringatan() {
  mainkanNada('sine', 440, 0.07, 0.08);
}