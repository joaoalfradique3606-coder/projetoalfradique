import { useCallback, useEffect, useRef, useState } from 'react';
import { getMusicVolume, getSfxVolume, isMuted, isSfxMuted } from '../game/music';
import rhythmTheme from '../assets/audio/rhythm-theme.mp3.asset.json';
import theoPose from '../assets/portraits/theo.png.asset.json';

type Dir = 'left' | 'down' | 'up' | 'right';
const DIRS: Dir[] = ['left', 'down', 'up', 'right'];
const GLYPH: Record<Dir, string> = { left: '◀', down: '▼', up: '▲', right: '▶' };
const COLOR: Record<Dir, string> = { left: '#e879f9', down: '#38bdf8', up: '#4ade80', right: '#ef4444' };
const KEY: Record<string, Dir> = { ArrowLeft: 'left', ArrowDown: 'down', ArrowUp: 'up', ArrowRight: 'right' };

const TOTAL = 10;
const GAP_MS = 1100;      // spacing between arrows (not too fast)
const TRAVEL_MS = 2400;   // time from bottom to the target row
const WINDOW_MS = 260;    // hit tolerance

interface Note { id: number; dir: Dir; hitTime: number; judged: boolean; ok: boolean }

/** Téo's special: a Guitar-Hero-style arrow minigame. Each hit becomes one musical-note shot. */
export default function RhythmMinigame({ onFinish }: { onFinish: (hits: number) => void }) {
  const [started, setStarted] = useState(false);
  const [now, setNow] = useState(0);
  const [hits, setHits] = useState(0);
  const notesRef = useRef<Note[]>([]);
  const startRef = useRef(0);
  const acRef = useRef<AudioContext | null>(null);
  const doneRef = useRef(false);

  const strum = useCallback(() => {
    if (isSfxMuted()) return;
    try {
      if (!acRef.current) acRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      const ac = acRef.current!;
      [330, 494, 659].forEach((f, i) => {
        const o = ac.createOscillator(); const g = ac.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        const t = ac.currentTime + i * 0.03;
        g.gain.setValueAtTime(getSfxVolume() * 0.12, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
        o.connect(g); g.connect(ac.destination);
        o.start(t); o.stop(t + 0.36);
      });
    } catch {}
  }, []);

  const begin = () => {
    if (started) return;
    notesRef.current = Array.from({ length: TOTAL }, (_, i) => ({
      id: i,
      dir: DIRS[Math.floor(Math.random() * 4)],
      hitTime: 1200 + i * GAP_MS + TRAVEL_MS,
      judged: false, ok: false,
    }));
    startRef.current = performance.now();
    setStarted(true);
    const a = new Audio(rhythmTheme.url);
    a.loop = true;
    a.volume = isMuted() ? 0 : Math.min(1, getMusicVolume() * 0.5);
    a.play().catch(() => {});
    audioRef.current = a;
  };
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => () => { try { audioRef.current?.pause(); } catch {} }, []);

  // Clock
  useEffect(() => {
    if (!started) return;
    let raf = 0;
    const tick = () => {
      const t = performance.now() - startRef.current;
      setNow(t);
      let changed = false;
      for (const n of notesRef.current) {
        if (!n.judged && t > n.hitTime + WINDOW_MS) { n.judged = true; changed = true; }
      }
      if (changed) setNow(t + 0.001);
      const last = notesRef.current[TOTAL - 1];
      if (!doneRef.current && last && t > last.hitTime + WINDOW_MS + 900) {
        doneRef.current = true;
        try { audioRef.current?.pause(); } catch {}
        onFinish(notesRef.current.filter(n => n.ok).length);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [started, onFinish]);

  const press = useCallback((dir: Dir) => {
    if (!started) return;
    const t = performance.now() - startRef.current;
    const n = notesRef.current.find(x => !x.judged && x.dir === dir && Math.abs(x.hitTime - t) <= WINDOW_MS);
    if (n) { n.judged = true; n.ok = true; setHits(h => h + 1); strum(); }
  }, [started, strum]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const d = KEY[e.key];
      if (!d) return;
      e.preventDefault();
      press(d);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press]);

  const TARGET_TOP = 8; // % from top of the lane area

  return (
    <div className="fixed inset-0 z-[600] flex bg-black" style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}>
      {/* Stage with spotlight */}
      <div className="relative flex flex-1 items-end justify-center overflow-hidden">
        <div className="pointer-events-none absolute -top-10 left-1/2 h-[130%] w-[70%] -translate-x-1/2"
          style={{ background: 'radial-gradient(ellipse at top, rgba(255,255,240,0.28), rgba(255,255,240,0) 70%)' }} />
        <div className="absolute bottom-6 flex flex-col items-center gap-2">
          <div className="flex gap-1">
            {Array.from({ length: hits }).map((_, i) => (
              <span key={i} className="h-2 w-2 rounded-full bg-yellow-300 shadow-[0_0_8px_#fde047]" />
            ))}
          </div>
          <span className="text-[10px] text-yellow-300">{hits}/{TOTAL}</span>
          <img src={theoPose.url} alt="Théo" className="max-h-[46vh] object-contain" style={{ imageRendering: 'pixelated' }} />
          <div className="h-3 w-40 rounded-[50%] bg-white/10 blur-[2px]" />
        </div>
      </div>

      {/* Lanes */}
      <div className="relative w-[46%] max-w-[520px] overflow-hidden border-l border-white/10">
        <div className="absolute inset-x-0 top-0 flex justify-around px-2 pt-2">
          {DIRS.map(d => (
            <span key={d} className="text-3xl text-white/30 sm:text-4xl">{GLYPH[d]}</span>
          ))}
        </div>
        {started && notesRef.current.map(n => {
          if (n.judged && n.ok) return null;
          const dt = n.hitTime - now;
          if (dt > TRAVEL_MS || dt < -400) return null;
          const prog = 1 - dt / TRAVEL_MS; // 0 bottom -> 1 target
          const top = 100 - prog * (100 - TARGET_TOP);
          const lane = DIRS.indexOf(n.dir);
          return (
            <span key={n.id}
              className="absolute text-3xl sm:text-4xl"
              style={{
                left: `${(lane + 0.5) * 25}%`,
                top: `${top}%`,
                transform: 'translate(-50%,-50%)',
                color: COLOR[n.dir],
                textShadow: `0 0 12px ${COLOR[n.dir]}`,
              }}
            >{GLYPH[n.dir]}</span>
          );
        })}

        {/* Touch buttons */}
        <div className="absolute inset-x-0 bottom-0 flex justify-around gap-1 p-2">
          {DIRS.map(d => (
            <button key={d} onPointerDown={() => press(d)}
              className="flex h-14 flex-1 items-center justify-center rounded-lg border-2 active:scale-95"
              style={{ borderColor: COLOR[d], color: COLOR[d], background: 'rgba(255,255,255,0.05)' }}>
              {GLYPH[d]}
            </button>
          ))}
        </div>
      </div>

      {!started && (
        <button onClick={begin}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-xl border-4 border-yellow-400 bg-yellow-500/20 px-8 py-5 text-lg text-yellow-200 shadow-[0_0_40px_rgba(250,204,21,0.5)]">
          TOCAR VIOLÃO 🎸
        </button>
      )}
    </div>
  );
}
