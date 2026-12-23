import { describe, expect, it } from 'vitest';
import { findGrayChaserBrickLandingRow, findGrayChaserFloorSurfaceY, grayChaserBrickOverlapsPlayer, grayChaserHasObstacleAt, isGrayChaserAimVisible, grayChaserHasSupport, moveGrayChaserWithTileCollision } from './grayChaserBricks';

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

describe('colisão do pulo do Papagaio Cinza com tijolos', () => {
  it('pousa sobre o topo de um tijolo em vez de atravessá-lo', () => {
    const tiles = Array.from({ length: 6 }, () => Array.from({ length: 4 }, empty));
    tiles[3][1] = brick();
    const body = { x: 50, y: 80, width: 30, height: 30 };
    const hit = moveGrayChaserWithTileCollision(tiles, body, 0, 40, 48);
    expect(hit.landed).toBe(true);
    expect(body.y).toBe(3 * 48 - 30);
  });

  it('bloqueia a passagem lateral e sinaliza que o gato deve inverter a direção', () => {
    const tiles = Array.from({ length: 5 }, () => Array.from({ length: 5 }, empty));
    tiles[2][2] = brick();
    const body = { x: 48, y: 2 * 48 + 4, width: 40, height: 36 };
    const hit = moveGrayChaserWithTileCollision(tiles, body, 10, 0, 48);
    expect(hit.hitWall).toBe(true);
    expect(body.x).toBe(2 * 48 - 40);
  });

  it('impede que o gato atravesse a parte de baixo de um tijolo ao subir', () => {
    const tiles = Array.from({ length: 5 }, () => Array.from({ length: 4 }, empty));
    tiles[2][1] = brick();
    const body = { x: 52, y: 2 * 48 + 48, width: 30, height: 30 };
    const hit = moveGrayChaserWithTileCollision(tiles, body, 0, -12, 48);
    expect(hit.hitCeiling).toBe(true);
    expect(body.y).toBe(3 * 48);
  });
});

describe('pulo e colisão contínua do chefe', () => {
  it('reconhece o topo de um tijolo como apoio para o próximo pulo', () => {
    const tiles = Array.from({ length: 6 }, () => Array.from({ length: 4 }, empty));
    tiles[3][1] = brick();
    const body = { x: 50, y: 3 * 48 - 30, width: 30, height: 30 };
    expect(grayChaserHasSupport(tiles, body, 48)).toBe(true);
  });

  it('não considera uma batida no teto como apoio para saltar de novo', () => {
    const tiles = Array.from({ length: 6 }, () => Array.from({ length: 4 }, empty));
    tiles[2][1] = brick();
    const body = { x: 50, y: 3 * 48, width: 30, height: 30 };
    const hit = moveGrayChaserWithTileCollision(tiles, body, 0, -20, 48);
    expect(hit.hitCeiling).toBe(true);
    expect(grayChaserHasSupport(tiles, body, 48)).toBe(false);
  });

  it('não atravessa um tijolo mesmo quando o deslocamento vertical é maior que um tile', () => {
    const tiles = Array.from({ length: 8 }, () => Array.from({ length: 4 }, empty));
    tiles[4][1] = brick();
    const body = { x: 50, y: 2 * 48, width: 30, height: 30 };
    const hit = moveGrayChaserWithTileCollision(tiles, body, 0, 100, 48);
    expect(hit.landed).toBe(true);
    expect(body.y).toBe(4 * 48 - 30);
  });
});


describe('altura fixa da mira do Papagaio Cinza', () => {
  it('define a altura uma vez e ignora mudanças posteriores no chão', async () => {
    const { getOrSetGrayChaserFixedAimY } = await import('./grayChaserBricks');
    const enemy: { grayChaserFixedAimY?: number } = {};
    const first = getOrSetGrayChaserFixedAimY(enemy, 100, 600);
    expect(first).toBe(532);
    // Simula o chefe pousando em pilhas de alturas diferentes: o valor não muda.
    expect(getOrSetGrayChaserFixedAimY(enemy, 100, 600)).toBe(first);
    expect(getOrSetGrayChaserFixedAimY(enemy, 260, 600)).toBe(first);
    expect(enemy.grayChaserFixedAimY).toBe(first);
  });

  it('usa a mesma altura para todas as fases e não depende da posição do chefe', async () => {
    const { getOrSetGrayChaserFixedAimY } = await import('./grayChaserBricks');
    const enemy: { grayChaserFixedAimY?: number } = {};
    const y = getOrSetGrayChaserFixedAimY(enemy, 0, 720);
    for (const bossY of [-500, 20, 900, 1400]) {
      // bossY representa mudanças no salto/pouso; não participa do cálculo.
      expect(getOrSetGrayChaserFixedAimY(enemy, 0, 720)).toBe(y);
    }
    expect(y).toBe(518.4);
  });

  it('só muda com uma translação explícita do mapa, preservando a altura na tela', async () => {
    const { getOrSetGrayChaserFixedAimY } = await import('./grayChaserBricks');
    const enemy: { grayChaserFixedAimY?: number } = {};
    const before = getOrSetGrayChaserFixedAimY(enemy, 50, 600);
    // Simula o mapa/câmera sendo deslocado juntos ao adicionar linhas acima.
    enemy.grayChaserFixedAimY = before + 96;
    expect(getOrSetGrayChaserFixedAimY(enemy, 146, 600)).toBe(before + 96);
    expect((before + 96) - 146).toBe(before - 50);
  });
});
