import { describe, expect, it } from 'vitest';
import { createAllyBird, followPoint, updateAllyBird, worldBirdOrbitTarget, worldBirdTarget } from './allyBird';
import type { Player } from './types';

const player: Player = {
  x: 100, y: 80, vx: 0, vy: 0, width: 32, height: 44,
  facing: 1, isGrounded: true, isJumping: false, jumpHoldFrames: 0,
  power: 'small', invincibleFrames: 0, isDead: false, deathAnimFrame: 0,
};

describe('companheiro pássaro aliado', () => {
  it('começa atrás do jogador e acompanha a direção sem alterar o estado do personagem', () => {
    const bird = createAllyBird(player);
    expect(bird.x).toBe(30);
    expect(bird.y).toBe(72);
    const moved = updateAllyBird(bird, { ...player, x: 130, facing: -1 });
    expect(moved.x).toBeGreaterThan(bird.x);
    expect(moved.facing).toBe(-1);
    expect(moved.hoverPhase).toBeGreaterThan(bird.hoverPhase);
    expect(player.x).toBe(100);
    expect(player.vx).toBe(0);
  });

  it('segue o jogador com suavidade e recupera a distância se ficar muito para trás', () => {
    const current = { x: 0, y: 0 };
    const next = followPoint(current, { x: 100, y: 0 }, 1 / 60);
    expect(next.x).toBeGreaterThan(0);
    expect(next.x).toBeLessThan(100);
    expect(followPoint(current, { x: 300, y: 0 }, 1 / 60)).toEqual({ x: 300, y: 0 });
  });

  it('mantém o pássaro atrás do jogador nas quatro direções do mundo aberto', () => {
    expect(worldBirdTarget(100, 100, 'down')).toEqual({ x: 100, y: 74 });
    expect(worldBirdTarget(100, 100, 'up')).toEqual({ x: 100, y: 126 });
    expect(worldBirdTarget(100, 100, 'left')).toEqual({ x: 126, y: 100 });
    expect(worldBirdTarget(100, 100, 'right')).toEqual({ x: 74, y: 100 });
  });

  it('faz o pássaro explorar o céu ao redor do protagonista no mundo aberto', () => {
    const first = worldBirdOrbitTarget(100, 100, 'right', 0);
    const later = worldBirdOrbitTarget(100, 100, 'right', Math.PI / 2);
    expect(first).toEqual({ x: 126, y: 92 });
    expect(later.x).not.toBeCloseTo(first.x);
    expect(later.y).toBeGreaterThan(first.y);
  });

  it('move a posição de voo entre os arredores do protagonista durante a fase', () => {
    const bird = createAllyBird(player);
    const later = updateAllyBird(bird, player, 0.5);
    expect(later.hoverPhase).toBeGreaterThan(bird.hoverPhase);
    expect(Math.hypot(later.x - bird.x, later.y - bird.y)).toBeGreaterThan(0);
    expect(Math.abs(later.x - (player.x + player.width / 2))).toBeLessThan(120);
  });

  it('vagueia pelo céu, alternando entre ficar perto e se afastar do jogador', () => {
    let bird = createAllyBird(player);
    let nearestDistance = Infinity;
    let farthestDistance = 0;
    for (let frame = 0; frame < 600; frame++) {
      bird = updateAllyBird(bird, player);
      const distance = Math.hypot(
        bird.x - (player.x + player.width / 2),
        bird.y - (player.y + player.height / 2),
      );
      nearestDistance = Math.min(nearestDistance, distance);
      farthestDistance = Math.max(farthestDistance, distance);
    }
    expect(nearestDistance).toBeLessThan(70);
    expect(farthestDistance).toBeGreaterThan(160);
  });
});
