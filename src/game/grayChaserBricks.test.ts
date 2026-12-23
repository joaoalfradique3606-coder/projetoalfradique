import { describe, expect, it } from 'vitest';
import { findGrayChaserBrickLandingRow, grayChaserBrickOverlapsPlayer, grayChaserHasObstacleAt } from './grayChaserBricks';

const empty = () => ({ type: 'empty' });
const ground = () => ({ type: 'ground' });
const brick = () => ({ type: 'brick' });

describe('chuva de tijolos do Papagaio Cinza', () => {
  it('marca uma célula acima da superfície real de um chão com várias camadas', () => {
    const tiles = Array.from({ length: 10 }, () => Array.from({ length: 3 }, empty));
    tiles[7][1] = ground();
    tiles[8][1] = ground();
    tiles[9][1] = ground();
    expect(findGrayChaserBrickLandingRow(tiles, 1, 9)).toBe(6);
  });

  it('empilha o próximo tijolo acima de tijolos já pousados', () => {
    const tiles = Array.from({ length: 10 }, () => Array.from({ length: 2 }, empty));
    tiles[7][0] = ground();
    tiles[8][0] = ground();
    tiles[9][0] = ground();
    tiles[6][0] = brick();
    tiles[5][0] = brick();
    expect(findGrayChaserBrickLandingRow(tiles, 0, 9)).toBe(4);
  });

  it('ignora plataformas flutuantes e encontra o apoio mais baixo da arena', () => {
    const tiles = Array.from({ length: 12 }, () => [empty()]);
    tiles[2][0] = brick();
    tiles[8][0] = ground();
    tiles[9][0] = ground();
    tiles[10][0] = ground();
    expect(findGrayChaserBrickLandingRow(tiles, 0, 10)).toBe(7);
  });

  it('não inventa um chão quando a coluna não tem bloco sólido', () => {
    const tiles = Array.from({ length: 8 }, () => [empty()]);
    expect(findGrayChaserBrickLandingRow(tiles, 0, 7)).toBeNull();
  });

  it('detecta colisão do tijolo com o jogador para cancelar o pouso', () => {
    expect(grayChaserBrickOverlapsPlayer(48, 96, 48, {
      x: 50, y: 100, width: 30, height: 40,
    })).toBe(true);
    expect(grayChaserBrickOverlapsPlayer(96, 96, 48, {
      x: 50, y: 100, width: 30, height: 40,
    })).toBe(false);
  });

  it('detecta o bloco no caminho do pulo lateral do chefe', () => {
    const tiles = Array.from({ length: 5 }, () => Array.from({ length: 5 }, empty));
    tiles[2][2] = brick();
    expect(grayChaserHasObstacleAt(tiles, 96, 96, 40, 40, 48)).toBe(true);
    expect(grayChaserHasObstacleAt(tiles, 0, 96, 40, 40, 48)).toBe(false);
  });
});
