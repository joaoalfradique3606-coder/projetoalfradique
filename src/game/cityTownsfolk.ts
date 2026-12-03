// Ambient townspeople: walk randomly around the city; not heroes, no dialog, not on the taxi map.
import { CharacterId } from './types';
import { RoamingCharacter, SPAWN_SPOTS, snapToRoad, LEVEL_NODES, Dir } from './worldMap';

const sheets = import.meta.glob('../assets/world/npcs/*.asset.json', { eager: true, import: 'default' }) as Record<string, { url: string }>;
export const TOWNSFOLK_URLS: string[] = Object.keys(sheets).sort().map(k => sheets[k].url);

// Each sheet: 4 cells of 64x96 in order down, up, left, right.
const DIR_INDEX: Record<Dir, number> = { down: 0, up: 1, left: 2, right: 3 };

const SPREAD = [
  { x: 250, y: 200 }, { x: 700, y: 160 }, { x: 1150, y: 200 }, { x: 400, y: 420 }, { x: 900, y: 420 },
  { x: 1200, y: 600 }, { x: 250, y: 650 }, { x: 650, y: 650 }, { x: 450, y: 900 }, { x: 1000, y: 880 },
  { x: 120, y: 350 }, { x: 580, y: 280 }, { x: 1320, y: 380 }, { x: 1080, y: 520 },
  { x: 360, y: 760 }, { x: 780, y: 760 }, { x: 1250, y: 900 }, { x: 180, y: 980 },
];

export function createTownsfolk(): RoamingCharacter[] {
  return TOWNSFOLK_URLS.map((_, i) => {
    const s = SPREAD[i % SPREAD.length] ?? SPAWN_SPOTS[i % SPAWN_SPOTS.length];
    return { id: `npc${i}` as CharacterId, spot: snapToRoad(s.x, s.y, 40) ?? { ...LEVEL_NODES[i % LEVEL_NODES.length] },
      dir: 'down', path: [], wait: Math.random() * 3, clock: Math.random() * 5, moving: false };
  });
}

export function drawTownsperson(ctx: CanvasRenderingContext2D, img: HTMLImageElement | undefined, r: RoamingCharacter, h: number) {
  if (!img?.complete || !img.naturalWidth) return;
  const w = h * 64 / 96;
  const bob = r.moving ? Math.abs(Math.sin(r.clock * 10)) * 1.5 : 0;
  // Dona Sol tem os dois quadros laterais trocados na própria folha.
  const isDonaSol = img.src.includes('npc_01_dona_sol');
  const direction = isDonaSol && (r.dir === 'left' || r.dir === 'right')
    ? (r.dir === 'left' ? 'right' : 'left')
    : r.dir;
  ctx.drawImage(img, DIR_INDEX[direction] * 64, 0, 64, 96, r.spot.x - w / 2, r.spot.y - h + 4 - bob, w, h);
}
