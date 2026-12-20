import { supabase } from '@/integrations/supabase/client';
import type { TimeOfDay } from './types';

export type LevelCell =
  | '.' | 'G' | 'B' | '?' | 'c' | 'g' | '*' | 'S' | 'I';

export interface LevelData {
  id: string;
  name: string;
  author: string;
  order_index: number;
  width: number;
  height: number;
  map_data: string[]; // array of row strings
  time_of_day?: TimeOfDay;
  world_slot?: number | null;
  world_x?: number | null;
  world_y?: number | null;
  created_at?: string;
  localOnly?: boolean;
  /** Fase especial de chefe: não entra na numeração das fases comuns. */
  isBossLevel?: boolean;
}



// Backup das fases originais recuperadas do projeto Lovable.
// Mantém os mesmos IDs para não quebrar level_progress quando o banco estiver indisponível.
function createOCorredorMap(): string[] {
  const width = 100, height = 20;
  const rows = Array.from({ length: height }, () => Array(width).fill('.'));
  // Piso contínuo e teto em trechos para dar a sensação de um corredor abandonado.
  for (let r = 16; r < height; r++) for (let col = 0; col < width; col++) rows[r][col] = 'G';
  const platform = (row: number, from: number, to: number, tile = 'B') => {
    for (let col = from; col <= to; col++) rows[row][col] = tile;
  };
  platform(5, 5, 24); platform(5, 34, 48); platform(5, 58, 70);
  platform(11, 12, 19); platform(11, 27, 34); platform(11, 43, 50);
  platform(12, 55, 62); platform(11, 66, 71);
  // Obstáculos e inimigos antes da arena do chefe.
  for (const col of [18, 19, 36, 37, 53, 54, 64]) rows[15][col] = 'X';
  for (const col of [10, 30, 47, 60, 70]) rows[15][col] = 'g';
  rows[15][25] = 'R'; rows[15][42] = 'Y'; rows[15][57] = 'Z';
  for (const col of [8, 9, 28, 29, 45, 46, 63, 64]) rows[9][col] = 'c';
  for (const col of [22, 39, 52]) rows[8][col] = '?';
  // Início, gatilho invisível do Gato Laranja e saída após a batalha.
  rows[15][2] = 'S';
  rows[15][78] = '%';
  rows[15][96] = '*';
  return rows.map(row => row.join(''));
}

