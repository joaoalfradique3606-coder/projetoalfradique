import type { RealtimeChannel } from '@supabase/supabase-js';
import type { CharacterId, GameState } from './types';
import type { PlayerSyncData } from './multiplayer';

export const COOP_MAX_PLAYERS = 3;

export interface CityPlayerSync {
  x: number;
  y: number;
  direction: 'up' | 'down' | 'left' | 'right';
  moving: boolean;
  clock: number;
}

export interface CoopParticipant {
  playerId: string;
  name: string;
  isHost: boolean;
  joinedAt: number;
  character: CharacterId | null;
  ready: boolean;
  phase: 'lobby' | 'world' | 'selecting' | 'game';
  activeLevelId?: string | null;
  cityState?: CityPlayerSync;
  gameState?: PlayerSyncData;
  selections?: Record<string, CharacterId>;
}

export type CoopWorldAction =
  | { type: 'enemy-defeated'; enemyId: string }
  | { type: 'block-updated'; row: number; col: number; tileType: 'question_used' | 'empty' };

export interface CoopWorldCommit {
  id: string;
  levelId: string;
  action: CoopWorldAction;
}

export interface CoopGameContext {
  playerId: string;
  channel: RealtimeChannel | null;
  participants: CoopParticipant[];
  sharedLives: number;
  worldCommits: CoopWorldCommit[];
  onState: (state: PlayerSyncData) => void;
  onLifeLoss: (delta: number, eventId: string) => void;
  onWorldAction: (levelId: string, action: CoopWorldAction) => void;
  onReturnWorld: () => void;
}

export type CoopEvent =
  | { kind: 'start-world'; from: string }
  | { kind: 'phase-open'; from: string; levelId: string }
  | { kind: 'phase-start'; from: string; levelId: string; selections: Record<string, CharacterId> }
  | { kind: 'phase-cancel'; from: string }
  | { kind: 'player-state'; from: string; scene: 'world' | 'game'; state: CityPlayerSync | PlayerSyncData }
  | { kind: 'life-change'; from: string; eventId: string; delta: number }
  | { kind: 'shared-lives'; from: string; eventId: string; lives: number }
  | { kind: 'restart-phase'; from: string; eventId: string }
  | { kind: 'world-action'; from: string; eventId: string; levelId: string; action: CoopWorldAction }
  | { kind: 'world-commit'; from: string; eventId: string; levelId: string; action: CoopWorldAction }
  | { kind: 'return-world'; from: string }
  | { kind: 'room-ended'; from: string };

export function limitRoomParticipants(participants: CoopParticipant[]): CoopParticipant[] {
  const unique = new Map<string, CoopParticipant>();
  for (const participant of participants) {
    if (participant.playerId && !unique.has(participant.playerId)) unique.set(participant.playerId, participant);
  }
  return [...unique.values()]
    .sort((a, b) => Number(b.isHost) - Number(a.isHost) || a.joinedAt - b.joinedAt || a.playerId.localeCompare(b.playerId))
    .slice(0, COOP_MAX_PLAYERS);
}

export function allCoopPlayersReady(participants: CoopParticipant[]): boolean {
  return participants.length > 0 && participants.every(participant => participant.ready && !!participant.character);
}

export function applySharedLifeDelta(lives: number, delta: number): number {
  if (!Number.isFinite(delta)) return lives;
  return Math.max(0, Math.min(3, Math.round(lives + delta)));
}

export function isValidCoopWorldAction(action: unknown): action is CoopWorldAction {
  if (!action || typeof action !== 'object') return false;
  const candidate = action as Record<string, unknown>;
  if (candidate.type === 'enemy-defeated') {
    return typeof candidate.enemyId === 'string' && /^enemy-\d{1,4}$/.test(candidate.enemyId);
  }
  return candidate.type === 'block-updated'
    && Number.isSafeInteger(candidate.row) && Number.isSafeInteger(candidate.col)
    && Number(candidate.row) >= 0 && Number(candidate.row) < 512
    && Number(candidate.col) >= 0 && Number(candidate.col) < 512
    && (candidate.tileType === 'question_used' || candidate.tileType === 'empty');
}

export function coopWorldActionKey(action: CoopWorldAction): string {
  return action.type === 'enemy-defeated'
    ? `enemy:${action.enemyId}`
    : `tile:${action.row}:${action.col}`;
}

/** Apply a host-committed shared-world change once on a client's local simulation. */
export function applyCoopWorldAction(state: GameState, action: CoopWorldAction): boolean {
  if (!isValidCoopWorldAction(action)) return false;
  if (action.type === 'enemy-defeated') {
    const enemy = state.enemies.find(candidate => candidate.coopId === action.enemyId);
    if (!enemy || enemy.isDead) return false;
    enemy.isDead = true;
    enemy.deathTimer = Math.max(enemy.deathTimer, 30);
    return true;
  }

  const tile = state.tiles[action.row]?.[action.col];
  if (!tile) return false;
  if (action.tileType === 'empty' && tile.type === 'brick') {
    state.tiles[action.row][action.col] = { type: 'empty' };
    return true;
  }
  if (action.tileType === 'question_used' && tile.type === 'question') {
    state.tiles[action.row][action.col] = { type: 'question_used' };
    return true;
  }
  return false;
}
