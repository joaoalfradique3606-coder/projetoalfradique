import { describe, expect, it } from 'vitest';
import { WORLD_CHARACTERS, WORLD_SPRITE_URLS, worldSpriteFrame } from './worldSprites';
import { createRoamer, stepRoamer, walkableAt } from './worldMap';
import joaoSheet from '@/assets/world/characters/joao-v2.png.asset.json';
import isabelaSheet from '@/assets/world/characters/jp.png.asset.json';
import emilySheet from '@/assets/world/characters/isabella.png.asset.json';
import jeanSheet from '@/assets/world/characters/emily.png.asset.json';
import bernardoSheet from '@/assets/world/characters/jean.png.asset.json';
import henrySheet from '@/assets/world/characters/henry-correct.png.asset.json';

describe('city characters', () => {
  it.each([
    ['jp', joaoSheet.url], ['henry', henrySheet.url], ['isabella', isabelaSheet.url],
    ['emily', emilySheet.url], ['jean', jeanSheet.url], ['bernardo', bernardoSheet.url],
  ] as const)('uses the visually verified sheet for %s', (id, url) => {
    expect(WORLD_SPRITE_URLS[id]).toBe(url);
  });
  it('keeps Isabela side directions with her reversed sheet layout', () => {
    expect(worldSpriteFrame('isabella', 'left', false, 0)?.sx).toBeGreaterThan(768);
    expect(worldSpriteFrame('isabella', 'right', false, 0)?.sx).toBeLessThan(768);
  });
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