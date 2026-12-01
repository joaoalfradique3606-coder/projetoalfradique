import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./music', () => ({
  playJumpSfx: vi.fn(), playSpringSfx: vi.fn(), playBlockHitSfx: vi.fn(),
  playStompSfx: vi.fn(), playCoinSfx: vi.fn(), playAlienKillSfx: vi.fn(),
  playDeathSfx: vi.fn(), playDamageSfx: vi.fn(), playTromboneSfx: vi.fn(),
}));

import { damagePlayerHeart, defeatEnemy, isEnemyOnScreen, rewardEnemyDefeat } from './combatRules';
import { createInitialState } from './level';
import { handleBlockHit, updateGame, updatePaperParrot } from './engine';
import type { Enemy, EnemyType, InputState } from './types';

const input: InputState = {
  left: false, right: false, jump: false, run: false, shoot: false,
  shootPressed: false, jumpPressed: false, coffeePressed: false,
};

function enemy(type: EnemyType, x = 200, y = 200): Enemy {
  return { type, x, y, vx: -1.5, vy: 0, width: 42, height: 42, isDead: false, deathTimer: 0 };
}

beforeEach(() => { vi.clearAllMocks(); });

describe('heart damage', () => {
  it('takes three hits to die and keeps the special active', () => {
    const state = createInitialState();
    state.player.power = 'acting';
    state.coffeeActive = true;
    let lives = 3;
    for (const expected of [2, 1]) {
      const hit = damagePlayerHeart(state.player, lives, state.player.x + 100);
      lives = hit.lives;
      expect(lives).toBe(expected);
      expect(hit.damaged).toBe(true);
      expect(state.player.isDead).toBe(false);
      expect(state.player.power).toBe('acting');
      expect(state.coffeeActive).toBe(true);
      state.player.invincibleFrames = 0;
    }
    const last = damagePlayerHeart(state.player, lives, state.player.x + 100);
    expect(last.lives).toBe(0);
    expect(state.player.isDead).toBe(true);
  });

  it('does not take repeated damage during post-hit invincibility', () => {
    const state = createInitialState();
    damagePlayerHeart(state.player, 3);
    const blocked = damagePlayerHeart(state.player, 2);
    expect(blocked).toEqual({ lives: 2, damaged: false });
  });
});

describe('enemy rules and rewards', () => {
  it('red cat dies, while robot cat and car are indestructible', () => {
    expect(defeatEnemy(enemy('red_cat'))).toBe(true);
    expect(defeatEnemy(enemy('robot_cat'))).toBe(false);
    expect(defeatEnemy(enemy('car'))).toBe(false);
  });

  it('pays exactly one coin for a defeated enemy', () => {
    const state = { tempCoins: 0, score: 0 };
    const cat = enemy('red_cat');
    defeatEnemy(cat);
    expect(rewardEnemyDefeat(state, cat)).toBe(true);
    expect(rewardEnemyDefeat(state, cat)).toBe(false);
    expect(state.tempCoins).toBe(1);
  });

  it('does not reward indestructible enemies', () => {
    const state = { tempCoins: 0, score: 0 };
    const robot = enemy('robot_cat');
    expect(defeatEnemy(robot)).toBe(false);
    expect(rewardEnemyDefeat(state, robot)).toBe(false);
    expect(state.tempCoins).toBe(0);
  });

  it('uses the actual screen rectangle for enemy activation', () => {
    expect(isEnemyOnScreen(enemy('goomba', 700, 100), 0, 0, 960, 540)).toBe(true);
    expect(isEnemyOnScreen(enemy('goomba', 1100, 100), 0, 0, 960, 540)).toBe(false);
    expect(isEnemyOnScreen(enemy('goomba', 300, -100), 0, 0, 960, 540)).toBe(false);
  });

  it('off-screen enemies neither walk nor fall', () => {
    const state = createInitialState();
    const cat = enemy('goomba', 2000, 0);
    state.enemies = [cat];
    updateGame(state, input);
    expect(cat.x).toBe(2000);
    expect(cat.y).toBe(0);
    state.cameraX = 1500;
    updateGame(state, input);
    expect(cat.x).toBeLessThan(2000);
  });
});

