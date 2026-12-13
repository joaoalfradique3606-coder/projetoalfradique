import { describe, expect, it } from 'vitest';
import {
  allCoopPlayersReady, applyCoopSelectionUpdate, applyCoopWorldAction, applySharedLifeDelta, coopWorldActionKey,
  getMissingCoopWorldCommits, getReadyCoopSelections, isCurrentCoopRun, isLatestCoopLevelLoad, isValidCoopWorldAction,
  limitRoomParticipants, type CoopParticipant,
} from './cooperative';
import { createInitialState } from './level';

function member(playerId: string, patch: Partial<CoopParticipant> = {}): CoopParticipant {
  return {
    playerId,
    name: playerId,
    isHost: playerId === 'host',
    joinedAt: playerId === 'host' ? 0 : Number(playerId.replace(/\D/g, '')) || 1,
    character: 'jp',
    ready: true,
    phase: 'selecting',
    activeLevelId: 'level-1',
    runId: 'run-1',
    ...patch,
  };
}

describe('cooperative room rules', () => {
  it('keeps the host and caps the room at three unique participants', () => {
    const players = [member('p4'), member('p3'), member('host'), member('p2'), member('p2')];
    expect(limitRoomParticipants(players).map(player => player.playerId)).toEqual(['host', 'p2', 'p3']);
  });

  it('marks participants ready when every connected player has chosen a character', () => {
    expect(allCoopPlayersReady([member('host'), member('p2')])).toBe(true);
    expect(allCoopPlayersReady([member('host'), member('p2', { ready: false })])).toBe(false);
    expect(allCoopPlayersReady([member('host'), member('p2', { character: null })])).toBe(false);
    expect(allCoopPlayersReady([])).toBe(false);
    expect(allCoopPlayersReady([member('host')], 'run-1', 'level-1', ['host', 'p2'])).toBe(false);
    expect(allCoopPlayersReady([member('host'), member('p2')], 'run-1', 'level-1', ['host', 'p2'])).toBe(true);
    expect(allCoopPlayersReady([member('host'), member('p2'), member('p3')], 'run-1', 'level-1', ['host', 'p2'])).toBe(false);
  });

  it('allows repeated character choices across players', () => {
    const players = [member('host', { character: 'jp' }), member('p2', { character: 'jp' })];
    expect(allCoopPlayersReady(players)).toBe(true);
  });

  it('builds the start selection payload only after every expected player chooses', () => {
    const expected = ['host', 'p2'];
    const waiting = [member('host'), member('p2', { ready: false, character: null })];
    expect(getReadyCoopSelections(waiting, 'run-1', 'level-1', expected)).toBeNull();

    const chosen = [member('host', { character: 'jp' }), member('p2', { character: 'jp' })];
    expect(getReadyCoopSelections(chosen, 'run-1', 'level-1', expected)).toEqual({ host: 'jp', p2: 'jp' });
    expect(getReadyCoopSelections([member('host'), member('p2', { runId: 'old-run' })], 'run-1', 'level-1', expected)).toBeNull();
  });

  it('merges selection broadcasts for every player and starts only for the same run', () => {
    const roster = [member('host', { ready: true }), member('p2', { ready: false, character: null })];
    const next = applyCoopSelectionUpdate(roster, 'run-1', 'level-1', {
      playerId: 'p2', runId: 'run-1', levelId: 'level-1', character: 'jp', ready: true,
    });

    expect(next.find(player => player.playerId === 'p2')).toMatchObject({ character: 'jp', ready: true, runId: 'run-1', activeLevelId: 'level-1' });
    expect(allCoopPlayersReady(next, 'run-1', 'level-1')).toBe(true);
    const changed = applyCoopSelectionUpdate(next, 'run-1', 'level-1', {
      playerId: 'p2', runId: 'run-1', levelId: 'level-1', character: 'henry', ready: false,
    });
    expect(allCoopPlayersReady(changed, 'run-1', 'level-1')).toBe(false);
    expect(allCoopPlayersReady([member('host'), member('p2', { runId: 'run-old' })], 'run-1', 'level-1')).toBe(false);
    expect(applyCoopSelectionUpdate(roster, 'run-1', 'level-1', {
      playerId: 'p2', runId: 'run-old', levelId: 'level-1', character: 'jp', ready: true,
    })).toBe(roster);
  });

  it('applies a shared life change once within the three-heart range', () => {
    expect(applySharedLifeDelta(3, -1)).toBe(2);
    expect(applySharedLifeDelta(1, -5)).toBe(0);
    expect(applySharedLifeDelta(2, 1)).toBe(3);
    expect(applySharedLifeDelta(3, 2)).toBe(3);
  });

  it('validates and applies an enemy defeat only once by its stable room ID', () => {
    const state = createInitialState();
    const enemy = state.enemies.find(candidate => candidate.type === 'goomba');
    expect(enemy).toBeDefined();
    enemy!.coopId = 'enemy-0';
    const action = { type: 'enemy-defeated' as const, enemyId: 'enemy-0' };

    expect(isValidCoopWorldAction(action)).toBe(true);
    expect(coopWorldActionKey(action)).toBe('enemy:enemy-0');
    expect(applyCoopWorldAction(state, action)).toBe(true);
    expect(enemy!.isDead).toBe(true);
    expect(applyCoopWorldAction(state, action)).toBe(false);
    expect(isValidCoopWorldAction({ type: 'enemy-defeated', enemyId: '../../enemy' })).toBe(false);
  });

  it('syncs a broken brick or used question block but rejects unrelated tile replacement', () => {
    const state = createInitialState();
    state.tiles[2][2] = { type: 'brick' };
    state.tiles[2][3] = { type: 'question', content: 'coin' };

    const brick = { type: 'block-updated' as const, row: 2, col: 2, tileType: 'empty' as const };
    const question = { type: 'block-updated' as const, row: 2, col: 3, tileType: 'question_used' as const };
    expect(applyCoopWorldAction(state, brick)).toBe(true);
    expect(state.tiles[2][2].type).toBe('empty');
    expect(applyCoopWorldAction(state, brick)).toBe(false);
    expect(applyCoopWorldAction(state, question)).toBe(true);
    expect(state.tiles[2][3].type).toBe('question_used');
    expect(applyCoopWorldAction(state, { ...brick, row: 2, col: 4 })).toBe(false);
  });

  it('rejects delayed world events from an earlier run of the same level', () => {
    expect(isCurrentCoopRun('run-new', 'level-1', 'run-old', 'level-1')).toBe(false);
    expect(isCurrentCoopRun('run-new', 'level-1', 'run-new', 'level-1')).toBe(true);
    expect(isCurrentCoopRun('run-new', 'level-1', 'run-new', 'level-2')).toBe(false);
  });

  it('ignores a level-list response that belongs to an older request or run', () => {
    expect(isLatestCoopLevelLoad(2, 2, 'run-current', 'run-current')).toBe(true);
    expect(isLatestCoopLevelLoad(1, 2, 'run-current', 'run-current')).toBe(false);
    expect(isLatestCoopLevelLoad(2, 2, 'run-old', 'run-current')).toBe(false);
  });

  it('replays only missing, valid world commits from the current run snapshot', () => {
    const action = { type: 'enemy-defeated' as const, enemyId: 'enemy-0' };
    const existing = { id: 'host:1', levelId: 'level-1', runId: 'run-1', action };
    const missing = { id: 'host:2', levelId: 'level-1', runId: 'run-1', action: { type: 'block-updated' as const, row: 2, col: 3, tileType: 'empty' as const } };
    const stale = { id: 'host:3', levelId: 'level-1', runId: 'run-old', action };
    const keys = new Set([`${existing.runId}:${existing.levelId}:${coopWorldActionKey(existing.action)}`]);

    expect(getMissingCoopWorldCommits([existing, missing, stale, { ...missing, action: { type: 'block-updated', row: -1, col: 0, tileType: 'empty' } }], 'run-1', 'level-1', keys)).toEqual([missing]);
  });
});
