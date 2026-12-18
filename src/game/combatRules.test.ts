import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./music', () => ({
  playJumpSfx: vi.fn(), playSpringSfx: vi.fn(), playBlockHitSfx: vi.fn(),
  playStompSfx: vi.fn(), playCoinSfx: vi.fn(), playAlienKillSfx: vi.fn(),
  playDeathSfx: vi.fn(), playDamageSfx: vi.fn(), playTromboneSfx: vi.fn(),
}));

import { damagePlayerHeart, defeatEnemy, getSpecialBarFill, isEnemyOnScreen, rewardEnemyDefeat, SPECIAL_COOLDOWN_FRAMES } from './combatRules';
import { TILE_SIZE } from './constants';
import { createInitialState } from './level';
import { handleBlockHit, updateCeramicPet, updateGame, updatePaperParrot } from './engine';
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

  it('mantém as vidas do administrador mesmo após muitos golpes', () => {
    const state = createInitialState();
    let lives = 3;
    for (let hitNumber = 0; hitNumber < 10; hitNumber++) {
      state.player.invincibleFrames = 0;
      const hit = damagePlayerHeart(state.player, lives, state.player.x + 100, true);
      lives = hit.lives;
      expect(hit.damaged).toBe(true);
      expect(state.player.isDead).toBe(false);
    }
    expect(lives).toBe(3);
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
    const cat = enemy('goomba', 2000, 200);
    state.player.y = 200;
    state.enemies = [cat];
    updateGame(state, input);
    expect(cat.x).toBe(2000);
    expect(cat.y).toBe(200);
    state.player.x = 1820;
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

  it('João cannot shoot before activating his special or after it ends', () => {
    const state = createInitialState();
    state.enemies = [];
    updateGame(state, { ...input, shootPressed: true });
    expect(state.fireballs).toHaveLength(0);
    state.player.power = 'coffee';
    state.coffeeActive = true;
    state.coffeeTimer = 1;
    updateGame(state, { ...input, shootPressed: true });
    expect(state.coffeeActive).toBe(false);
    expect(state.fireballs).toHaveLength(0);
  });

  it('Davi Santos emits immediately, stays still during the wave and can move when it ends', () => {
    const state = createInitialState();
    state.selectedCharacter = 'davisantos';
    state.daviBreath = 3;
    state.enemies = [];
    state.coins = [];
    const x = state.player.x;
    updateGame(state, { ...input, coffeePressed: true, right: true });
    expect(state.soundRings).toHaveLength(1);
    expect(state.soundRings[0].maxRadius).toBe(225);
    expect(state.daviBreath).toBe(0);
    expect(state.player.x).toBe(x);
    for (let frame = 1; frame < 108; frame++) updateGame(state, { ...input, right: true });
    expect(state.tromboneAnimFrame).toBe(0);
    expect(state.soundRings).toHaveLength(0);
    expect(state.coffeeActive).toBe(false);
    expect(state.player.x).toBe(x);
    updateGame(state, { ...input, right: true });
    expect(state.player.x).toBeGreaterThan(x);
  });

  it('Davi Santos does not get stuck playing without any breath', () => {
    const state = createInitialState();
    state.selectedCharacter = 'davisantos';
    updateGame(state, { ...input, coffeePressed: true });
    expect(state.tromboneAnimFrame).toBe(0);
    expect(state.soundRings).toHaveLength(0);
  });

  it('falling into a pit instantly removes all 3 hearts and kills the player', () => {
    const state = createInitialState();
    state.lives = 3;
    state.player.y = state.levelHeight * TILE_SIZE + 150;
    updateGame(state, input);
    expect(state.lives).toBe(0);
    expect(state.player.isDead).toBe(true);
    expect(state.needsReset).toBeFalsy();
  });

  it('special bar charges when empty, drains while active, and cannot recharge until empty', () => {
    expect(getSpecialBarFill(false, 0, 1800)).toBe(0);
    expect(getSpecialBarFill(false, 0, 900)).toBeCloseTo(0.5);
    expect(getSpecialBarFill(false, 0, 0)).toBe(1);
    expect(getSpecialBarFill(true, 900, 0)).toBeCloseTo(0.5);
    expect(getSpecialBarFill(true, 0, 0)).toBe(0);

    const state = createInitialState();
    state.coffeeActive = true;
    state.coffeeTimer = 600;
    state.coffeeCooldown = 0;
    state.coins = [{ x: state.player.x + state.player.width / 2, y: state.player.y + state.player.height / 2, collected: false }];
    updateGame(state, input);
    expect(state.coffeeActive).toBe(true);
    expect(state.coffeeTimer).toBe(599);
    expect(state.coffeeCooldown).toBe(0);

    state.coffeeTimer = 1;
    updateGame(state, input);
    expect(state.coffeeActive).toBe(false);
    expect(state.coffeeCooldown).toBe(SPECIAL_COOLDOWN_FRAMES - 1);
  });

  it('Larissa ceramic jar follows smoothly instead of snapping glued to her', () => {
    const state = createInitialState();
    state.selectedCharacter = 'larissa';
    state.player.x = 260;
    state.player.y = 320;
    state.ceramicPet = {
      x: 160, y: 352, vx: 0, vy: 0, facing: 1,
      timer: 1800, shootCooldown: 180, walkPhase: 0, isGrounded: true, shotsFired: 0,
    };
    updateCeramicPet(state);
    // Should move gradually toward Larissa, not teleport onto her back
    expect(state.ceramicPet.x).toBeGreaterThan(160);
    expect(state.ceramicPet.x).toBeLessThan(200);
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
