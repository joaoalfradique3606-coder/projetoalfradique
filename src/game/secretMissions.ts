import type { CharacterId } from './types';

export interface SecretMission {
  id: string;
  title: string;
  description: string;
  target: number;
  metric: 'catKills' | 'coins' | 'levels' | 'enemyKills' | 'score' | 'victories' | 'runs' | 'bosses' | 'stars';
}

export interface SecretMissionState {
  unlocked: boolean;
  keys: number;
  progress: Record<string, number>;
  claimed: Record<string, boolean>;
}

export interface SecretRunStats {
  coins: number;
  catKills: number;
  enemyKills: number;
  score: number;
  completedLevel: boolean;
  bossDefeated: boolean;
  gotStar: boolean;
}

export const SECRET_MISSIONS: SecretMission[] = [
  { id: 'cats', title: 'Caçada silenciosa', description: 'Derrote 30 gatos normais', target: 30, metric: 'catKills' },
  { id: 'coins', title: 'Cofre do castelo', description: 'Colete 500 moedas', target: 500, metric: 'coins' },
  { id: 'levels', title: 'Fuga da prisão', description: 'Conclua 3 fases', target: 3, metric: 'levels' },
  { id: 'enemies', title: 'Guarda abatido', description: 'Derrote 20 inimigos', target: 20, metric: 'enemyKills' },
  { id: 'score', title: 'Marca sombria', description: 'Alcance 10.000 pontos', target: 10000, metric: 'score' },
  { id: 'victories', title: 'Passos no escuro', description: 'Termine 5 fases', target: 5, metric: 'victories' },
  { id: 'runs', title: 'Portões abertos', description: 'Jogue 8 fases', target: 8, metric: 'runs' },
  { id: 'bosses', title: 'O comandante', description: 'Derrote 1 chefe', target: 1, metric: 'bosses' },
  { id: 'stars', title: 'Luz proibida', description: 'Consiga 3 estrelas', target: 3, metric: 'stars' },
];

const keyFor = (profileId: string) => `secret-missions-v1:${profileId}`;

function emptyState(): SecretMissionState {
  return { unlocked: false, keys: 0, progress: {}, claimed: {} };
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

export function saveSecretMissionState(profileId: string, state: SecretMissionState) {
  try { localStorage.setItem(keyFor(profileId), JSON.stringify(state)); } catch {}
}

export function recordSecretMissionRun(profileId: string, stats: SecretRunStats): SecretMissionState {
  const state = loadSecretMissionState(profileId);
  if (!state.unlocked) return state;
  const values: Record<SecretMission['metric'], number> = {
    catKills: stats.catKills,
    coins: stats.coins,
    levels: stats.completedLevel ? 1 : 0,
    enemyKills: stats.enemyKills,
    score: stats.score,
    victories: stats.completedLevel ? 1 : 0,
    runs: 1,
    bosses: stats.bossDefeated ? 1 : 0,
    stars: stats.gotStar ? 1 : 0,
  };
  for (const mission of SECRET_MISSIONS) {
    const before = Number(state.progress[mission.id]) || 0;
    const next = Math.min(mission.target, before + values[mission.metric]);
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
