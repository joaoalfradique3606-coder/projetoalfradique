import { describe, expect, it } from 'vitest';
import { townspersonDirectionIndex } from './cityTownsfolk';

describe('direções dos NPCs da cidade', () => {
  it('usa frente, costas, esquerda e direita na ordem das folhas enviadas', () => {
    expect(townspersonDirectionIndex('down')).toBe(0);
    expect(townspersonDirectionIndex('up')).toBe(1);
    expect(townspersonDirectionIndex('left')).toBe(2);
    expect(townspersonDirectionIndex('right')).toBe(3);
  });
});
