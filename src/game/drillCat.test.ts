import { describe, expect, it, vi } from 'vitest';
vi.mock('./music', () => ({ playJumpSfx: vi.fn(), playSpringSfx: vi.fn(), playBlockHitSfx: vi.fn(), playStompSfx: vi.fn(), playCoinSfx: vi.fn(), playAlienKillSfx: vi.fn(), playDeathSfx: vi.fn(), playDamageSfx: vi.fn() }));
import { createInitialState } from './level';
import { updateDrillCat, updateGame } from './engine';
import { TILE_SIZE } from './constants';
import type { Enemy, InputState } from './types';

const IDLE_INPUT: InputState = { left: false, right: false, jump: false, jumpPressed: false, run: false, shoot: false, shootPressed: false, coffeePressed: false };

function setup() {
  const state = createInitialState();
  state.cameraX = 0; state.cameraY = 0;
  state.tiles = Array.from({ length: state.levelHeight }, (_, row) =>
    Array.from({ length: state.levelWidth }, () => ({ type: row === 10 ? 'ground' as const : 'empty' as const })));
  const cat: Enemy = { type: 'drill_cat', x: 300, y: 10 * TILE_SIZE - 42, width: 42, height: 42, vx: 0, vy: 0, isDead: false, deathTimer: 0 };
  state.player.x = 100; state.player.isGrounded = true;
  return { state, cat };
}

describe('stationary impact cat', () => {
  it('jumps immediately on appearing and then every 2 seconds (120 frames), never moving horizontally', () => {
    const { state, cat } = setup();
    updateDrillCat(state, cat);
    expect(cat.drillJumping).toBe(true);
    expect(cat.vy).toBe(-10);
    for (let i = 0; i < 119; i++) updateDrillCat(state, cat);
    expect(cat.drillJumping).toBe(false);
    updateDrillCat(state, cat);
    expect(cat.drillTimer).toBe(0);
    expect(cat.drillJumping).toBe(true);
    expect(cat.x).toBe(300);
  });
  it('lands on the original floor, shakes once and pushes a grounded player away and higher', () => {
    const { state, cat } = setup();
    cat.drillTimer = 119;
    updateDrillCat(state, cat);
    for (let i = 0; i < 100 && cat.drillJumping; i++) updateDrillCat(state, cat);
    expect(cat.y).toBe(10 * TILE_SIZE - 42);
    expect(cat.drillJumping).toBe(false);
    expect(state.cameraShakeFrames).toBe(18);
    expect(state.player.vx).toBe(-8);
    expect(state.player.vy).toBe(-7.5);
    expect(state.player.isGrounded).toBe(false);
    state.cameraShakeFrames = 0;
    updateDrillCat(state, cat);
    expect(state.cameraShakeFrames).toBe(0);
    expect(state.soundRings).toHaveLength(0);
  });
  it('does not push a player who is airborne', () => {
    const { state, cat } = setup();
    state.player.isGrounded = false; state.player.vx = 2;
    cat.drillJumping = true; cat.vy = 8;
    updateDrillCat(state, cat);
    expect(state.player.vx).toBe(2);
    expect(state.cameraShakeFrames).toBe(18);
  });
  it('does not jump, advance time, move or cause impacts outside the screen', () => {
    const { state, cat } = setup();
    cat.x = 2000; cat.drillTimer = 119; cat.drillJumping = true; cat.vy = 8;
    for (let i = 0; i < 120; i++) updateDrillCat(state, cat);
    expect(cat.drillTimer).toBe(119);
    expect(cat.y).toBe(10 * TILE_SIZE - 42);
    expect(state.cameraShakeFrames || 0).toBe(0);
    expect(state.player.isGrounded).toBe(true);
  });
  it('does not collide with the floor while ascending', () => {
    const { state, cat } = setup();
    cat.drillJumping = true; cat.vy = -10;
    updateDrillCat(state, cat);
    expect(cat.y).toBeLessThan(10 * TILE_SIZE - 42);
    expect(cat.drillJumping).toBe(true);
    expect(state.cameraShakeFrames || 0).toBe(0);
  });
  it('can be defeated by stomping on top of it', () => {
    const { state, cat } = setup();
    state.enemies = [cat];
    state.player.x = cat.x;
    state.player.y = cat.y - state.player.height + 6;
    state.player.vy = 4;
    state.player.isGrounded = false;
    updateGame(state, IDLE_INPUT);
    expect(cat.isDead).toBe(true);
  });
});