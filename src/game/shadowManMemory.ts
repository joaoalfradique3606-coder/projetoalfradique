import type { EnemyType } from './types';

export interface ShadowManStateLike {
  enemies: { type: EnemyType }[];
}

function hash(value: string): string {
  let result = 2166136261;
  for (let i = 0; i < value.length; i++) {
    result ^= value.charCodeAt(i);
    result = Math.imul(result, 16777619);
  }
  return (result >>> 0).toString(16);
}

/** Stable key per player and phase; map content is the fallback for unsaved/custom stages. */
export function getShadowManEncounterKey(profileId?: string, levelId?: string, map: string[] = []): string {
  const player = profileId ? `profile:${profileId}` : 'guest';
  const stage = levelId ? `id:${levelId}` : `map:${hash(map.join('\n') || 'default-level')}`;
  return `shadow_man_seen_v1:${encodeURIComponent(player)}:${encodeURIComponent(stage)}`;
}

export function hasSeenShadowMan(key: string): boolean {
  try { return typeof localStorage !== 'undefined' && localStorage.getItem(key) === '1'; }
  catch { return false; }
}

export function rememberShadowManSeen(key: string): void {
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(key, '1'); }
  catch { /* Storage can be disabled; keep gameplay working. */ }
}

const SHADOW_MAN_TYPES: EnemyType[] = ['shadow_man', 'shadow_man_v2', 'shadow_man_v3'];

/** Remove the shadow enemy from a rebuilt level only for non-admin players with a prior encounter. */
export function hidePreviouslySeenShadowMan<T extends ShadowManStateLike>(state: T, key: string, isAdmin: boolean): T {
  if (!isAdmin && hasSeenShadowMan(key)) {
    state.enemies = state.enemies.filter(enemy => !SHADOW_MAN_TYPES.includes(enemy.type));
  }
  return state;
}
