import { describe, expect, it, vi } from 'vitest';
vi.mock('./music', () => ({
  playJumpSfx: vi.fn(), playSpringSfx: vi.fn(), playBlockHitSfx: vi.fn(), playStompSfx: vi.fn(),
  playCoinSfx: vi.fn(), playAlienKillSfx: vi.fn(), playDeathSfx: vi.fn(), playDamageSfx: vi.fn(),
  playTromboneSfx: vi.fn(), playShadowVanishSfx: vi.fn(), stop: vi.fn(),
}));
import { createInitialState } from './level';
import { updateGame } from './engine';
import { TILE_SIZE } from './constants';
import type { InputState } from './types';

const IDLE_INPUT: InputState = { left: false, right: false, jump: false, jumpPressed: false, run: false, shoot: false, shootPressed: false, coffeePressed: false };

describe('level completion contact', () => {
  it('does not finish when the player passes directly above the star', () => {
    const state = createInitialState();
    state.tiles = Array.from({ length: state.levelHeight }, (_, row) =>
      Array.from({ length: state.levelWidth }, (_, col) =>
        row === 5 && col === 5 ? { type: 'star' as const } : { type: 'empty' as const }));
    state.player.x = 5 * TILE_SIZE;
    state.player.y = 5 * TILE_SIZE - state.player.height - 2;
    state.player.vy = 0;
    state.player.isGrounded = false;

    updateGame(state, IDLE_INPUT);

    expect(state.levelComplete).toBe(false);
  });

  it('finishes when the player overlaps the star tile', () => {
    const state = createInitialState();
    state.tiles = Array.from({ length: state.levelHeight }, (_, row) =>
      Array.from({ length: state.levelWidth }, (_, col) =>
        row === 5 && col === 5 ? { type: 'star' as const } : { type: 'empty' as const }));
    state.player.x = 5 * TILE_SIZE;
    state.player.y = 5 * TILE_SIZE - state.player.height + 1;
    state.player.vy = 0;
    state.player.isGrounded = false;

    updateGame(state, IDLE_INPUT);

    expect(state.levelComplete).toBe(true);
  });
});
