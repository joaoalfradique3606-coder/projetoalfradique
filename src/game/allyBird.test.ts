import { describe, expect, it } from 'vitest';
import { createAllyBird, followPoint, updateAllyBird, worldBirdTarget } from './allyBird';
import type { Player } from './types';

const player: Player = {
  x: 100, y: 80, vx: 0, vy: 0, width: 32, height: 44,
  facing: 1, isGrounded: true, isJumping: false, jumpHoldFrames: 0,
  power: 'small', invincibleFrames: 0, isDead: false, deathAnimFrame: 0,
};

describe('companheiro pássaro aliado', () => {
  it('começa atrás do jogador e acompanha a direção sem alterar o estado do personagem', () => {
    const bird = createAllyBird(player);
    expect(bird.x).toBe(82);
    expect(bird.y).toBeCloseTo(92.24);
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
});
