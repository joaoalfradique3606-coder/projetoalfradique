import { afterEach, describe, expect, it } from 'vitest';
import { buildLevel, setActiveLevelMap } from './level';
import { TILE_SIZE } from './constants';

afterEach(() => setActiveLevelMap(null));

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
});
