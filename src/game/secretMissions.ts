import type { CharacterId } from './types';

export interface SecretMission {
  id: string;
  title: string;
  description: string;
  target: number;
  metric: 'catKills' | 'coins' | 'levels' | 'jumps' | 'abilities' | 'taxi' | 'roulette' | 'distanceBlocks' | 'airborneSeconds';
}

export interface SecretMissionState {
  unlocked: boolean;
  keys: number;
  progress: Record<string, number>;
  claimed: Record<string, boolean>;
  releasedCharacters: CharacterId[];
}

export interface SecretRunStats {
  coins: number;
  catKills: number;
  enemyKills: number;
  score: number;
  completedLevel: boolean;
  bossDefeated: boolean;
  gotStar: boolean;
  jumps?: number;
  abilities?: number;
  taxi?: number;
  roulette?: number;
  distanceBlocks?: number;
  airborneSeconds?: number;
}

export const SECRET_MISSIONS: SecretMission[] = [
  { id: 'cats', title: 'MISSÃO 1', description: 'Mate 20 gatos normais.', target: 20, metric: 'catKills' },
  { id: 'coins', title: 'MISSÃO 2', description: 'Colete 500 moedas.', target: 500, metric: 'coins' },
  { id: 'levels', title: 'MISSÃO 3', description: 'Vença três fases diferentes.', target: 3, metric: 'levels' },
  { id: 'jumps', title: 'MISSÃO 4', description: 'Pule 70 vezes.', target: 70, metric: 'jumps' },
  { id: 'abilities', title: 'MISSÃO 5', description: 'Use habilidades especiais 15 vezes.', target: 15, metric: 'abilities' },
  { id: 'taxi', title: 'MISSÃO 6', description: 'Use o táxi do mundo aberto cinco vezes.', target: 5, metric: 'taxi' },
  { id: 'roulette', title: 'MISSÃO 7', description: 'Role a roleta três vezes.', target: 3, metric: 'roulette' },
  { id: 'distance', title: 'MISSÃO 8', description: 'Ande por 150 blocos.', target: 150, metric: 'distanceBlocks' },
  { id: 'airborne', title: 'MISSÃO 9', description: 'Fique 100 segundos fora do chão.', target: 100, metric: 'airborneSeconds' },
];

const keyFor = (profileId: string) => `secret-missions-v1:${profileId}`;

function emptyState(): SecretMissionState {
  return { unlocked: false, keys: 0, progress: {}, claimed: {}, releasedCharacters: [] };
}

export function loadSecretMissionState(profileId: string): SecretMissionState {
  try {
    const parsed = JSON.parse(localStorage.getItem(keyFor(profileId)) || 'null');
    if (!parsed || typeof parsed !== 'object') return emptyState();
    return {
      unlocked: parsed.unlocked === true,
      keys: Math.max(0, Number(parsed.keys) || 0),
      progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
      claimed: parsed.claimed && typeof parsed.claimed === 'object' ? parsed.claimed : {},
      releasedCharacters: Array.isArray(parsed.releasedCharacters) ? parsed.releasedCharacters : [],
    };
  } catch { return emptyState(); }
}

export function unlockSecretMissions(profileId: string): SecretMissionState {
  const state = loadSecretMissionState(profileId);
  if (!state.unlocked) {
    state.unlocked = true;
    saveSecretMissionState(profileId, state);
  }
  return state;
}

export function grantSecretKey(profileId: string, amount = 1): SecretMissionState {
  const state = unlockSecretMissions(profileId);
  state.keys += Math.max(0, Math.floor(amount));
  saveSecretMissionState(profileId, state);
  return state;
}

export function releaseSecretCharacter(profileId: string, id: CharacterId): SecretMissionState {
  const state = unlockSecretMissions(profileId);
  if (state.keys <= 0 || state.releasedCharacters.includes(id)) return state;
  state.keys -= 1;
  state.releasedCharacters = [...state.releasedCharacters, id];
  saveSecretMissionState(profileId, state);
  return state;
}

export function getReleasedSecretCharacters(profileId: string): CharacterId[] {
  return loadSecretMissionState(profileId).releasedCharacters;
}

export function saveSecretMissionState(profileId: string, state: SecretMissionState) {
  try { localStorage.setItem(keyFor(profileId), JSON.stringify(state)); } catch {}
}

export function recordSecretMissionRun(profileId: string, stats: SecretRunStats): SecretMissionState {
  return recordSecretMetrics(profileId, {
    catKills: stats.catKills,
    coins: stats.coins,
    levels: stats.completedLevel ? 1 : 0,
    jumps: stats.jumps || 0,
    abilities: stats.abilities || 0,
    taxi: stats.taxi || 0,
    roulette: stats.roulette || 0,
    distanceBlocks: stats.distanceBlocks || 0,
    airborneSeconds: stats.airborneSeconds || 0,
  });
}

export function recordSecretMetrics(profileId: string, values: Partial<Record<SecretMission['metric'], number>>): SecretMissionState {
  const state = loadSecretMissionState(profileId);
  if (!state.unlocked) return state;
  for (const mission of SECRET_MISSIONS) {
    const amount = Math.max(0, Number(values[mission.metric]) || 0);
    const before = Number(state.progress[mission.id]) || 0;
    const next = Math.min(mission.target, before + amount);
    state.progress[mission.id] = next;
    if (next >= mission.target && !state.claimed[mission.id]) {
      state.claimed[mission.id] = true;
      state.keys += 1;
    }
  }
  saveSecretMissionState(profileId, state);
  return state;
}

export function isCharacterUnlocked(profile: { isAdmin?: boolean; [key: string]: unknown }, id: CharacterId) {
  if (id === 'jp' || profile.isAdmin) return true;
  const key = `${id === 'henry' ? 'hennry' : id}Unlocked`;
  return profile[key] === true;
}

/** Deterministic roster: the same player sees the same nine prison cells. */
export function secretPrisonRoster(profileId: string, profile: { isAdmin?: boolean; [key: string]: unknown }, ids: CharacterId[]) {
  const seed = [...profileId].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  const shuffled = ids.filter(id => id !== 'jp').slice().sort((a, b) => {
    const av = (seed ^ a.length * 2654435761) >>> 0;
    const bv = (seed ^ b.length * 2654435761) >>> 0;
    return av - bv || a.localeCompare(b);
  });
  const locked = shuffled.filter(id => !isCharacterUnlocked(profile, id));
  return [...locked, ...shuffled].filter((id, i, all) => all.indexOf(id) === i).slice(0, 9);
}
