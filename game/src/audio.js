// Synthesized Web Audio: no assets, no network. M toggles sound.
let ctx = null;
export let muted = false;
export function toggleMute() { muted = !muted; return muted; }
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  if (muted) return;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + dur);
  } catch { /* audio is decoration; never break the game for it */ }
}
export const sfx = {
  card: () => tone(620, 0.09, 'triangle', 0.06, 240),
  hit: () => tone(160, 0.14, 'sawtooth', 0.07, -90),
  block: () => tone(340, 0.1, 'square', 0.04, 60),
  hurt: () => tone(110, 0.2, 'sawtooth', 0.08, -50),
  gold: () => { tone(880, 0.08, 'sine', 0.06); setTimeout(() => tone(1320, 0.12, 'sine', 0.06), 70); },
  turn: () => tone(440, 0.08, 'triangle', 0.05),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.07), i * 110)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.07), i * 140)),
};
