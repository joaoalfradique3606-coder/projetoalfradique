import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('./music', () => ({
  playJumpSfx: vi.fn(), playSpringSfx: vi.fn(), playBlockHitSfx: vi.fn(), playStompSfx: vi.fn(),
  playCoinSfx: vi.fn(), playAlienKillSfx: vi.fn(), playDeathSfx: vi.fn(), playDamageSfx: vi.fn(),
  playTromboneSfx: vi.fn(), playShadowVanishSfx: vi.fn(), playShadowSceneMusic: vi.fn(),
  playEggCrackSfx: vi.fn(), playBirdChirpSfx: vi.fn(), stop: vi.fn(),
}));

import { buildLevel, createInitialState, setActiveLevelMap } from './level';
import { TILE_SIZE } from './constants';
import { updateGame } from './engine';
import { getShadowManEncounterKey, hasSeenShadowMan, hidePreviouslySeenShadowMan, rememberShadowManSeen } from './shadowManMemory';
import type { Enemy, InputState } from './types';

const IDLE_INPUT: InputState = {
  left: false, right: false, jump: false, jumpPressed: false,
  run: false, shoot: false, shootPressed: false, coffeePressed: false,
};

afterEach(() => {
  setActiveLevelMap(null);
  localStorage.clear();
});

describe('shadow man level placement', () => {
  it('keeps a narrow one-cell hitbox with its feet at the floor line', () => {
    setActiveLevelMap(['...', '.N.', 'GGG']);

    const shadowMan = buildLevel().enemies.find(enemy => enemy.type === 'shadow_man');

    expect(shadowMan).toBeDefined();
    expect(shadowMan?.width).toBeCloseTo(TILE_SIZE * 0.8);
    expect(shadowMan?.height).toBe(TILE_SIZE);
    expect(shadowMan && shadowMan.y + shadowMan.height).toBe(TILE_SIZE * 2);
  });

  it('creates the observer variant from the O map symbol', () => {
    setActiveLevelMap(['...', '.O.', 'GGG']);

    const observer = buildLevel().enemies.find(enemy => enemy.type === 'shadow_man_v2');

    expect(observer).toBeDefined();
    expect(observer?.width).toBeCloseTo(TILE_SIZE * 0.8);
    expect(observer && observer.y + observer.height).toBe(TILE_SIZE * 2);
  });

  it('creates the falling ambush variant with a trigger ten blocks behind', () => {
    setActiveLevelMap(['.............', '..........J..', 'GGGGGGGGGGGGG']);

    const falling = buildLevel().enemies.find(enemy => enemy.type === 'shadow_man_v3');

    expect(falling).toBeDefined();
    expect(falling?.shadowTriggerX).toBe(0);
    expect(falling?.shadowTargetY).toBe(TILE_SIZE);
  });

  it('records the encounter once the non-admin player can see the shadow man', () => {
    const state = createInitialState();
    const key = getShadowManEncounterKey('player-1', 'stage-1');
    const shadowMan: Enemy = { type: 'shadow_man', x: 200, y: 380, width: 32, height: 48, vx: 0, vy: 0, isDead: false, deathTimer: 0 };
    state.cameraX = 0;
    state.cameraY = 0;
    state.player.x = 200;
    state.enemies = [shadowMan];
    state.shadowManEncounterKey = key;
    state.isAdmin = false;

    updateGame(state, IDLE_INPUT);

    expect(hasSeenShadowMan(key)).toBe(true);
  });

  it('does not record the encounter for an admin', () => {
    const state = createInitialState();
    const key = getShadowManEncounterKey('admin-1', 'stage-1');
    const shadowMan: Enemy = { type: 'shadow_man', x: 200, y: 380, width: 32, height: 48, vx: 0, vy: 0, isDead: false, deathTimer: 0 };
    state.cameraX = 0;
    state.cameraY = 0;
    state.player.x = 200;
    state.enemies = [shadowMan];
    state.shadowManEncounterKey = key;
    state.isAdmin = true;

    updateGame(state, IDLE_INPUT);

    expect(hasSeenShadowMan(key)).toBe(false);
  });

  it('hides all shadow variants when a non-admin rebuilds the same phase, but leaves them for an admin', () => {
    const key = getShadowManEncounterKey('player-1', 'stage-1');
    rememberShadowManSeen(key);
    const rebuilt = { enemies: [
      { type: 'shadow_man' as const },
      { type: 'shadow_man_v2' as const },
      { type: 'shadow_man_v3' as const },
      { type: 'goomba' as const },
    ] };

    hidePreviouslySeenShadowMan(rebuilt, key, false);
    expect(rebuilt.enemies.map(enemy => enemy.type)).toEqual(['goomba']);

    const adminRetry = { enemies: [
      { type: 'shadow_man' as const },
      { type: 'shadow_man_v2' as const },
      { type: 'shadow_man_v3' as const },
    ] };
    hidePreviouslySeenShadowMan(adminRetry, key, true);
    expect(adminRetry.enemies).toHaveLength(3);
  });

  it('does not share encounter memory between different players or phases', () => {
    const key = getShadowManEncounterKey('player-1', 'stage-1');
    rememberShadowManSeen(key);
    expect(hasSeenShadowMan(getShadowManEncounterKey('player-2', 'stage-1'))).toBe(false);
    expect(hasSeenShadowMan(getShadowManEncounterKey('player-1', 'stage-2'))).toBe(false);
  });
});
