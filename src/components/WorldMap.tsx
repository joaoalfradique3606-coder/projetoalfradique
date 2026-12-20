import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Coins } from 'lucide-react';
import { CharacterId } from '../game/types';
import { followPoint, worldBirdOrbitTarget, type FollowerPoint } from '../game/allyBird';
import { cityCamera } from '../game/camera';
import { Button } from '@/components/ui/button';
import { LevelData, listLevels, listProgress } from '../game/levels';
import { CloudProfile, addCoins, buyCharacter, payTaxi, saveSeenCharacters } from '../game/cloudProfile';
import { createTaxi, loadTaxiStop, startTaxi, stepTaxi, taxiFare, TaxiState } from '../game/cityTransit';
import taxistaAsset from '../assets/world/taxista.png.asset.json';
import rouletteRealityMusicUrl from '../assets/audio/roulette-reality-show.mp3';
import rouletteRealityStageUrl from '../assets/world/roulette-reality-stage.jpg';
import bossSkullPixelUrl from '../assets/world/boss-skull-pixel.svg';
import rouletteOrbPixelUrl from '../assets/world/roulette-orb-pixel.svg';
import levelNumberBubblesUrl from '../assets/world/level-number-bubbles.svg';
import taxiDownAsset from '../assets/world/taxi_down.png.asset.json';
import taxiUpAsset from '../assets/world/taxi_up.png.asset.json';
import taxiLeftAsset from '../assets/world/taxi_left.png.asset.json';
import taxiRightAsset from '../assets/world/taxi_right.png.asset.json';
import { playTrack, stop as stopMusic, playCoinSfx, playBlockHitSfx, playStompSfx } from '../game/music';
import { CITY_SPEED, collisionMove, recoil } from '../game/cityTransit';
import { TILE_SIZE } from '../game/constants';
import { recordSecretMetrics } from '../game/secretMissions';
import {
  CITY_MAP_URL, MAP_W, MAP_H, WORLD_CHARACTERS,
  LEVEL_NODES, CHAR_PRICES, CHAR_LABELS, getSeenChars, addSeenChar,
  walkableAt, snapToRoad, findPath, Dir, createRoamer, stepRoamer, RoamingCharacter,
} from '../game/worldMap';
import { WORLD_SPRITE_URLS, drawWorldCharacter } from '../game/worldSprites';
import birdWorldDownUrl from '../assets/ally-bird/world-down.png';
import birdWorldUpUrl from '../assets/ally-bird/world-up.png';
import birdWorldLeftUrl from '../assets/ally-bird/world-left.png';
import birdWorldRightUrl from '../assets/ally-bird/world-right.png';
import { getReleasedSecretCharacters } from '../game/secretMissions';
import { TOWNSFOLK_URLS, createTownsfolk, drawTownsperson } from '../game/cityTownsfolk';
import {
  CITY_ARRIVAL_MESSAGES, CITY_TUNNEL_EXIT_SECONDS, CITY_TUNNEL_START,
  CityArrivalPhase, cityArrivalPosition, markCityArrivalSeen, shouldShowCityArrival,
} from '../game/cityArrival';

interface Props {
  profile: CloudProfile;
  character: CharacterId;
  allyBirdEnabled?: boolean;
  onEnterLevel: (lvl: LevelData, alreadyDone: boolean) => void;
  onProfileChange: (p: CloudProfile) => void;
  onBack: () => void;
}

const ZOOM = 2.6;
const PLAYER_H = 30;
const NPC_H = PLAYER_H;
const ROULETTE_PRIZES = [30, 60, 100, 150, 220, 300] as const;
const ROULETTE_WEIGHTS = [35, 28, 18, 10, 6, 3] as const;
const ROULETTE_NUMBER_COLORS = ['#fef08a', '#bae6fd', '#bbf7d0', '#fed7aa', '#fecaca', '#f5d0fe'] as const;

const unlockedKey = (p: CloudProfile, id: CharacterId) => {
  if (id === 'jp') return true;
  const k = (id === 'henry' ? 'hennry' : id) + 'Unlocked';
  return !!(p as any)[k];
};

