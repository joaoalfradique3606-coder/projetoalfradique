// Uploaded MP3 soundtrack/effects, with procedural city ambience and instrument effects.
// Music and one-shot effects retain independent volume and mute controls.

import { RECORDED_TRACKS, RECORDED_EFFECTS } from './audioCatalog';
import shadowSceneMusicUrl from '../assets/audio/shadow-scene-slow.mp3';
import type { BossKind } from './types';

type TrackId = 'menu' | 'level1' | 'day' | 'sunset' | 'night' | 'green_sky' | 'world' | 'boss' | 'boss_orange' | 'boss_pink' | 'shadow_scene';

export function getBossTrackForKind(kind: BossKind): 'boss' | 'boss_orange' | 'boss_pink' {
  if (kind === 'orange_runner') return 'boss_orange';
  if (kind === 'pink_bird') return 'boss_pink';
  return 'boss';
}

const MUSIC_MUTED_KEY = 'game.music.muted';
const SFX_MUTED_KEY = 'game.sfx.muted';
const MUSIC_VOL_KEY = 'game.music.vol';
const SFX_VOL_KEY = 'game.sfx.vol';

let ctx: AudioContext | null = null;
let musicGain: GainNode | null = null; // for background music
let sfxGain: GainNode | null = null;   // for one-shot SFX
let eggBirdGain: GainNode | null = null; // efeitos especiais do ovo e filhote, independentes das configurações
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

// The active recorded background track; city ambience uses Web Audio instead.
let menuAudio: HTMLAudioElement | null = null;
const shadowLaughUrl = '/audio/shadow-laugh-deep-sarcastic.mp3';
let shadowLaughAudio: HTMLAudioElement | null = null;
const activeEffects = new Map<HTMLAudioElement, number>();
const EFFECT_GAIN: Partial<Record<keyof typeof RECORDED_EFFECTS, number>> = {
  jump: 0.55,
};
function applyMenuAudioVolume() {
  if (menuAudio) menuAudio.volume = musicMuted ? 0 : Math.max(0, Math.min(1, musicVolume * (currentTrack === 'menu' ? 2.4 : 1)));
}

function applyMusicGain() {
  if (musicGain && ctx) musicGain.gain.setTargetAtTime(musicMuted ? 0 : musicVolume, ctx.currentTime, 0.05);
  applyMenuAudioVolume();
}
function applySfxGain() {
  if (sfxGain && ctx) sfxGain.gain.value = sfxMuted ? 0 : sfxVolume;
  activeEffects.forEach((gain, audio) => { audio.volume = sfxMuted ? 0 : Math.min(1, sfxVolume * gain); });
}

function playRecordedEffect(effect: keyof typeof RECORDED_EFFECTS) {
  if (sfxMuted || sfxVolume <= 0 || typeof Audio === 'undefined') return;
  // Bound simultaneous sounds, while allowing quick coin pickups to overlap.
  if (activeEffects.size >= 12) {
    const oldest = activeEffects.keys().next().value;
    if (oldest) { oldest.pause(); activeEffects.delete(oldest); }
  }
  const gain = EFFECT_GAIN[effect] ?? 1;
  const audio = new Audio(RECORDED_EFFECTS[effect]);
  audio.volume = Math.min(1, sfxVolume * gain);
  activeEffects.set(audio, gain);
  const cleanup = () => { activeEffects.delete(audio); };
  audio.addEventListener('ended', cleanup, { once: true });
  audio.addEventListener('error', cleanup, { once: true });
  audio.play().catch(cleanup);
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
      eggBirdGain = ctx.createGain();
      eggBirdGain.gain.value = 1;
      eggBirdGain.connect(ctx.destination);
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
  if (currentTrack === track && menuAudio && !menuAudio.paused) return;
  if (currentTrack === track && stopFn) return;
  stop();

  if (track !== 'world') {
    currentTrack = track;
    const audio = new Audio(RECORDED_TRACKS[track]);
    menuAudio = audio;
    audio.loop = true;
    audio.preload = 'auto';
    applyMenuAudioVolume();
    let cancelled = false;
    const resume = () => {
      if (!cancelled && currentTrack === track) audio.play().catch(() => {});
    };
    stopFn = () => {
      cancelled = true;
      document.removeEventListener('pointerdown', resume);
      document.removeEventListener('keydown', resume);
    };
    audio.play().catch(() => {
      if (cancelled) return;
      document.addEventListener('pointerdown', resume, { once: true });
      document.addEventListener('keydown', resume, { once: true });
    });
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

  const secPerBeat = 60 / 76;

  let cancelled = false;
  const loopOnce = () => {
    if (cancelled || !ac || !tg) return;
    const start = ac.currentTime + 0.05;
    const endLead = scheduleVoice(ac, tg, WORLD_LEAD, start, secPerBeat, 'sine', 0.09);
    const endBass = scheduleVoice(ac, tg, WORLD_BASS, start, secPerBeat, 'sawtooth', 0.05);
    const loopEnd = Math.max(endLead, endBass);
    const wait = (loopEnd - ac.currentTime) * 1000 - 40;
    const id = window.setTimeout(loopOnce, Math.max(200, wait));
    stopFn = () => { cancelled = true; window.clearTimeout(id); };
  };
  loopOnce();
}

export function stop() {
  if (menuAudio) { try { menuAudio.pause(); menuAudio.currentTime = 0; } catch {} }
  menuAudio = null;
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

/** Som curto e crocante para cada pisada no ovo. */
export function playEggCrackSfx() {
  const ac = ensureCtx();
  if (!ac || !eggBirdGain) return;
  const now = ac.currentTime;
  const duration = 0.085;
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * duration), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const fade = 1 - i / data.length;
    data[i] = (Math.random() * 2 - 1) * fade * fade;
  }
  const noise = ac.createBufferSource();
  const filter = ac.createBiquadFilter();
  const gain = ac.createGain();
  noise.buffer = buffer;
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2400, now);
  filter.frequency.exponentialRampToValueAtTime(500, now + duration);
  gain.gain.setValueAtTime(0.95, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  noise.connect(filter).connect(gain).connect(eggBirdGain);
  noise.start(now);
  noise.stop(now + duration);
  specialSfxOsc('triangle', 900, 120, 0.16, 0.72);
}

