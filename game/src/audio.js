// SHIFT synth audio: WebAudio only, no files. Tile clicks, combo chimes, win fanfare.
let ctx = null;
let muted = false;
let unlocked = false;
// Browsers block AudioContext before a user gesture; stay silent (and warning-free) until then.
addEventListener('pointerdown', () => { unlocked = true; }, { once: true });
addEventListener('keydown', () => { unlocked = true; }, { once: true });

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, t0, dur, type = 'sine', vol = 0.16) {
  const a = ac();
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

export function sfx(name, combo = 0) {
  if (muted || !unlocked) return;
  try {
    const a = ac();
    const t = a.currentTime;
    if (name === 'select') tone(520, t, 0.07, 'triangle', 0.08);
    else if (name === 'type') tone(700 + combo * 30, t, 0.06, 'triangle', 0.07);
    else if (name === 'good') {
      const base = 523 * Math.pow(1.059, Math.min(combo, 8));
      tone(base, t, 0.16, 'sine', 0.16);
      tone(base * 1.335, t + 0.06, 0.2, 'sine', 0.14);
    } else if (name === 'rare') {
      tone(1046, t, 0.18, 'sine', 0.15); tone(1568, t + 0.07, 0.24, 'sine', 0.13);
    } else if (name === 'bad') {
      tone(160, t, 0.2, 'sawtooth', 0.08); tone(120, t + 0.05, 0.22, 'sawtooth', 0.07);
    } else if (name === 'undo') tone(380, t, 0.1, 'triangle', 0.09);
    else if (name === 'hint') { tone(880, t, 0.12, 'sine', 0.12); tone(1174, t + 0.09, 0.16, 'sine', 0.1); }
    else if (name === 'win') {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, t + i * 0.1, 0.34, 'triangle', 0.16));
      tone(261, t, 0.7, 'sine', 0.08);
    } else if (name === 'star') tone(1568, t, 0.25, 'sine', 0.14);
  } catch (e) { /* audio unavailable: play silently */ }
}
