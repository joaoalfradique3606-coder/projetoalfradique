import { useEffect, useRef, useState, useCallback } from 'react';
import { ArrowLeft, Coins } from 'lucide-react';
import { CharacterId } from '../game/types';
import { useIsMobile } from '../hooks/use-mobile';
import { LevelData, listLevels, listProgress } from '../game/levels';
import { CloudProfile, buyCharacter } from '../game/cloudProfile';
import { playTrack, stop as stopMusic, playCoinSfx } from '../game/music';
import {
  CITY_MAP_URL, MAP_W, MAP_H, WORLD_CHARACTERS,
  LEVEL_NODES, CHAR_PRICES, CHAR_LABELS, getSeenChars,
  findPath, walkableAt, snapToRoad, Dir, createRoamer, stepRoamer, RoamingCharacter,
} from '../game/worldMap';
import { WORLD_SPRITE_URLS, drawWorldCharacter } from '../game/worldSprites';

interface Props {
  profile: CloudProfile;
  character: CharacterId;
  onEnterLevel: (lvl: LevelData) => void;
  onProfileChange: (p: CloudProfile) => void;
  onBack: () => void;
}

const ZOOM = 2.6;
const SPEED = 1.4; // map px per frame
const PLAYER_H = 30;
const NPC_H = 26;

const unlockedKey = (p: CloudProfile, id: CharacterId) => {
  if (id === 'jp') return true;
  const k = (id === 'henry' ? 'hennry' : id) + 'Unlocked';
  return !!(p as any)[k];
};

