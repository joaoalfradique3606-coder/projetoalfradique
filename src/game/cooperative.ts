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
  runId?: string | null;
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
  runId: string;
  action: CoopWorldAction;
}

export interface CoopGameContext {
  playerId: string;
  channel: RealtimeChannel | null;
  participants: CoopParticipant[];
  sharedLives: number;
  runId: string | null;
  worldCommits: CoopWorldCommit[];
  onState: (state: PlayerSyncData) => void;
  onLifeLoss: (delta: number, eventId: string) => void;
  onWorldAction: (levelId: string, action: CoopWorldAction) => void;
  onReturnWorld: () => void;
}

export type CoopEvent =
  | { kind: 'start-world'; from: string }
  | { kind: 'phase-open'; from: string; levelId: string; runId: string; players?: string[] }
  | { kind: 'phase-start'; from: string; levelId: string; runId: string; selections: Record<string, CharacterId> }
  | { kind: 'selection-state'; from: string; levelId: string; runId: string; character: CharacterId; ready: boolean }
  | { kind: 'phase-cancel'; from: string; runId: string }
  | { kind: 'player-state'; from: string; scene: 'world' | 'game'; state: CityPlayerSync | PlayerSyncData }
  | { kind: 'life-change'; from: string; eventId: string; delta: number }
  | { kind: 'shared-lives'; from: string; eventId: string; lives: number }
  | { kind: 'restart-phase'; from: string; eventId: string }
  | { kind: 'world-action'; from: string; eventId: string; levelId: string; runId: string; action: CoopWorldAction }
  | { kind: 'world-commit'; from: string; eventId: string; levelId: string; runId: string; action: CoopWorldAction }
  | { kind: 'world-sync-request'; from: string; levelId: string; runId: string }
  | { kind: 'world-snapshot'; from: string; levelId: string; runId: string; sharedLives: number; commits: CoopWorldCommit[] }
  | { kind: 'return-world'; from: string; runId: string }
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

export function allCoopPlayersReady(
  participants: CoopParticipant[],
  runId?: string,
  levelId?: string,
  expectedPlayerIds?: readonly string[],
): boolean {
  if (!participants.length || (runId !== undefined && !levelId)) return false;
  const readyForRun = (participant: CoopParticipant) => participant.ready && !!participant.character
    && (runId === undefined || (participant.phase === 'selecting' && participant.runId === runId && participant.activeLevelId === levelId));
  if (expectedPlayerIds) {
    const expected = [...new Set(expectedPlayerIds)];
    return expected.length > 0 && participants.length === expected.length
      && expected.every(playerId => participants.some(participant => participant.playerId === playerId && readyForRun(participant)));
  }
  return participants.every(readyForRun);
}

export function getReadyCoopSelections(
  participants: CoopParticipant[],
  runId: string,
  levelId: string,
  expectedPlayerIds: readonly string[],
): Record<string, CharacterId> | null {
  if (!allCoopPlayersReady(participants, runId, levelId, expectedPlayerIds)) return null;
  const selections: Record<string, CharacterId> = {};
  for (const playerId of expectedPlayerIds) {
    const character = participants.find(participant => participant.playerId === playerId)?.character;
    if (!character) return null;
    selections[playerId] = character;
  }
  return selections;
}

export function applyCoopSelectionUpdate(
  participants: CoopParticipant[],
  currentRunId: string | null,
  currentLevelId: string | null,
  update: { playerId: string; runId: string; levelId: string; character: CharacterId; ready: boolean },
): CoopParticipant[] {
  if (!currentRunId || !currentLevelId || update.runId !== currentRunId || update.levelId !== currentLevelId
      || !update.playerId || !update.character || typeof update.ready !== 'boolean') return participants;
  if (!participants.some(participant => participant.playerId === update.playerId)) return participants;
  return participants.map(participant => participant.playerId === update.playerId
    ? { ...participant, phase: 'selecting', runId: update.runId, activeLevelId: update.levelId, character: update.character, ready: update.ready }
    : participant);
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

export function isValidCoopWorldCommit(commit: unknown): commit is CoopWorldCommit {
  if (!commit || typeof commit !== 'object') return false;
  const candidate = commit as Record<string, unknown>;
  return typeof candidate.id === 'string' && candidate.id.length > 0 && candidate.id.length <= 120
    && typeof candidate.levelId === 'string' && candidate.levelId.length > 0 && candidate.levelId.length <= 100
    && typeof candidate.runId === 'string' && candidate.runId.length > 0 && candidate.runId.length <= 120
    && isValidCoopWorldAction(candidate.action);
}

export function isCurrentCoopRun(
  currentRunId: string | null | undefined,
  currentLevelId: string | null | undefined,
  eventRunId: unknown,
  eventLevelId: unknown,
): boolean {
  return typeof currentRunId === 'string' && currentRunId.length > 0
    && typeof currentLevelId === 'string' && currentLevelId.length > 0
    && eventRunId === currentRunId && eventLevelId === currentLevelId;
}

export function isLatestCoopLevelLoad(
  requestId: number,
  currentRequestId: number,
  runId: string,
  currentRunId: string | null,
): boolean {
  return Number.isSafeInteger(requestId) && requestId === currentRequestId
    && runId.length > 0 && runId === currentRunId;
}

export function getMissingCoopWorldCommits(
  commits: unknown,
  runId: string,
  levelId: string,
  committedKeys: ReadonlySet<string>,
): CoopWorldCommit[] {
  if (!Array.isArray(commits)) return [];
  return commits.filter((commit): commit is CoopWorldCommit => {
    if (!isValidCoopWorldCommit(commit) || commit.runId !== runId || commit.levelId !== levelId) return false;
    return !committedKeys.has(`${commit.runId}:${commit.levelId}:${coopWorldActionKey(commit.action)}`);
  });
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