describe('game integration', () => {
  it('side contact removes one heart, flashes red and never removes coins', () => {
    const state = createInitialState();
    state.player.power = 'coffee'; state.coffeeActive = true; state.coffeeTimer = 1800; state.tempCoins = 7;
    state.enemies = [enemy('goomba', state.player.x + state.player.width - 8, state.player.y)];
    state.enemies[0].vx = 0;
    updateGame(state, input);
    expect(state.lives).toBe(2);
    expect(state.player.isDead).toBe(false);
    expect(state.player.power).toBe('coffee');
    expect(state.damageFlashFrames).toBe(60);
    expect(state.tempCoins).toBe(7);
  });

  it('Hennry acting disguise prevents damage from enemies and lasers', () => {
    const state = createInitialState();
    state.selectedCharacter = 'henry';
    state.player.power = 'acting';
    state.coffeeActive = true;
    state.coffeeTimer = 1800;
    state.enemies = [enemy('goomba', state.player.x + state.player.width - 8, state.player.y)];
    state.enemies[0].vx = 0;
    state.lasers = [{ x: state.player.x + 10, y: state.player.y + 10, vx: -4, vy: 0, active: true, life: 60 }];
    updateGame(state, input);
    expect(state.lives).toBe(3);
    expect(state.damageFlashFrames).toBe(0);
    expect(state.player.isDead).toBe(false);
  });

  it('João activates the yellow aura and shoots with the same S press', () => {
    const state = createInitialState();
    state.coffeeCooldown = 0;
    updateGame(state, { ...input, shootPressed: true, coffeePressed: true });
    expect(state.coffeeActive).toBe(true);
    expect(state.coffeeTransforming).toBe(false);
    expect(state.player.power).toBe('coffee');
    expect(state.fireballs).toHaveLength(1);
  });
});

describe('coin sources', () => {
  it('collecting a floating coin increments the visible counter', () => {
    const state = createInitialState();
    state.coins = [{ x: state.player.x + state.player.width / 2, y: state.player.y + state.player.height / 2, collected: false }];
    updateGame(state, input);
    expect(state.tempCoins).toBe(1);
    expect(state.coins[0].collected).toBe(true);
  });

  it('hitting a coin question block increments the visible counter once', () => {
    const state = createInitialState();
    state.tiles[5][5] = { type: 'question', content: 'coin' };
    handleBlockHit(state, 5, 5);
    expect(state.tempCoins).toBe(1);
    expect(state.tiles[5][5].type).toBe('question_used');
  });
});

describe('Andrey parrot', () => {
  it('flies fast toward its single target', () => {
    const state = createInitialState();
    state.enemies = [enemy('goomba', 400, 250)];
    state.paperParrot = { x: 100, y: 250, vx: 0, vy: 0, targetEnemyIndex: null, active: true, hoverPhase: 0, facing: 1, returning: false, restFrames: 0 };
    updatePaperParrot(state);
    expect(Math.hypot(state.paperParrot.vx, state.paperParrot.vy)).toBeCloseTo(6.5);
  });

  it('returns home and waits 120 frames before choosing another target', () => {
    const state = createInitialState();
    state.player.x = 100; state.player.y = 300;
    const first = enemy('goomba', 220, 250);
    state.enemies = [first];
    state.paperParrot = { x: first.x + 10, y: first.y + 10, vx: 0, vy: 0, targetEnemyIndex: null, active: true, hoverPhase: 0, facing: 1, returning: false, restFrames: 0 };
    updatePaperParrot(state);
    expect(first.isDead).toBe(true);
    expect(state.paperParrot.returning).toBe(true);
    for (let i = 0; i < 300 && state.paperParrot.restFrames !== 120; i++) updatePaperParrot(state);
    expect(state.paperParrot.restFrames).toBe(120);
    state.enemies.push(enemy('goomba', 300, 280));
    for (let i = 0; i < 120; i++) updatePaperParrot(state);
    expect(state.paperParrot.targetEnemyIndex).toBeNull();
    expect(state.paperParrot.restFrames).toBe(0);
    updatePaperParrot(state);
    expect(state.paperParrot.targetEnemyIndex).not.toBeNull();
  });
});