export default function WorldMap({ profile, character, onEnterLevel, onProfileChange, onBack }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [levels, setLevels] = useState<LevelData[]>([]);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState<string | null>(null);
  const [shopChar, setShopChar] = useState<CharacterId | null>(null);
  const [nearLevel, setNearLevel] = useState<{ index: number; level: LevelData } | null>(null);
  const [loaded, setLoaded] = useState(false);

  const supported = WORLD_CHARACTERS.includes(character);

  const posRef = useRef({ x: LEVEL_NODES[0].x, y: LEVEL_NODES[0].y + 40 });
  const pathRef = useRef<{ x: number; y: number }[]>([]);
  const dirRef = useRef<Dir>('down');
  const bobRef = useRef(0);
  // Free movement: arrow keys (PC) + virtual analog stick (mobile)
  const keysRef = useRef<Record<string, boolean>>({});
  const joyRef = useRef({ x: 0, y: 0 });
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number } | null>(null);
  const isMobile = useIsMobile();
  const pendingRef = useRef<{ type: 'level'; index: number } | { type: 'char'; id: CharacterId } | null>(null);
  const mapImg = useRef<HTMLImageElement | null>(null);
  const spriteImages = useRef<Partial<Record<CharacterId, HTMLImageElement>>>({});
  const npcStates = useRef(new Map<CharacterId, RoamingCharacter>());
  const shopRef = useRef(shopChar); shopRef.current = shopChar;
  const encounterRef = useRef<CharacterId | null>(null);

  const flash = (t: string) => { setMsg(t); window.setTimeout(() => setMsg(m => (m === t ? null : m)), 1800); };

  // data
  useEffect(() => {
    (async () => {
      try {
        const [ls, pr] = await Promise.all([listLevels(), listProgress(profile.id)]);
        setLevels(ls);
        setCompleted(pr);
      } catch { /* ignore */ }
    })();
  }, [profile.id]);

  // saved position
  useEffect(() => {
    try {
      const raw = localStorage.getItem('world.pos');
      if (raw) {
        const p = JSON.parse(raw);
        if (typeof p?.x === 'number') posRef.current = p;
      }
    } catch {}
    const snapped = snapToRoad(posRef.current.x, posRef.current.y, 40);
    if (snapped) posRef.current = snapped;
  }, []);

  // assets
  useEffect(() => {
    let alive = true;
    let n = 0;
    const done = () => { if (++n === WORLD_CHARACTERS.length + 1 && alive) setLoaded(true); };
    const a = new Image(); a.onload = done; a.onerror = done; a.src = CITY_MAP_URL; mapImg.current = a;
    for (const id of WORLD_CHARACTERS) {
      const url = WORLD_SPRITE_URLS[id];
      if (!url) { done(); continue; }
      const image = new Image(); image.onload = done; image.onerror = done; image.src = url;
      spriteImages.current[id] = image;
    }
    return () => { alive = false; };
  }, []);

  // music
  useEffect(() => {
    playTrack('world');
    return () => { stopMusic(); };
  }, []);

  // Map each world node to a level (respects the slot chosen in the level editor)
  const nodeLevels: (LevelData | undefined)[] = LEVEL_NODES.map((_, i) => {
    const bySlot = levels.find(l => (l as any).world_slot === i + 1);
    if (bySlot) return bySlot;
    const free = levels.filter(l => !(l as any).world_slot);
    return free[i];
  });

  const completedCount = levels.filter(l => completed.has(l.id)).length;

  // Characters currently roaming the city (unlocked by progress, not yet bought)
  void completedCount;
  const roaming = getSeenChars()
    .filter(id => !unlockedKey(profile, id))
    .map(id => {
      const existing = npcStates.current.get(id);
      if (existing) return existing;
      const npc = createRoamer(id); npcStates.current.set(id, npc); return npc;
    });

  const nextLevelIndex = (() => {
    for (let i = 0; i < LEVEL_NODES.length; i++) {
      const l = nodeLevels[i];
      if (l && !completed.has(l.id)) return i;
    }
    return -1;
  })();

  // Node positions: custom (chosen in the level editor) or the default city spots
  const nodePos = LEVEL_NODES.map((n, i) => {
    const lvl = nodeLevels[i];
    const x = typeof lvl?.world_x === 'number' ? Number(lvl.world_x) : n.x;
    const y = typeof lvl?.world_y === 'number' ? Number(lvl.world_y) : n.y;
    return { x, y };
  });

  const roamingRef = useRef(roaming); roamingRef.current = roaming;
  const levelsRef = useRef(nodeLevels); levelsRef.current = nodeLevels;
  const completedRef = useRef(completed); completedRef.current = completed;
  const nextRef = useRef(nextLevelIndex); nextRef.current = nextLevelIndex;
  const nodesRef = useRef(nodePos); nodesRef.current = nodePos;

  // Arrow / WASD keys on desktop
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
      keysRef.current[e.key.toLowerCase()] = true;
    };
    const up = (e: KeyboardEvent) => { keysRef.current[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  const handleTap = useCallback((clientX: number, clientY: number) => {
    const cv = canvasRef.current; if (!cv) return;
    const rect = cv.getBoundingClientRect();
    const sx = (clientX - rect.left) * (cv.width / rect.width);
    const sy = (clientY - rect.top) * (cv.height / rect.height);
    const p = posRef.current;
    const mx = p.x + (sx - cv.width / 2) / ZOOM;
    const my = p.y + (sy - cv.height / 2) / ZOOM;

    // tapped a level marker?
    for (let i = 0; i < nodesRef.current.length; i++) {
      const n = nodesRef.current[i];
      if (Math.hypot(n.x - mx, n.y - my) < 26 && levelsRef.current[i]) {
        const target = snapToRoad(n.x, n.y, 20) || n;
        const path = findPath(p, target);
        if (path) { pathRef.current = path; pendingRef.current = null; return; }
      }
    }
    // tapped a roaming character?
    for (const r of roamingRef.current) {
      if (Math.hypot(r.spot.x - mx, r.spot.y - my) < 26) {
        const target = snapToRoad(r.spot.x, r.spot.y, 20);
        const path = target ? findPath(p, target) : null;
        if (path) { pathRef.current = path; pendingRef.current = { type: 'char', id: r.id }; return; }
      }
    }

    if (!walkableAt(mx, my)) { flash('Só pode andar na rua!'); return; }
    const path = findPath(p, { x: mx, y: my });
    if (!path) { flash('Só pode andar na rua!'); return; }
    pathRef.current = path;
    pendingRef.current = null;
  }, []);

  // render + movement loop
  useEffect(() => {
    if (!supported) return;
    const cv = canvasRef.current; if (!cv) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    let raf = 0;
    const resize = () => { cv.width = Math.floor(window.innerWidth); cv.height = Math.floor(window.innerHeight); };
    resize();
    window.addEventListener('resize', resize);

    let previousTime = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const now = performance.now();
      const dt = Math.min(0.05, (now - previousTime) / 1000); previousTime = now;
      const p = posRef.current;
      const path = pathRef.current;
      let moving = false;

      // --- direct control (keys / analog stick) wins over tap-to-walk ---
      const k = keysRef.current;
      let ix = shopRef.current ? 0 : (k['arrowright'] || k['d'] ? 1 : 0) - (k['arrowleft'] || k['a'] ? 1 : 0);
      let iy = shopRef.current ? 0 : (k['arrowdown'] || k['s'] ? 1 : 0) - (k['arrowup'] || k['w'] ? 1 : 0);
      ix += joyRef.current.x; iy += joyRef.current.y;
      const mag = Math.hypot(ix, iy);
      if (mag > 0.15) {
        pathRef.current.length = 0;
        pendingRef.current = null;
        const nx = ix / mag, ny = iy / mag;
        const step = SPEED * Math.min(1, mag);
        // Move axis by axis so walls slide instead of blocking completely.
        const tryX = p.x + nx * step;
        if (walkableAt(tryX, p.y)) p.x = tryX;
        const tryY = p.y + ny * step;
        if (walkableAt(p.x, tryY)) p.y = tryY;
        dirRef.current = Math.abs(nx) > Math.abs(ny) ? (nx > 0 ? 'right' : 'left') : (ny > 0 ? 'down' : 'up');
        moving = true;
        bobRef.current += 0.25;
        try { localStorage.setItem('world.pos', JSON.stringify(p)); } catch {}
      } else if (path.length && !shopRef.current) {
        const t = path[0];
        const dx = t.x - p.x, dy = t.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d < SPEED) { p.x = t.x; p.y = t.y; path.shift(); }
        else {
          p.x += (dx / d) * SPEED; p.y += (dy / d) * SPEED;
          dirRef.current = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        }
        moving = true;
        bobRef.current += 0.25;
        if (!path.length) {
          try { localStorage.setItem('world.pos', JSON.stringify(p)); } catch {}
          const pending = pendingRef.current;
          pendingRef.current = null;
          if (pending?.type === 'char') {
            setShopChar(pending.id);
          }
        }
      }

      const pending = pendingRef.current;
      for (const npc of roamingRef.current) {
        stepRoamer(npc, dt, shopRef.current !== null || (pending?.type === 'char' && pending.id === npc.id));
      }
      const closeNpc = roamingRef.current.find(npc => Math.hypot(npc.spot.x - p.x, npc.spot.y - p.y) < 18);
      if (!closeNpc) encounterRef.current = null;
      else if (!shopRef.current && encounterRef.current !== closeNpc.id) {
        encounterRef.current = closeNpc.id;
        pathRef.current = []; pendingRef.current = null;
        setShopChar(closeNpc.id); shopRef.current = closeNpc.id;
      }

      // camera
      const camX = p.x, camY = p.y;
      ctx.imageSmoothingEnabled = true;
      (ctx as any).imageSmoothingQuality = 'high';
      ctx.fillStyle = '#0a1020';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.save();
      ctx.translate(cv.width / 2, cv.height / 2);
      ctx.scale(ZOOM, ZOOM);
      ctx.translate(-camX, -camY);

      const mi = mapImg.current;
      if (mi?.complete && mi.naturalWidth > 0) ctx.drawImage(mi, 0, 0, MAP_W, MAP_H);

      // level markers
      const time = performance.now() / 1000;
      for (let i = 0; i < nodesRef.current.length; i++) {
        const lvl = levelsRef.current[i];
        const n = nodesRef.current[i];
        const done = lvl ? completedRef.current.has(lvl.id) : false;
        const pulse = 1 + Math.sin(time * 3 + i) * 0.06;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 11 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = !lvl ? 'rgba(90,90,110,0.85)' : done ? '#2f7fd0' : '#e0392b';
        ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), n.x, n.y + 1);
        if (lvl) {
          const label = `FASE ${i + 1} - ${lvl.name}`;
          ctx.font = 'bold 8px system-ui';
          const w = ctx.measureText(label).width + 12;
          ctx.fillStyle = 'rgba(4,10,31,0.85)';
          ctx.fillRect(n.x - w / 2, n.y - 30, w, 12);
          ctx.strokeStyle = done ? '#2f7fd0' : '#e0392b'; ctx.lineWidth = 1.5;
          ctx.strokeRect(n.x - w / 2, n.y - 30, w, 12);
          ctx.fillStyle = '#ffe9a8';
          ctx.fillText(label, n.x, n.y - 24);
        }
      }

      // roaming characters
      for (const r of roamingRef.current) {
        drawWorldCharacter(ctx, spriteImages.current[r.id], r.id, r.dir, r.moving, r.clock, r.spot.x, r.spot.y, NPC_H);
        ctx.font = 'bold 8px system-ui'; ctx.textAlign = 'center';
        ctx.fillStyle = '#ffe9a8';
        ctx.fillText(`${CHAR_LABELS[r.id] ?? r.id} ${CHAR_PRICES[r.id]}🪙`, r.spot.x, r.spot.y + 12);
      }

      // guiding arrow to next level
      const ni = nextRef.current;
      if (ni >= 0) {
        const n = nodesRef.current[ni];
        const ang = Math.atan2(n.y - p.y, n.x - p.x);
        const dist = Math.hypot(n.x - p.x, n.y - p.y);
        if (dist > 60) {
          ctx.save();
          ctx.translate(p.x + Math.cos(ang) * 42, p.y - 26 + Math.sin(ang) * 42);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(12, 0); ctx.lineTo(-8, -8); ctx.lineTo(-4, 0); ctx.lineTo(-8, 8);
          ctx.closePath();
          ctx.fillStyle = '#ffd24a'; ctx.fill();
          ctx.strokeStyle = '#5a3b00'; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.restore();
        }
      }

      // player
      drawWorldCharacter(ctx, spriteImages.current[character], character, dirRef.current, moving, bobRef.current / 15, p.x, p.y, PLAYER_H);
      ctx.restore();
      return;
    };
    loop();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, [character, supported, onEnterLevel]);

  // nearby label
  useEffect(() => {
    const id = window.setInterval(() => {
      const p = posRef.current;
      let found: { index: number; level: LevelData } | null = null;
      levelsRef.current.forEach((l, i) => {
        const n = nodesRef.current[i];
        if (l && n && Math.hypot(n.x - p.x, n.y - p.y) < 46) found = { index: i, level: l };
      });
      setNearLevel(prev => (prev?.level.id === found?.level.id ? prev : found));
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  const doBuy = async () => {
    if (!shopChar) return;
    const price = CHAR_PRICES[shopChar] ?? 100;
    const r = await buyCharacter(profile, shopChar as any, price);
    if (r.success) {
      playCoinSfx();
      onProfileChange(r.profile);
      flash(`${CHAR_LABELS[shopChar]} desbloqueado!`);
    } else {
      flash(`Moedas insuficientes (${price}🪙)`);
    }
    setShopChar(null);
  };

  if (!supported) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center gap-4 bg-[#040a1f] px-6 text-center text-white"
        style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}>
        <p className="text-[11px] leading-5 text-sky-200">
          Este personagem ainda não tem visual para explorar a cidade.
        </p>
        <p className="text-[9px] leading-4 text-yellow-300">
          Escolha JP, Hennry, Andrey, Larissa, Emily ou Davi.
        </p>
        <button onClick={onBack} className="rounded border-2 border-sky-400 bg-[#0a1230] px-3 py-2 text-[9px]">VOLTAR</button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#040a1f] text-white select-none"
      style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full touch-none"
        onPointerDown={(e) => handleTap(e.clientX, e.clientY)}
        onContextMenu={(e) => e.preventDefault()}
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-2">
        <button onClick={onBack}
          className="pointer-events-auto inline-flex items-center gap-1 rounded border-2 border-sky-400 bg-[#0a1230]/90 px-2 py-1 text-[9px]">
          <ArrowLeft className="h-3 w-3" /> MENU
        </button>
        <span className="rounded border-2 border-yellow-400/70 bg-[#0a1230]/90 px-2 py-1 text-[9px] text-yellow-300">
          <Coins className="mr-1 inline h-3 w-3" />{profile.coinBank}
        </span>
      </div>

      {nearLevel && (
        <div className="absolute bottom-6 right-5 flex flex-col items-end gap-3">
          <span className="pointer-events-none rounded-lg border-4 border-orange-400 bg-[#0a1230]/95 px-5 py-3 text-[14px] leading-5 text-orange-200 shadow-xl">
            FASE {nearLevel.index + 1} - {nearLevel.level.name}
          </span>
          <button
            onClick={() => onEnterLevel(nearLevel.level)}
            className="animate-pulse rounded-xl border-4 border-green-400 bg-[#03260f] px-10 py-6 text-[22px] tracking-widest text-green-200 shadow-2xl active:translate-y-[2px]"
          >
            JOGAR
          </button>
        </div>
      )}


      {isMobile && (
        <div
          className="absolute bottom-6 left-6 h-32 w-32 touch-none rounded-full border-4 border-sky-400/70 bg-[#0a1230]/60"
          onPointerDown={(e) => {
            (e.target as Element).setPointerCapture(e.pointerId);
            const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
            const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
            const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
            joyRef.current = { x: Math.max(-1, Math.min(1, dx)), y: Math.max(-1, Math.min(1, dy)) };
            setJoyKnob({ ...joyRef.current });
          }}
          onPointerMove={(e) => {
            if (e.buttons === 0 && e.pointerType === 'mouse') return;
            const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
            const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
            const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
            joyRef.current = { x: Math.max(-1, Math.min(1, dx)), y: Math.max(-1, Math.min(1, dy)) };
            setJoyKnob({ ...joyRef.current });
          }}
          onPointerUp={() => { joyRef.current = { x: 0, y: 0 }; setJoyKnob(null); }}
          onPointerCancel={() => { joyRef.current = { x: 0, y: 0 }; setJoyKnob(null); }}
          onContextMenu={(e) => e.preventDefault()}
        >
          <div
            className="pointer-events-none absolute h-14 w-14 rounded-full border-4 border-sky-200 bg-sky-500/80"
            style={{
              left: `calc(50% - 28px + ${(joyKnob?.x ?? 0) * 34}px)`,
              top: `calc(50% - 28px + ${(joyKnob?.y ?? 0) * 34}px)`,
            }}
          />
        </div>
      )}

      {msg && (
        <div className="pointer-events-none absolute inset-x-0 top-16 flex justify-center">
          <span className="rounded border-2 border-red-400 bg-[#2a0000]/90 px-3 py-2 text-[9px] text-red-200">{msg}</span>
        </div>
      )}

      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#040a1f] text-[10px] text-sky-300">
          CARREGANDO CIDADE...
        </div>
      )}

      {shopChar && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/70 p-6">
          <div className="w-full max-w-xs rounded-lg border-2 border-yellow-400 bg-[#0a1230] p-4 text-center">
            <p className="text-[11px] text-yellow-300">{CHAR_LABELS[shopChar]}</p>
            <p className="mt-3 text-[9px] leading-4 text-sky-200">
              Comprar por {CHAR_PRICES[shopChar]} moedas?
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <button onClick={doBuy} className="rounded border-2 border-green-400 bg-[#03260f] px-3 py-2 text-[9px] text-green-200">COMPRAR</button>
              <button onClick={() => setShopChar(null)} className="rounded border-2 border-sky-400 bg-[#0a1230] px-3 py-2 text-[9px]">SAIR</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