/** Oscilador dos efeitos especiais: volume fixo, fora do controle de SFX. */
function specialSfxOsc(type: OscillatorType, startFreq: number, endFreq: number, dur: number, gain: number, delay = 0) {
  const ac = ensureCtx();
  if (!ac || !eggBirdGain) return;
  const now = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(startFreq, now);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(gain, now + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  o.connect(g).connect(eggBirdGain);
  o.start(now); o.stop(now + dur + 0.02);
}

/** Piadinho agudo em duas notas para o filhote recém-nascido. */
export function playBirdChirpSfx() {
  specialSfxOsc('sine', 1450, 2800, 0.16, 0.92);
  specialSfxOsc('sine', 2800, 1550, 0.18, 0.88, 0.14);
  specialSfxOsc('triangle', 1900, 3100, 0.14, 0.82, 0.32);
}

export function playJumpSfx() {
  playRecordedEffect('jump');
}

export function playSpringSfx() { playRecordedEffect('spring'); }

export function playBlockHitSfx(question = false) {
  playRecordedEffect(question ? 'question' : 'concrete');
}

export function playStompSfx() {
  playAlienKillSfx();
}

let lastEnemySoundAt = -Infinity;
export function playAlienKillSfx() {
  const now = performance.now();
  if (now - lastEnemySoundAt < 40) return;
  lastEnemySoundAt = now;
  playRecordedEffect('enemy');
}

export function playDamageSfx() {
  sfxOsc('square', 180, 65, 0.22, 0.22);
  sfxOsc('sawtooth', 95, 45, 0.28, 0.12, 0.04);
}

/** Plays the selected deep, sarcastic laugh after the shadow enemy vanishes. */
export function playShadowVanishSfx() {
  if (sfxMuted || sfxVolume <= 0 || typeof Audio === 'undefined') return;
  const audio = shadowLaughAudio ?? new Audio(shadowLaughUrl);
  shadowLaughAudio = audio;
  audio.pause();
  audio.currentTime = 0;
  // This character cue is intentionally louder than ordinary SFX.
  audio.volume = 1;
  audio.play().catch(() => {});
}

/** Música tensa usada enquanto o Homem Sombrio permanece na cena. */
export function playShadowSceneMusic() {
  if (currentTrack === 'shadow_scene' && menuAudio && !menuAudio.paused) return;
  stop();
  currentTrack = 'shadow_scene';
  const audio = new Audio(shadowSceneMusicUrl);
  menuAudio = audio;
  audio.loop = true;
  audio.preload = 'auto';
  applyMenuAudioVolume();
  audio.play().catch(() => {});
}

export function playDeathSfx() {
  playRecordedEffect('death');
}

export function playCoinSfx() {
  playRecordedEffect('coin');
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
  playRecordedEffect('victory');
}
