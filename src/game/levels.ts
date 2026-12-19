import { supabase } from '@/integrations/supabase/client';
import type { TimeOfDay } from './types';

export type LevelCell =
  | '.' | 'G' | 'B' | '?' | 'c' | 'g' | '*' | 'S';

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
}




type DesignedStage = { width:number; holes:[number,number][]; platforms:[number,number,number,'G'|'B'][]; enemies:[number,number,'D'|'U'|'Z'|'z'|'g'][]; blocks:[number,number,'?'|'B'][]; coins:[number,number][] };
function buildDesignedStage(stage: DesignedStage): string[] {
  const height=22, grid=Array.from({length:height},()=>Array(stage.width).fill('.'));
  for(let x=0;x<stage.width;x++) if(!stage.holes.some(([a,b])=>x>=a&&x<b)) for(let y=19;y<height;y++) grid[y][x]='G';
  for(const [a,b,y,t] of stage.platforms) for(let x=a;x<b;x++) if(grid[y]?.[x]!==undefined) grid[y][x]=t;
  for(const [x,y,t] of stage.blocks) if(grid[y]?.[x]!==undefined) grid[y][x]=t;
  for(const [x,y] of stage.coins) if(grid[y]?.[x]!==undefined) grid[y][x]='c';
  for(const [x,y,e] of stage.enemies) if(grid[y]?.[x]!==undefined) grid[y][x]=e;
  grid[18][2]='S'; grid[18][stage.width-4]='*';
  return grid.map(row=>row.join(''));
}
const PHASE_3_MAP=buildDesignedStage({width:150,holes:[[24,29],[51,57],[86,92],[119,125]],platforms:[[10,18,15,'B'],[33,41,12,'G'],[46,54,15,'B'],[64,73,11,'G'],[80,87,14,'B'],[98,108,10,'G'],[113,121,14,'B'],[130,141,12,'G']],enemies:[[18,18,'g'],[38,11,'D'],[45,18,'U'],[69,10,'U'],[82,18,'D'],[104,9,'D'],[116,18,'U'],[136,11,'g']],blocks:[[12,13,'?'],[15,13,'?'],[35,10,'?'],[50,13,'B'],[66,9,'?'],[100,8,'?'],[133,9,'?']],coins:[[20,15],[21,15],[22,15],[31,16],[32,16],[59,15],[60,14],[61,13],[75,9],[76,9],[93,16],[94,15],[95,14],[124,15],[125,14],[126,13],[143,16]]});
const PHASE_4_MAP=buildDesignedStage({width:165,holes:[[19,25],[42,48],[68,75],[96,103],[126,133],[151,156]],platforms:[[8,16,15,'B'],[28,36,12,'G'],[49,57,14,'B'],[62,69,10,'G'],[79,88,13,'B'],[91,99,9,'G'],[108,118,13,'B'],[122,131,10,'G'],[139,148,14,'B'],[155,161,11,'G']],enemies:[[15,18,'D'],[32,11,'U'],[39,18,'U'],[54,13,'D'],[65,9,'Z'],[83,12,'D'],[94,8,'U'],[111,12,'D'],[125,9,'Z'],[143,13,'U'],[159,10,'D']],blocks:[[10,13,'?'],[13,13,'?'],[30,9,'?'],[51,11,'?'],[63,7,'?'],[81,10,'?'],[93,6,'?'],[110,10,'?'],[123,7,'?'],[141,11,'?'],[157,8,'?']],coins:[[20,15],[21,14],[22,13],[26,16],[37,15],[58,12],[59,12],[74,8],[75,8],[76,8],[88,11],[102,15],[103,14],[104,13],[119,12],[134,16],[135,15],[136,14],[149,12],[152,16]]});
const PHASE_5_MAP=buildDesignedStage({width:175,holes:[[17,23],[44,51],[73,80],[104,111],[134,141],[160,166]],platforms:[[7,15,15,'B'],[27,35,12,'G'],[39,46,15,'B'],[54,63,11,'G'],[68,75,14,'B'],[83,92,10,'G'],[98,106,14,'B'],[114,124,10,'G'],[130,138,14,'B'],[145,154,11,'G'],[166,172,14,'B']],enemies:[[13,18,'U'],[31,11,'Z'],[42,18,'D'],[58,10,'z'],[70,13,'U'],[87,9,'D'],[101,13,'Z'],[118,9,'U'],[136,13,'z'],[149,10,'D'],[157,18,'Z'],[169,13,'U']],blocks:[[9,13,'?'],[12,13,'?'],[29,9,'?'],[55,8,'?'],[84,7,'?'],[116,7,'?'],[147,8,'?'],[168,11,'?']],coins:[[18,15],[19,14],[20,13],[36,15],[37,14],[52,15],[64,9],[65,9],[80,15],[81,14],[93,8],[94,8],[110,16],[111,15],[112,14],[126,15],[127,14],[142,16],[143,15],[155,9],[156,9],[163,16]]});