const RECOVERED_LEVELS: LevelData[] = [
  {
    "id": "93ad652a-4489-4aef-81f5-aeee37c7af89",
    "name": "Bem-vindo a Niterói",
    "author": "joao",
    "order_index": 0,
    "width": 140,
    "height": 20,
    "map_data": [
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      ".......................................................................................Y....................................................",
      "......................................................................................................................c.........*...........",
      "...........................................................Y.....................................................Y....c.....................",
      ".........................ccccc....................................................................................c..........g..............",
      "..........????...........ccccc.......cccccccc............c....................c...................................c..BBB..GGGGGGGGGG........",
      ".....................................cccccccc............c....G.....g..g.G....c..............c.....c..........c...........GGGGGGGGGG........",
      "........................GGGGGGG...G................c....GGG...GGGGGGGGGGGG...GGG....ccc......c.....c..........c..BBB......GGGGGGGGGG........",
      "...S...............g...GGGGGGGG...GG........g......c....GGG...GGGGGGGGGGGG...GGG....ccc..XXX...XXX...XXX..................GGGGGGGGGG........",
      "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG...GGGGGGGGGGGGG...GGG...GGG...GGGGGGGGGGGG...GGG...GGGGGGGGGGGGGGGGGGGGGGGG..BBB..........GGGGGGGGGG........",
      "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG...GGGGGGGGGGGGG...GGG...GGG...GGGGGGGGGGGG...GGG...GGGGGGGGGGGGGGGGGGGGGGGG...............GGGGGGGGGG........",
      "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG...GGGGGGGGGGGGG...GGG...GGG...GGGGGGGGGGGG...GGG...GGGGGGGGGGGGGGGGGGGGGGGG...............GGGGGGGGGG........",
      "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG...GGGGGGGGGGGGG...GGG...GGG...GGGGGGGGGGGG...GGG...GGGGGGGGGGGGGGGGGGGGGGGG...............GGGGGGGGGG........"
    ],
    "time_of_day": "day",
    "world_slot": 1,
    "world_x": 718,
    "world_y": 151
  },
  {
    "id": "c97e52b7-0029-44eb-9c8a-6d6084f05e48",
    "name": "Quase uma BR",
    "author": "joao",
    "order_index": 1,
    "width": 140,
    "height": 38,
    "map_data": [
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "....................................................................................................???.....................................",
      "............................................................................................................................................",
      "....................................................???.....???.....???............cccc.....................................................",
      "..............??............................................................cccc.............V.........XXXXXXXXXXXXXXXXXXXXXXXXXXXXX........",
      "...................ccccccc......cccc.....?....?.......................................V.XGGGGGGGGGGGcccGGGGGGGGGGGGGGGGGGGGGGGGGGGGG........",
      ".....????..........ccccccc......cccc..................g.......g.......g........V.XGGGGGGGGGGGGGGGGGGcccGGGGGGGGGGGGGGGGGGGGGGGGGGGGG........",
      ".............GGGG.....g..g..........V..............GGGGG...GGGGG...GGGGG...GGGGGGGGGGGGGGGGGGGGGGGGGcccGGGGGGGGGGGGGGGGGGGGGGGGGGGGG........",
      ".............GGGGGGGGGGGGGGG...GGGGGG...BBB..BBB...GGGGG...GGGGG...GGGGG...GGGGGGGGGGGGGGGGGGGGGGGGGcccGGGGGGGGGGGGGGGGGGGGGGGGGGGGG........",
      ".S......V...MGGGGGGGGGGGGGGG...GGGGGG..............GGGGGXXXGGGGGXXXGGGGGXXXGGGGGGGGGGGGGGGGGGGGGGGGGcccGGGGGGGGGGGGGGGGGGGGGGGGGGGGG........",
      "GGGGGGGGGGGGGGGGGGGGGGGGGGGG...GGGGGG..............GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGcccGGGGGGGGGGGGGGGGGGGGGGGGGGGGG........",
      "GGGGGGGGGGGGGGGGGGGGGGGGGGGGXXXGGGGGGXXXXXXXXXXXXXXGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG......................cccGGGGGGG........",
      "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG......................c*cGGGGGGG........",
      "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG........V....V....V...cccGGGGGGG........",
      "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG...GGGGGGGGGGGGGGGGGGGGGGGGGGGGG........",
      "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG...GGGGGGGGGGGGGGGGGGGGGGGGGGGGG........",
      "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG...GGGGGGGGGGGGGGGGGGGGGGGGGGGGG........",
      "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG...GGGGGGGGGGGGGGGGGGGGGGGGGGGGG........",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................",
      "............................................................................................................................................"
    ],
    "time_of_day": "day",
    "world_slot": 2,
    "world_x": 544,
    "world_y": 521
  },
  {
    "id": "9ee91c47-1e55-4f18-9f0a-4cf7bc846187",
    "name": "Apenas pule",
    "author": "joao",
    "order_index": 2,
    "width": 120,
    "height": 28,
    "map_data": [
      "........................................................................................................................",
      "........................................................................................................................",
      "........................................................................................................................",
      "........................................................................................................................",
      "........................................................................................................................",
      "...................................................................................................Y....................",
      "........................................................G...............................................................",
      ".......................................................GG...............................................................",
      ".....................................................XGGG...............................................................",
      ".....................................................GGGG...........................GGGG................................",
      "....................................................GGGGG............................G..................................",
      "..................................................XGGGGGG............................GGG................................",
      "................???...???...???...................GGGGGGG.........................G..GGG................................",
      "........???...c.....c.....c.....c................GGGGGGGG............................GGG............*...................",
      "..............c.....c.....c.....c..............XGGGGGGGGG...........................G.GG................................",
      "........ccc...c.....c.....c.....c..............GGGGGGGGGG..............................G........V.......................",
      "........ccc...c.....c.....c.....c.............GGGGGGGGGGG..........................GGG.....GGGGGGGGGGGG.................",
      "..S.....ccc.....XXX...XXX...XXX..............GGGGGGGGGGGG...........................G.GG...GGGGGGGGGGGG.................",
      "GGGGGG.......MMMGGGMMMGGGMMMGGGMMM......GGGGGGGGGGGGGGGGG.........................GGGGGG...GGGGGGGGGGGG.................",
      "GGGGGG..MMM..GGGGGGGGGGGGGGGGGGGGG......GGGGGGGGGGGGGGGGG.........................G..GGG...GGGGGGGGGGGG.................",
      "GGGGGG..BBB..GGGGGGGGGGGGGGGGGGGGG......GGGGGGGGGGGGGGGGG...........................GGGG...GGGGGGGGGGGG.................",
      "GGGGGG.......GGGGGGGGGGGGGGGGGGGGG......GGGGGGGGGGGGGGGGG.........................GG..GG...GGGGGGGGGGGG.................",
      "GGGGGG.......GGGGGGGGGGGGGGGGGGGGG......GGGGGGGGGGGGGGGGG..........................GGGGG...GGGGGGGGGGGG.................",
      "GGGGGG.......GGGGGGGGGGGGGGGGGGGGG......GGGGGGGGGGGGGGGGG.........................GGGGGG...GGGGGGGGGGGG.................",
      "GGGGGG.......GGGGGGGGGGGGGGGGGGGGG......GGGGGGGGGGGGGGGGGMMMMMMMMMMMMMMMMMMMMMM...GGGGGG...GGGGGGGGGGGG.................",
      "........................................GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG...GGGGGG...GGGGGGGGGGGG.................",
      "........................................GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG...GGGGGG...GGGGGGGGGGGG.................",
      "........................................GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG...GGGGGG...GGGGGGGGGGGG................."
    ],
    "time_of_day": "sunset",
    "world_slot": 3,
    "world_x": 173,
    "world_y": 365
  },
  {
    "id": "97b1b486-873f-440a-aaa7-3d5f94bc1316",
    "name": "A vingança dos gatos",
    "author": "joao",
    "order_index": 3,
    "width": 110,
    "height": 20,
    "map_data": [
      "..................BB..BB..BB...........B...B...B.BBB..........................................................",
      "..................BB..BB..BB...........B...B...B.BBB..........................................................",
      "..................BB..BB..BB...........B...B...B.BBB..........................................................",
      "..................BB..BB..BB...........B...B...B.BBB..........................................................",
      "..................BB..BB..BB...........B...B...B.BBB..........................................................",
      "..................BB..BB..BB...........B...B...B.BBB..........................................................",
      "..................BB..BB..BB...........c...c...ccBBB..........................................................",
      "..................BB..BB..BB...V.......c...c...ccBBB..........................................................",
      "..................BB..BB..BB...BBBBB...B...B...BcBBB..........................................................",
      "..................BB..BB..BB...........B...B...BcB............................................................",
      "..................BB..BB..BB...........B...B...BcB............................................................",
      "..................BB..BB...............B...B...BcB............................................................",
      ".....cc??cc??cc...BB...............V...B...B...BcB.....................Y.Y....................................",
      "..............................MGGGGGM..B...B...BcB..............c.c.c.c.c.....................................",
      "..........................GG..GGGGGGG..B...B...BcB....c????c....c.c.c.c.cY...cccccccc.........................",
      ".S............R.......GG..GG..GGGGGGG..B...B...Bc...............c.c.c.c.c....cccccccc...ccc...................",
      "GGGGGGGGGGGGGGGG..GG..GG..GG..GGGGGGG..B...B...Bc.......................................c*c...................",
      "GGGGGGGGGGGGGGGG..GG..GG..GG..GGGGGGG..B...B...Bc........g..g....................R.R.R..ccc...................",
      "GGGGGGGGGGGGGGGG..GG..GG..GG..GGGGGGG..B...B...BcB...GGGGGGGG...MGMGMGMGM...GGGGGGGGGG........................",
      "GGGGGGGGGGGGGGGGXXGGXXGGXXGGXXGGGGGGGXXBXXXBXXXBcB...GGGGGGGG...GGGGGGGGG...GGGGGGGGGG........................"
    ],
    "time_of_day": "sunset",
    "world_slot": 4,
    "world_x": 921,
    "world_y": 152
  },
  {
    "id": "729ac7e3-3b53-4fd6-9f3b-ab48e31a6317",
    "name": "Travessia do Porto",
    "author": "joao",
    "order_index": 5,
    "width": 100,
    "height": 20,
    "map_data": [
      "....................................................................................................",
      "....................................................................................................",
      "....................................................................................................",
      "....................................................................................................",
      "....................................................................................................",
      "....................................................................................................",
      "....................................................................................................",
      "...........................................Y........................................................",
      "....................................................................................................",
      "..................................................................................................*.",
      ".................................................................................................ZG.",
      "..............................................?.................................................ZGG.",
      "........................................?.....c..............c......cccc.....cccc..............ZGGG.",
      "........................................c.....c....X.X.......c.GGGG.cccc.....cccc...V.B.......MGGGG.",
      "........................................c..........GcGZ......c.GGGG....ccccccc....GGGGBBBBcBBBBGGGG.",
      "........?????..................cccccc........GGG...GcGGZ.....c.GGGGXXX.ccccccc.XXXGGGGBBBBcBBBBGGGG.",
      "...............................cccccc..GGG...GGG...GcGGG.....c.GGGGGGG.........GGGGGGGBBBBBBBBBGGGG.",
      "............................Z..........GGG...GGG...Gc........c.GGGGGGGXXX...XXXGGGGGGGBBBBBBBBBGGGG.",
      "..S................g..g....GGGBBBBBBBGGGGGXXXGGG...Gc..........GGGGGGGGGGMMMGGGGGGGGGGBBBBBBBBBGGGG.",
      "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGcccccccGGGGGGGGGGGMMMGGGGGGGGGMMMGGGGGGGGGGGGGGGGGGGGGGGBBBBBBBBBGGGG."
    ],
    "time_of_day": "night",
    "world_slot": 5,
    "world_x": 274,
    "world_y": 670
  },
  {
    "id": "f3aae499-c6a6-4dfe-8e90-127392044f5f",
    "name": "Reta Final",
    "author": "joao",
    "order_index": 5,
    "width": 200,
    "height": 20,
    "map_data": [
      "........................................................................................................................................................................................................",
      "..............................................................................V.........................................................................................................................",
      "..............................................................GX.......XGGGGGGGGGG......................................................................................................................",
      "..............................................................GG.......GG........G......................................................................................................................",
      "..............................................................GGGX...XGGG........GXXXXX...V.............................................................................................................",
      "..............................................................GGGG...GGGG........GGGGGGGGGGGGG..........................................................................................................",
      "............................................................Y.GGGGG.GGGGG....................G..........................................................................................................",
      "................................................Y...........................Y................GXXXXX...V.................................................................................................",
      ".............................................................................................GGGGGGGGGGGGGG..................................................*..........................................",
      "...................................................................M......................................G.................................................GGG.........................................",
      "............................................................Y.X...BBB.....................................GXXXXX..V.......................................ZGccG.........................................",
      ".........................................................X...BBB..........................................GGGGGGGGGGGGG...................................GcccG.........................................",
      "....................................................X...BBB...........................................................G.................................ZGccccG.........................................",
      "...............................................X...BBB................................................................G.................................GcccccG.........................................",
      "..............................................BBB.....................................................................G...............................ZGccccccG.........................................",
      "..............................g.g....g...g............................................................................G...............................GcccccccG.........................................",
      "................g..g..g...g..GGGGGGGGGGGGGGG.............Y....Y.......................................................G......R....R....R.....R.......GccccccccG.........................................",
      "..S....g..g..g.GGGGGGGGGGGGGGGGGGGGGGGGGGGGG..........................................................................GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG.........................................",
      "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG.............................Y............................................GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG.........................................",
      "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG..........................................................................GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG........................................."
    ],
    "time_of_day": "night",
    "world_slot": 6,
    "world_x": 595,
    "world_y": 670
  },
  {
    "id": "9f292d7d-4f3e-4d53-8588-c963d6a33811",
    "name": "Batalha por Niterói",
    "author": "joao",
    "order_index": 6,
    "width": 60,
    "height": 20,
    "map_data": [
      "............................................................",
      "............................................................",
      "............................................................",
      "............................................................",
      "............................................................",
      "............................................................",
      "............................................................",
      "............................................................",
      "............................................................",
      "............................................................",
      "............................................................",
      "............................................................",
      "............................................................",
      "............................................................",
      "............................................................",
      "..........................................................*.",
      ".S............................K.............................",
      "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG",
      "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG",
      "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG"
    ],
    "time_of_day": "green_sky",
    "world_slot": 8,
    "world_x": 599,
    "world_y": 1100
  },
  {
    id: "boss-o-corredor-2026",
    name: "O Corredor",
    author: "joao",
    order_index: 2,
    width: 100,
    height: 20,
    map_data: createOCorredorMap(),
    time_of_day: "night",
    world_slot: 2.5,
    world_x: 640,
    world_y: 336,
    isBossLevel: true,
  }
] as LevelData[];

