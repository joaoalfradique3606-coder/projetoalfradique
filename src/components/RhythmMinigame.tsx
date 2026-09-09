import { useCallback, useEffect, useRef, useState } from 'react';
import { getMusicVolume, getSfxVolume, isMuted, isSfxMuted } from '../game/music';
import rhythmTheme from '../assets/audio/rhythm-theme.mp3.asset.json';
import guitarStage from '../assets/portraits/theo-guitar-stage.png.asset.json';

type Dir = 'left' | 'down' | 'up' | 'right';
const DIRS: Dir[] = ['left', 'down', 'up', 'right'];
const ROT: Record<Dir, number> = { left: 180, down: 90, up: -90, right: 0 };
const COLOR: Record<Dir, string> = { left: '#f472b6', down: '#38bdf8', up: '#4ade80', right: '#ef4444' };
const KEY: Record<string, Dir> = { ArrowLeft: 'left', ArrowDown: 'down', ArrowUp: 'up', ArrowRight: 'right' };

const TOTAL = 10;
const GAP_MS = 1100;      // spacing between arrows (not too fast)
const TRAVEL_MS = 2400;   // time from bottom to the target row
const WINDOW_MS = 260;    // hit tolerance
const MISS_MS = 700;      // pressing near a note but wrong = that note is lost

interface Note { id: number; dir: Dir; hitTime: number; judged: boolean; ok: boolean }

/** Thick neon arrow, DDR style. */
function Arrow({ dir, size, dim }: { dir: Dir; size: number; dim?: boolean }) {
  const c = COLOR[dir];
  return (
    <svg width={size} height={size} viewBox="0 0 100 100"
      style={{ transform: `rotate(${ROT[dir]}deg)`, filter: dim ? 'none' : `drop-shadow(0 0 10px ${c})`, opacity: dim ? 0.35 : 1 }}>
      <path
        d="M42 20 L78 50 L42 80 L42 63 L20 63 L20 37 L42 37 Z"
        fill={dim ? 'transparent' : c}
        stroke={c}
        strokeWidth={8}
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Théo's special: a Guitar-Hero-style arrow minigame. Each hit becomes one musical-note shot. */
export default function RhythmMinigame({ onFinish }: { onFinish: (hits: number) => void }) {
  const [started, setStarted] = useState(false);
  const [now, setNow] = useState(0);
  const [hits, setHits] = useState(0);
  const [flash, setFlash] = useState(0);
  const notesRef = useRef<Note[]>([]);
  const startRef = useRef(0);
  const acRef = useRef<AudioContext | null>(null);
  const doneRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const strum = useCallback((bad?: boolean) => {
    if (isSfxMuted()) return;
    try {
      if (!acRef.current) acRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      const ac = acRef.current!;
      const freqs = bad ? [110, 116] : [330, 494, 659];
      freqs.forEach((f, i) => {
        const o = ac.createOscillator(); const g = ac.createGain();
        o.type = bad ? 'sawtooth' : 'triangle'; o.frequency.value = f;
        const t = ac.currentTime + i * 0.03;
        g.gain.setValueAtTime(getSfxVolume() * (bad ? 0.08 : 0.12), t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (bad ? 0.2 : 0.35));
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

  useEffect(() => () => { try { audioRef.current?.pause(); } catch {} }, []);

  // Clock
  useEffect(() => {
    if (!started) return;
    let raf = 0;
    const tick = () => {
      const t = performance.now() - startRef.current;
      setNow(t);
      for (const n of notesRef.current) {
        if (!n.judged && t > n.hitTime + WINDOW_MS) n.judged = true;
      }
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
    const good = notesRef.current.find(x => !x.judged && x.dir === dir && Math.abs(x.hitTime - t) <= WINDOW_MS);
    if (good) {
      good.judged = true; good.ok = true;
      setHits(h => h + 1); strum();
      return;
    }
    // Wrong key / wrong timing: the closest pending note is lost
    let closest: Note | null = null;
    for (const n of notesRef.current) {
      if (n.judged) continue;
      if (Math.abs(n.hitTime - t) > MISS_MS) continue;
      if (!closest || Math.abs(n.hitTime - t) < Math.abs(closest.hitTime - t)) closest = n;
    }
    if (closest) closest.judged = true;
    strum(true);
    setFlash(performance.now());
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

  const TARGET_TOP = 12; // % from top of the lane area
  const missFlash = started && performance.now() - flash < 220;

  return (
    <div className="fixed inset-0 z-[600] bg-black" style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}>
      {/* Big guitar under the spotlight */}
      <img
        src={guitarStage.url}
        alt="Violão do Théo"
        className="pointer-events-none absolute inset-0 h-full w-full object-contain opacity-90"
      />
      <div className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at top, rgba(255,240,200,0.18), rgba(0,0,0,0.75) 75%)' }} />

      {missFlash && <div className="pointer-events-none absolute inset-0 bg-red-500/20" />}

      {/* Score */}
      {started && (
        <div className="absolute left-1/2 top-2 flex -translate-x-1/2 flex-col items-center gap-1">
          <div className="flex gap-1">
            {Array.from({ length: hits }).map((_, i) => (
              <span key={i} className="h-2 w-2 rounded-full bg-yellow-300 shadow-[0_0_8px_#fde047]" />
            ))}
          </div>
          <span className="text-[10px] text-yellow-300">{hits}/{TOTAL}</span>
        </div>
      )}

      {/* Lanes (only after starting) */}
      {started && (
        <div className="absolute inset-y-0 left-1/2 w-[min(90vw,420px)] -translate-x-1/2">
          {/* target row */}
          <div className="absolute inset-x-0 flex justify-around" style={{ top: `${TARGET_TOP}%`, transform: 'translateY(-50%)' }}>
            {DIRS.map(d => <Arrow key={d} dir={d} size={54} dim />)}
          </div>

          {notesRef.current.map(n => {
            if (n.judged) return null;
            const dt = n.hitTime - now;
            if (dt > TRAVEL_MS || dt < -400) return null;
            const prog = 1 - dt / TRAVEL_MS;
            const top = 100 - prog * (100 - TARGET_TOP);
            const lane = DIRS.indexOf(n.dir);
            return (
              <div key={n.id} className="absolute"
                style={{ left: `${(lane + 0.5) * 25}%`, top: `${top}%`, transform: 'translate(-50%,-50%)' }}>
                <Arrow dir={n.dir} size={54} />
              </div>
            );
          })}

          {/* Touch buttons */}
          <div className="absolute inset-x-0 bottom-0 flex justify-around gap-2 p-3">
            {DIRS.map(d => (
              <button key={d} onPointerDown={() => press(d)}
                className="flex h-16 flex-1 items-center justify-center rounded-xl border-2 active:scale-95"
                style={{ borderColor: COLOR[d], background: 'rgba(0,0,0,0.45)' }}>
                <Arrow dir={d} size={34} />
              </button>
            ))}
          </div>
        </div>
      )}

      {!started && (
        <button onClick={begin}
          className="absolute left-1/2 top-[14%] -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-yellow-400 bg-yellow-500/25 px-5 py-3 text-xs text-yellow-100 shadow-[0_0_30px_rgba(250,204,21,0.5)]">
          TOCAR VIOLÃO 🎸
        </button>
      )}
    </div>
  );
}
