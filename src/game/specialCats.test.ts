import { describe, expect, it, vi } from 'vitest';
vi.mock('./music', () => ({ playJumpSfx: vi.fn(), playSpringSfx: vi.fn(), playBlockHitSfx: vi.fn(), playStompSfx: vi.fn(), playCoinSfx: vi.fn(), playAlienKillSfx: vi.fn(), playDeathSfx: vi.fn(), playDamageSfx: vi.fn(), playTromboneSfx: vi.fn() }));
import { buildLevel, createInitialState, setActiveLevelMap } from './level';
import { updateGame, updateGreenCat, updateLasers, updateWhiteRocketCat } from './engine';
import { TILE_SIZE } from './constants';
import type { Enemy, InputState } from './types';

const IDLE_INPUT: InputState = { left: false, right: false, jump: false, jumpPressed: false, run: false, shoot: false, shootPressed: false, coffeePressed: false };

function makeFlatState() {
  const state = createInitialState();
  state.cameraX = 0; state.cameraY = 0;
  state.tiles = Array.from({ length: state.levelHeight }, (_, row) =>
    Array.from({ length: state.levelWidth }, () => ({ type: row === 9 ? 'ground' as const : 'empty' as const })));
  state.enemies = [];
  state.lasers = [];
  state.player.x = 120; state.player.y = 9 * TILE_SIZE - state.player.height; state.player.isGrounded = true;
  return state;
}

