import { describe, expect, it } from 'vitest';
import { findGrayChaserBrickLandingRow, findGrayChaserFloorSurfaceY, grayChaserBrickOverlapsPlayer, grayChaserHasObstacleAt, isGrayChaserAimVisible } from './grayChaserBricks';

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


describe('mira e pouso da segunda fase', () => {
  it('encontra o piso real e não a borda inferior da tela', () => {
    const tiles = Array.from({ length: 12 }, () => Array.from({ length: 4 }, empty));
    tiles[8][1] = ground();
    tiles[9][1] = ground();
    tiles[10][1] = ground();
    expect(findGrayChaserFloorSurfaceY(tiles, 1, 11, 48)).toBe(8 * 48);
  });

  it('procura uma coluna vizinha quando a coluna do chefe está vazia', () => {
    const tiles = Array.from({ length: 10 }, () => Array.from({ length: 3 }, empty));
    tiles[8][2] = ground();
    tiles[9][2] = ground();
    expect(findGrayChaserFloorSurfaceY(tiles, 0, 9, 48)).toBe(8 * 48);
  });

  it('não considera uma coluna sem chão como superfície válida', () => {
    const tiles = Array.from({ length: 8 }, () => [empty()]);
    expect(findGrayChaserFloorSurfaceY(tiles, 0, 7, 48)).toBeNull();
  });

  it('mantém a mira visível durante o strike e a caça aérea', () => {
    expect(isGrayChaserAimVisible('strike', 160, 300)).toBe(true);
    expect(isGrayChaserAimVisible('air_hunt', 160, 300)).toBe(true);
    expect(isGrayChaserAimVisible('tracking', 160, 300)).toBe(true);
    expect(isGrayChaserAimVisible('strike', undefined, 300)).toBe(false);
    expect(isGrayChaserAimVisible('chase', 160, 300)).toBe(false);
  });
});
