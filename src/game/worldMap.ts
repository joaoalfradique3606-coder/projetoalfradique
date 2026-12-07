import { CharacterId } from './types';
import cityMap from '@/assets/world/city-map-v2.jpg.asset.json';
import topdownSheet from '@/assets/world/topdown-sheet.png.asset.json';
import chibis from '@/assets/world/chibis.png.asset.json';
import { isCellWalkable, isWalkable, MASK_CELL, MASK_W, MASK_H } from './worldMask';
export { WORLD_CHARACTERS } from './worldSprites';

// Fundo limpo da cidade: mesma arte, com somente o carro da saída do túnel removido.
export const CITY_MAP_URL = '/city-map-clean.jpg';
export const TOPDOWN_SHEET_URL = topdownSheet.url;
export const MAP_W = 1402;
export const MAP_H = 1122;

export type Dir = 'down' | 'up' | 'left' | 'right';

interface Frame { sx: number; sy: number; sw: number; sh: number; }

// Frames sliced from the top-down sprite sheet (500x500).
const ROWS: { id: CharacterId; y: [number, number]; cols: [number, number][] }[] = [
  { id: 'jp',      y: [5, 80],    cols: [[86, 146], [176, 234], [263, 320], [353, 411]] },
  { id: 'larissa', y: [83, 181],  cols: [[55, 117], [135, 188], [217, 323], [328, 435]] },
  { id: 'andrey',  y: [181, 258], cols: [[86, 147], [176, 234], [263, 320], [353, 411]] },
  { id: 'henry',   y: [258, 335], cols: [[86, 146], [176, 234], [261, 319], [355, 412]] },
  { id: 'emily',   y: [334, 402], cols: [[86, 146], [176, 234], [261, 319], [355, 412]] },
  { id: 'davi',    y: [400, 468], cols: [[86, 146], [176, 234], [261, 319], [355, 412]] },
];

const DIR_ORDER: Dir[] = ['down', 'up', 'left', 'right'];

export const WORLD_FRAMES: Partial<Record<CharacterId, Record<Dir, Frame>>> = {};
for (const r of ROWS) {
  const m = {} as Record<Dir, Frame>;
  r.cols.forEach((c, i) => {
    m[DIR_ORDER[i]] = { sx: c[0], sy: r.y[0], sw: c[1] - c[0], sh: r.y[1] - r.y[0] };
  });
  WORLD_FRAMES[r.id] = m;
}


/** Characters that appear (in order) after finishing each level. */
export const SPAWN_ORDER: CharacterId[] = ['henry', 'andrey', 'larissa', 'davi', 'emily'];

/** Chibi sheet (9x2 grid) with every character, in this order. */
export const CHIBI_URL = chibis.url;
export const CHIBI_ORDER: CharacterId[] = [
  'jp', 'henry', 'andrey', 'larissa', 'davi', 'emily', 'isabella', 'sther', 'davisantos',
  'mariane', 'pedro', 'joaomiguel', 'bernardo', 'jean', 'joaopaulo', 'wallace', 'violonista', 'calendario',
] as CharacterId[];
const CHIBI_W = 763 / 9, CHIBI_H = 327 / 2;
export function chibiFrame(id: CharacterId) {
  const i = CHIBI_ORDER.indexOf(id);
  if (i < 0) return null;
  return { sx: (i % 9) * CHIBI_W, sy: Math.floor(i / 9) * CHIBI_H, sw: CHIBI_W, sh: CHIBI_H };
}

export const CHAR_PRICES: Partial<Record<CharacterId, number>> =
  Object.fromEntries(CHIBI_ORDER.map(id => [id, 100]));

export const CHAR_LABELS: Partial<Record<CharacterId, string>> = {
  jp: 'João', henry: 'Hennry', andrey: 'Andrey', larissa: 'Larissa',
  davi: 'Davi', emily: 'Emily', isabella: 'Ivan', sther: 'Esther', davisantos: 'Davi Santos',
  mariane: 'Mariane', pedro: 'Pedro', joaomiguel: 'João Miguel', bernardo: 'Bernardo', jean: 'Jean',
  joaopaulo: 'João Paulo', wallace: 'Wallace', violonista: 'Théo', calendario: 'Calebe',
} as any;

const SEEN_KEY = 'gato_seen_chars_v1';
export function getSeenChars(): CharacterId[] {
  try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); } catch { return []; }
}
export function addSeenChar(id: CharacterId) {
  const s = getSeenChars();
  if (!s.includes(id)) { s.push(id); try { localStorage.setItem(SEEN_KEY, JSON.stringify(s)); } catch {} }
}

/** Level markers (map pixel coordinates), in order 1..6. */
export const LEVEL_NODES: { x: number; y: number }[] = [
  { x: 715, y: 109 },
  { x: 175, y: 438 },
  { x: 1143, y: 477 },
  { x: 589, y: 896 },
];

