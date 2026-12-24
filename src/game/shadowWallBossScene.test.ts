import { afterEach, describe, expect, it } from 'vitest';
import { createInitialState, setActiveLevelMap } from './level';
import { updateGame } from './engine';
import { ACCELERATION, CANVAS_WIDTH, CANVAS_HEIGHT, TILE_SIZE } from './constants';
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
  const width = 80;
  const triggerRow = Array.from({ length: width }, () => '.');
  triggerRow[0] = 'S';
  triggerRow[10] = 'h';
  triggerRow[width - 1] = '*';
  setActiveLevelMap([
    '.'.repeat(width),
    triggerRow.join(''),
    'G'.repeat(width),
  ]);
  const state = createInitialState();
  // Put the player's center in the h column, as if they had crossed it.
  state.player.x = TILE_SIZE * 10;
  state.player.y = TILE_SIZE * 2 - state.player.height;
  state.player.isGrounded = true;
  state.cameraX = state.player.x + state.player.width / 2 - CANVAS_WIDTH / 2;
  return state;
}

describe('shadow wall boss scene', () => {
  it('consumes the invisible h trigger, keeps the camera fixed, and lets the player walk', () => {
    const state = stateAtShadowWallTrigger();
    updateGame(state, idle);

    expect(state.shadowWallBossScene?.active).toBe(true);
    expect(state.shadowWallBossScene?.phase).toBe('rising');
    expect(state.tiles[1][10].type).toBe('empty');

    const lockedX = state.player.x;
    const lockedY = state.player.y;
    const lockedCameraX = state.cameraX;
    updateGame(state, { ...idle, right: true, jump: true, jumpPressed: true });
    expect(state.player.x).toBeGreaterThan(lockedX);
    expect(state.player.x - lockedX).toBeCloseTo(ACCELERATION);
    expect(state.player.y).toBe(lockedY);
    expect(state.cameraX).toBe(lockedCameraX);
    expect(state.player.vx).toBeCloseTo(ACCELERATION);
    expect(state.player.vy).toBe(0);
  });

  it('takes three hits at the midpoint, near the player, and near the far edge before showing the gray chick', () => {
    const state = stateAtShadowWallTrigger();
    updateGame(state, idle);
    const scene = state.shadowWallBossScene!;
    const wallWidth = CANVAS_HEIGHT * 0.78 * (1312 / 3149);
    const impactScreenPositions: number[] = [];
    let lastHit = 0;

    for (let frame = 0; frame < 2200 && scene.phase !== 'flash'; frame++) {
      updateGame(state, idle);
      if (scene.hits > lastHit) {
        lastHit = scene.hits;
        impactScreenPositions.push(scene.x - state.cameraX);
      }
    }
    expect(scene.phase).toBe('flash');
    expect(scene.hits).toBe(3);
    expect(scene.flashFrames).toBe(18);
    expect(impactScreenPositions).toHaveLength(3);
    expect(impactScreenPositions[0] + wallWidth).toBeGreaterThanOrEqual(CANVAS_WIDTH * 0.5);
    expect(impactScreenPositions[1] + wallWidth).toBeGreaterThanOrEqual(CANVAS_WIDTH * 0.62);
    expect(impactScreenPositions[2]).toBeGreaterThanOrEqual(CANVAS_WIDTH * 0.88);

    for (let frame = 0; frame < 18; frame++) updateGame(state, idle);
    expect(scene.phase).toBe('small_form');
    expect(scene.active).toBe(true);

    for (let frame = 0; frame < 36; frame++) updateGame(state, idle);
    expect(scene.active).toBe(false);
    expect(scene.phase).toBe('small_form');
  });
});
