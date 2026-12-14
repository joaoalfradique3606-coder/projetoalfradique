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
});
