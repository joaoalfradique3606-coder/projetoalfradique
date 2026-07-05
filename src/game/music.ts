// Procedural chiptune music using Web Audio API.
// Two tracks — 'menu' and 'level1' — with a global mute toggle persisted in localStorage.

type TrackId = 'menu' | 'level1';

const STORAGE_KEY = 'game.music.muted';

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let currentTrack: TrackId | null = null;
let stopFn: (() => void) | null = null;
let muted = false;

// Read initial mute state
try { muted = localStorage.getItem(STORAGE_KEY) === '1'; } catch {}

const listeners = new Set<(m: boolean) => void>();
export function onMuteChange(cb: (m: boolean) => void) {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}
function emit() { listeners.forEach(cb => cb(muted)); }

export function isMuted() { return muted; }

export function setMuted(m: boolean) {
  muted = m;
  try { localStorage.setItem(STORAGE_KEY, m ? '1' : '0'); } catch {}
  if (masterGain && ctx) {
    masterGain.gain.setTargetAtTime(m ? 0 : 0.18, ctx.currentTime, 0.05);
  }
  emit();
}

export function toggleMuted() { setMuted(!muted); }

function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    try {
      const AC = (window.AudioContext || (window as any).webkitAudioContext);
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.18;
      masterGain.connect(ctx.destination);
    } catch { return null; }
  }
  if (ctx.state === 'suspended') { ctx.resume().catch(() => {}); }
  return ctx;
}

// note → frequency (Hz). n is a MIDI-ish number where 69 = A4.
function freq(n: number) { return 440 * Math.pow(2, (n - 69) / 12); }

type Note = { p: number | null; d: number }; // pitch (midi) or null=rest, duration in beats

const MENU_LEAD: Note[] = [
  { p: 76, d: 0.5 }, { p: 79, d: 0.5 }, { p: 81, d: 0.5 }, { p: 84, d: 0.5 },
  { p: 83, d: 1.0 }, { p: 79, d: 0.5 }, { p: 81, d: 0.5 },
  { p: 76, d: 0.5 }, { p: 79, d: 0.5 }, { p: 78, d: 1.0 },
  { p: 74, d: 0.5 }, { p: 76, d: 0.5 }, { p: 79, d: 1.0 },
  { p: 71, d: 2.0 },
];
const MENU_BASS: Note[] = [
  { p: 45, d: 1 }, { p: 52, d: 1 }, { p: 47, d: 1 }, { p: 54, d: 1 },
  { p: 45, d: 1 }, { p: 52, d: 1 }, { p: 43, d: 1 }, { p: 50, d: 1 },
];

const LEVEL_LEAD: Note[] = [
  { p: 72, d: 0.25 }, { p: 76, d: 0.25 }, { p: 79, d: 0.5 },
  { p: 76, d: 0.25 }, { p: 79, d: 0.25 }, { p: 84, d: 0.5 },
  { p: 83, d: 0.5 }, { p: 79, d: 0.5 }, { p: 76, d: 0.5 }, { p: 72, d: 0.5 },
  { p: 74, d: 0.25 }, { p: 76, d: 0.25 }, { p: 77, d: 0.5 },
  { p: 76, d: 0.25 }, { p: 74, d: 0.25 }, { p: 72, d: 1.0 },
  { p: null, d: 0.5 },
];
const LEVEL_BASS: Note[] = [
  { p: 48, d: 0.5 }, { p: 55, d: 0.5 }, { p: 48, d: 0.5 }, { p: 55, d: 0.5 },
  { p: 50, d: 0.5 }, { p: 57, d: 0.5 }, { p: 50, d: 0.5 }, { p: 57, d: 0.5 },
  { p: 53, d: 0.5 }, { p: 60, d: 0.5 }, { p: 53, d: 0.5 }, { p: 60, d: 0.5 },
  { p: 43, d: 0.5 }, { p: 50, d: 0.5 }, { p: 43, d: 0.5 }, { p: 50, d: 0.5 },
];

function scheduleVoice(
  ac: AudioContext, out: GainNode, notes: Note[], startAt: number, secPerBeat: number,
  type: OscillatorType, gain: number
): number {
  let t = startAt;
  for (const n of notes) {
    const dur = n.d * secPerBeat;
    if (n.p !== null) {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq(n.p);
      const atk = 0.01, rel = 0.08;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(gain, t + atk);
      g.gain.setValueAtTime(gain, t + Math.max(atk, dur - rel));
      g.gain.linearRampToValueAtTime(0, t + dur);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }
    t += dur;
  }
  return t;
}

let trackGain: GainNode | null = null;

