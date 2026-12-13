import { describe, expect, it } from 'vitest';
import {
  allCoopPlayersReady, applyCoopWorldAction, applySharedLifeDelta, coopWorldActionKey,
  isValidCoopWorldAction, limitRoomParticipants, type CoopParticipant,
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
    ...patch,
  };
}

describe('cooperative room rules', () => {
  it('keeps the host and caps the room at three unique participants', () => {
    const players = [member('p4'), member('p3'), member('host'), member('p2'), member('p2')];
    expect(limitRoomParticipants(players).map(player => player.playerId)).toEqual(['host', 'p2', 'p3']);
  });

  it('starts only when every connected participant has chosen and confirmed', () => {
    expect(allCoopPlayersReady([member('host'), member('p2')])).toBe(true);
    expect(allCoopPlayersReady([member('host'), member('p2', { ready: false })])).toBe(false);
    expect(allCoopPlayersReady([member('host'), member('p2', { character: null })])).toBe(false);
    expect(allCoopPlayersReady([])).toBe(false);
  });

  it('allows repeated character choices across players', () => {
    const players = [member('host', { character: 'jp' }), member('p2', { character: 'jp' })];
    expect(allCoopPlayersReady(players)).toBe(true);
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
});