export default function WorldMap({ profile, character, allyBirdEnabled = false, onEnterLevel, onProfileChange, onBack }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [levels, setLevels] = useState<LevelData[]>([]);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState<string | null>(null);
  const [shopChar, setShopChar] = useState<CharacterId | null>(null);
  const [nearLevel, setNearLevel] = useState<{ index: number; level: LevelData } | null>(null);
  const [nearRoulette, setNearRoulette] = useState(false);
  const [rouletteOpen, setRouletteOpen] = useState(false);
  const [rouletteTransition, setRouletteTransition] = useState<'closing' | 'closed' | 'opening' | 'open' | 'exitClosing' | 'exitOpening' | null>(null);
  const [roulettePos, setRoulettePos] = useState<{ x: number; y: number } | null>(null);
  const [rouletteResult, setRouletteResult] = useState<number | null>(null);
  const [rouletteWins, setRouletteWins] = useState(0);
  const [rouletteSpinning, setRouletteSpinning] = useState(false);
  const [rouletteRotation, setRouletteRotation] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const loadedRef = useRef(false); loadedRef.current = loaded;
  const [arrivalPhase, setArrivalPhase] = useState<CityArrivalPhase | null>(() =>
    shouldShowCityArrival(profile.id) ? 'exiting' : null);
  const arrivalPhaseRef = useRef<CityArrivalPhase | null>(arrivalPhase);
  arrivalPhaseRef.current = arrivalPhase;
  const arrivalElapsedRef = useRef(0);

  const supported = WORLD_CHARACTERS.includes(character);

  const posRef = useRef({ x: LEVEL_NODES[0].x, y: LEVEL_NODES[0].y + 40 });
  const dirRef = useRef<Dir>('down');
  const bobRef = useRef(0);
  const allyBirdPosRef = useRef<FollowerPoint | null>(null);
  const allyBirdPhaseRef = useRef(0);
  const allyBirdDirRef = useRef<Dir>('left');
  const allyBirdImages = useRef<Partial<Record<Dir, HTMLImageElement>>>({});
  // Held direction buttons and keyboard share direct, collision-aware movement.
  const keysRef = useRef<Record<string, boolean>>({});
  const buttonKeysRef = useRef<Record<string, boolean>>({});
  const [heldDirections, setHeldDirections] = useState<Record<string, boolean>>({});
  const mapImg = useRef<HTMLImageElement | null>(null);
  const bossSkullImg = useRef<HTMLImageElement | null>(null);
  const rouletteOrbImg = useRef<HTMLImageElement | null>(null);
  const levelNumberBubblesImg = useRef<HTMLImageElement | null>(null);
  const spriteImages = useRef<Partial<Record<CharacterId, HTMLImageElement>>>({});
  const townsRef = useRef(createTownsfolk());
  const townImgs = useRef<HTMLImageElement[]>(TOWNSFOLK_URLS.map(u => { const im = new Image(); im.src = u; return im; }));
  const npcStates = useRef(new Map<CharacterId, RoamingCharacter>());
  const shopRef = useRef(shopChar); shopRef.current = shopChar;
  const encounterRef = useRef<CharacterId | null>(null);
  const taxiRef = useRef<TaxiState | null>(null);
  const ridingRef = useRef(false);
  const taxiImgs = useRef<Record<string, HTMLImageElement>>({});
  const driverImg = useRef<HTMLImageElement | null>(null);
  const boardRef = useRef<{ t: number; route: { x: number; y: number }[] } | null>(null);
  const [, setMapTick] = useState(0);
  const taxiTouchRef = useRef(false);
  const [taxiOpen, setTaxiOpen] = useState(false);
  const [nearTaxi, setNearTaxi] = useState(false);
  const [taxiPending, setTaxiPending] = useState<{ target: { x: number; y: number }; fare: number } | null>(null);
  const taxiOpenRef = useRef(false); taxiOpenRef.current = taxiOpen;
  const rouletteOpenRef = useRef(false); rouletteOpenRef.current = rouletteOpen;
  const rouletteTouchRef = useRef(false);
  const rouletteMusicRef = useRef<HTMLAudioElement | null>(null);
  const rouletteSpinTimerRef = useRef<number | null>(null);
  useEffect(() => { if (!taxiOpen) return; const id = setInterval(() => setMapTick(t => t + 1), 150); return () => clearInterval(id); }, [taxiOpen]);
  const profileRef = useRef(profile); profileRef.current = profile;
  const impactRef = useRef({ soundAt: 0, recoilUntil: 0, flashUntil: 0 });
  const secretDistanceRef = useRef(0);
  const rouletteWinsKey = `jp-roulette-wins-v1:${profile.id}`;

  const flash = (t: string) => { setMsg(t); window.setTimeout(() => setMsg(m => (m === t ? null : m)), 1800); };

  // data
  useEffect(() => {
    (async () => {
      try {
        const [ls, pr] = await Promise.all([listLevels(), listProgress(profile.id)]);
        setLevels(ls);
        setCompleted(pr);
      } catch { /* ignore */ }
      try { taxiRef.current = createTaxi(await loadTaxiStop()); } catch { taxiRef.current = createTaxi({ x: 715, y: 155 }); }
    })();
  }, [profile.id]);

  useEffect(() => {
    try { const raw = localStorage.getItem('jp-roulette-pos'); if (raw) setRoulettePos(JSON.parse(raw)); } catch {}
    try {
      const saved = Number(localStorage.getItem(rouletteWinsKey) || 0);
      setRouletteWins(Number.isFinite(saved) ? Math.max(0, saved) : 0);
    } catch { setRouletteWins(0); }
  }, [profile.id, rouletteWinsKey]);

  // A primeira visita sempre começa dentro do túnel; as demais retomam a posição salva.
  useEffect(() => {
    if (arrivalPhaseRef.current) {
      posRef.current = { ...CITY_TUNNEL_START };
      return;
    }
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
    for (const [d, url] of Object.entries({ down: taxiDownAsset.url, up: taxiUpAsset.url, left: taxiLeftAsset.url, right: taxiRightAsset.url })) { const im = new Image(); im.src = url; taxiImgs.current[d] = im; }
    const di = new Image(); di.src = taxistaAsset.url; driverImg.current = di;
    const skull = new Image(); skull.src = bossSkullPixelUrl; bossSkullImg.current = skull;
    const orb = new Image(); orb.src = rouletteOrbPixelUrl; rouletteOrbImg.current = orb;
    const numberedBubbles = new Image(); numberedBubbles.src = levelNumberBubblesUrl; levelNumberBubblesImg.current = numberedBubbles;
    const a = new Image(); a.onload = done; a.onerror = done; a.src = CITY_MAP_URL; mapImg.current = a;
    for (const id of WORLD_CHARACTERS) {
      const url = WORLD_SPRITE_URLS[id];
      if (!url) { done(); continue; }
      const image = new Image(); image.onload = done; image.onerror = done; image.src = url;
      spriteImages.current[id] = image;
    }
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const poses: Record<Dir, string> = {
      down: birdWorldDownUrl,
      up: birdWorldUpUrl,
      left: birdWorldLeftUrl,
      right: birdWorldRightUrl,
    };
    for (const [direction, url] of Object.entries(poses) as [Dir, string][]) {
      const image = new Image();
      image.src = url;
      allyBirdImages.current[direction] = image;
    }
    return () => { allyBirdPosRef.current = null; };
  }, []);

  // music
  useEffect(() => {
    playTrack('world');
    return () => { stopMusic(); };
  }, []);

  useEffect(() => {
    if (rouletteTransition === 'closing') {
      const timer = window.setTimeout(() => setRouletteTransition('closed'), 1400);
      return () => window.clearTimeout(timer);
    }
    if (rouletteTransition === 'closed') {
      // The game music remains audible while the curtains close. Only after
      // the room is completely hidden do we wait one second and switch to
      // the reality-show track before revealing the wheel.
      const timer = window.setTimeout(() => {
        stopMusic();
        const audio = new Audio(rouletteRealityMusicUrl);
        audio.loop = true;
        audio.volume = 0.42;
        rouletteMusicRef.current = audio;
        audio.play().catch(() => {});
        setRouletteTransition('opening');
      }, 1000);
      return () => window.clearTimeout(timer);
    }
    if (rouletteTransition === 'opening') {
      const timer = window.setTimeout(() => setRouletteTransition('open'), 900);
      return () => window.clearTimeout(timer);
    }
    if (rouletteTransition === 'exitClosing') {
      const timer = window.setTimeout(() => setRouletteTransition('exitOpening'), 1400);
      return () => window.clearTimeout(timer);
    }
    if (rouletteTransition === 'exitOpening') {
      const timer = window.setTimeout(() => {
        setRouletteOpen(false);
        setRouletteTransition(null);
        rouletteMusicRef.current?.pause();
        rouletteMusicRef.current = null;
        if (supported) playTrack('world');
      }, 900);
      return () => window.clearTimeout(timer);
    }
  }, [rouletteTransition, supported]);

  useEffect(() => () => {
    rouletteMusicRef.current?.pause();
    rouletteMusicRef.current = null;
  }, []);

  useEffect(() => () => {
    if (rouletteSpinTimerRef.current !== null) window.clearTimeout(rouletteSpinTimerRef.current);
  }, []);

  useEffect(() => {
    if (rouletteTransition !== 'open' || rouletteSpinning || rouletteResult !== null) return;
    let raf = 0;
    let previous = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(40, now - previous);
      previous = now;
      setRouletteRotation(rotation => rotation + dt * 0.018);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [rouletteTransition, rouletteSpinning, rouletteResult]);

  // Map each world node to a level (respects the slot chosen in the level editor)
  // Unlimited levels: ordered by the number chosen in the editor, then creation order
  const byWorldOrder = [...levels].sort((a, b) => {
    const sa = (a as any).world_slot ?? 9999 + (a.order_index ?? 0);
    const sb = (b as any).world_slot ?? 9999 + (b.order_index ?? 0);
    return sa - sb;
  });
  const isBossLevel = (level: LevelData | undefined) =>
    !!level && (level.isBossLevel === true || /o corredor/i.test(level.name));
  const normalLevels = byWorldOrder.filter(level => !isBossLevel(level));
  const bossLevels = byWorldOrder.filter(isBossLevel);
  const nodeLevels: (LevelData | undefined)[] = [
    ...normalLevels.slice(0, 2), ...bossLevels, ...normalLevels.slice(2),
  ];

  const completedCount = levels.filter(l => completed.has(l.id)).length;

  // Characters currently roaming the city (unlocked by progress, not yet bought)
  void completedCount;
  const releasedSecret = new Set(getReleasedSecretCharacters(profile.id));
  const seenAll = Array.from(new Set([...getSeenChars(), ...((profile.seenCharacters || []) as CharacterId[]), ...releasedSecret]));
  const roaming = seenAll
    .filter(id => !unlockedKey(profile, id) || releasedSecret.has(id))
    .map(id => {
      const existing = npcStates.current.get(id);
      if (existing) return existing;
      const npc = createRoamer(id); npcStates.current.set(id, npc); return npc;
    });

  const nextLevelIndex = (() => {
    if (profile.isAdmin) return -1;
    for (let i = 0; i < nodeLevels.length; i++) {
      const l = nodeLevels[i];
      if (l && !completed.has(l.id)) return i;
    }
    return -1;
  })();

  // Node positions: custom (chosen in the level editor) or the default city spots
  const regularPositions = normalLevels.map((lvl, i) => {
    const base = LEVEL_NODES[i % LEVEL_NODES.length];
    const fallback = { x: base.x + Math.floor(i / LEVEL_NODES.length) * 30, y: base.y };
    const rawX = typeof lvl.world_x === 'number' ? Number(lvl.world_x) : fallback.x;
    const rawY = typeof lvl.world_y === 'number' ? Number(lvl.world_y) : fallback.y;
    return { x: Math.max(20, Math.min(MAP_W - 20, rawX)), y: Math.max(20, Math.min(MAP_H - 20, rawY)) };
  });
  const bossPosition = regularPositions[1] && regularPositions[2]
    ? { x: (regularPositions[1].x + regularPositions[2].x) / 2, y: (regularPositions[1].y + regularPositions[2].y) / 2 }
    : { x: 715, y: 300 };
  const nodePos = nodeLevels.map((lvl, i) => {
    if (isBossLevel(lvl)) return bossPosition;
    const normalIndex = nodeLevels.slice(0, i).filter(item => !isBossLevel(item)).length;
    return regularPositions[normalIndex] ?? { x: 715, y: 300 };
  });

  // Keep street characters saved on the account (merge this device's list into the cloud)
  const seenKey = seenAll.slice().sort().join(',');
  useEffect(() => {
    const cloud = profile.seenCharacters || [];
    seenAll.forEach(id => addSeenChar(id));
    if (seenAll.some(id => !cloud.includes(id))) {
      saveSeenCharacters(profile, seenAll).then(() => onProfileChange({ ...profile, seenCharacters: seenAll })).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seenKey, profile.id]);
  const roamingRef = useRef(roaming); roamingRef.current = roaming;
  const levelsRef = useRef(nodeLevels); levelsRef.current = nodeLevels;
  const nodeLevelsRef = useRef(nodeLevels); nodeLevelsRef.current = nodeLevels;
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
    const clear = () => { keysRef.current = {}; buttonKeysRef.current = {}; setHeldDirections({}); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', clear);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', clear); document.removeEventListener('visibilitychange', clear); };
  }, []);

  const setDirection = (key: string, pressed: boolean) => {
    buttonKeysRef.current[key] = pressed;
    setHeldDirections(current => ({ ...current, [key]: pressed }));
  };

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
      let moving = false;
      const arrival = arrivalPhaseRef.current;
      if (arrival) {
        if (loadedRef.current && arrival === 'exiting') {
          arrivalElapsedRef.current += dt;
          if (arrivalElapsedRef.current >= CITY_TUNNEL_EXIT_SECONDS) setArrivalPhase('message1');
        }
        Object.assign(p, cityArrivalPosition(arrivalElapsedRef.current));
        dirRef.current = 'down';
        moving = arrival === 'exiting';
        bobRef.current += dt * 15;
      }

      const k = keysRef.current;
      const b = buttonKeysRef.current;
      const blocked = !!arrival || shopRef.current || ridingRef.current || taxiOpenRef.current || rouletteOpenRef.current;
      const ix = blocked ? 0 : (k['arrowright'] || k['d'] || b['arrowright'] ? 1 : 0) - (k['arrowleft'] || k['a'] || b['arrowleft'] ? 1 : 0);
      const iy = blocked ? 0 : (k['arrowdown'] || k['s'] || b['arrowdown'] ? 1 : 0) - (k['arrowup'] || k['w'] || b['arrowup'] ? 1 : 0);
      const mag = Math.hypot(ix, iy);
      if (mag > 0.15 && now >= impactRef.current.recoilUntil) {
        const nx = ix / mag, ny = iy / mag;
        const step = CITY_SPEED * dt;
        const result = collisionMove(p, nx * step, ny * step);
        const movedDistance = Math.hypot(result.point.x - p.x, result.point.y - p.y);
        moving = movedDistance > 0.01;
        Object.assign(p, result.point);
        secretDistanceRef.current += movedDistance / TILE_SIZE;
        const distanceBlocks = Math.floor(secretDistanceRef.current);
        if (distanceBlocks > 0) {
          secretDistanceRef.current -= distanceBlocks;
          recordSecretMetrics(profile.id, { distanceBlocks });
        }
        if (result.collision === 'car') {
          Object.assign(p, recoil(p, nx, ny));
          impactRef.current.recoilUntil = now + 500;
          impactRef.current.flashUntil = now + 500;
          playStompSfx();
          impactRef.current.soundAt = now;
        } else if (result.collision === 'wall' && now - impactRef.current.soundAt >= 300) {
          playBlockHitSfx();
          impactRef.current.soundAt = now;
        }
        dirRef.current = Math.abs(nx) > Math.abs(ny) ? (nx > 0 ? 'right' : 'left') : (ny > 0 ? 'down' : 'up');
        if (moving) bobRef.current += dt * 15;
        try { localStorage.setItem('world.pos', JSON.stringify(p)); } catch {}
      }

      const taxi = taxiRef.current;
      if (!arrival) {
      // taxi
      if (taxi && boardRef.current) {
        boardRef.current.t += dt;
        if (boardRef.current.t >= 0.9) { startTaxi(taxi, boardRef.current.route as any); boardRef.current = null; }
      } else if (taxi) {
        if (taxi.phase !== 'idle') {
          const ev = stepTaxi(taxi, dt);
          if (ridingRef.current) Object.assign(p, taxi.position);
          if (ev === 'arrived') {
            recordSecretMetrics(profileRef.current.id, { taxi: 1 });
            ridingRef.current = false;
            impactRef.current.flashUntil = 0;
            try { localStorage.setItem('world.pos', JSON.stringify(p)); } catch {}
          }
        } else {
          const near = Math.hypot(taxi.position.x - p.x, taxi.position.y - p.y) < 20;
          if (near && !taxiTouchRef.current && !shopRef.current) {
            taxiTouchRef.current = true;
            setNearTaxi(true);
          }
          if (!near) {
            taxiTouchRef.current = false;
            setNearTaxi(false);
          }
        }
      }

      if (roulettePos) {
        const nearRoulette = Math.hypot(roulettePos.x - p.x, roulettePos.y - p.y) < 24;
        if (nearRoulette && !rouletteTouchRef.current && !shopRef.current && !taxiOpenRef.current) {
          rouletteTouchRef.current = true;
          setNearRoulette(true);
        }
        if (!nearRoulette) {
          rouletteTouchRef.current = false;
          setNearRoulette(false);
        }
      }

      for (const npc of roamingRef.current) {
        stepRoamer(npc, dt, shopRef.current !== null);
      }
      for (const t of townsRef.current) stepRoamer(t, dt, false);
      const closeNpc = roamingRef.current.find(npc => !unlockedKey(profileRef.current, npc.id) && Math.hypot(npc.spot.x - p.x, npc.spot.y - p.y) < 18);
      if (!closeNpc) encounterRef.current = null;
      else if (!shopRef.current && encounterRef.current !== closeNpc.id) {
        encounterRef.current = closeNpc.id;
        buttonKeysRef.current = {}; setHeldDirections({});
        setShopChar(closeNpc.id); shopRef.current = closeNpc.id;
      }
      }

      if (allyBirdEnabled) {
        allyBirdPhaseRef.current += dt * 1.8;
        const target = worldBirdOrbitTarget(p.x, p.y, dirRef.current, allyBirdPhaseRef.current);
        const previousBirdPos = allyBirdPosRef.current;
        const nextBirdPos = previousBirdPos
          ? followPoint(previousBirdPos, target, dt, 3.2, 280)
          : target;
        if (previousBirdPos) {
          const dx = nextBirdPos.x - previousBirdPos.x;
          const dy = nextBirdPos.y - previousBirdPos.y;
          if (Math.hypot(dx, dy) > 0.03) allyBirdDirRef.current = Math.abs(dx) > Math.abs(dy)
            ? (dx > 0 ? 'right' : 'left')
            : (dy > 0 ? 'down' : 'up');
        } else {
          allyBirdDirRef.current = dirRef.current;
        }
        allyBirdPosRef.current = nextBirdPos;
      } else {
        allyBirdPosRef.current = null;
        allyBirdPhaseRef.current = 0;
      }

      // camera
      const camera = cityCamera(p.x, p.y, cv.width, cv.height, MAP_W, MAP_H, ZOOM);
      const camX = camera.x, camY = camera.y;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#0a1020';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.save();
      ctx.translate(cv.width / 2, cv.height / 2);
      ctx.scale(camera.zoom, camera.zoom);
      ctx.translate(-camX, -camY);

      const mi = mapImg.current;
      if (mi?.complete && mi.naturalWidth > 0) {
        ctx.drawImage(mi, 0, 0, MAP_W, MAP_H);
      }

      if (!arrival) {
      // level markers
      const time = performance.now() / 1000;
      if (roulettePos) {
        const pulse = 1 + Math.sin(time * 4) * 0.08;
        const orb = rouletteOrbImg.current;
        if (orb?.complete && orb.naturalWidth > 0) {
          const size = 36 * pulse;
          ctx.drawImage(orb, roulettePos.x - size / 2, roulettePos.y - size / 2, size, size);
        } else {
          ctx.beginPath(); ctx.arc(roulettePos.x, roulettePos.y, 11 * pulse, 0, Math.PI * 2);
          ctx.fillStyle = '#8b2be2'; ctx.fill(); ctx.strokeStyle = '#f0abfc'; ctx.lineWidth = 3; ctx.stroke();
        }
      }
      for (let i = 0; i < nodesRef.current.length; i++) {
        const lvl = levelsRef.current[i];
        const n = nodesRef.current[i];
        const done = lvl ? completedRef.current.has(lvl.id) : false;
        const isNext = i === nextRef.current;
        const boss = isBossLevel(lvl);
        const normalNumber = nodeLevelsRef.current.slice(0, i + 1).filter(item => !isBossLevel(item)).length;
        const pulse = 1 + Math.sin(time * 3 + i) * 0.06;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if (boss) {
          ctx.beginPath(); ctx.arc(n.x, n.y, 14 * pulse, 0, Math.PI * 2);
          ctx.fillStyle = '#dc2626'; ctx.fill();
          ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
          const skull = bossSkullImg.current;
          if (skull?.complete && skull.naturalWidth > 0) {
            const size = 30 * pulse;
            ctx.drawImage(skull, n.x - size / 2, n.y - size / 2, size, size);
          }
        } else {
          const bubbles = levelNumberBubblesImg.current;
          if (normalNumber >= 1 && normalNumber <= 10 && bubbles?.complete && bubbles.naturalWidth >= 640) {
            const size = 36 * pulse;
            ctx.save();
            // Fases bloqueadas usam a mesma arte em cinza; concluídas e a próxima ficam coloridas.
            ctx.filter = done || isNext ? 'none' : 'grayscale(1)';
            ctx.drawImage(bubbles, (normalNumber - 1) * 64, 0, 64, 64, n.x - size / 2, n.y - size / 2, size, size);
            ctx.restore();
          } else {
            ctx.beginPath(); ctx.arc(n.x, n.y, 11 * pulse, 0, Math.PI * 2);
            ctx.fillStyle = done ? '#2f7fd0' : isNext ? '#e0392b' : 'rgba(120,120,130,0.9)';
            ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
            ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui'; ctx.fillText(String(normalNumber), n.x, n.y + 1);
          }
        }
        if (lvl) {
          const label = boss ? 'LEVEL DO CHEFE - O CORREDOR' : `FASE ${normalNumber} - ${lvl.name}`;
          ctx.font = 'bold 8px system-ui';
          const w = ctx.measureText(label).width + 12;
          ctx.fillStyle = 'rgba(4,10,31,0.85)';
          ctx.fillRect(n.x - w / 2, n.y - 30, w, 12);
          ctx.strokeStyle = boss ? '#ff6b6b' : done ? '#2f7fd0' : isNext ? '#e0392b' : '#888'; ctx.lineWidth = 1.5;
          ctx.strokeRect(n.x - w / 2, n.y - 30, w, 12);
          ctx.fillStyle = boss ? '#fecaca' : '#ffe9a8';
          ctx.fillText(label, n.x, n.y - 24);
        }
      }
      // A caveira aparece somente no nó real de O Corredor.

      townsRef.current.forEach((t, i) => drawTownsperson(ctx, townImgs.current[i], t, NPC_H));
      // roaming characters
      for (const r of roamingRef.current) {
        drawWorldCharacter(ctx, spriteImages.current[r.id], r.id, r.dir, r.moving, r.clock, r.spot.x, r.spot.y, NPC_H);
        ctx.font = 'bold 8px system-ui'; ctx.textAlign = 'center';
        ctx.fillStyle = '#ffe9a8';
        ctx.fillText(`${CHAR_LABELS[r.id] ?? r.id} ${CHAR_PRICES[r.id]} MOEDAS`, r.spot.x, r.spot.y + 12);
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

      if (taxi) {
        const ti = taxiImgs.current[taxi.direction] ?? taxiImgs.current.down;
        if (taxi.phase === 'idle') {
          // soft glow = safe to touch (no damage)
          const r = 22 + Math.sin(time * 4) * 3;
          const g = ctx.createRadialGradient(taxi.position.x, taxi.position.y, 4, taxi.position.x, taxi.position.y, r);
          g.addColorStop(0, 'rgba(255,230,120,0.55)'); g.addColorStop(1, 'rgba(255,230,120,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(taxi.position.x, taxi.position.y, r, 0, Math.PI * 2); ctx.fill();
        }
        if (ti?.complete && ti.naturalWidth) {
          const taxiHeight = 30;
          const taxiWidth = Math.round(taxiHeight * ti.naturalWidth / ti.naturalHeight);
          ctx.drawImage(ti, taxi.position.x - taxiWidth / 2, taxi.position.y - taxiHeight / 2, taxiWidth, taxiHeight);
        }
        // driver: stands beside the taxi, walks in when a ride is paid
        const di = driverImg.current;
        if (di?.complete && di.naturalWidth && (taxi.phase === 'idle' || boardRef.current)) {
          const bt = boardRef.current ? Math.min(1, boardRef.current.t / 0.9) : 0;
          ctx.save(); ctx.globalAlpha = 1 - bt * 0.9;
          const dh = 22, dw = dh * di.naturalWidth / di.naturalHeight;
          const dx = taxi.position.x + 22 - bt * 20, dy = taxi.position.y + 8 - dh + Math.abs(Math.sin(bt * 12)) * -2;
          ctx.drawImage(di, dx - dw / 2, dy, dw, dh);
          ctx.restore();
        }
      }

      }

      // O companheiro voa em órbita ao redor do jogador e não participa de colisões ou ataques.
      const birdPos = allyBirdPosRef.current;
      const birdImage = allyBirdImages.current[allyBirdDirRef.current];
      if (allyBirdEnabled && birdPos && birdImage?.complete && birdImage.naturalWidth > 0) {
        const birdHeight = 14;
        const birdWidth = birdHeight * birdImage.naturalWidth / birdImage.naturalHeight;
        const flightBob = Math.sin(allyBirdPhaseRef.current * 2.3) * 2;
        ctx.drawImage(birdImage, birdPos.x - birdWidth / 2, birdPos.y - birdHeight / 2 + flightBob, birdWidth, birdHeight);
        if (Math.floor(allyBirdPhaseRef.current * 2) % 4 === 0) {
          ctx.save(); ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ef4444';
          ctx.fillText('♥', birdPos.x + 9, birdPos.y - 9 + flightBob); ctx.restore();
        }
      }

      // player — durante a chegada, somente o João aparece saindo do túnel.
      if (ridingRef.current) { ctx.restore(); return; }
      ctx.save();
      if (now < impactRef.current.flashUntil) ctx.globalAlpha = Math.floor(now / 80) % 2 ? 0.35 : 1;
      const visibleCharacter = arrival ? 'jp' : character;
      drawWorldCharacter(ctx, spriteImages.current[visibleCharacter], visibleCharacter, dirRef.current, moving, bobRef.current / 15, p.x, p.y, PLAYER_H);
      ctx.restore();
      ctx.restore();
      return;
    };
    loop();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, [character, supported, onEnterLevel, roulettePos, allyBirdEnabled]);

  // nearby label
  useEffect(() => {
    const id = window.setInterval(() => {
      const p = posRef.current;
      let found: { index: number; level: LevelData } | null = null;
      if (arrivalPhaseRef.current) { setNearLevel(null); return; }
      levelsRef.current.forEach((l, i) => {
        const n = nodesRef.current[i];
        if (l && n && !ridingRef.current && Math.hypot(n.x - p.x, n.y - p.y) < 46) found = { index: i, level: l };
      });
      setNearLevel(prev => (prev?.level.id === found?.level.id ? prev : found));
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  const spinRoulette = () => {
    if (rouletteTransition !== 'open' || rouletteSpinning || (!profileRef.current.isAdmin && rouletteWins < 3)) return;
    let roll = Math.random() * ROULETTE_WEIGHTS.reduce((a, b) => a + b, 0);
    let index = 0;
    while (roll >= ROULETTE_WEIGHTS[index] && index < ROULETTE_WEIGHTS.length - 1) roll -= ROULETTE_WEIGHTS[index++];
    const prize = ROULETTE_PRIZES[index];
    const segmentCenter = (index + 0.5) * (360 / ROULETTE_PRIZES.length);
    const targetRotation = rouletteRotation + 360 * 6 + (360 - segmentCenter);
    setRouletteResult(null);
    setRouletteSpinning(true);
    setRouletteRotation(targetRotation);
    rouletteSpinTimerRef.current = window.setTimeout(async () => {
      const updated = await addCoins(profileRef.current, prize);
      onProfileChange(updated);
      setRouletteResult(prize);
      if (!profileRef.current.isAdmin) {
        setRouletteWins(current => {
          const remaining = Math.max(0, current - 3);
          try {
            localStorage.setItem(rouletteWinsKey, String(remaining));
            localStorage.setItem(`jp-roulette-claimed-at:${profileRef.current.id}`, String(completed.size));
          } catch {}
          return remaining;
        });
      }
      setRouletteSpinning(false);
      playCoinSfx();
    }, 4400);
  };

  const enterRoulette = () => {
    if (rouletteOpen || !nearRoulette) return;
    buttonKeysRef.current = {};
    setHeldDirections({});
    setRouletteResult(null);
    setRouletteSpinning(false);
    setRouletteTransition('closing');
    setRouletteOpen(true);
    setNearRoulette(false);
    recordSecretMetrics(profileRef.current.id, { roulette: 1 });
  };

  const enterTaxi = () => {
    if (taxiOpen || !nearTaxi) return;
    buttonKeysRef.current = {};
    setHeldDirections({});
    setNearTaxi(false);
    setTaxiOpen(true);
  };

  const confirmTaxiRide = async () => {
    if (!taxiPending) return;
    const taxi = taxiRef.current;
    const route = taxi ? findPath(taxi.position, taxiPending.target) : null;
    if (!taxi || !route?.length) { setTaxiPending(null); flash('O táxi não chega aí'); return; }
    const paid = await payTaxi(profile, taxiPending.fare);
    if (!paid) { playBlockHitSfx(); flash('Sem moedas suficientes!'); return; }
    onProfileChange(paid);
    playCoinSfx();
    boardRef.current = { t: 0, route };
    ridingRef.current = true;
    setTaxiPending(null);
    setTaxiOpen(false);
    flash(taxiPending.fare === 0 ? 'Primeira viagem grátis!' : `Corrida: ${taxiPending.fare} MOEDAS`);
  };

  const closeRoulette = () => {
    if (rouletteSpinning || rouletteTransition !== 'open') return;
    setRouletteTransition('exitClosing');
  };

  const doBuy = async () => {
    if (!shopChar) return;
    const price = CHAR_PRICES[shopChar] ?? 100;
    const r = await buyCharacter(profile, shopChar as any, price);
    if (r.success) {
      playCoinSfx();
      onProfileChange(r.profile);
      flash(`${CHAR_LABELS[shopChar]} desbloqueado!`);
    } else {
      flash(`Moedas insuficientes (${price} MOEDAS)`);
    }
    setShopChar(null);
  };

  const continueArrival = () => {
    if (arrivalPhase === 'message1') {
      setArrivalPhase('message2');
      return;
    }
    if (arrivalPhase !== 'message2') return;
    markCityArrivalSeen(profile.id);
    arrivalElapsedRef.current = 0;
    setArrivalPhase(null);
    try { localStorage.setItem('world.pos', JSON.stringify(posRef.current)); } catch {}
  };

  useEffect(() => {
    if (!arrivalPhase || arrivalPhase === 'exiting') return;
    const advance = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      continueArrival();
    };
    window.addEventListener('keydown', advance);
    return () => window.removeEventListener('keydown', advance);
  }, [arrivalPhase]);

  if (!supported) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center gap-4 bg-[#040a1f] px-6 text-center text-white"
        style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}>
        <p className="text-[11px] leading-5 text-sky-200">
          Este personagem ainda não tem visual para explorar a cidade.
        </p>
        <p className="text-[9px] leading-4 text-yellow-300">
          Escolha João ou outro personagem na seleção.
        </p>
        <button onClick={onBack} className="rounded border-2 border-sky-400 bg-[#0a1230] px-3 py-2 text-[9px]">MENU</button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#040a1f] text-white select-none"
      style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}>
      <canvas
        ref={canvasRef}
        style={{ imageRendering: 'pixelated' }}
        className="absolute inset-0 h-full w-full touch-none"
        onContextMenu={(e) => e.preventDefault()}
      />
      {!arrivalPhase && <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-2">
        <button onClick={onBack}
          className="pointer-events-auto inline-flex h-9 items-center gap-1 rounded border-2 border-yellow-300 bg-[#0a1230]/95 px-2 text-[8px] text-yellow-200 shadow-lg"
          aria-label="Abrir menu principal" title="Abrir menu principal">
          <ArrowLeft className="h-4 w-4" /> MENU
        </button>
        <span className="rounded border-2 border-yellow-400/70 bg-[#0a1230]/90 px-2 py-1 text-[9px] text-yellow-300">
          <Coins className="mr-1 inline h-3 w-3" />{profile.coinBank}
        </span>
      </div>}

      {nearLevel && !arrivalPhase && (
        <div className="absolute bottom-6 right-5 flex flex-col items-end gap-3">
          <span className="pointer-events-none rounded-lg border-4 border-orange-400 bg-[#0a1230]/95 px-5 py-3 text-[14px] leading-5 text-orange-200 shadow-xl">
            {isBossLevel(nearLevel.level) ? '☠ LEVEL DO CHEFE - O CORREDOR' : `FASE ${nodeLevels.slice(0, nearLevel.index + 1).filter(item => !isBossLevel(item)).length} - ${nearLevel.level.name}`}
          </span>
          <button
            onClick={() => {
              const next = nextRef.current;
              if (!profile.isAdmin && next >= 0 && nearLevel.index > next) {
                const required = nodeLevels[next];
                const requiredLabel = isBossLevel(required) ? 'o level do chefe' : `a fase ${nodeLevels.slice(0, next + 1).filter(item => !isBossLevel(item)).length}`;
                flash(`Bloqueado! Complete ${requiredLabel} primeiro`); return;
              }
              onEnterLevel(nearLevel.level, completed.has(nearLevel.level.id));
            }}
            className="animate-pulse rounded-xl border-4 border-green-400 bg-[#03260f] px-10 py-6 text-[22px] tracking-widest text-green-200 shadow-2xl active:translate-y-[2px]"
          >
            {!profile.isAdmin && nextLevelIndex >= 0 && nearLevel.index > nextLevelIndex ? 'BLOQUEADA' : isBossLevel(nearLevel.level) ? 'ENFRENTAR CHEFE' : 'JOGAR'}
          </button>
        </div>
      )}

      {nearRoulette && !rouletteOpen && !arrivalPhase && (
        <div className="absolute bottom-6 right-5 flex flex-col items-end gap-3">
          <span className="pointer-events-none rounded-lg border-4 border-fuchsia-300 bg-[#17103a]/95 px-5 py-3 text-[14px] leading-5 text-fuchsia-100 shadow-xl">
            ROLETA SHOW
          </span>
          <button
            onClick={enterRoulette}
            className="animate-pulse rounded-xl border-4 border-yellow-300 bg-[#4b176b] px-8 py-5 text-[18px] tracking-widest text-yellow-100 shadow-2xl active:translate-y-[2px]"
          >
            JOGAR ROLETA
          </button>
        </div>
      )}

      {nearTaxi && !taxiOpen && !arrivalPhase && (
        <div className="absolute bottom-6 right-5 flex flex-col items-end gap-3">
          <span className="pointer-events-none rounded-lg border-4 border-yellow-300 bg-[#0a1230]/95 px-5 py-3 text-[14px] leading-5 text-yellow-100 shadow-xl">
            TÁXI DISPONÍVEL
          </span>
          <button onClick={enterTaxi}
            className="animate-pulse rounded-xl border-4 border-yellow-300 bg-[#8a4b08] px-8 py-5 text-[18px] tracking-widest text-yellow-100 shadow-2xl active:translate-y-[2px]">
            ENTRAR NO UBER
          </button>
        </div>
      )}

      {rouletteOpen && (
        <div className="absolute inset-0 z-40 flex items-center justify-center overflow-hidden p-4" style={{ background: rouletteTransition === 'exitOpening' ? 'transparent' : '#09051bf2' }}>
          <style>{`@keyframes rouletteCurtainCloseLeft{from{transform:translateX(-102%)}to{transform:translateX(0)}}@keyframes rouletteCurtainCloseRight{from{transform:translateX(102%)}to{transform:translateX(0)}}`}</style>
          <div className="absolute inset-0 bg-cover bg-center transition-opacity duration-500" style={{ opacity: rouletteTransition === 'closing' || rouletteTransition === 'closed' || rouletteTransition === 'exitClosing' || rouletteTransition === 'exitOpening' ? 0 : 1, backgroundImage: `linear-gradient(rgba(8,5,28,.18), rgba(8,5,28,.18)), url(${rouletteRealityStageUrl})` }} />
          <div className="relative z-10 flex w-full max-w-lg flex-col items-center rounded-3xl border-4 border-yellow-300 bg-[#17103a]/90 px-5 py-5 text-center shadow-[0_0_55px_rgba(217,70,239,.55)] transition-opacity duration-300" style={{ opacity: rouletteTransition === 'open' ? 1 : 0 }}>
            {!rouletteSpinning && <>
              <div className="mb-2 text-[10px] tracking-[0.35em] text-yellow-200">JACKPOT • AO VIVO</div>
              <h2 className="mb-1 text-xl font-black text-fuchsia-100" style={{ textShadow: '3px 3px 0 #7e22ce' }}>ROLETA SHOW</h2>
            </>}
            <div className="relative mb-4 h-56 w-56">
              <div className="absolute left-1/2 top-[-12px] z-20 -translate-x-1/2 text-3xl text-yellow-200" style={{ textShadow: '2px 2px 0 #7e22ce' }}>▼</div>
              <div className="absolute inset-0 rounded-full border-[10px] border-yellow-300 bg-[#25113f] p-2 shadow-[8px_8px_0_#09051b]" style={{ transform: `rotate(${rouletteRotation}deg)`, transition: rouletteSpinning ? 'transform 4.4s cubic-bezier(.12,.7,.15,1)' : 'none' }}>
                <div className="relative h-full w-full overflow-hidden rounded-full border-4 border-fuchsia-200" style={{ background: 'conic-gradient(#e879f9 0deg 60deg, #7c3aed 60deg 120deg, #22c55e 120deg 180deg, #f59e0b 180deg 240deg, #ef4444 240deg 300deg, #38bdf8 300deg 360deg)' }}>
                  {ROULETTE_PRIZES.map((prize, index) => {
                    // O conic-gradient começa no topo; subtraímos 90 graus
                    // para manter cada valor no centro do seu próprio setor.
                    const angle = (index * 60 + 30 - 90) * Math.PI / 180;
                    return <span key={prize} className="absolute text-[10px] font-black leading-none" style={{ left: `${50 + Math.cos(angle) * 34}%`, top: `${50 + Math.sin(angle) * 34}%`, transform: 'translate(-50%, -50%)', whiteSpace: 'nowrap', color: ROULETTE_NUMBER_COLORS[index], textShadow: '2px 2px 0 #111827' }}>{prize}</span>;
                  })}
                  <div className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-yellow-200 bg-fuchsia-700" />
                </div>
              </div>
            </div>
            {!rouletteSpinning && <div className="absolute inset-x-3 bottom-3 rounded-xl border-2 border-yellow-300/70 bg-[#17103a]/95 px-2 py-2">
              <p className="mb-1 text-[8px] leading-4 text-purple-100">A roda gira devagar. Vença 3 fases para liberar um giro.</p>
              <p className="mb-1 text-[10px] text-yellow-300">{profile.isAdmin ? 'GIROS LIVRES' : `Vitórias: ${Math.min(3, rouletteWins)} / 3`}</p>
              {rouletteResult !== null && <p className="mb-1 text-lg font-black text-green-300" style={{ textShadow: '2px 2px 0 #14532d' }}>+{rouletteResult} MOEDAS!</p>}
              <div className="flex justify-center gap-2">
              <button disabled={(!profile.isAdmin && rouletteWins < 3) || (!profile.isAdmin && rouletteResult !== null) || rouletteSpinning || rouletteTransition !== 'open'} onClick={spinRoulette} className="rounded-xl border-4 border-yellow-300 bg-fuchsia-600 px-6 py-3 text-sm font-black text-white shadow-[4px_4px_0_#701a75] disabled:cursor-not-allowed disabled:opacity-40">GIRAR</button>
              <button onClick={closeRoulette} className="rounded-xl border-2 border-slate-400 bg-slate-700 px-5 py-3 text-sm font-bold text-white">FECHAR</button>
              </div>
            </div>}
          </div>
          {rouletteTransition !== 'open' && <>
            <div className="absolute inset-y-0 left-0 z-30 w-1/2 border-r-8 border-[#5c1023] shadow-[inset_-18px_0_0_rgba(255,215,0,.18)]" style={{ background: 'repeating-linear-gradient(90deg, #7f1232 0 12px, #b91c46 12px 25px, #6b1029 25px 38px)', transform: rouletteTransition === 'opening' || rouletteTransition === 'exitOpening' ? 'translateX(-102%)' : 'translateX(0)', animation: rouletteTransition === 'closing' || rouletteTransition === 'exitClosing' ? 'rouletteCurtainCloseLeft 1400ms cubic-bezier(.7,0,.2,1) both' : undefined, transition: 'transform 1400ms cubic-bezier(.7,0,.2,1)' }} />
            <div className="absolute inset-y-0 right-0 z-30 w-1/2 border-l-8 border-[#5c1023] shadow-[inset_18px_0_0_rgba(255,215,0,.18)]" style={{ background: 'repeating-linear-gradient(90deg, #6b1029 0 12px, #b91c46 12px 25px, #7f1232 25px 38px)', transform: rouletteTransition === 'opening' || rouletteTransition === 'exitOpening' ? 'translateX(102%)' : 'translateX(0)', animation: rouletteTransition === 'closing' || rouletteTransition === 'exitClosing' ? 'rouletteCurtainCloseRight 1400ms cubic-bezier(.7,0,.2,1) both' : undefined, transition: 'transform 1400ms cubic-bezier(.7,0,.2,1)' }} />
          </>}
        </div>
      )}


      {!arrivalPhase && <div role="group" aria-label="Movimento na cidade" className="world-dpad">
        {[
          { key: 'arrowup', label: 'Andar para cima', Icon: ArrowUp },
          { key: 'arrowleft', label: 'Andar para esquerda', Icon: ArrowLeft },
          { key: 'arrowdown', label: 'Andar para baixo', Icon: ArrowDown },
          { key: 'arrowright', label: 'Andar para direita', Icon: ArrowRight },
        ].map(({ key, label, Icon }) => (
          <Button key={key} variant="outline" size="icon" aria-label={label} title={label}
            aria-pressed={!!heldDirections[key]} disabled={!!shopChar || !loaded}
            className={`world-direction world-${key}`}
            onPointerDown={e => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setDirection(key, true); }}
            onPointerUp={() => setDirection(key, false)}
            onPointerCancel={() => setDirection(key, false)}
            onLostPointerCapture={() => setDirection(key, false)}
            onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setDirection(key, true); } }}
            onKeyUp={e => { if (e.key === ' ' || e.key === 'Enter') setDirection(key, false); }}
            onBlur={() => setDirection(key, false)}
            onContextMenu={e => e.preventDefault()}>
            <Icon />
          </Button>
        ))}
      </div>}

      {arrivalPhase && arrivalPhase !== 'exiting' && (
        <div className="absolute inset-x-0 bottom-8 z-50 flex justify-center px-4">
          <div role="dialog" aria-label="Chegada à cidade" className="w-full max-w-xl border-4 border-yellow-300 bg-[#071126]/95 p-5 text-center shadow-[0_0_24px_rgba(0,0,0,0.75)]">
            <p className="text-[11px] leading-6 text-yellow-100">
              {CITY_ARRIVAL_MESSAGES[arrivalPhase]}
            </p>
            <button onClick={continueArrival}
              className="mt-4 border-2 border-green-300 bg-[#123a1d] px-5 py-3 text-[9px] text-green-100 active:translate-y-[2px]">
              {arrivalPhase === 'message1' ? 'CONTINUAR' : 'EXPLORAR A CIDADE'}
            </button>
          </div>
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

      {taxiOpen && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-black/80 p-3">
          <p className="text-[9px] text-yellow-300">TOQUE NA RUA DE DESTINO {profile.taxiPassUsed ? '(5 a 50 MOEDAS)' : '(1a VIAGEM GRATIS!)'}</p>
          <div className="relative" style={{ maxWidth: '92vw', maxHeight: '78vh' }}>
            <img src={CITY_MAP_URL} alt="Mapa da cidade" className="block rounded" style={{ maxWidth: '92vw', maxHeight: '78vh', cursor: 'crosshair' }}
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                const target = snapToRoad(((e.clientX - r.left) / r.width) * MAP_W, ((e.clientY - r.top) / r.height) * MAP_H, 60);
                const taxi = taxiRef.current;
                if (!target || !taxi) { flash('Escolha uma rua'); return; }
                const route = findPath(taxi.position, target);
                if (!route?.length) { flash('O táxi não chega aí'); return; }
                const fare = taxiFare(posRef.current, target, !profile.taxiPassUsed);
                setTaxiPending({ target, fare });
              }} />
            {nodePos.map((n, i) => {
              const boss = isBossLevel(nodeLevels[i]);
              const normalNumber = nodeLevels.slice(0, i + 1).filter(item => !isBossLevel(item)).length;
              const isColored = completed.has(nodeLevels[i]?.id ?? '') || i === nextLevelIndex;
              const markerStyle = {
                position: 'absolute', left: `${n.x / MAP_W * 100}%`, top: `${n.y / MAP_H * 100}%`,
                transform: 'translate(-50%, -50%)', pointerEvents: 'none',
                width: boss ? 25 : 22, height: boss ? 25 : 22,
                backgroundImage: `url(${boss ? bossSkullPixelUrl : levelNumberBubblesUrl})`,
                backgroundRepeat: 'no-repeat',
                backgroundSize: boss ? '25px 25px' : '220px 22px',
                backgroundPosition: boss ? 'center' : `${-(normalNumber - 1) * 22}px 0px`,
                filter: `${!boss && !isColored ? 'grayscale(1) ' : ''}drop-shadow(0 1px 3px rgba(0,0,0,.65))`,
              };
              return <span key={nodeLevels[i]?.id ?? i} style={markerStyle} />;
            })}
            {roulettePos && <img src={rouletteOrbPixelUrl} alt="" className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${roulettePos.x / MAP_W * 100}%`, top: `${roulettePos.y / MAP_H * 100}%`, width: 25, height: 25 }} />}
            {roaming.map(r => (
              <img key={r.id} src={WORLD_SPRITE_URLS[r.id]} alt="" className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 object-cover object-left-top"
                style={{ left: `${r.spot.x / MAP_W * 100}%`, top: `${r.spot.y / MAP_H * 100}%` }} />
            ))}
            <span className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full border-2 border-white bg-green-400"
              style={{ left: `${posRef.current.x / MAP_W * 100}%`, top: `${posRef.current.y / MAP_H * 100}%` }} />
          </div>
          {taxiPending && <div className="absolute bottom-16 rounded-xl border-4 border-yellow-300 bg-[#0a1230]/95 px-5 py-4 text-center shadow-2xl">
            <p className="text-[10px] leading-5 text-yellow-100">CONFIRMAR VIAGEM</p>
            <p className="mt-1 text-[14px] font-black text-green-300">{taxiPending.fare === 0 ? 'GRÁTIS' : `${taxiPending.fare} MOEDAS`}</p>
            <p className="mt-1 text-[8px] text-sky-200">{taxiPending.fare === 0 ? 'Primeira viagem' : taxiPending.fare === 10 ? 'Viagem curta' : taxiPending.fare === 25 ? 'Viagem média' : 'Viagem longa'}</p>
            <div className="mt-3 flex justify-center gap-2">
              <button onClick={confirmTaxiRide} className="rounded border-2 border-green-300 bg-[#123a1d] px-4 py-2 text-[9px] text-green-100">CONFIRMAR</button>
              <button onClick={() => setTaxiPending(null)} className="rounded border-2 border-slate-400 bg-slate-700 px-4 py-2 text-[9px]">VOLTAR</button>
            </div>
          </div>}
          <button onClick={() => { setTaxiPending(null); setTaxiOpen(false); }} className="rounded border-2 border-sky-400 bg-[#0a1230] px-3 py-2 text-[9px]">SAIR</button>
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
