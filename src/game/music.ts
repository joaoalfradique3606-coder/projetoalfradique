// Procedural chiptune music using Web Audio API.
// Two tracks — 'menu' and 'level1' — with independent music / SFX volume controls.

import menuThemeAsset from '../assets/audio/menu-theme.mp3.asset.json';

type TrackId = 'menu' | 'level1' | 'day' | 'sunset' | 'night' | 'world' | 'boss';

const MUSIC_MUTED_KEY = 'game.music.muted';
const SFX_MUTED_KEY = 'game.sfx.muted';
const MUSIC_VOL_KEY = 'game.music.vol';
const SFX_VOL_KEY = 'game.sfx.vol';

let ctx: AudioContext | null = null;
let musicGain: GainNode | null = null; // for background music
let sfxGain: GainNode | null = null;   // for one-shot SFX
let currentTrack: TrackId | null = null;
let stopFn: (() => void) | null = null;

let musicMuted = false;
let sfxMuted = false;
let musicVolume = 0.18;
let sfxVolume = 0.6;

try { musicMuted = localStorage.getItem(MUSIC_MUTED_KEY) === '1'; } catch {}
try { sfxMuted = localStorage.getItem(SFX_MUTED_KEY) === '1'; } catch {}
try { const v = parseFloat(localStorage.getItem(MUSIC_VOL_KEY) || ''); if (!isNaN(v)) musicVolume = Math.max(0, Math.min(1, v)); } catch {}
try { const v = parseFloat(localStorage.getItem(SFX_VOL_KEY) || ''); if (!isNaN(v)) sfxVolume = Math.max(0, Math.min(1, v)); } catch {}

const musicListeners = new Set<(m: boolean) => void>();
const sfxListeners = new Set<(m: boolean) => void>();
const musicVolListeners = new Set<(v: number) => void>();
const sfxVolListeners = new Set<(v: number) => void>();

export function onMuteChange(cb: (m: boolean) => void) { musicListeners.add(cb); return () => { musicListeners.delete(cb); }; }
export function onSfxMuteChange(cb: (m: boolean) => void) { sfxListeners.add(cb); return () => { sfxListeners.delete(cb); }; }
export function onMusicVolumeChange(cb: (v: number) => void) { musicVolListeners.add(cb); return () => { musicVolListeners.delete(cb); }; }
export function onSfxVolumeChange(cb: (v: number) => void) { sfxVolListeners.add(cb); return () => { sfxVolListeners.delete(cb); }; }

export function isMuted() { return musicMuted; }
export function isSfxMuted() { return sfxMuted; }
export function getMusicVolume() { return musicVolume; }
export function getSfxVolume() { return sfxVolume; }

// Real recorded menu theme (mp3) — plays through an <audio> element.
let menuAudio: HTMLAudioElement | null = null;
function applyMenuAudioVolume() {
  if (menuAudio) menuAudio.volume = musicMuted ? 0 : Math.max(0, Math.min(1, musicVolume * 2.4));
}

function applyMusicGain() {
  if (musicGain && ctx) musicGain.gain.setTargetAtTime(musicMuted ? 0 : musicVolume, ctx.currentTime, 0.05);
  applyMenuAudioVolume();
}
function applySfxGain() {
  if (sfxGain && ctx) sfxGain.gain.value = sfxMuted ? 0 : sfxVolume;
}

export function setMuted(m: boolean) {
  musicMuted = m;
  try { localStorage.setItem(MUSIC_MUTED_KEY, m ? '1' : '0'); } catch {}
  applyMusicGain();
  musicListeners.forEach(cb => cb(m));
}
export function toggleMuted() { setMuted(!musicMuted); }

export function setSfxMuted(m: boolean) {
  sfxMuted = m;
  try { localStorage.setItem(SFX_MUTED_KEY, m ? '1' : '0'); } catch {}
  applySfxGain();
  sfxListeners.forEach(cb => cb(m));
}
export function toggleSfxMuted() { setSfxMuted(!sfxMuted); }

export function setMusicVolume(v: number) {
  musicVolume = Math.max(0, Math.min(1, v));
  try { localStorage.setItem(MUSIC_VOL_KEY, String(musicVolume)); } catch {}
  applyMusicGain();
  musicVolListeners.forEach(cb => cb(musicVolume));
}
export function setSfxVolume(v: number) {
  sfxVolume = Math.max(0, Math.min(1, v));
  try { localStorage.setItem(SFX_VOL_KEY, String(sfxVolume)); } catch {}
  applySfxGain();
  sfxVolListeners.forEach(cb => cb(sfxVolume));
}