// Backup das fases originais recuperadas do projeto Lovable.
// Mantém os mesmos IDs para não quebrar level_progress quando o banco estiver indisponível.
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
    "width": 150,
    "height": 22,
    "map_data": PHASE_3_MAP,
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
    "width": 165,
    "height": 22,
    "map_data": PHASE_4_MAP,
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
    "width": 175,
    "height": 22,
    "map_data": PHASE_5_MAP,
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
}

const LOCAL_LEVELS_KEY = 'jp-friends-custom-levels-v1';

function readLocalLevels(): LevelData[] {
  try {
    const raw = localStorage.getItem(LOCAL_LEVELS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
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
  return [...merged.values()].sort((a, b) => a.order_index - b.order_index);
}

const SUPABASE_TIMEOUT_MS = 8000;

function withTimeout<T>(request: PromiseLike<T>, timeoutMs = SUPABASE_TIMEOUT_MS): Promise<T> {
  return Promise.race([
    Promise.resolve(request),
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Tempo limite de conexão')), timeoutMs)),
  ]);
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
    // As três fases recriadas no código prevalecem sobre mapas antigos ainda salvos no servidor.
    const recreated = !!recovery && [
      '9ee91c47-1e55-4f18-9f0a-4cf7bc846187',
      '97b1b486-873f-440a-aaa7-3d5f94bc1316',
      '729ac7e3-3b53-4fd6-9f3b-ab48e31a6317',
    ].includes(recovery.id);
    return {
      ...(recovery || {}),
      ...row,
      width: recreated ? recovery!.width : (row?.width ?? recovery?.width),
      height: recreated ? recovery!.height : (row?.height ?? recovery?.height),
      map_data: recreated ? recovery!.map_data : (Array.isArray(mapData) && mapData.length > 0 ? mapData : (recovery?.map_data || [])),
      time_of_day: row?.time_of_day ?? recovery?.time_of_day,
      world_slot: row?.world_slot ?? recovery?.world_slot ?? null,
      world_x: row?.world_x ?? recovery?.world_x ?? null,
      world_y: row?.world_y ?? recovery?.world_y ?? null,
    } as LevelData;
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
    if (error || !data || data.length === 0) return withLocalLevels(RECOVERED_LEVELS);
    return withLocalLevels(normalizeLevels(data as any[]));
  } catch {
    return withLocalLevels(RECOVERED_LEVELS);
  }
}

export async function createLevel(input: LevelInput): Promise<LevelData> {
  let data: any = null;
  let error: any = null;
  try {
    ({ data, error } = await withTimeout(supabase
    .from('levels')
    .insert([{ ...input, author: input.author || 'joao' }])
    .select()
    .single()));
  } catch (requestError) {
    error = requestError;
  }
  if (!error && data) return data as any as LevelData;
  const local: LevelData = {
    ...input,
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    author: input.author || 'joao',
    created_at: new Date().toISOString(),
    localOnly: true,
  };
  writeLocalLevels([...readLocalLevels(), local]);
  return local;
}

export async function updateLevel(id: string, patch: Partial<LevelInput>): Promise<LevelData> {
  let data: any = null;
  let error: any = null;
  try {
    ({ data, error } = await withTimeout(supabase
    .from('levels')
    .update(patch)
    .eq('id', id)
    .select()
    .single()));
  } catch (requestError) {
    error = requestError;
  }
  if (!error && data) return data as any as LevelData;
  const existing = [...readLocalLevels(), ...RECOVERED_LEVELS].find(level => level.id === id);
  if (!existing) throw error || new Error('Fase não encontrada');
  const updated = { ...existing, ...patch, id, localOnly: true } as LevelData;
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
