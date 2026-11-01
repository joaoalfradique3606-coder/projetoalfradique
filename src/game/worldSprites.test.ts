import { describe, expect, it } from 'vitest';
import { WORLD_CHARACTERS, WORLD_SPRITE_URLS, worldSpriteFrame } from './worldSprites';
import { createRoamer, stepRoamer, walkableAt } from './worldMap';

describe('city characters', () => {
  it('supports all 18 supplied characters in each direction', () => {
    expect(WORLD_CHARACTERS).toEqual(['jp', 'henry', 'andrey', 'larissa', 'isabella', 'emily', 'jean', 'bernardo', 'wallace', 'joaopaulo', 'davi', 'davisantos', 'sther', 'pedro', 'calendario', 'violonista', 'joaomiguel', 'mariane']);
    for (const id of WORLD_CHARACTERS) {
      expect(WORLD_SPRITE_URLS[id]).toBeTruthy();
      for (const dir of ['up', 'down', 'left', 'right'] as const) expect(worldSpriteFrame(id, dir, true, 0.3)?.sh).toBeGreaterThan(0);
    }
  });
  it('liberated characters actually move and remain on walkable ground', () => {
    for (const id of WORLD_CHARACTERS) {
      const npc = createRoamer(id);
      const start = { ...npc.spot };
      for (let i = 0; i < 600; i++) {
        stepRoamer(npc, 1 / 60, false);
        expect(walkableAt(npc.spot.x, npc.spot.y)).toBe(true);
      }
      expect(Math.hypot(npc.spot.x - start.x, npc.spot.y - start.y)).toBeGreaterThan(1);
    }
  });
});