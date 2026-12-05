// =====================================================================
//  ЗВУКОВИЙ РУШІЙ (Студент 2 — ігрові механіки)
//  Усі звуки синтезуються «на льоту» через Web Audio API — жодних
//  аудіофайлів не потрібно. Осцилятор (генератор хвилі) + гучність
//  (GainNode) з плавним затуханням = короткий ефект.
// =====================================================================
const KEY = 'cs2drop_sound';
let ctx = null;
let master = null;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.6;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** Один «тон»: тип хвилі, частота (можна з ковзанням), тривалість, гучність, затримка. */
function tone({ type = 'sine', freq = 440, to = null, dur = 0.15, vol = 0.15, delay = 0 }) {
  if (!sound.enabled) return;
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** Шум (для «вжух»-ефектів). */
function noise({ dur = 0.4, vol = 0.12, from = 400, to = 3000, delay = 0 }) {
  if (!sound.enabled) return;
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + dur);
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

const chord = (notes, { type = 'triangle', step = 0.07, dur = 0.35, vol = 0.12 } = {}) =>
  notes.forEach((f, i) => tone({ type, freq: f, dur, vol, delay: i * step }));

export const sound = {
  enabled: localStorage.getItem(KEY) !== 'off',
  setEnabled(v) {
    this.enabled = v;
    localStorage.setItem(KEY, v ? 'on' : 'off');
    if (v) this.click();
  },
  click: () => tone({ type: 'square', freq: 900, to: 600, dur: 0.04, vol: 0.04 }),
  tick: () => tone({ type: 'triangle', freq: 1400, to: 380, dur: 0.035, vol: 0.07 }),
  open: () => { noise({ dur: 0.5, vol: 0.1, from: 300, to: 2500 }); tone({ type: 'sawtooth', freq: 110, to: 220, dur: 0.35, vol: 0.05 }); },
  coin: () => chord([1318, 1760], { type: 'square', step: 0.06, dur: 0.12, vol: 0.05 }),
  lose: () => { tone({ type: 'sawtooth', freq: 260, to: 70, dur: 0.6, vol: 0.09 }); tone({ type: 'square', freq: 130, to: 60, dur: 0.6, vol: 0.04, delay: 0.05 }); },
  whoosh: () => noise({ dur: 0.7, vol: 0.09, from: 200, to: 4000 }),
  levelUp: () => chord([523, 659, 784, 1047, 1319], { type: 'square', step: 0.08, dur: 0.25, vol: 0.06 }),

  /** Звук виграшу залежить від рідкості: що рідкісніше — то «багатше». */
  win(tier) {
    switch (tier) {
      case 'rare':
      case 'contraband':
        chord([392, 523, 659, 784, 1047, 1319, 1568], { type: 'sawtooth', step: 0.09, dur: 0.6, vol: 0.07 });
        chord([196, 262, 330], { type: 'triangle', step: 0, dur: 1.4, vol: 0.1 });
        noise({ dur: 1.2, vol: 0.05, from: 2000, to: 8000, delay: 0.2 });
        break;
      case 'covert':
        chord([440, 554, 659, 880, 1109], { type: 'sawtooth', step: 0.08, dur: 0.5, vol: 0.07 });
        chord([220, 277], { type: 'triangle', step: 0, dur: 1, vol: 0.09 });
        break;
      case 'classified':
        chord([523, 659, 784, 1047], { type: 'triangle', step: 0.07, dur: 0.45, vol: 0.12 });
        break;
      case 'restricted':
        chord([440, 554, 659], { type: 'triangle', step: 0.07, dur: 0.35, vol: 0.11 });
        break;
      default:
        chord([392, 494], { type: 'triangle', step: 0.08, dur: 0.25, vol: 0.1 });
    }
  }
};