export function playTrack(track: TrackId) {
  if (currentTrack === track && stopFn) return;
  stop();
  const ac = ensureCtx();
  if (!ac || !masterGain) return;
  currentTrack = track;

  // Per-track subgain so we can silence THIS track instantly on switch
  const tg = ac.createGain();
  tg.gain.value = 1;
  tg.connect(masterGain);
  trackGain = tg;

  const bpm = track === 'menu' ? 118 : 138;
  const secPerBeat = 60 / bpm;
  const lead = track === 'menu' ? MENU_LEAD : LEVEL_LEAD;
  const bass = track === 'menu' ? MENU_BASS : LEVEL_BASS;
  const leadType: OscillatorType = track === 'menu' ? 'square' : 'triangle';

  let cancelled = false;
  const loopOnce = () => {
    if (cancelled || !ac || !tg) return;
    const start = ac.currentTime + 0.05;
    const endLead = scheduleVoice(ac, tg, lead, start, secPerBeat, leadType, 0.25);
    const endBass = scheduleVoice(ac, tg, bass, start, secPerBeat, 'sawtooth', 0.14);
    const loopEnd = Math.max(endLead, endBass);
    const wait = (loopEnd - ac.currentTime) * 1000 - 40;
    const id = window.setTimeout(loopOnce, Math.max(200, wait));
    stopFn = () => { cancelled = true; window.clearTimeout(id); };
  };
  loopOnce();
}

export function stop() {
  if (stopFn) { stopFn(); stopFn = null; }
  if (trackGain && ctx) {
    try {
      trackGain.gain.cancelScheduledValues(ctx.currentTime);
      trackGain.gain.setValueAtTime(0, ctx.currentTime);
      const tg = trackGain;
      window.setTimeout(() => { try { tg.disconnect(); } catch {} }, 60);
    } catch {}
    trackGain = null;
  }
  currentTrack = null;
}

// ------- One-shot SFX -------
export function playTromboneSfx() {
  const ac = ensureCtx();
  if (!ac || !masterGain) return;
  const now = ac.currentTime;
  const dur = 1.9; // matches trombone anim (~2s)

  // Brass blast: two detuned sawtooths + sub square, sharp attack, growl vibrato
  const out = ac.createGain();
  out.gain.setValueAtTime(0, now);
  out.gain.linearRampToValueAtTime(0.55, now + 0.05);
  out.gain.setValueAtTime(0.55, now + dur - 0.25);
  out.gain.linearRampToValueAtTime(0, now + dur);
  out.connect(masterGain);

  // Light distortion for grit
  const shaper = ac.createWaveShaper();
  const curve = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) {
    const x = (i / 1024) * 2 - 1;
    curve[i] = Math.tanh(x * 3);
  }
  shaper.curve = curve;
  shaper.connect(out);

  const makeSaw = (baseMidi: number, detune: number, gain: number) => {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'sawtooth';
    o.detune.value = detune;
    // Punchy fanfare slide: G2 -> C3 -> Bb2 -> C3, then hold
    o.frequency.setValueAtTime(freq(baseMidi - 5), now);
    o.frequency.linearRampToValueAtTime(freq(baseMidi), now + 0.18);
    o.frequency.linearRampToValueAtTime(freq(baseMidi - 2), now + 0.55);
    o.frequency.linearRampToValueAtTime(freq(baseMidi), now + 0.9);
    o.frequency.linearRampToValueAtTime(freq(baseMidi + 2), now + dur - 0.2);
    g.gain.value = gain;
    o.connect(g).connect(shaper);
    o.start(now); o.stop(now + dur + 0.05);
  };
  makeSaw(48, -8, 0.5);   // C3
  makeSaw(48, +8, 0.5);
  makeSaw(36, 0, 0.35);   // sub C2

  // Growl vibrato
  const lfo = ac.createOscillator();
  const lfoGain = ac.createGain();
  lfo.frequency.value = 7;
  lfoGain.gain.value = 12;
  const vibTarget = ac.createGain(); // routes to detune-ish via out gain modulation
  lfo.connect(lfoGain).connect(vibTarget.gain);
  vibTarget.connect(out);
  lfo.start(now); lfo.stop(now + dur + 0.05);

  // Noise burst on attack for "brass air"
  const bufLen = Math.floor(ac.sampleRate * 0.12);
  const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
  const noise = ac.createBufferSource();
  noise.buffer = buf;
  const nG = ac.createGain();
  nG.gain.value = 0.25;
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.9;
  noise.connect(bp).connect(nG).connect(out);
  noise.start(now);
}


