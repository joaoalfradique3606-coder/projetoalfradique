import { AIEnemySpec } from './types';

export interface AIEnemyDef {
  id: string;
  char: string;          // map character used in level editor ('1'..'9')
  spec: AIEnemySpec;
  spriteUrl: string;     // data URL (base64 PNG)
  createdAt: number;
  history: { role: 'user' | 'assistant'; content: string }[];
}

const KEY = 'ai_enemies_v1';
const CHARS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function listAIEnemies(): AIEnemyDef[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export function saveAIEnemies(list: AIEnemyDef[]): void {
  localStorage.setItem(KEY, JSON.stringify(list));
  rebuildRegistry();
}

export function upsertAIEnemy(def: AIEnemyDef): void {
  const list = listAIEnemies();
  const idx = list.findIndex(d => d.id === def.id);
  if (idx >= 0) list[idx] = def; else list.push(def);
  saveAIEnemies(list);
}

export function deleteAIEnemy(id: string): void {
  saveAIEnemies(listAIEnemies().filter(d => d.id !== id));
}

export function nextFreeChar(): string | null {
  const used = new Set(listAIEnemies().map(d => d.char));
  return CHARS.find(c => !used.has(c)) || null;
}

// In-memory registry keyed by map char
let registry: Record<string, AIEnemyDef> = {};
export function rebuildRegistry(): void {
  registry = {};
  for (const d of listAIEnemies()) registry[d.char] = d;
}
rebuildRegistry();
export function getAIEnemyByChar(ch: string): AIEnemyDef | undefined {
  return registry[ch];
}
export function getAIEnemyChars(): string[] {
  return Object.keys(registry);
}
