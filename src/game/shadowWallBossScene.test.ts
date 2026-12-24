import { afterEach, describe, expect, it } from 'vitest';
import { createInitialState, setActiveLevelMap } from './level';
import { updateGame } from './engine';
import { TILE_SIZE } from './constants';
import type { GameState, InputState } from './types';

const idle: InputState = {
  left: false,
  right: false,
  jump: false,
  run: false,
  shoot: false,
  shootPressed: false,
  jumpPressed: false,
  coffeePressed: false,
};

afterEach(() => setActiveLevelMap(null));

function stateAtShadowWallTrigger(): GameState {
  setActiveLevelMap([
    '........',
    'Sh.....*',
    'GGGGGGGG',
  ]);
  const state = createInitialState();
  // Put the player's center in the h column, as if they had crossed it.
  state.player.x = TILE_SIZE;
  return state;
}

describe('shadow wall boss scene', () => {
  it('consumes the invisible h trigger and locks the player in place', () => {
    const state = stateAtShadowWallTrigger();
    updateGame(state, idle);

    expect(state.shadowWallBossScene?.active).toBe(true);
    expect(state.shadowWallBossScene?.phase).toBe('rising');
    expect(state.tiles[1][1].type).toBe('empty');

    const lockedX = state.player.x;
    const lockedY = state.player.y;
    const lockedCameraX = state.cameraX;
    updateGame(state, { ...idle, right: true, jump: true, jumpPressed: true });
    expect(state.player.x).toBe(lockedX);
    expect(state.player.y).toBe(lockedY);
    expect(state.cameraX).toBe(lockedCameraX);
    expect(state.player.vx).toBe(0);
    expect(state.player.vy).toBe(0);
  });

  it('takes exactly three bird hits, shows the flash, then leaves the gray chick form', () => {
    const state = stateAtShadowWallTrigger();
    updateGame(state, idle);
    const scene = state.shadowWallBossScene!;

    for (let frame = 0; frame < 1200 && scene.phase !== 'flash'; frame++) {
      updateGame(state, idle);
    }
    expect(scene.phase).toBe('flash');
    expect(scene.hits).toBe(3);
    expect(scene.flashFrames).toBe(18);

    for (let frame = 0; frame < 18; frame++) updateGame(state, idle);
    expect(scene.phase).toBe('small_form');
    expect(scene.active).toBe(true);

    for (let frame = 0; frame < 36; frame++) updateGame(state, idle);
    expect(scene.active).toBe(false);
    expect(scene.phase).toBe('small_form');
  });
});