describe('white, blue, green and robot cat mechanics', () => {
  it('loads robot cat facing from the map symbol', () => {
    setActiveLevelMap(['SZzDd', 'GGGGG']);
    const { enemies } = buildLevel();
    expect(enemies.filter(enemy => enemy.type === 'robot_cat').map(enemy => enemy.walkDir)).toEqual([-1, 1]);
    expect(enemies.filter(enemy => enemy.type === 'green_cat').map(enemy => enemy.greenBeamInfiniteRobotLaser)).toEqual([false, true]);
    setActiveLevelMap(null);
  });

  it('fires the robot laser in its saved direction even when the player is on the other side', () => {
    for (const direction of [-1, 1] as const) {
      const state = makeFlatState();
      const robot: Enemy = {
        type: 'robot_cat', x: 300, y: 9 * TILE_SIZE - 42, width: 42, height: 42,
        vx: 0, vy: 0, walkDir: direction, laserTimer: 109, isDead: false, deathTimer: 0,
      };
      state.player.x = direction === -1 ? 520 : 80;
      state.player.facing = 1;
      state.enemies = [robot];

      updateGame(state, IDLE_INPUT);

      expect(robot.walkDir).toBe(direction);
      expect(state.lasers.some(laser => laser.vx === direction * 6.5 && !laser.beam)).toBe(true);
    }
  });

  it('ordinary robot shots remain finite and do not get the skull-marked range', () => {
    const state = makeFlatState();
    const robot: Enemy = {
      type: 'robot_cat', x: 300, y: 9 * TILE_SIZE - 42, width: 42, height: 42,
      vx: 0, vy: 0, walkDir: 1, laserTimer: 109, isDead: false, deathTimer: 0,
    };
    state.player.x = 80;
    state.enemies = [robot];
    updateGame(state, IDLE_INPUT);
    const laser = state.lasers.find(candidate => !candidate.beam);
    expect(laser).toBeDefined();
    expect(laser!.life).toBeGreaterThan(0);
    expect(laser!.life).toBeLessThanOrEqual(200);

    for (let i = 0; i < 250; i++) updateLasers(state);
    expect(state.lasers).not.toContain(laser);
  });

  it('a skull-marked green cat keeps its downward beam and extends the robot beam to a distant spike', () => {
    const state = makeFlatState();
    const green: Enemy = { type: 'green_cat', x: 1800, y: 120, width: 42, height: 42, vx: 0, vy: 0, isDead: false, deathTimer: 0, greenBeamInfiniteRobotLaser: true };
    const robot: Enemy = { type: 'robot_cat', x: 1800, y: 9 * TILE_SIZE - 42, width: 42, height: 42, vx: 0, vy: 0, walkDir: 1, isDead: false, deathTimer: 0 };
    state.enemies = [green, robot];
    const spikeCol = 60;
    const beamRow = Math.floor((robot.y + robot.height * 0.32) / TILE_SIZE);
    state.tiles[beamRow]![spikeCol] = { type: 'spikes' };

    updateGreenCat(state, green);

    expect(robot.poweredByGreenBeam).toBe(true);
    expect(state.lasers.some(laser => laser.beam && !laser.horizontal)).toBe(true);
    const robotBeam = state.lasers.find(laser => laser.beam && laser.horizontal);
    expect(robotBeam).toBeDefined();
    expect(robotBeam!.width).toBeGreaterThan(960);
    expect(robotBeam!.x + robotBeam!.width!).toBe(spikeCol * TILE_SIZE);
  });

  it('an unmarked green cat does not extend the redirected robot beam to a distant spike', () => {
    const state = makeFlatState();
    const green: Enemy = { type: 'green_cat', x: 1800, y: 120, width: 42, height: 42, vx: 0, vy: 0, isDead: false, deathTimer: 0 };
    const robot: Enemy = { type: 'robot_cat', x: 1800, y: 9 * TILE_SIZE - 42, width: 42, height: 42, vx: 0, vy: 0, walkDir: 1, isDead: false, deathTimer: 0 };
    state.enemies = [green, robot];
    const spikeCol = 55;
    const beamRow = Math.floor((robot.y + robot.height * 0.32) / TILE_SIZE);
    state.tiles[beamRow]![spikeCol] = { type: 'spikes' };

    updateGreenCat(state, green);

    const robotBeam = state.lasers.find(laser => laser.beam && laser.horizontal);
    expect(robotBeam).toBeDefined();
    expect(robotBeam!.width).toBeLessThanOrEqual(960);
    expect(robotBeam!.x + robotBeam!.width!).toBeGreaterThan(spikeCol * TILE_SIZE);
  });

  it('white cat waits 2s on ground, launches off-screen, tracks 3s, locks 1s, and drops fast with small blast', () => {
    const state = makeFlatState();
    const cat: Enemy = { type: 'white_cat', x: 300, y: 9 * TILE_SIZE - 42, width: 42, height: 42, vx: 0, vy: 0, isDead: false, deathTimer: 0 };
    for (let i = 0; i < 119; i++) updateWhiteRocketCat(state, cat);
    expect(cat.rocketPhase).toBeUndefined();
    updateWhiteRocketCat(state, cat);
    expect(cat.rocketPhase).toBe('launching');
    for (let i = 0; i < 45 && cat.rocketPhase === 'launching'; i++) updateWhiteRocketCat(state, cat);
    expect(cat.rocketPhase).toBe('tracking');
    for (let i = 0; i < 179; i++) updateWhiteRocketCat(state, cat);
    expect(cat.rocketPhase).toBe('tracking');
    updateWhiteRocketCat(state, cat);
    expect(cat.rocketPhase).toBe('locked');
    for (let i = 0; i < 59; i++) updateWhiteRocketCat(state, cat);
    expect(cat.rocketPhase).toBe('locked');
    updateWhiteRocketCat(state, cat);
    expect(cat.rocketPhase).toBe('descending');
    expect(cat.vy).toBe(24);
    for (let i = 0; i < 40 && !cat.isDead; i++) updateWhiteRocketCat(state, cat);
    expect(cat.isDead).toBe(true);
    expect(state.soundRings[0]?.maxRadius).toBe(88);
  });

  it('blue cat gives a much weaker push on stomp and turns into a purple alien cat', () => {
    const state = makeFlatState();
    const blue: Enemy = { type: 'blue_cat', x: 200, y: 9 * TILE_SIZE - 42, width: 42, height: 42, vx: -1, vy: 0, walkDir: -1, isDead: false, deathTimer: 0 };
    state.enemies = [blue];
    state.player.x = 195; state.player.y = blue.y - state.player.height + 6;
    state.player.vy = 4; state.player.isGrounded = false;
    updateGame(state, IDLE_INPUT);
    expect(blue.type).toBe('alien_cat');
    expect(blue.isDead).toBe(false);
    expect(Math.abs(state.player.vx)).toBe(4);
    expect(state.player.vy).toBe(-4.5);
  });

  it('turns a walking blue cat around at a cliff instead of letting it fall', () => {
    const state = makeFlatState();
    const edgeCol = 6;
    state.tiles[9]![edgeCol] = { type: 'empty' };
    const blue: Enemy = { type: 'blue_cat', x: edgeCol * TILE_SIZE - 42, y: 9 * TILE_SIZE - 42, width: 42, height: 42, vx: 2, vy: 0, isDead: false, deathTimer: 0 };
    state.enemies = [blue];

    updateGame(state, IDLE_INPUT);

    expect(blue.vx).toBeLessThan(0);
  });

  it('turns a walking blue cat around before a spike tile', () => {
    const state = makeFlatState();
    const edgeCol = 6;
    state.tiles[9]![edgeCol] = { type: 'spikes' };
    const blue: Enemy = { type: 'blue_cat', x: edgeCol * TILE_SIZE - 42, y: 9 * TILE_SIZE - 42, width: 42, height: 42, vx: 2, vy: 0, isDead: false, deathTimer: 0 };
    state.enemies = [blue];

    updateGame(state, IDLE_INPUT);

    expect(blue.vx).toBeLessThan(0);
  });

  it('keeps green and redirected robot beams alive long enough to update and render', () => {
    const state = makeFlatState();
    const green: Enemy = { type: 'green_cat', x: 300, y: 120, width: 42, height: 42, vx: 0, vy: 0, isDead: false, deathTimer: 0 };
    const robot: Enemy = { type: 'robot_cat', x: 300, y: 9 * TILE_SIZE - 42, width: 42, height: 42, vx: 0, vy: 0, walkDir: -1, isDead: false, deathTimer: 0 };
    state.enemies = [green, robot];
    updateGreenCat(state, green);
    expect(state.lasers).toHaveLength(2);
    updateLasers(state);
    expect(state.lasers.some(l => l.beam && !l.horizontal && l.solid)).toBe(true);
    expect(state.lasers.some(l => l.beam && l.horizontal && l.pushOnly)).toBe(true);
  });

  it('green cat fires an impassable barrier for 5s (300 frames) and pauses for 3s (180 frames)', () => {
    const state = makeFlatState();
    const green: Enemy = { type: 'green_cat', x: 300, y: 200, width: 42, height: 42, vx: 0, vy: 0, isDead: false, deathTimer: 0 };
    state.enemies = [green];
    updateGreenCat(state, green);
    expect(state.lasers).toHaveLength(1);
    expect(state.lasers[0]?.solid).toBe(true);
    const verticalBeam = state.lasers[0];
    state.player.x = 300; state.player.y = 300; state.player.vx = 4; state.player.invincibleFrames = 60;
    verticalBeam!.life = 2;
    updateLasers(state);
    expect(state.player.x + state.player.width).toBeLessThanOrEqual(321 - 6);
    expect(state.lasers).toHaveLength(1);
    state.lasers = [];
    green.laserTimer = 300;
    updateGreenCat(state, green);
    expect(state.lasers).toHaveLength(0);
  });

  it('keeps firing and advances its timer while outside the camera', () => {
    const state = makeFlatState();
    const green: Enemy = { type: 'green_cat', x: 300, y: 120, width: 42, height: 42, vx: 0, vy: 0, isDead: false, deathTimer: 0 };
    state.enemies = [green];
    state.cameraX = 1000;

    updateGreenCat(state, green);

    expect(state.lasers).toHaveLength(1);
    expect(green.laserTimer).toBe(1);
  });

  it('keeps the vertical laser visible when the green cat is below the camera', () => {
    const state = makeFlatState();
    const green: Enemy = { type: 'green_cat', x: 300, y: 1000, width: 42, height: 42, vx: 0, vy: 0, isDead: false, deathTimer: 0 };
    state.enemies = [green];
    state.cameraY = 300;

    updateGreenCat(state, green);

    const verticalBeam = state.lasers.find(laser => laser.beam && !laser.horizontal);
    expect(verticalBeam?.y).toBe(300);
    expect((verticalBeam?.height || 0)).toBeGreaterThan(0);
  });

  it('green cat above robot cat redirects a push-only horizontal laser with particles and stops when green beam turns off', () => {
    const state = makeFlatState();
    const green: Enemy = { type: 'green_cat', x: 300, y: 120, width: 42, height: 42, vx: 0, vy: 0, isDead: false, deathTimer: 0 };
    const robot: Enemy = { type: 'robot_cat', x: 300, y: 9 * TILE_SIZE - 42, width: 42, height: 42, vx: 0, vy: 0, walkDir: -1, isDead: false, deathTimer: 0 };
    state.enemies = [green, robot];
    updateGreenCat(state, green);
    expect(robot.poweredByGreenBeam).toBe(true);
    const hBeam = state.lasers.find(l => l.beam && l.horizontal);
    expect(hBeam).toBeDefined();
    expect(hBeam?.height).toBe(6);
    expect(hBeam?.pushOnly).toBe(true);
    expect(state.particles.length).toBeGreaterThan(0);
    // Hitting the redirected horizontal beam pushes the player without dealing damage
    const livesBefore = state.lives;
    state.player.x = 200; state.player.y = robot.y; state.player.vx = 0; state.player.invincibleFrames = 0;
    hBeam!.life = 2;
    updateLasers(state);
    expect(state.player.vx).toBe(-7);
    expect(state.lives).toBe(livesBefore);
    // When green cat enters 3s off phase, robot stops emitting the redirected beam
    state.lasers = [];
    robot.poweredByGreenBeam = false;
    green.laserTimer = 300;
    updateGreenCat(state, green);
    expect(robot.poweredByGreenBeam).toBe(false);
    expect(state.lasers.find(l => l.beam && l.horizontal)).toBeUndefined();
  });
});
