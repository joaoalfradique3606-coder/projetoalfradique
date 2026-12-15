import { describe, expect, it, vi } from 'vitest';
import { createInitialState } from './level';
import { startBoss, updateGame } from './engine';
import type { GameState, InputState } from './types';

vi.mock('./music', () => ({
  playJumpSfx: vi.fn(), playSpringSfx: vi.fn(), playBlockHitSfx: vi.fn(), playStompSfx: vi.fn(),
  playCoinSfx: vi.fn(), playAlienKillSfx: vi.fn(), playDeathSfx: vi.fn(), playDamageSfx: vi.fn(),
  playTromboneSfx: vi.fn(), playShadowVanishSfx: vi.fn(), playShadowSceneMusic: vi.fn(), stop: vi.fn(),
}));

const idle: InputState = {
  left: false, right: false, jump: false, run: false,
  shoot: false, shootPressed: false, jumpPressed: false, coffeePressed: false,
};

function startPinkBoss() {
  const state = createInitialState();
  startBoss(state, 'pink_bird');
  const boss = state.boss!;
  boss.introTimer = 0;
  boss.phase = 'idle';
  boss.pinkMode = 'flying';
  boss.attackTimer = 1;
  state.player.x = boss.arenaLeftPx + 24;
  state.player.invincibleFrames = 10000;
  return { state, boss };
}

function stompBoss(state: GameState) {
  const boss = state.boss!;
  const player = state.player;
  player.x = boss.arenaLeftPx + 20;
  player.invincibleFrames = 10000;
  boss.pinkMode = 'stunned';
  boss.pinkModeTimer = 0;
  boss.hitInvincible = 0;
  boss.vulnerableFrames = 80;
  updateGame(state, idle); // settle the stunned boss onto the arena floor

  player.invincibleFrames = 0;
  player.x = boss.x - player.width / 2;
  player.y = boss.y - 62 - player.height + 5;
  player.vy = 4;
  player.isGrounded = false;
  updateGame(state, idle);
}

describe('chefe rosa', () => {
  it('solta quatro ovos antes de mergulhar e só fica vulnerável ao aterrissar', () => {
    const { state, boss } = startPinkBoss();
    for (let i = 0; i < 240 && boss.pinkMode === 'flying'; i++) updateGame(state, idle);
    expect(boss.pinkEggsLaid).toBe(4);
    expect(boss.pinkMode).toBe('dive');

    for (let i = 0; i < 20 && boss.pinkMode !== 'stunned'; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('stunned');
    expect(boss.vulnerableFrames).toBeGreaterThan(0);
  });

  it('solta penas em todas as direções junto dos ovos depois de ficar gigante', () => {
    const { state, boss } = startPinkBoss();
    boss.stage = 2;
    boss.pinkEggsLaid = 0;
    boss.attackTimer = 1;
    updateGame(state, idle);
    expect(boss.eggs).toHaveLength(1);
    expect(boss.feathers).toHaveLength(8);
    expect(boss.feathers!.some(f => f.vx < 0)).toBe(true);
    expect(boss.feathers!.some(f => f.vx > 0)).toBe(true);
    expect(boss.feathers!.some(f => f.vy < 0)).toBe(true);
    expect(boss.feathers!.some(f => f.vy > 0)).toBe(true);
  });

  it('após três danos ativa a fase gigante e após mais três inicia o tremor central', () => {
    const { state, boss } = startPinkBoss();
    for (let i = 0; i < 3; i++) {
      stompBoss(state);
      expect(boss.hp).toBe(8 - i);
    }
    expect(boss.stage).toBe(2);
    expect(boss.pinkMode).toBe('flying');

    const firstDirection = boss.pinkSlamDirection;
    stompBoss(state);
    expect(boss.pinkSlamDirection).toBe(firstDirection === 1 ? -1 : 1);
    for (let i = 0; i < 2; i++) stompBoss(state);
    expect(boss.hp).toBe(3);
    expect(boss.stage).toBe(3);
    expect(boss.pinkMode).toBe('central_windup');

    state.player.x = boss.arenaLeftPx + 20;
    state.player.vx = 0;
    state.player.invincibleFrames = 10000;
    for (let i = 0; i < 55 && boss.pinkMode !== 'central_tremor'; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('central_tremor');
    expect(state.cameraShakeFrames).toBeGreaterThan(0);

    state.player.x = boss.arenaLeftPx + 20;
    state.player.y = boss.y + 8 - state.player.height;
    state.player.isGrounded = true;
    state.player.vy = 0;
    boss.pinkTremorJumpTimer = 0;
    updateGame(state, idle);
    expect(state.player.vy).toBeLessThan(0);
  });
});
