import { CharacterId } from './types';
import cityMap from '@/assets/world/city-map.png.asset.json';
import topdownSheet from '@/assets/world/topdown-sheet.png.asset.json';
import { isCellWalkable, MASK_CELL, MASK_W, MASK_H } from './worldMask';

export const CITY_MAP_URL = cityMap.url;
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

export const WORLD_CHARACTERS = ROWS.map(r => r.id);

/** Characters that appear (in order) after finishing each level. */
export const SPAWN_ORDER: CharacterId[] = ['henry', 'andrey', 'larissa', 'davi', 'emily'];

export const CHAR_PRICES: Partial<Record<CharacterId, number>> = {
  henry: 100, andrey: 150, larissa: 200,
  davi: 250, emily: 300, isabella: 350,
};

export const CHAR_LABELS: Partial<Record<CharacterId, string>> = {
  jp: 'JP', henry: 'Hennry', andrey: 'Andrey', larissa: 'Larissa',
  davi: 'Davi', emily: 'Emily',
};

/** Level markers (map pixel coordinates), in order 1..6. */
export const LEVEL_NODES: { x: number; y: number }[] = [
  { x: 712, y: 60 },
  { x: 592, y: 966 },
  { x: 186, y: 518 },
  { x: 714, y: 160 },
  { x: 968, y: 552 },
  { x: 964, y: 736 },
];

/** Red dots on the reference map: possible character spawn spots. */
export const SPAWN_SPOTS: { x: number; y: number }[] = [
  { x: 503, y: 168 }, { x: 902, y: 171 }, { x: 902, y: 314 }, { x: 503, y: 319 },
  { x: 177, y: 336 }, { x: 1142, y: 445 }, { x: 848, y: 506 }, { x: 552, y: 527 },
  { x: 280, y: 683 }, { x: 595, y: 731 }, { x: 1022, y: 735 }, { x: 591, y: 1044 },
];

export function walkableAt(x: number, y: number) {
  return isCellWalkable(Math.floor(x / MASK_CELL), Math.floor(y / MASK_CELL));
}

/** Nearest walkable point to (x, y), searching outward. */
export function snapToRoad(x: number, y: number, maxCells = 14): { x: number; y: number } | null {
  const cx = Math.floor(x / MASK_CELL), cy = Math.floor(y / MASK_CELL);
  if (isCellWalkable(cx, cy)) return { x, y };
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
  return path.filter((_, i) => i % 2 === 0 || i === path.length - 1);
}
