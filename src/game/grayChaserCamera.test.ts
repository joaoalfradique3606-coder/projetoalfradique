import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('./music', () => ({
  playJumpSfx: vi.fn(), playSpringSfx: vi.fn(), playBlockHitSfx: vi.fn(), playStompSfx: vi.fn(),
  playCoinSfx: vi.fn(), playAlienKillSfx: vi.fn(), playDeathSfx: vi.fn(), playDamageSfx: vi.fn(),
  playTromboneSfx: vi.fn(), playShadowVanishSfx: vi.fn(), playShadowSceneMusic: vi.fn(),
  playEggCrackSfx: vi.fn(), playBirdChirpSfx: vi.fn(), stop: vi.fn(),
}));

import { CANVAS_HEIGHT, CANVAS_WIDTH, TILE_SIZE } from './constants';
import { updateGame } from './engine';
import { createInitialState } from './level';
import type { Enemy, InputState } from './types';

const IDLE_INPUT: InputState = {
  left: false, right: false, jump: false, jumpPressed: false,
  run: false, shoot: false, shootPressed: false, coffeePressed: false,
};

afterEach(() => localStorage.clear());

describe('gray chaser arena camera', () => {
  it('mantém a câmera fixa, lança o jogador para fora da tela e deixa a mira no chão', () => {
    const state = createInitialState();
    state.cameraX = 0;
    state.cameraY = 0;
    state.player.x = 180;
    state.player.y = 350;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.isGrounded = false;
    state.player.isJumping = true;

    const boss: Enemy = {
      type: 'gray_chaser', x: 420, y: 220, vx: 0, vy: 0,
      width: 56, height: 56, isDead: false, deathTimer: 0, walkDir: 1,
      grayChaserPhase: 'tracking', grayChaserLaunchTimer: 24, grayChaserTimer: 300,
      grayChaserGroundY: 420,
    };
    state.enemies = [boss];

    updateGame(state, IDLE_INPUT);
    const lockedCameraY = state.cameraY;
    expect(boss.grayChaserCameraY).toBe(lockedCameraY);
    expect(state.player.y + state.player.height / 2 - lockedCameraY).toBeCloseTo(CANVAS_HEIGHT * 0.62, 0);

    for (let frame = 0; frame < 36; frame++) updateGame(state, IDLE_INPUT);

    expect(state.cameraY).toBe(lockedCameraY);
    expect(state.player.y + state.player.height).toBeLessThan(lockedCameraY);
    expect(boss.grayChaserAimX).toBeGreaterThan(state.cameraX);
    expect(boss.grayChaserAimX).toBeLessThan(state.cameraX + CANVAS_WIDTH);
    expect(boss.grayChaserAimY).toBeGreaterThanOrEqual(state.cameraY);
    expect(boss.grayChaserAimY).toBeLessThan(state.cameraY + CANVAS_HEIGHT);
    expect(boss.grayChaserAimY).toBe(414);

    const aimXBeforeControl = boss.grayChaserAimX!;
    for (let frame = 0; frame < 8; frame++) updateGame(state, { ...IDLE_INPUT, right: true });
    expect(boss.grayChaserAimX).toBeGreaterThan(aimXBeforeControl);
    expect(boss.grayChaserAimX).toBeLessThan(state.cameraX + CANVAS_WIDTH);

    for (let frame = 0; frame < 400 && boss.grayChaserPhase === 'tracking'; frame++) {
      updateGame(state, IDLE_INPUT);
    }
    expect(boss.grayChaserPhase).toBe('strike');
    expect(boss.grayChaserAimY).toBe(414);

    updateGame(state, IDLE_INPUT);
    expect(boss.grayChaserPhase).toBe('air_hunt');
    expect((state.player as any).grayChaserFastFall).toBe(true);
    expect(state.player.vy).toBe(34);
  });

  it('trava a mira vermelha por dois segundos antes de o chefe cair', () => {
    const state = createInitialState();
    state.cameraX = 0;
    state.cameraY = 0;
    const boss: Enemy = {
      type: 'gray_chaser', x: 420, y: 220, vx: 0, vy: 0,
      width: 56, height: 56, isDead: false, deathTimer: 0, walkDir: 1,
      grayChaserPhase: 'launch', grayChaserTimer: 1,
      grayChaserGroundY: 420, grayChaserAimX: 300, grayChaserAimY: 414,
      grayChaserCameraX: 0, grayChaserCameraY: 0,
    };
    state.enemies = [boss];

    updateGame(state, IDLE_INPUT);
    expect(boss.grayChaserPhase).toBe('launch');
    expect((boss as any).grayChaserAimLocked).toBe(true);
    expect(boss.grayChaserTimer).toBe(120);

    for (let frame = 0; frame < 120; frame++) updateGame(state, IDLE_INPUT);
    expect(boss.grayChaserPhase).toBe('fall');
    expect((boss as any).grayChaserAimLocked).toBe(true);
  });

  it('causa dano quando o jogador cai pela mira e acerta o tornado', () => {
    const state = createInitialState();
    state.cameraX = 0;
    state.cameraY = 0;
    state.player.x = 430;
    state.player.y = -60;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.isGrounded = false;
    state.player.isJumping = true;

    const boss: Enemy = {
      type: 'gray_chaser', x: 420, y: 364, vx: 0, vy: 0,
      width: 56, height: 56, isDead: false, deathTimer: 0, walkDir: 1, hp: 4,
      grayChaserPhase: 'tracking', grayChaserLaunchTimer: 0, grayChaserTimer: 1,
      grayChaserGroundY: 420, grayChaserAimX: 452, grayChaserAimY: 414,
      grayChaserCameraX: 0, grayChaserCameraY: 0,
    };
    state.enemies = [boss];

    updateGame(state, IDLE_INPUT);
    expect(boss.grayChaserPhase).toBe('strike');
    updateGame(state, IDLE_INPUT);
    expect(boss.grayChaserPhase).toBe('air_hunt');

    for (let frame = 0; frame < 20 && boss.hp === 4; frame++) updateGame(state, IDLE_INPUT);
    expect(boss.hp).toBe(3);
    expect(boss.grayChaserHits).toBe(1);
  });

  it('recomeça os 15 pulos quando o jogador erra a queda marcada', () => {
    const state = createInitialState();
    state.cameraX = 0;
    state.cameraY = 0;
    const solidTypes = new Set(['ground', 'brick', 'question', 'question_used', 'pipe_tl', 'pipe_tr', 'pipe_bl', 'pipe_br']);
    const findFloorRow = (col: number) => state.tiles.findIndex((row, index) =>
      index > 0 && solidTypes.has(row[col]?.type ?? '')
    );
    const player = state.player;
    const playerCol = 2;
    const playerFloorRow = findFloorRow(playerCol);
    player.x = playerCol * TILE_SIZE;
    player.y = playerFloorRow * TILE_SIZE - player.height;
    player.vx = 0; player.vy = 0; player.isGrounded = true; player.isJumping = false;
    player.invincibleFrames = 1000;

    const bossCol = 12;
    const bossFloorRow = findFloorRow(bossCol);
    const boss: Enemy = {
      type: 'gray_chaser', x: bossCol * TILE_SIZE, y: bossFloorRow * TILE_SIZE - 56,
      vx: 0, vy: 0, width: 56, height: 56, isDead: false, deathTimer: 0, walkDir: 1,
      grayChaserPhase: 'air_hunt', grayChaserGroundY: bossFloorRow * TILE_SIZE,
      grayChaserJumps: 0, grayChaserCameraX: 0, grayChaserCameraY: 0,
    };
    state.enemies = [boss];
    (player as any).grayChaserFastFall = true;

    updateGame(state, IDLE_INPUT);
    expect(boss.grayChaserPhase).toBe('chase');
    expect(boss.grayChaserJumps).toBe(0);
    expect((player as any).grayChaserFastFall).toBe(false);

    updateGame(state, IDLE_INPUT);
    expect(boss.grayChaserPhase).toBe('chase');
    expect(boss.grayChaserJumps).toBe(1);
  });
});
