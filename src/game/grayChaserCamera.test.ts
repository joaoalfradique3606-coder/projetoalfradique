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
import { playDamageSfx } from './music';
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
    const aimXAfterControl = boss.grayChaserAimX!;
    for (let frame = 0; frame < 4; frame++) updateGame(state, IDLE_INPUT);
    expect(boss.grayChaserAimX).toBe(aimXAfterControl);
    expect(state.player.vx).toBe(0);

    for (let frame = 0; frame < 400 && boss.grayChaserPhase === 'tracking'; frame++) {
      updateGame(state, IDLE_INPUT);
    }
    expect(boss.grayChaserPhase).toBe('strike');
    expect(boss.grayChaserAimY).toBe(414);

    updateGame(state, IDLE_INPUT);
    expect(boss.grayChaserPhase).toBe('air_hunt');
    expect((state.player as any).grayChaserFastFall).toBe(true);
    expect(state.player.vy).toBe(34);
    expect(Number.isFinite(boss.grayChaserAimX)).toBe(true);
    expect(Number.isFinite(boss.grayChaserAimY)).toBe(true);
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

  it('mantém o chefe parado em tornado durante todo o tempo em que o jogador está no ar', () => {
    const state = createInitialState();
    state.cameraX = 0;
    state.cameraY = 0;
    state.player.x = 20;
    state.player.y = 20;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.isGrounded = false;
    state.player.isJumping = true;
    const boss: Enemy = {
      type: 'gray_chaser', x: 420, y: 364, vx: 0, vy: 0,
      width: 56, height: 56, isDead: false, deathTimer: 0, walkDir: 1,
      grayChaserPhase: 'air_hunt', grayChaserGroundY: 420,
    };
    state.enemies = [boss];

    for (let frame = 0; frame < 12; frame++) updateGame(state, IDLE_INPUT);

    expect(boss.grayChaserPhase).toBe('air_hunt');
    expect(boss.x).toBe(420);
    expect(boss.y).toBe(364);
    expect((boss as any).grayChaserTornadoForm).toBe(true);
  });

  it('mantém dez blocos no lote, mostra até duas miras sem números e acelera a queda', () => {
    const state = createInitialState();
    state.cameraX = 0;
    state.cameraY = 0;
    const bottomVisibleRow = Math.floor((CANVAS_HEIGHT - 1) / TILE_SIZE);
    for (let col = 1; col < state.levelWidth - 1; col++) {
      state.tiles[bottomVisibleRow][col] = { type: 'ground' };
    }
    state.player.x = 0;
    state.player.y = 0;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.isGrounded = false;
    state.player.isJumping = true;

    const boss: Enemy = {
      type: 'gray_chaser', x: 420, y: -60, vx: 0, vy: 0,
      width: 56, height: 56, isDead: false, deathTimer: 0, walkDir: 1,
      grayChaserPhase: 'brick_rain', grayChaserCameraX: 0, grayChaserCameraY: 0,
    };
    state.enemies = [boss];

    updateGame(state, IDLE_INPUT);
    const queue = (boss as any).grayChaserBrickQueue as number[];
    const aiming = (boss as any).grayChaserBrickAiming as Array<{ timer: number; launched?: boolean }>;
    expect(queue).toHaveLength(9);
    expect(aiming).toHaveLength(1);
    expect(aiming[0].timer).toBe(59);

    for (let frame = 0; frame < 24; frame++) updateGame(state, IDLE_INPUT);
    expect(queue).toHaveLength(8);
    expect(aiming).toHaveLength(2);
    expect(aiming.every(marker => marker.timer > 0 && marker.launched !== true)).toBe(true);

    for (let frame = 0; frame < 40; frame++) updateGame(state, IDLE_INPUT);
    const falling = (boss as any).grayChaserFallingBricks as Array<{ vy: number }>;
    expect(falling.length).toBeGreaterThan(0);
    expect(Math.max(...falling.map(brick => brick.vy))).toBeGreaterThanOrEqual(40);
    expect(aiming.length).toBeLessThanOrEqual(2);
  });

  it('faz a mira pós-blocos acompanhar a altura do jogador e o tornado mergulhar no ponto travado', () => {
    const state = createInitialState();
    state.cameraX = 0;
    state.cameraY = 0;
    state.player.x = 180;
    state.player.y = 160;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.isGrounded = false;
    state.player.isJumping = true;
    const boss: Enemy = {
      type: 'gray_chaser', x: 420, y: -60, vx: 0, vy: 0,
      width: 56, height: 56, isDead: false, deathTimer: 0, walkDir: 1,
      grayChaserPhase: 'launch', grayChaserTimer: 300, grayChaserBrickBatch: 1,
      grayChaserGroundY: 420, grayChaserAimX: 200, grayChaserAimY: 200,
      grayChaserCameraX: 0, grayChaserCameraY: 0,
    } as Enemy;
    state.enemies = [boss];

    updateGame(state, IDLE_INPUT);
    const firstAimY = boss.grayChaserAimY!;
    expect(firstAimY).toBeCloseTo(state.player.y + state.player.height / 2, 0);
    state.player.y = 260;
    state.player.vy = 0;
    updateGame(state, IDLE_INPUT);
    expect(boss.grayChaserAimY).toBeGreaterThan(firstAimY + 50);

    boss.grayChaserPhase = 'fall';
    boss.grayChaserAimY = 220;
    boss.y = state.cameraY - boss.height - 1;
    boss.vy = 24;
    for (let frame = 0; frame < 30 && boss.grayChaserPhase === 'fall'; frame++) {
      updateGame(state, IDLE_INPUT);
    }
    expect(boss.grayChaserPhase).toBe('tracking');
    expect(boss.y + boss.height).toBe(220);
    expect(boss.grayChaserGroundY).toBe(420);
  });

  it('mantém a mira visível e faz o tornado parar na altura travada no ciclo pós-blocos', () => {
    const state = createInitialState();
    state.cameraX = 0;
    state.cameraY = 0;
    state.player.x = 180;
    state.player.y = 170;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.isGrounded = false;
    state.player.isJumping = true;
    const boss: Enemy = {
      type: 'gray_chaser', x: 420, y: -60, vx: 0, vy: 0,
      width: 56, height: 56, isDead: false, deathTimer: 0, walkDir: 1,
      grayChaserPhase: 'launch', grayChaserTimer: 1, grayChaserBrickBatch: 1,
      grayChaserGroundY: 420, grayChaserAimX: 200, grayChaserAimY: 200,
    };
    state.enemies = [boss];

    updateGame(state, IDLE_INPUT);
    expect((boss as any).grayChaserAimLocked).toBe(true);
    expect(Number.isFinite(boss.grayChaserAimX)).toBe(true);
    expect(Number.isFinite(boss.grayChaserAimY)).toBe(true);
    const lockedY = boss.grayChaserAimY!;
    expect(lockedY).toBeLessThan(414);

    for (let frame = 0; frame < 120; frame++) {
      state.player.y = 170;
      state.player.vy = 0;
      state.player.isGrounded = false;
      updateGame(state, IDLE_INPUT);
    }
    expect(boss.grayChaserPhase).toBe('fall');
    expect(boss.grayChaserDiveTargetY).toBe(lockedY);
    expect(Number.isFinite(boss.grayChaserAimY)).toBe(true);

    for (let frame = 0; frame < 120 && boss.grayChaserPhase === 'fall'; frame++) updateGame(state, IDLE_INPUT);
    expect(boss.grayChaserPhase).toBe('tracking');
    expect(boss.y + boss.height).toBe(lockedY);
  });

  it('sobe como tornado após o acerto e só então reinicia a chuva de dez blocos', () => {
    const state = createInitialState();
    state.cameraX = 0;
    state.cameraY = 0;
    const boss: Enemy = {
      type: 'gray_chaser', x: 420, y: 360, vx: 0, vy: 0,
      width: 56, height: 56, isDead: false, deathTimer: 0, walkDir: 1,
      grayChaserPhase: 'gray_rise', grayChaserCameraX: 0, grayChaserCameraY: 0,
    };
    (boss as any).grayChaserTornadoForm = true;
    state.enemies = [boss];

    for (let frame = 0; frame < 60 && boss.grayChaserPhase === 'gray_rise'; frame++) {
      updateGame(state, IDLE_INPUT);
    }
    expect(boss.grayChaserPhase).toBe('brick_rain');
    expect(boss.y).toBe(state.cameraY - boss.height - 4);
    expect((boss as any).grayChaserTornadoForm).toBe(true);

    updateGame(state, IDLE_INPUT);
    expect((boss as any).grayChaserBrickQueue).toHaveLength(10);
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
      width: 56, height: 56, isDead: false, deathTimer: 0, walkDir: 1, hp: 3,
      grayChaserPhase: 'tracking', grayChaserLaunchTimer: 0, grayChaserTimer: 1,
      grayChaserGroundY: 420, grayChaserAimX: 452, grayChaserAimY: 414,
      grayChaserCameraX: 0, grayChaserCameraY: 0,
    };
    state.enemies = [boss];

    updateGame(state, IDLE_INPUT);
    expect(boss.grayChaserPhase).toBe('strike');
    updateGame(state, IDLE_INPUT);
    expect(boss.grayChaserPhase).toBe('air_hunt');

    for (let frame = 0; frame < 20 && boss.hp === 3; frame++) updateGame(state, IDLE_INPUT);
    expect(boss.hp).toBe(2);
    expect(boss.grayChaserHits).toBe(1);
  });

  it('não tira vida no contato comum e finaliza com o pássaro sem parar o chefe', () => {
    const state = createInitialState();
    state.cameraX = 0;
    state.cameraY = 0;
    state.player.x = 430;
    state.player.y = 364;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.isGrounded = true;
    const livesBefore = state.lives;
    const touchingBoss: Enemy = {
      type: 'gray_chaser', x: 420, y: 364, vx: 0, vy: 0,
      width: 56, height: 56, isDead: false, deathTimer: 0, walkDir: 1,
      grayChaserPhase: 'chase', grayChaserGroundY: 420,
    };
    state.enemies = [touchingBoss];
    updateGame(state, IDLE_INPUT);
    expect(state.lives).toBe(livesBefore);
    expect(state.player.isDead).toBe(false);
    expect(state.player.invincibleFrames).toBeGreaterThan(0);

    state.player.x = 430;
    state.player.y = -60;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.isGrounded = false;
    state.player.isJumping = true;
    touchingBoss.y = 364;
    touchingBoss.vx = 0;
    touchingBoss.vy = 0;
    touchingBoss.hp = 1;
    touchingBoss.grayChaserPhase = 'tracking';
    touchingBoss.grayChaserLaunchTimer = 0;
    touchingBoss.grayChaserTimer = 1;
    touchingBoss.grayChaserGroundY = 420;
    touchingBoss.grayChaserAimX = 452;
    touchingBoss.grayChaserAimY = 414;
    touchingBoss.grayChaserCameraX = 0;
    touchingBoss.grayChaserCameraY = 0;
    (touchingBoss as any).grayChaserHealthInitialized = true;
    (touchingBoss as any).grayChaserTornadoForm = true;
    (state.player as any).grayChaserFastFall = false;
    vi.mocked(playDamageSfx).mockClear();

    updateGame(state, IDLE_INPUT);
    updateGame(state, IDLE_INPUT);
    for (let frame = 0; frame < 20 && touchingBoss.grayChaserFinishBirdFrames === undefined; frame++) {
      updateGame(state, IDLE_INPUT);
    }
    expect(touchingBoss.hp).toBe(0);
    expect(touchingBoss.isDead).toBe(false);
    expect(touchingBoss.grayChaserPhase).toBe('chase');
    expect(touchingBoss.grayChaserFinishBirdFrames).toBe(48);
    const xAtStart = touchingBoss.x;
    for (let frame = 0; frame < 24; frame++) updateGame(state, IDLE_INPUT);
    expect(touchingBoss.x).not.toBe(xAtStart);
    expect(playDamageSfx).toHaveBeenCalledTimes(1);
    expect(touchingBoss.grayChaserFinishBirdImpactDone).toBe(true);
    expect(touchingBoss.isDead).toBe(false);
    for (let frame = 0; frame < 24; frame++) updateGame(state, IDLE_INPUT);
    expect(touchingBoss.isDead).toBe(true);
    expect(touchingBoss.grayChaserFinishBirdFrames).toBeUndefined();
  });

  it('para em forma de tornado por 2 segundos após um acerto pós-blocos e depois sobe', () => {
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
      width: 56, height: 56, isDead: false, deathTimer: 0, walkDir: 1, hp: 6,
      grayChaserPhase: 'tracking', grayChaserLaunchTimer: 0, grayChaserTimer: 1,
      grayChaserGroundY: 420, grayChaserAimX: 452, grayChaserAimY: 414,
      grayChaserBrickBatch: 1,
    };
    state.enemies = [boss];
    (boss as any).grayChaserHealthInitialized = true;

    updateGame(state, IDLE_INPUT);
    updateGame(state, IDLE_INPUT);
    for (let frame = 0; frame < 20 && boss.hp === 6; frame++) updateGame(state, IDLE_INPUT);
    expect(boss.hp).toBe(5);
    expect(boss.grayChaserPhase).toBe('gray_rise');
    expect(boss.grayChaserRiseDelay).toBe(120);
    const tornadoY = boss.y;

    for (let frame = 0; frame < 120; frame++) updateGame(state, IDLE_INPUT);
    expect(boss.grayChaserPhase).toBe('gray_rise');
    expect(boss.y).toBe(tornadoY);
    expect(boss.grayChaserRiseDelay).toBe(0);
    updateGame(state, IDLE_INPUT);
    expect(boss.y).toBeLessThan(tornadoY);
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
