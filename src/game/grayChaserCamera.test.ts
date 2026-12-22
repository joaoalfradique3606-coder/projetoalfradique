import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('./music', () => ({
  playJumpSfx: vi.fn(), playSpringSfx: vi.fn(), playBlockHitSfx: vi.fn(), playStompSfx: vi.fn(),
  playCoinSfx: vi.fn(), playAlienKillSfx: vi.fn(), playDeathSfx: vi.fn(), playDamageSfx: vi.fn(),
  playTromboneSfx: vi.fn(), playShadowVanishSfx: vi.fn(), playShadowSceneMusic: vi.fn(),
  playEggCrackSfx: vi.fn(), playBirdChirpSfx: vi.fn(), stop: vi.fn(),
}));

import { CANVAS_HEIGHT, CANVAS_WIDTH } from './constants';
import { updateGame } from './engine';
import { createInitialState } from './level';
import type { Enemy, InputState } from './types';

const IDLE_INPUT: InputState = {
  left: false, right: false, jump: false, jumpPressed: false,
  run: false, shoot: false, shootPressed: false, coffeePressed: false,
};

afterEach(() => localStorage.clear());

describe('gray chaser arena camera', () => {
  it('keeps the fixed arena lower-framed and the launched player/aim inside the viewport', () => {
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
    };
    state.enemies = [boss];

    updateGame(state, IDLE_INPUT);
    const lockedCameraY = state.cameraY;
    expect(boss.grayChaserCameraY).toBe(lockedCameraY);
    expect(state.player.y + state.player.height / 2 - lockedCameraY).toBeCloseTo(CANVAS_HEIGHT * 0.62, 0);

    for (let frame = 0; frame < 36; frame++) updateGame(state, IDLE_INPUT);

    expect(state.cameraY).toBe(lockedCameraY);
    expect(state.player.y).toBeGreaterThanOrEqual(lockedCameraY + CANVAS_HEIGHT * 0.3);
    expect(state.player.y + state.player.height).toBeLessThan(lockedCameraY + CANVAS_HEIGHT);
    expect(boss.grayChaserAimY).toBeCloseTo(state.player.y + state.player.height / 2);
    expect(boss.grayChaserAimX).toBeGreaterThan(state.cameraX);
    expect(boss.grayChaserAimX).toBeLessThan(state.cameraX + CANVAS_WIDTH);
    expect(boss.grayChaserAimY).toBeGreaterThanOrEqual(state.cameraY);
    expect(boss.grayChaserAimY).toBeLessThan(state.cameraY + CANVAS_HEIGHT);

    const aimXBeforeControl = boss.grayChaserAimX!;
    for (let frame = 0; frame < 8; frame++) updateGame(state, { ...IDLE_INPUT, right: true });
    expect(boss.grayChaserAimX).toBeGreaterThan(aimXBeforeControl);
    expect(boss.grayChaserAimX).toBeLessThan(state.cameraX + CANVAS_WIDTH);
  });
});
