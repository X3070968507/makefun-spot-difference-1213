// Tiny WebAudio chimes, created on first interaction (no audio files).

let ctx = null;

export function unlockAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
}

function tone(freq, at, dur, type = "sine", gain = 0.16) {
  if (!ctx) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type; osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export function playFind(streak) {
  const base = 660 * Math.pow(1.059, Math.min(streak, 8));
  tone(base, 0, 0.22); tone(base * 1.5, 0.07, 0.3);
}
export function playWrong() { tone(160, 0, 0.25, "sawtooth", 0.07); tone(120, 0.08, 0.3, "sawtooth", 0.07); }
export function playHint() { tone(1180, 0, 0.18); tone(1560, 0.1, 0.24); }
export function playWin() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.11, 0.42)); }
export function playLose() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.4, "triangle")); }