export interface LevelInput {
  name: string;
  order_index: number;
  width: number;
  height: number;
  map_data: string[];
  author?: string;
  time_of_day?: TimeOfDay;
  world_slot?: number | null;
  world_x?: number | null;
  world_y?: number | null;
  isBossLevel?: boolean;
}

const LOCAL_LEVELS_KEY = 'jp-friends-custom-levels-v1';

function isStoredLevel(value: any): value is LevelData {
  return !!value && typeof value === 'object' && typeof value.name === 'string'
    && Array.isArray(value.map_data) && value.map_data.length > 0;
}

function readLocalLevels(): LevelData[] {
  try {
    const raw = localStorage.getItem(LOCAL_LEVELS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const current = Array.isArray(parsed) ? parsed.filter(isStoredLevel) : [];
    const recovered: LevelData[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) || '';
      if (!key || key === LOCAL_LEVELS_KEY || !/(level|fase|map)/i.test(key)) continue;
      let candidate: any;
      try { candidate = JSON.parse(localStorage.getItem(key) || 'null'); } catch { continue; }
      const list = Array.isArray(candidate) ? candidate : Array.isArray(candidate?.levels) ? candidate.levels : [];
      list.filter(isStoredLevel).forEach((level: LevelData, index: number) => {
        recovered.push({
          ...level,
          id: level.id || `legacy-${key}-${index}`,
          author: level.author || 'joao',
          order_index: Number.isFinite(level.order_index) ? level.order_index : 1000 + index,
          localOnly: true,
        });
      });
    }
    const merged = new Map<string, LevelData>();
    [...current, ...recovered].forEach(level => merged.set(level.id, level));
    return [...merged.values()];
  } catch {
    return [];
  }
}