function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    try {
      const AC = (window.AudioContext || (window as any).webkitAudioContext);
      ctx = new AC();
      musicGain = ctx.createGain();
      musicGain.gain.value = musicMuted ? 0 : musicVolume;
      musicGain.connect(ctx.destination);
      sfxGain = ctx.createGain();
      sfxGain.gain.value = sfxMuted ? 0 : sfxVolume;
      sfxGain.connect(ctx.destination);
    } catch { return null; }
  }
  if (ctx.state === 'suspended') { ctx.resume().catch(() => {}); }
  return ctx;
}

function freq(n: number) { return 440 * Math.pow(2, (n - 69) / 12); }

type Note = { p: number | null; d: number };

const MENU_LEAD: Note[] = [
  // Long, calm, non-repetitive lullaby (A-B-C-D phrases)
  { p: 76, d: 2.0 }, { p: 79, d: 1.0 }, { p: 81, d: 1.0 }, { p: 79, d: 2.0 }, { p: null, d: 1.0 },
  { p: 74, d: 1.5 }, { p: 76, d: 0.5 }, { p: 71, d: 3.0 }, { p: null, d: 1.0 },
  { p: 72, d: 1.0 }, { p: 76, d: 1.0 }, { p: 79, d: 2.0 }, { p: 78, d: 2.0 }, { p: null, d: 1.0 },
  { p: 69, d: 1.5 }, { p: 71, d: 0.5 }, { p: 72, d: 3.0 }, { p: null, d: 1.0 },
  { p: 84, d: 1.0 }, { p: 81, d: 1.0 }, { p: 79, d: 1.0 }, { p: 76, d: 1.0 }, { p: 74, d: 3.0 }, { p: null, d: 1.0 },
  { p: 67, d: 2.0 }, { p: 71, d: 2.0 }, { p: 74, d: 3.0 }, { p: null, d: 2.0 },
];
const MENU_BASS: Note[] = [
  { p: 45, d: 4 }, { p: 52, d: 3 }, { p: 50, d: 4 }, { p: 43, d: 4 }, { p: 41, d: 3 },
  { p: 48, d: 4 }, { p: 47, d: 4 }, { p: 40, d: 3 }, { p: 45, d: 4 }, { p: 43, d: 4 },
  { p: 38, d: 5 }, { p: 45, d: 5 },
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

// --- Time-of-day level themes ---
// Long, gentle procedural songs: several sections over a chord progression,
// with a seeded melody so each loop lasts ~2 minutes without repeating phrases.
function buildSong(seed: number, prog: number[][], sections: number, lowNote: number): { lead: Note[]; bass: Note[] } {
  let r = seed;
  const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  const lead: Note[] = []; const bass: Note[] = [];
  const rhythms = [[1, 1, 1, 1], [1.5, 0.5, 1, 1], [2, 1, 1], [1, 1, 2], [0.5, 0.5, 1, 2], [4]];
  for (let sec = 0; sec < sections; sec++) {
    const rest = sec % 4 === 3; // breathing section: bass + sparse melody
    for (let bar = 0; bar < prog.length * 2; bar++) {
      const chord = prog[bar % prog.length];
      bass.push({ p: chord[0] - 12, d: 2 }, { p: chord[sec % 2 ? 2 : 1] - 12, d: 2 });
      const rh = rest ? [4] : rhythms[Math.floor(rnd() * rhythms.length)];
      for (const d of rh) {
        if (rest && rnd() < 0.5) { lead.push({ p: null, d }); continue; }
        const tone = chord[Math.floor(rnd() * chord.length)] + (rnd() < 0.3 ? 12 : 0);
        lead.push({ p: Math.max(lowNote, tone + 12), d });
      }
    }
  }
  return { lead, bass };
}
// Morning/day: bright major (C-G-Am-F, F-C-Dm-G)
const DAY_SONG = buildSong(7, [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60], [53, 57, 60], [60, 64, 67], [62, 65, 69], [55, 59, 62]], 8, 67);
// Afternoon/sunset: warm (Fmaj7-Em7-Dm7-Cmaj7)
const SUNSET_SONG = buildSong(23, [[53, 57, 64], [52, 55, 62], [50, 53, 60], [48, 52, 59], [57, 60, 64], [53, 57, 60], [55, 59, 62], [48, 52, 55]], 8, 64);
// Night: calm minor (Am-F-C-G)
const NIGHT_SONG = buildSong(41, [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], 10, 64);
const DAY_LEAD = DAY_SONG.lead, DAY_BASS = DAY_SONG.bass;
const SUNSET_LEAD = SUNSET_SONG.lead, SUNSET_BASS = SUNSET_SONG.bass;
const NIGHT_LEAD = NIGHT_SONG.lead, NIGHT_BASS = NIGHT_SONG.bass;