/** Red dots on the reference map: possible character spawn spots. */
export const SPAWN_SPOTS: { x: number; y: number }[] = [
  { x: 499, y: 169 }, { x: 901, y: 169 }, { x: 500, y: 320 }, { x: 903, y: 319 },
  { x: 849, y: 504 }, { x: 479, y: 572 }, { x: 276, y: 685 }, { x: 590, y: 735 },
  { x: 1120, y: 350 }, { x: 1180, y: 760 }, { x: 820, y: 820 }, { x: 330, y: 850 },
  { x: 1060, y: 980 }, { x: 150, y: 560 }, { x: 720, y: 300 }, { x: 1320, y: 520 },
];

export function walkableAt(x: number, y: number) {
  return isWalkable(x, y);
}

/** Nearest walkable point to (x, y), searching outward. */
export function snapToRoad(x: number, y: number, maxCells = 14): { x: number; y: number } | null {
  const cx = Math.floor(x / MASK_CELL), cy = Math.floor(y / MASK_CELL);
  if (walkableAt(x, y)) return { x, y };
  for (let r = 1; r <= maxCells; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (isCellWalkable(cx + dx, cy + dy)) {
          return { x: (cx + dx + 0.5) * MASK_CELL, y: (cy + dy + 0.5) * MASK_CELL };
        }
      }
    }
  }
  return null;
}

/** BFS path between two map points, returned as a list of pixel waypoints. */
export function findPath(from: { x: number; y: number }, to: { x: number; y: number }): { x: number; y: number }[] | null {
  const sx = Math.floor(from.x / MASK_CELL), sy = Math.floor(from.y / MASK_CELL);
  const tx = Math.floor(to.x / MASK_CELL), ty = Math.floor(to.y / MASK_CELL);
  if (!isCellWalkable(tx, ty)) return null;
  if (!isCellWalkable(sx, sy)) return null;
  const total = MASK_W * MASK_H;
  const prev = new Int32Array(total).fill(-2);
  const queue = new Int32Array(total);
  let head = 0, tail = 0;
  const start = sy * MASK_W + sx, goal = ty * MASK_W + tx;
  prev[start] = -1;
  queue[tail++] = start;
  while (head < tail) {
    const cur = queue[head++];
    if (cur === goal) break;
    const cxx = cur % MASK_W, cyy = (cur / MASK_W) | 0;
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of nb) {
      const nx = cxx + dx, ny = cyy + dy;
      if (nx < 0 || ny < 0 || nx >= MASK_W || ny >= MASK_H) continue;
      const ni = ny * MASK_W + nx;
      if (prev[ni] !== -2 || !isCellWalkable(nx, ny)) continue;
      prev[ni] = cur;
      queue[tail++] = ni;
    }
  }
  if (prev[goal] === -2) return null;
  const path: { x: number; y: number }[] = [];
  let cur = goal;
  while (cur !== -1) {
    const cxx = cur % MASK_W, cyy = (cur / MASK_W) | 0;
    path.push({ x: (cxx + 0.5) * MASK_CELL, y: (cyy + 0.5) * MASK_CELL });
    cur = prev[cur];
  }
  path.reverse();
  path[path.length - 1] = { x: to.x, y: to.y };
  // Thin out waypoints for smoother movement
  return path;
}

export interface RoamingCharacter {
  id: CharacterId;
  spot: { x: number; y: number };
  dir: Dir;
  path: { x: number; y: number }[];
  wait: number;
  clock: number;
  moving: boolean;
}

export function createRoamer(id: CharacterId): RoamingCharacter {
  const index = Math.max(0, CHIBI_ORDER.indexOf(id));
  const spawn = SPAWN_SPOTS[(index * 3 + 2) % SPAWN_SPOTS.length];
  return { id, spot: snapToRoad(spawn.x, spawn.y, 100) ?? { ...LEVEL_NODES[index % LEVEL_NODES.length] },
    dir: 'down', path: [], wait: 0, clock: 0, moving: false };
}

export function stepRoamer(r: RoamingCharacter, dt: number, frozen: boolean) {
  r.moving = false;
  if (frozen) return;
  r.clock += dt;
  r.wait = Math.max(0, r.wait - dt);
  if (!r.path.length && r.wait === 0) {
    const options = SPAWN_SPOTS.map(p => snapToRoad(p.x, p.y, 40)).filter(p => p && Math.hypot(p.x - r.spot.x, p.y - r.spot.y) > 40);
    const target = options[Math.floor(Math.random() * options.length)];
    r.path = target ? findPath(r.spot, target) ?? [] : [];
    if (!r.path.length) r.wait = 2;
  }
  const target = r.path[0];
  if (!target) return;
  const dx = target.x - r.spot.x, dy = target.y - r.spot.y;
  const distance = Math.hypot(dx, dy), step = 30 * dt;
  if (distance > 0) {
    const amount = Math.min(1, step / distance);
    const x = r.spot.x + dx * amount, y = r.spot.y + dy * amount;
    if (!walkableAt(x, y)) { r.path = []; r.wait = 1; return; }
    r.spot = { x, y };
    r.dir = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up';
    r.moving = true;
  }
  if (distance <= step) {
    r.path.shift();
    if (!r.path.length) r.wait = 1.2;
  }
}