function writeLocalLevels(levels: LevelData[]) {
  try { localStorage.setItem(LOCAL_LEVELS_KEY, JSON.stringify(levels)); } catch { /* storage unavailable */ }
}

function withLocalLevels(levels: LevelData[]): LevelData[] {
  const merged = new Map<string, LevelData>();
  [...levels, ...readLocalLevels()].forEach(level => merged.set(level.id, level));
  const all = [...merged.values()];
  // O Corredor tem uma única versão oficial: a que contém o gatilho do Gato Laranja.
  const corredor = all.filter(level => /o corredor/i.test(level.name));
  if (corredor.length > 1) {
    const official = corredor.find(level => level.id === 'boss-o-corredor-2026')
      || corredor.find(level => level.map_data?.some(row => row.includes('%')))
      || corredor[0];
    return all.filter(level => !/o corredor/i.test(level.name) || level.id === official.id)
      .sort((a, b) => a.order_index - b.order_index);
  }
  return all.sort((a, b) => a.order_index - b.order_index);
}

function newLevelId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `level-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const SUPABASE_TIMEOUT_MS = 8000;

function withTimeout<T>(request: PromiseLike<T>, timeoutMs = SUPABASE_TIMEOUT_MS): Promise<T> {
  return Promise.race([
    Promise.resolve(request),
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Tempo limite de conexão')), timeoutMs)),
  ]);
}

const BOSS_LEVEL_IDS_KEY = 'jp-boss-level-ids-v1';
function readBossLevelIds(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(BOSS_LEVEL_IDS_KEY) || '[]')); } catch { return new Set(); }
}
function saveBossLevelId(id: string, enabled: boolean) {
  const ids = readBossLevelIds();
  if (enabled) ids.add(id); else ids.delete(id);
  try { localStorage.setItem(BOSS_LEVEL_IDS_KEY, JSON.stringify([...ids])); } catch {}
}

function normalizeLevels(rows: any[]): LevelData[] {
  return rows.map((row, index) => {
    const recovery = RECOVERED_LEVELS.find(r =>
      r.id === row?.id || r.name === row?.name || r.order_index === row?.order_index
    ) || RECOVERED_LEVELS[index];
    let mapData = row?.map_data;
    if (typeof mapData === 'string') {
      try { mapData = JSON.parse(mapData); } catch { mapData = null; }
    }
    const restoreHistoricalPhase = !!recovery && [
      '9ee91c47-1e55-4f18-9f0a-4cf7bc846187',
      '97b1b486-873f-440a-aaa7-3d5f94bc1316',
      '729ac7e3-3b53-4fd6-9f3b-ab48e31a6317',
    ].includes(recovery.id);
    return {
      ...(recovery || {}),
      ...row,
      width: restoreHistoricalPhase ? recovery!.width : (row?.width ?? recovery?.width),
      height: restoreHistoricalPhase ? recovery!.height : (row?.height ?? recovery?.height),
      map_data: restoreHistoricalPhase
        ? recovery!.map_data
        : (Array.isArray(mapData) && mapData.length > 0 ? mapData : (recovery?.map_data || [])),
      time_of_day: row?.time_of_day ?? recovery?.time_of_day,
      world_slot: row?.world_slot ?? recovery?.world_slot ?? null,
      world_x: row?.world_x ?? recovery?.world_x ?? null,
      world_y: row?.world_y ?? recovery?.world_y ?? null,
      isBossLevel: row?.isBossLevel === true || row?.is_boss_level === true || readBossLevelIds().has(String(row?.id)) || recovery?.isBossLevel === true,
    } as LevelData;
  });
}

async function syncPendingLocalLevels(): Promise<LevelData[]> {
  const pending = readLocalLevels().filter(level => level.localOnly);
  if (pending.length === 0) return [];
  const synced: LevelData[] = [];
  const remaining = [...readLocalLevels()];
  for (const level of pending) {
    const payload = {
      id: /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(level.id) ? level.id : newLevelId(),
      name: level.name,
      author: level.author || 'joao',
      order_index: level.order_index,
      width: level.width,
      height: level.height,
      map_data: level.map_data,
      time_of_day: level.time_of_day,
      world_slot: level.world_slot ?? null,
      world_x: level.world_x ?? null,
      world_y: level.world_y ?? null,
    };
    let data: any = null;
    let error: any = null;
    try {
      ({ data, error } = await withTimeout(supabase.from('levels').insert([payload]).select().single()));
    } catch (requestError) {
      error = requestError;
    }
    if (error || !data) continue;
    if (level.isBossLevel) saveBossLevelId(data.id, true);
    const index = remaining.findIndex(item => item.id === level.id);
    if (index >= 0) remaining.splice(index, 1);
    synced.push(data as LevelData);
  }
  if (synced.length > 0) writeLocalLevels(remaining);
  return synced;
}


function ensureParrotTornadoInPhaseTwo(levels: LevelData[]): LevelData[] {
  return levels.map(level => {
    if (level.order_index !== 1 && level.name !== 'Quase uma BR') return level;
    const rows = [...level.map_data];
    if (!rows.length || rows.some(row => row.includes('I'))) return level;
    const starRow = rows.findIndex(row => row.includes('*'));
    const starCol = starRow >= 0 ? rows[starRow].indexOf('*') : rows[0].length - 8;
    const triggerCol = Math.max(2, Math.min(rows[0].length - 2, starCol - 10));
    rows[0] = rows[0].substring(0, triggerCol) + 'I' + rows[0].substring(triggerCol + 1);
    return { ...level, map_data: rows };
  });
}

export async function listLevels(): Promise<LevelData[]> {
  try {
    const { data, error } = await withTimeout(supabase
      .from('levels')
      .select('*')
      .order('order_index', { ascending: true }));
    // Se o banco estiver vazio ou temporariamente indisponível, preserva o jogo
    // usando os mapas recuperados, sem apagar nem substituir dados do Supabase.
    if (error || !data || data.length === 0) return ensureParrotTornadoInPhaseTwo(withLocalLevels(RECOVERED_LEVELS));
    const synced = await syncPendingLocalLevels();
    return ensureParrotTornadoInPhaseTwo(withLocalLevels([...normalizeLevels(data as any[]), ...synced, ...RECOVERED_LEVELS.filter(level => level.isBossLevel)]));
  } catch {
    return ensureParrotTornadoInPhaseTwo(withLocalLevels(RECOVERED_LEVELS));
  }
}

export async function createLevel(input: LevelInput): Promise<LevelData> {
  const { isBossLevel = false, ...databaseInput } = input;
  let data: any = null;
  let error: any = null;
  try {
    ({ data, error } = await withTimeout(supabase
    .from('levels')
    .insert([{ ...databaseInput, author: input.author || 'joao' }])
    .select()
    .single()));
  } catch (requestError) {
    error = requestError;
  }
  if (!error && data) {
    saveBossLevelId(data.id, isBossLevel);
    return { ...data, isBossLevel } as LevelData;
  }
  const local: LevelData = {
    ...input,
    isBossLevel,
    id: newLevelId(),
    author: input.author || 'joao',
    created_at: new Date().toISOString(),
    localOnly: true,
  };
  writeLocalLevels([...readLocalLevels(), local]);
  return local;
}

export async function updateLevel(id: string, patch: Partial<LevelInput>): Promise<LevelData> {
  const { isBossLevel, ...databasePatch } = patch;
  let data: any = null;
  let error: any = null;
  try {
    ({ data, error } = await withTimeout(supabase
    .from('levels')
    .update(databasePatch)
    .eq('id', id)
    .select()
    .single()));
  } catch (requestError) {
    error = requestError;
  }
  if (!error && data) {
    if (isBossLevel !== undefined) saveBossLevelId(id, isBossLevel);
    return { ...data, isBossLevel: isBossLevel ?? readBossLevelIds().has(id) } as LevelData;
  }
  const existing = [...readLocalLevels(), ...RECOVERED_LEVELS].find(level => level.id === id);
  if (!existing) throw error || new Error('Fase não encontrada');
  const updated = { ...existing, ...patch, id, localOnly: true } as LevelData;
  if (isBossLevel !== undefined) saveBossLevelId(id, isBossLevel);
  writeLocalLevels(readLocalLevels().filter(level => level.id !== id).concat(updated));
  return updated;
}

export async function deleteLevel(id: string): Promise<void> {
  const { error } = await supabase.from('levels').delete().eq('id', id);
  if (error) {
    writeLocalLevels(readLocalLevels().filter(level => level.id !== id));
    return;
  }
  writeLocalLevels(readLocalLevels().filter(level => level.id !== id));
}

export async function listProgress(profileId: string): Promise<Set<string>> {
  const { data, error } = await supabase
    .from('level_progress')
    .select('level_id')
    .eq('profile_id', profileId);
  // O progresso é opcional para abrir o mapa. Se a sessão/banco não permitir
  // essa consulta, mantém as fases visíveis e jogáveis sem sobrescrever nada.
  if (error) return new Set();
  return new Set((data || []).map((r: any) => r.level_id as string));
}

export async function markCompleted(profileId: string, levelId: string): Promise<void> {
  if (profileId === 'guest') return;
  await supabase.from('level_progress').insert([{ profile_id: profileId, level_id: levelId }]);
}