// Boss: tense minor (Am-F-G-E)
const BOSS_SONG = buildSong(99, [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]], 6, 64);

// World map: calm, quiet ambient loop
const WORLD_LEAD: Note[] = [
  { p: 72, d: 2.0 }, { p: 76, d: 2.0 }, { p: 79, d: 2.0 }, { p: 76, d: 2.0 },
  { p: 74, d: 2.0 }, { p: 71, d: 2.0 }, { p: 69, d: 3.0 }, { p: null, d: 1.0 },
];
const WORLD_BASS: Note[] = [
  { p: 48, d: 4 }, { p: 43, d: 4 }, { p: 45, d: 4 }, { p: 47, d: 4 },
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

// Browsers block audio until the first user gesture. If the context is still
// suspended when we start a track, retry once the user interacts.
function armGestureResume(retry: () => void) {
  const handler = () => {
    document.removeEventListener('pointerdown', handler);
    document.removeEventListener('keydown', handler);
    document.removeEventListener('touchstart', handler);
    retry();
  };
  document.addEventListener('pointerdown', handler, { once: true });
  document.addEventListener('keydown', handler, { once: true });
  document.addEventListener('touchstart', handler, { once: true });
}

export function playTrack(track: TrackId) {
  if ((track as TrackId) === 'menu' && currentTrack === 'menu' && menuAudio && !menuAudio.paused) return;
  if (currentTrack === track && stopFn) return;
  stop();

  if ((track as TrackId) === 'menu') {
    currentTrack = 'menu';
    if (!menuAudio) {
      menuAudio = new Audio(menuThemeAsset.url);
      menuAudio.loop = true;
      menuAudio.preload = 'auto';
    }
    applyMenuAudioVolume();
    const pr = menuAudio.play();
    if (pr && typeof pr.catch === 'function') {
      pr.catch(() => armGestureResume(() => { currentTrack = null; playTrack('menu'); }));
    }
    return;
  }
  const ac = ensureCtx();
  if (!ac || !musicGain) { armGestureResume(() => playTrack(track)); return; }
  if (ac.state !== 'running') {
    // Don't schedule into a suspended context (notes would elapse silently).
    ac.resume().then(() => { currentTrack = null; playTrack(track); }).catch(() => {});
    armGestureResume(() => { currentTrack = null; playTrack(track); });
    return;
  }
  currentTrack = track;

  const tg = ac.createGain();
  tg.gain.value = 1;
  tg.connect(musicGain);
  trackGain = tg;

  const BPM: Record<TrackId, number> = { menu: 74, level1: 138, day: 112, sunset: 92, night: 76, world: 76, boss: 150 };
  const bpm = BPM[track];
  const secPerBeat = 60 / bpm;
  const LEADS: Record<TrackId, Note[]> = { menu: MENU_LEAD, level1: LEVEL_LEAD, day: DAY_LEAD, sunset: SUNSET_LEAD, night: NIGHT_LEAD, world: WORLD_LEAD, boss: BOSS_SONG.lead };
  const BASSES: Record<TrackId, Note[]> = { menu: MENU_BASS, level1: LEVEL_BASS, day: DAY_BASS, sunset: SUNSET_BASS, night: NIGHT_BASS, world: WORLD_BASS, boss: BOSS_SONG.bass };
  const lead = LEADS[track];
  const bass = BASSES[track];
  const leadType: OscillatorType = (track as TrackId) === 'menu' ? 'sine' : (track === 'night' || track === 'sunset' || track === 'world' ? 'sine' : 'triangle');

  let cancelled = false;
  const loopOnce = () => {
    if (cancelled || !ac || !tg) return;
    const start = ac.currentTime + 0.05;
    const endLead = scheduleVoice(ac, tg, lead, start, secPerBeat, leadType, track === 'world' ? 0.09 : (track as TrackId) === 'menu' ? 0.11 : (track === 'day' || track === 'sunset' || track === 'night') ? 0.13 : 0.25);
    const soft = track === 'day' || track === 'sunset' || track === 'night';
    const endBass = scheduleVoice(ac, tg, bass, start, secPerBeat, soft ? 'triangle' : 'sawtooth', track === 'world' ? 0.05 : (track as TrackId) === 'menu' ? 0.05 : soft ? 0.1 : 0.14);
    const loopEnd = Math.max(endLead, endBass);
    const wait = (loopEnd - ac.currentTime) * 1000 - 40;
    const id = window.setTimeout(loopOnce, Math.max(200, wait));
    stopFn = () => { cancelled = true; window.clearTimeout(id); };
  };
  loopOnce();
}

export function stop() {
  if (menuAudio) { try { menuAudio.pause(); menuAudio.currentTime = 0; } catch {} }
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

// ------- One-shot SFX (routed through sfxGain) -------

function sfxOsc(type: OscillatorType, startFreq: number, endFreq: number, dur: number, gain: number, delay = 0) {
  const ac = ensureCtx();
  if (!ac || !sfxGain) return;
  const now = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(startFreq, now);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(gain, now + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  o.connect(g).connect(sfxGain);
  o.start(now); o.stop(now + dur + 0.02);
}

export function playJumpSfx() {
  // Ascending blip
  sfxOsc('square', 380, 900, 0.18, 0.25);
}

export function playBlockHitSfx() {
  // Short thump — low square
  sfxOsc('square', 220, 140, 0.09, 0.3);
  sfxOsc('triangle', 440, 220, 0.09, 0.15, 0.005);
}

export function playStompSfx() {
  // Squishy stomp — noise + descending saw
  const ac = ensureCtx();
  if (!ac || !sfxGain) return;
  const now = ac.currentTime;
  sfxOsc('sawtooth', 300, 90, 0.22, 0.3);
  // noise burst
  const bufLen = Math.floor(ac.sampleRate * 0.15);
  const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
  const n = ac.createBufferSource();
  n.buffer = buf;
  const ng = ac.createGain();
  ng.gain.value = 0.18;
  n.connect(ng).connect(sfxGain);
  n.start(now);
}

export function playAlienKillSfx() {
  // Alien cat splat: descending zap + sparkle tail
  sfxOsc('square', 900, 180, 0.16, 0.22);
  sfxOsc('sawtooth', 520, 120, 0.24, 0.18, 0.02);
  sfxOsc('triangle', 1400, 700, 0.12, 0.14, 0.1);
}

export function playDeathSfx() {
  // Classic "you died" descending fanfare
  sfxOsc('square', 660, 660, 0.12, 0.28, 0.0);
  sfxOsc('square', 494, 494, 0.12, 0.28, 0.14);
  sfxOsc('square', 392, 392, 0.14, 0.28, 0.28);
  sfxOsc('square', 330, 110, 0.55, 0.3, 0.46);
  sfxOsc('triangle', 220, 70, 0.7, 0.2, 0.5);
}

export function playCoinSfx() {
  sfxOsc('square', 988, 1319, 0.08, 0.22);
  sfxOsc('square', 1319, 1319, 0.14, 0.22, 0.06);
}

export function playTromboneSfx() {
  const ac = ensureCtx();
  if (!ac || !sfxGain) return;
  const now = ac.currentTime;
  const dur = 1.9;

  const out = ac.createGain();
  out.gain.setValueAtTime(0, now);
  out.gain.linearRampToValueAtTime(0.55, now + 0.05);
  out.gain.setValueAtTime(0.55, now + dur - 0.25);
  out.gain.linearRampToValueAtTime(0, now + dur);
  out.connect(sfxGain);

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
    o.frequency.setValueAtTime(freq(baseMidi - 5), now);
    o.frequency.linearRampToValueAtTime(freq(baseMidi), now + 0.18);
    o.frequency.linearRampToValueAtTime(freq(baseMidi - 2), now + 0.55);
    o.frequency.linearRampToValueAtTime(freq(baseMidi), now + 0.9);
    o.frequency.linearRampToValueAtTime(freq(baseMidi + 2), now + dur - 0.2);
    g.gain.value = gain;
    o.connect(g).connect(shaper);
    o.start(now); o.stop(now + dur + 0.05);
  };
  makeSaw(48, -8, 0.5);
  makeSaw(48, +8, 0.5);
  makeSaw(36, 0, 0.35);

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

/** Short triumphant fanfare played when a level is completed. */
export function playVictoryJingle() {
  const ac = ensureCtx();
  if (!ac || !sfxGain) return;
  const now = ac.currentTime;
  const seq: [number, number, number][] = [
    // [midi, startOffset, duration]
    [72, 0.00, 0.16], [76, 0.16, 0.16], [79, 0.32, 0.16], [84, 0.48, 0.30],
    [81, 0.80, 0.16], [84, 0.96, 0.16], [88, 1.12, 0.75],
  ];
  for (const [m, off, dur] of seq) {
    for (const [type, gain, oct] of [['square', 0.22, 0], ['triangle', 0.16, -12]] as [OscillatorType, number, number][]) {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.value = freq(m + oct);
      const t = now + off;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(sfxGain);
      o.start(t); o.stop(t + dur + 0.05);
    }
  }
  // sparkle tail
  sfxOsc('square', 1319, 1976, 0.25, 0.12, 1.15);
  sfxOsc('square', 1976, 2637, 0.35, 0.10, 1.35);
}
