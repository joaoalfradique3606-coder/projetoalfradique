import { describe, expect, it } from 'vitest';
import { createInitialState } from './level';
import { updateGame } from './engine';
import { TILE_SIZE } from './constants';
import type { GameState, InputState } from './types';

const idle: InputState = {
  left: false, right: false, jump: false, run: false,
  shoot: false, shootPressed: false, jumpPressed: false, coffeePressed: false,
};

// Puts a skull tile in the player's own column so the fight starts at once.
function startFight(state: GameState) {
  const c = Math.floor((state.player.x + state.player.width / 2) / TILE_SIZE);
  state.tiles[0][c] = { type: 'boss_trigger' } as any;
}

// Runs the fight for `frames` physics steps, keeping the player alive so the
// arena is not reset by an unrelated death.
function runFrames(state: GameState, frames: number) {
  for (let i = 0; i < frames; i++) {
    state.player.invincibleFrames = 10;
    state.player.isDead = false;
    updateGame(state, idle);
  }
  return state;
}

// Solid ground under the player, in pixels (lowest solid tile in the column).
function groundUnder(state: GameState): number {
  const col = Math.floor((state.player.x + state.player.width / 2) / TILE_SIZE);
  for (let r = state.levelHeight - 1; r >= 0; r--) {
    const t = state.tiles[r][col] as any;
    if (t && t.type !== 'empty') return (r + 1) * TILE_SIZE;
  }
  return state.levelHeight * TILE_SIZE;
}

describe('boss saucer flight', () => {
  it('flies high above the street in stage 1', () => {
    const state = runFrames(createInitialState(), 400);
    startFight(state);
    runFrames(state, 400);
    const b = state.boss!;
    expect(b.active).toBe(true);
    expect(b.stage).toBe(1);
    // Old stage 1 hovered only ~190px above the ground.
    expect(groundUnder(state) - b.y).toBeGreaterThan(240);
    // ...but still fully inside the visible screen (saucer is 88px tall).
    expect(b.y - 44).toBeGreaterThanOrEqual(state.cameraY);
  });

  it('zig-zags in stage 3 instead of falling with gravity', () => {
    const state = runFrames(createInitialState(), 400);
    startFight(state);
    runFrames(state, 400);
    const b = state.boss!;
    b.stage = 3;
    b.vy = 0;

    const ys: number[] = [];
    for (let i = 0; i < 900; i++) {
      state.player.invincibleFrames = 10;
      state.player.isDead = false;
      updateGame(state, idle);
      if (state.boss && state.boss.stage === 3) ys.push(state.boss.y);
    }

    // Direction must flip many times: that is the zig-zag.
    let flips = 0;
    for (let i = 2; i < ys.length; i++) {
      const a = ys[i - 1] - ys[i - 2];
      const c = ys[i] - ys[i - 1];
      if (a !== 0 && c !== 0 && Math.sign(a) !== Math.sign(c)) flips++;
    }
    expect(flips).toBeGreaterThan(4);

    // Constant climbing/descending speed — no gravity build-up.
    const speeds = ys.slice(1).map((y, i) => Math.abs(y - ys[i])).filter(s => s > 0);
    const max = Math.max(...speeds);
    const min = Math.min(...speeds);
    // Boundary clamps can shorten one step, but gravity must never accelerate the saucer.
    expect(max).toBeLessThanOrEqual(2.2 + 1e-9);
    expect(min).toBeGreaterThan(0);
  });
});
