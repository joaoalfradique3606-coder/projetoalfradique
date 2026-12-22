import { describe, expect, it, vi } from 'vitest';
import { CANVAS_HEIGHT, CANVAS_WIDTH, JUMP_IMPULSE, TILE_SIZE } from './constants';
import { createInitialState } from './level';
import { startBoss, updateGame } from './engine';
import type { BossKind, GameState, InputState } from './types';

vi.mock('./music', () => ({
  playJumpSfx: vi.fn(), playSpringSfx: vi.fn(), playBlockHitSfx: vi.fn(), playStompSfx: vi.fn(),
  playCoinSfx: vi.fn(), playAlienKillSfx: vi.fn(), playDeathSfx: vi.fn(), playDamageSfx: vi.fn(),
  playTromboneSfx: vi.fn(), playShadowVanishSfx: vi.fn(), playShadowSceneMusic: vi.fn(), stop: vi.fn(),
}));

const idle: InputState = {
  left: false, right: false, jump: false, run: false,
  shoot: false, shootPressed: false, jumpPressed: false, coffeePressed: false,
};

function floorYAt(state: GameState, x: number, fromY = 0) {
  const column = Math.floor(x / TILE_SIZE);
  const solid = ['ground', 'brick', 'question', 'question_used', 'pipe_tl', 'pipe_tr', 'pipe_bl', 'pipe_br'];
  for (let row = Math.max(0, Math.floor(fromY / TILE_SIZE)); row < state.tiles.length; row++) {
    if (solid.includes(state.tiles[row]?.[column]?.type ?? '')) return row * TILE_SIZE;
  }
  throw new Error(`Piso não encontrado na coluna ${column}`);
}

function tiltedFloorYAt(state: GameState, x: number, direction: 1 | -1, fromY: number) {
  const baseFloor = floorYAt(state, x, fromY);
  const angle = direction * 0.08;
  const pivotX = state.cameraX + CANVAS_WIDTH / 2;
  const pivotY = state.cameraY + CANVAS_HEIGHT - 72;
  return pivotY + (baseFloor - pivotY) / Math.cos(angle) + Math.tan(angle) * (x - pivotX);
}

function startPinkBoss() {
  const state = createInitialState();
  startBoss(state, 'pink_bird');
  const boss = state.boss!;
  boss.hp = 9; // Os testes de sequência usam a vida cheia e começam pela fase inicial.
  boss.stage = 1;
  boss.introTimer = 0;
  boss.phase = 'idle';
  boss.pinkMode = 'flying';
  boss.attackTimer = 180;
  state.player.x = boss.arenaLeftPx + 24;
  state.player.invincibleFrames = 10000;
  return { state, boss };
}

function stompBoss(state: GameState) {
  const boss = state.boss!;
  const player = state.player;
  const bodyHeight = 62 * (boss.stage >= 3 ? 1.55 : 1);
  player.x = boss.arenaLeftPx + 20;
  player.invincibleFrames = 10000;
  boss.pinkMode = 'stunned';
  boss.pinkModeTimer = 0;
  boss.hitInvincible = 0;
  boss.vulnerableFrames = 120;
  updateGame(state, idle);

  player.invincibleFrames = 0;
  player.x = boss.x - player.width / 2;
  player.y = boss.y - bodyHeight - player.height + 5;
  player.vy = 4;
  player.isGrounded = false;
  updateGame(state, idle);
}

function settlePlayer(state: GameState, boss: NonNullable<GameState['boss']>) {
  state.player.invincibleFrames = 10000;
  boss.attackTimer = 10000;
  for (let i = 0; i < 30; i++) updateGame(state, idle);
}

function stompChick(state: GameState, boss: NonNullable<GameState['boss']>, groundY: number) {
  const player = state.player;
  const chickX = boss.arenaLeftPx + 120;
  boss.x = (boss.arenaLeftPx + boss.arenaRightPx) / 2;
  boss.vx = 0;
  boss.pinkMode = 'flying';
  boss.pinkEggsLaid = 3;
  boss.attackTimer = 10000;
  const chickWidth = 34;
  const chickHeight = 32;
  boss.copies = [{ x: chickX, y: groundY, vx: 0, vy: 0, width: chickWidth, height: chickHeight, life: 300 }];
  player.invincibleFrames = 0;
  player.x = chickX - player.width / 2;
  player.y = groundY - chickHeight - player.height - 1;
  player.vx = 0;
  player.vy = 4;
  player.isGrounded = false;
  updateGame(state, idle);
}

describe('chefe rosa', () => {
  it('começa com a vida cheia e na primeira fase', () => {
    const state = createInitialState();
    startBoss(state, 'pink_bird');
    expect(state.boss?.hp).toBe(9);
    expect(state.boss?.stage).toBe(1);
    expect(state.boss?.pinkMode).toBe('flying');
  });

  it('solta ovos a cada 3 segundos, limita a três e continua voando enquanto os filhotes perseguem o jogador', () => {
    const { state, boss } = startPinkBoss();
    for (let i = 0; i < 179; i++) updateGame(state, idle);
    expect(boss.pinkEggsLaid).toBe(0);
    updateGame(state, idle);
    expect(boss.pinkEggsLaid).toBe(1);

    for (let i = 0; i < 540; i++) updateGame(state, idle);
    expect(boss.pinkEggsLaid).toBe(3);
    expect(boss.pinkMode).toBe('flying');
    expect(boss.copies!.length).toBeGreaterThan(0);

    const chick = boss.copies![0];
    const targetX = boss.arenaRightPx - 80;
    const targetY = state.cameraY + 170;
    const distanceBefore = Math.hypot(targetX - chick.x, targetY - chick.y);
    state.player.x = targetX - state.player.width / 2;
    state.player.y = targetY - state.player.height / 2;
    state.player.vy = 0;
    state.player.isGrounded = false;
    for (let i = 0; i < 30; i++) updateGame(state, idle);
    const trackedChick = boss.copies!.find(c => c === chick) ?? boss.copies![0];
    const distanceAfter = Math.hypot(targetX - trackedChick.x, targetY - trackedChick.y);
    expect(distanceAfter).toBeLessThan(distanceBefore);
  });

  it('mantém cada filhote na arena até ser derrotado, mesmo após cinco segundos', () => {
    const { state, boss } = startPinkBoss();
    boss.pinkEggsLaid = 3;
    boss.attackTimer = 10000;
    const groundY = floorYAt(state, boss.arenaLeftPx + 180, state.cameraY + 100);
    boss.copies = [{ x: boss.arenaLeftPx + 180, y: groundY, vx: 0, vy: 0, width: 34, height: 32, life: 300 }];
    state.player.x = boss.arenaRightPx - 100;
    state.player.invincibleFrames = 10000;

    for (let i = 0; i < 299; i++) updateGame(state, idle);
    expect(boss.copies).toHaveLength(1);
    updateGame(state, idle);
    expect(boss.copies).toHaveLength(1);
  });

  it('ao tocar um filhote no chão, o jogador não perde vida e o filhote é derrotado', () => {
    const { state, boss } = startPinkBoss();
    boss.pinkEggsLaid = 3;
    boss.attackTimer = 10000;
    const chickX = boss.arenaLeftPx + 150;
    const groundY = floorYAt(state, chickX, state.cameraY + 100);
    boss.copies = [{ x: chickX, y: groundY, vx: 0, vy: 0, width: 34, height: 32, life: 300 }];
    state.player.x = chickX - state.player.width / 2;
    state.player.y = groundY - state.player.height;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.isGrounded = true;
    state.player.invincibleFrames = 0;
    const livesBefore = state.lives;

    updateGame(state, idle);

    expect(state.lives).toBe(livesBefore);
    expect(boss.copies).toHaveLength(0);
    expect(boss.pinkChicksDefeated).toBe(1);
  });

  it('continua voando de lado enquanto põe os três ovos após a mudança de fase', () => {
    const { state, boss } = startPinkBoss();
    boss.stage = 2;
    boss.pinkEggsLaid = 0;
    boss.pinkChicksDefeated = 0;
    boss.pinkFacing = 1;
    boss.vx = 0;

    for (let egg = 1; egg <= 3; egg++) {
      const xBeforeEgg = boss.x;
      boss.attackTimer = 1;
      updateGame(state, idle);
      expect(boss.pinkEggsLaid).toBe(egg);
      expect(boss.pinkMode).toBe('flying');
      expect(boss.x).toBeGreaterThan(xBeforeEgg);
    }
  });

  it('mantém o pássaro rosa abaixo das barras de vida e de filhotes nas duas formas', () => {
    const { state, boss } = startPinkBoss();
    boss.pinkEggsLaid = 3;
    boss.attackTimer = 10000;
    for (const stage of [1, 3]) {
      boss.stage = stage;
      boss.pinkMode = 'flying';
      updateGame(state, idle);
      const spriteHeight = 72 * (stage >= 3 ? 1.55 : 1);
      expect(boss.y - spriteHeight).toBeGreaterThanOrEqual(state.cameraY + 90);
    }
  });

  it('espera três filhotes, sobe, aguarda as penas, desce suavemente, ataca e volta a voar', () => {
    const { state, boss } = startPinkBoss();
    boss.stage = 2;
    boss.pinkEggsLaid = 0;
    boss.attackTimer = 1;
    updateGame(state, idle);
    expect(boss.pinkEggsLaid).toBe(1);
    expect(boss.feathers).toHaveLength(0);

    boss.attackTimer = 1;
    updateGame(state, idle);
    expect(boss.pinkEggsLaid).toBe(2);
    expect(boss.pinkMode).toBe('flying');
    expect(boss.feathers).toHaveLength(0);

    boss.attackTimer = 1;
    updateGame(state, idle);
    expect(boss.pinkEggsLaid).toBe(3);
    expect(boss.pinkMode).toBe('flying');
    expect(boss.feathers).toHaveLength(0);
    boss.pinkChicksDefeated = 3;
    updateGame(state, idle);
    expect(boss.pinkMode).toBe('feather_rise');
    const returnOffset = boss.pinkFeatherReturnOffset!;
    for (let i = 0; i < 100 && boss.pinkMode === 'feather_rise'; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('feather_rain');
    expect(boss.y).toBeLessThanOrEqual(state.cameraY - 24);
    expect(boss.pinkFeatherRainFrames).toBe(300);

    updateGame(state, idle);
    expect(boss.feathers).toHaveLength(2);
    expect(boss.feathers!.every(feather => feather.x >= boss.arenaLeftPx + 22 && feather.x <= boss.arenaRightPx - 22)).toBe(true);
    expect(boss.feathers!.every(feather => Math.abs(feather.vx) <= 0.35 && feather.vy >= 1.2 && feather.vy <= 1.8)).toBe(true);
    const straightFeather = { x: boss.arenaLeftPx + 120, y: state.cameraY + 120, vx: 0.2, vy: 1.6, kind: 'feather' as const, life: 360, spin: 0 };
    boss.feathers = [straightFeather];
    for (let i = 0; i < 4; i++) updateGame(state, idle);
    expect(straightFeather.vx).toBe(0.2);
    expect(straightFeather.vy).toBe(1.6);

    for (let i = 5; i < 299; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('feather_rain');
    expect(boss.pinkFeatherRainFrames).toBe(1);
    updateGame(state, idle);
    expect(boss.pinkMode).toBe('feather_rain');
    expect(boss.pinkFeatherRainFrames).toBe(0);
    expect(boss.feathers!.length).toBeGreaterThan(0);
    for (let i = 0; i < 500 && boss.pinkMode === 'feather_rain'; i++) updateGame(state, idle);
    expect(boss.feathers).toHaveLength(0);
    expect(boss.pinkMode).toBe('feather_descend');
    const screenYBeforeDescent = boss.y - state.cameraY;
    updateGame(state, idle);
    expect(Math.abs((boss.y - state.cameraY) - screenYBeforeDescent)).toBeLessThanOrEqual(6);
    for (let i = 0; i < 80 && boss.pinkMode === 'feather_descend'; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('pre_dive');
    expect(boss.y - state.cameraY).toBeCloseTo(returnOffset, 0);
    for (let i = 0; i < 240 && boss.pinkMode !== 'stunned'; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('stunned');
    for (let i = 0; i < 120; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('flying');
  });

  it('dá três cargas de escudo, cada uma protege por exatamente 120 quadros e substitui o especial na luta', () => {
    const { state, boss } = startPinkBoss();
    state.player.invincibleFrames = 0;
    state.enemies = [];
    state.lasers = [];
    expect(state.bossShieldCharges).toBe(3);

    updateGame(state, { ...idle, coffeePressed: true });
    expect(state.bossShieldCharges).toBe(2);
    expect(state.player.invincibleFrames).toBe(120);
    expect(state.bossShieldFrames).toBe(120);
    expect(state.coffeeActive).toBe(false);
    boss.active = false;
    for (let i = 0; i < 119; i++) updateGame(state, idle);
    expect(state.player.invincibleFrames).toBe(1);
    updateGame(state, idle);
    expect(state.player.invincibleFrames).toBe(0);
    expect(state.bossShieldFrames).toBe(0);

    for (const remaining of [1, 0]) {
      boss.active = true;
      updateGame(state, { ...idle, coffeePressed: true });
      expect(state.bossShieldCharges).toBe(remaining);
      expect(state.player.invincibleFrames).toBe(120);
      boss.active = false;
      for (let i = 0; i < 120; i++) updateGame(state, idle);
      expect(state.player.invincibleFrames).toBe(0);
    }
    boss.active = true;
    updateGame(state, { ...idle, coffeePressed: true });
    expect(state.bossShieldCharges).toBe(0);
    expect(state.coffeeActive).toBe(false);
  });

  it('inicializa três cargas e ativa o escudo em todos os tipos de chefe', () => {
    const bossKinds: BossKind[] = ['alien', 'cat_king', 'orange_runner', 'pink_bird'];
    for (const kind of bossKinds) {
      const state = createInitialState();
      startBoss(state, kind);
      state.player.invincibleFrames = 0;
      expect(state.boss?.hp).toBe(9);
      expect(state.bossShieldCharges).toBe(3);
      updateGame(state, { ...idle, coffeePressed: true });
      expect(state.bossShieldCharges).toBe(2);
      expect(state.bossShieldFrames).toBe(120);
      expect(state.player.invincibleFrames).toBe(120);
      expect(state.coffeeActive).toBe(false);
    }
  });

  it('só mergulha após três filhotes derrotados, espera 2 segundos e fica vulnerável no chão por 2 segundos', () => {
    const { state, boss } = startPinkBoss();
    settlePlayer(state, boss);
    const groundY = state.player.y + state.player.height;
    boss.pinkEggsLaid = 3;
    boss.pinkChicksDefeated = 0;

    for (let i = 1; i <= 3; i++) {
      stompChick(state, boss, groundY);
      expect(boss.pinkChicksDefeated).toBe(i);
    }
    expect(boss.pinkMode).toBe('pre_dive');
    for (let i = 0; i < 179; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('pre_dive');
    updateGame(state, idle);
    expect(boss.pinkMode).toBe('dive_lock');
    updateGame(state, idle);
    expect(['dive', 'stunned']).toContain(boss.pinkMode);

    for (let i = 0; i < 20 && boss.pinkMode !== 'stunned'; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('stunned');
    expect(boss.y).toBe(floorYAt(state, boss.x, boss.y));
    expect(boss.vulnerableFrames).toBeGreaterThan(0);
    expect(boss.vulnerableFrames).toBeLessThanOrEqual(120);
    for (let i = 0; i < 119; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('stunned');
    updateGame(state, idle);
    expect(boss.pinkMode).toBe('flying');
  });

  it('cresce após o sexto dano e mantém o terremoto final até a queda da arara', () => {
    const { state, boss } = startPinkBoss();
    for (let i = 0; i < 6; i++) stompBoss(state);
    expect(boss.hp).toBe(3);
    expect(boss.stage).toBe(3);
    expect(boss.pinkMode).toBe('transform_rise');
    expect(boss.pinkSlamSequence).toBe(1);
    expect(boss.pinkGroundTiltDirection).toBeUndefined();
    expect(boss.vulnerableFrames).toBe(0);
    const heightBeforeTransform = boss.y;
    for (let i = 0; i < 100 && boss.pinkMode === 'transform_rise'; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('transform_grow');
    expect(boss.y).toBeLessThan(heightBeforeTransform);
    expect(boss.pinkTransformScale).toBeCloseTo(1);
    for (let i = 0; i < 90; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('transform_grow');
    expect(boss.pinkTransformScale).toBeGreaterThan(1);
    expect(boss.pinkTransformScale).toBeLessThan(1.55);
    for (let i = 0; i < 90; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('weight_windup');
    expect(boss.pinkTransformScale).toBeCloseTo(1.55);

    const firstDirection = boss.pinkSlamDirection;

    for (let i = 0; i < 48; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('weight_dive');
    for (let i = 0; i < 12 && boss.pinkMode !== 'weight_recover'; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('weight_recover');
    expect(boss.y).toBeCloseTo(tiltedFloorYAt(state, boss.x, firstDirection!, boss.y - TILE_SIZE * 3), 0);
    expect(boss.pinkGroundTiltDirection).toBe(firstDirection);
    expect(boss.vulnerableFrames).toBe(0);
    for (let i = 0; i < 24; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('flying');
    expect(boss.pinkSlamCyclePending).toBe(true);
    expect(boss.vulnerableFrames).toBe(0);
    expect(boss.eggs).toHaveLength(0);

    // Repeat the full egg/chick/feather cycle while the same side stays tilted.
    const chickX = boss.arenaLeftPx + 120;
    const cycleFloor = tiltedFloorYAt(state, chickX, firstDirection!, boss.y);
    boss.pinkEggsLaid = 3;
    boss.pinkChicksDefeated = 0;
    for (let i = 0; i < 3; i++) stompChick(state, boss, cycleFloor);
    expect(boss.pinkMode).toBe('feather_rise');
    for (let i = 0; i < 100 && boss.pinkMode === 'feather_rise'; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('feather_rain');
    boss.pinkFeatherRainFrames = 1;
    boss.feathers = [];
    boss.pinkFeatherReturnOffset = 180;
    boss.y = state.cameraY - 24;
    updateGame(state, idle);
    expect(boss.pinkMode).toBe('feather_descend');
    for (let i = 0; i < 50 && boss.pinkMode === 'feather_descend'; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('pre_dive');
    for (let i = 0; i < 240 && boss.pinkMode !== 'stunned'; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('stunned');
    expect(boss.pinkGroundTiltDirection).toBe(firstDirection);

    stompBoss(state);
    expect(boss.hp).toBe(2);
    expect(boss.pinkMode).toBe('weight_windup');
    const oppositeDirection = firstDirection === 1 ? -1 : 1;
    expect(boss.pinkSlamDirection).toBe(oppositeDirection);
    expect(boss.pinkSlamSequence).toBe(2);
    for (let i = 0; i < 48; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('weight_dive');
    for (let i = 0; i < 12 && boss.pinkMode !== 'weight_recover'; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('weight_recover');
    expect(boss.pinkGroundTiltDirection).toBe(oppositeDirection);
    for (let i = 0; i < 24; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('stunned');
    expect(boss.vulnerableFrames).toBeGreaterThan(0);

    stompBoss(state);
    expect(boss.hp).toBe(1);
    expect(boss.pinkMode).toBe('central_windup');
    expect(boss.pinkSlamSequence).toBe(3);
    for (let i = 0; i < 38; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('central_dive');
    for (let i = 0; i < 12 && boss.pinkMode !== 'central_tremor'; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('central_tremor');
    expect(boss.pinkGroundTiltDirection).toBeUndefined();

    // The first quake includes small automatic hops, then the bird returns to the sky.
    const player = state.player;
    player.x = boss.x - player.width / 2;
    player.y = floorYAt(state, player.x + player.width / 2, player.y) - player.height;
    player.vx = 0; player.vy = 0; player.isGrounded = true;
    player.invincibleFrames = 10000;
    let autoHops = 0;
    for (let i = 0; i < 89; i++) {
      const wasGrounded = player.isGrounded;
      updateGame(state, idle);
      if (wasGrounded && !player.isGrounded && player.vy < 0) autoHops++;
      expect(boss.pinkMode).toBe('central_tremor');
      expect(state.cameraShakeFrames).toBeGreaterThan(0);
    }
    expect(autoHops).toBeGreaterThan(2);
    expect(boss.pinkFinalDiveDone).toBe(false);
    updateGame(state, idle);
    expect(boss.pinkMode).toBe('sky_rise');
    for (let i = 0; i < 30 && boss.pinkMode === 'sky_rise'; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('sky_egg_aim');

    // Nine fast, giant eggs land one at a time, exactly every two seconds, and never hatch.
    let eggSequenceFrames = 0;
    let previousEggReleaseFrame: number | undefined;
    for (let count = 1; count <= 9; count++) {
      for (let i = 0; i < 121 && boss.pinkMode === 'sky_egg_aim'; i++) {
        updateGame(state, idle);
        eggSequenceFrames++;
      }
      expect(boss.pinkMode).toBe('sky_egg_fall');
      if (previousEggReleaseFrame !== undefined) {
        expect(eggSequenceFrames - previousEggReleaseFrame).toBe(120);
      }
      previousEggReleaseFrame = eggSequenceFrames;
      expect(boss.pinkSkyEggs).toHaveLength(1);
      expect(boss.pinkSkyEggs![0].giant).toBe(true);
      expect(boss.pinkSkyEggs![0].vy).toBeGreaterThanOrEqual(15);
      expect(boss.pinkSkyEggs![0].vy).toBeLessThan(16);
      const egg = boss.pinkSkyEggs![0];
      egg.y = floorYAt(state, egg.x, egg.y) - 40;
      updateGame(state, idle);
      eggSequenceFrames++;
      expect(state.cameraShakeFrames).toBeGreaterThan(0);
      expect(boss.pinkMode).toBe('sky_egg_aim');
      expect(boss.pinkSkyEggs).toHaveLength(0);
      expect(boss.pinkSkyEggsDropped).toBe(count);
      expect(boss.eggs).toHaveLength(0);
      expect(boss.copies).toHaveLength(0);
      if (count < 9) {
        for (let i = 0; i < 60; i++) {
          updateGame(state, idle);
          eggSequenceFrames++;
        }
        expect(state.cameraShakeFrames).toBeGreaterThan(0);
      }
    }

    for (let i = 0; i < 61 && boss.pinkMode === 'sky_egg_aim'; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('final_bird_windup');
    for (let i = 0; i < 180 && boss.pinkMode === 'final_bird_windup'; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('final_bird_dive');
    expect(boss.diveTargetX).toBeCloseTo(boss.x);
    boss.y = floorYAt(state, boss.x, boss.y) - 40;
    for (let i = 0; i < 4 && boss.pinkMode !== 'central_tremor'; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('central_tremor');
    expect(boss.pinkFinalDiveDone).toBe(true);
    expect(boss.vulnerableFrames).toBeGreaterThan(0);

    // The impact quake ends, while the fallen boss stays still and vulnerable.
    for (let i = 0; i < 60; i++) {
      updateGame(state, idle);
      expect(boss.pinkMode).toBe('central_tremor');
    }
    expect(state.cameraShakeFrames).toBe(0);

    // A manual input while grounded gets the normal, full jump impulse.
    player.y = floorYAt(state, player.x + player.width / 2, player.y) - player.height;
    player.vx = 0; player.vy = 0; player.isGrounded = true;
    updateGame(state, { ...idle, jump: true, jumpPressed: true });
    expect(player.isGrounded).toBe(false);
    expect(player.vy).toBeLessThan(JUMP_IMPULSE * 0.5);

    // The earthquake remains vulnerable for the final damaging stomp.
    stompBoss(state);
    expect(boss.hp).toBe(0);
    expect(boss.phase).toBe('defeated');
    expect(boss.pinkGroundTiltDirection).toBeUndefined();
  });

  it('não causa dano em área quando o ovo final atinge o chão e não gera filhote', () => {
    const { state, boss } = startPinkBoss();
    boss.stage = 3;
    boss.pinkMode = 'sky_egg_aim';
    boss.pinkModeTimer = 29;
    boss.pinkSkyEggsDropped = 0;
    boss.pinkSkyEggs = [];
    boss.attackTimer = 10000;

    const player = state.player;
    player.x = boss.arenaLeftPx + 120;
    player.y = floorYAt(state, player.x + player.width / 2, player.y) - player.height;
    player.vx = 0; player.vy = 0; player.isGrounded = true; player.invincibleFrames = 0;
    updateGame(state, idle);
    expect(boss.pinkMode).toBe('sky_egg_fall');
    expect(boss.pinkSkyEggs).toHaveLength(1);

    const egg = boss.pinkSkyEggs![0];
    player.x += 60; // ainda dentro do raio da explosão, mas fora da queda direta
    egg.y = floorYAt(state, egg.x, egg.y) - 40;
    updateGame(state, idle);

    expect(player.invincibleFrames).toBe(0);
    expect(boss.pinkSkyEggs).toHaveLength(0);
    expect(boss.eggs).toHaveLength(0);
    expect(boss.copies).toHaveLength(0);
    expect(boss.pinkBlastFrames ?? 0).toBe(0);
    expect(state.cameraShakeFrames ?? 0).toBe(0);
  });

  it('o ovo final ainda fere em colisão direta, mas não com a explosão distante', () => {
    const { state, boss } = startPinkBoss();
    boss.stage = 3;
    boss.pinkMode = 'sky_egg_aim';
    boss.pinkModeTimer = 29;
    boss.pinkSkyEggsDropped = 0;
    boss.pinkSkyEggs = [];
    boss.attackTimer = 10000;
    const player = state.player;
    player.x = boss.arenaLeftPx + 120;
    player.y = floorYAt(state, player.x + player.width / 2, player.y) - player.height;
    player.vx = 0; player.vy = 0; player.isGrounded = true; player.invincibleFrames = 0;
    updateGame(state, idle);
    const egg = boss.pinkSkyEggs![0];
    egg.y = player.y + player.height / 2 - 50;
    updateGame(state, idle);
    expect(player.invincibleFrames).toBeGreaterThan(0);
  });

  it('a arara acompanha mais diretamente por três segundos na altura dos ovos e mergulha onde parou', () => {
    const { state, boss } = startPinkBoss();
    boss.stage = 3;
    boss.pinkMode = 'pre_dive';
    boss.pinkModeTimer = 0;
    boss.x = (boss.arenaLeftPx + boss.arenaRightPx) / 2;
    boss.y = state.cameraY + 180;
    boss.pinkEggReleaseY = boss.y;
    boss.diveTargetX = boss.x;
    boss.attackTimer = 10000;

    const player = state.player;
    player.x = boss.x + 80;
    player.y = floorYAt(state, player.x + player.width / 2, player.y) - player.height;
    player.vx = 4.5; player.vy = 0; player.isGrounded = true;
    player.invincibleFrames = 10000;
    const bossStartX = boss.x;
    const eggReleaseY = boss.y;
    const playerStartX = player.x;

    updateGame(state, { ...idle, right: true, run: true });
    const bossFirstStep = boss.x - bossStartX;
    const playerFirstStep = player.x - playerStartX;
    expect(bossFirstStep).toBeGreaterThan(0);
    expect(bossFirstStep).toBeGreaterThan(2);
    expect(bossFirstStep).toBeLessThanOrEqual(2.2);
    expect(bossFirstStep).toBeLessThan(playerFirstStep);
    expect(boss.y).toBeGreaterThan(eggReleaseY);
    expect(boss.diveTargetX).toBeCloseTo(boss.x);

    for (let i = 1; i < 179; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('pre_dive');
    const trackedY = Math.max(state.cameraY + 90 + 72 * 1.55, player.y - 18);
    expect(Math.abs(boss.y - trackedY)).toBeLessThanOrEqual(6);
    updateGame(state, idle);
    expect(boss.pinkMode).toBe('dive_lock');
    const stoppedInAirX = boss.x;
    const stoppedInAirY = boss.y;
    expect(boss.diveTargetX).toBeCloseTo(stoppedInAirX);
    updateGame(state, idle);
    expect(boss.pinkMode).toBe('dive');
    expect(boss.x).toBeCloseTo(stoppedInAirX);
    expect(boss.y).toBe(stoppedInAirY);
  });

  it('acompanha verticalmente o jogador durante a perseguição aérea', () => {
    const { state, boss } = startPinkBoss();
    boss.stage = 3;
    boss.pinkMode = 'pre_dive';
    boss.pinkModeTimer = 0;
    boss.attackTimer = 10000;
    const player = state.player;
    player.y = floorYAt(state, player.x + player.width / 2, player.y) - player.height;
    player.vx = 0; player.vy = 0; player.isGrounded = true; player.invincibleFrames = 10000;
    const targetY = player.y - 18;
    boss.y = targetY - 120;
    const startingY = boss.y;

    for (let i = 0; i < 20; i++) updateGame(state, idle);

    expect(boss.y).toBeGreaterThan(startingY);
    expect(Math.abs(boss.y - targetY)).toBeLessThan(12);
  });

  it('continua perseguindo o protagonista na altura fixa de liberação dos ovos', () => {
    const { state, boss } = startPinkBoss();
    boss.stage = 3;
    boss.pinkMode = 'final_bird_windup';
    boss.pinkModeTimer = 0;
    boss.x = (boss.arenaLeftPx + boss.arenaRightPx) / 2;
    boss.y = state.cameraY + 135;
    boss.pinkEggReleaseY = boss.y;
    boss.vx = 0;
    boss.diveTargetX = boss.x;
    const player = state.player;
    player.x = boss.x + 80;
    player.vx = 0; player.vy = 0; player.isGrounded = true; player.invincibleFrames = 10000;
    const initialBirdX = boss.x;
    const eggReleaseY = boss.y;

    for (let i = 0; i < 60; i++) updateGame(state, idle);
    expect(player.vx).toBe(0);
    expect(boss.x).toBeGreaterThan(initialBirdX);
    expect(boss.y).toBe(eggReleaseY);
    for (let i = 60; i < 180 && boss.pinkMode === 'final_bird_windup'; i++) updateGame(state, idle);
    expect(boss.pinkMode).toBe('final_bird_dive');
    expect(boss.y).toBe(eggReleaseY);
    expect(boss.diveTargetX).toBeCloseTo(boss.x);
  });

  it('puxa com mais força quem fica parado e faz ovos e penas colidirem com o chão inclinado', () => {
    const { state, boss } = startPinkBoss();
    for (let i = 0; i < 6; i++) stompBoss(state);
    boss.stage = 3;
    boss.pinkMode = 'flying';
    boss.pinkGroundTiltDirection = 1;
    boss.pinkEggsLaid = 0;
    boss.pinkChicksDefeated = 0;
    boss.attackTimer = 10000;

    const eggX = boss.arenaRightPx - 140;
    const eggFloor = tiltedFloorYAt(state, eggX, 1, boss.y - TILE_SIZE * 3);
    boss.eggs = [{ x: eggX, y: eggFloor - 12, vx: 0, vy: 1.8, kind: 'egg', life: 300, spin: 0 }];
    const featherX = boss.arenaRightPx - 200;
    const featherFloor = tiltedFloorYAt(state, featherX, 1, boss.y - TILE_SIZE * 3);
    boss.feathers = [{ x: featherX, y: featherFloor - 11, vx: 0, vy: 2, kind: 'feather', life: 360, spin: 0 }];

    const player = state.player;
    const pivotX = state.cameraX + CANVAS_WIDTH / 2;
    player.x = pivotX - player.width / 2;
    const centerFloor = tiltedFloorYAt(state, pivotX, 1, player.y + player.height - 1);
    player.y = centerFloor - player.height;
    player.vx = 0; player.vy = 0; player.isGrounded = true;
    player.invincibleFrames = 10000;
    const xBeforeSlide = player.x;

    updateGame(state, idle);
    expect(boss.eggs).toHaveLength(0);
    expect(boss.copies).toHaveLength(1);
    expect(boss.copies![0].width).toBe(34);
    expect(boss.copies![0].height).toBe(32);
    expect(boss.feathers).toHaveLength(0);
    for (let i = 0; i < 19; i++) updateGame(state, idle);
    expect(player.x).toBeGreaterThan(xBeforeSlide);
    expect(player.x - xBeforeSlide).toBeCloseTo(16, 2);
    expect(player.vx).toBe(0);

    const walkStartX = player.x;
    const walkStartY = player.y;
    for (let i = 0; i < 8; i++) {
      updateGame(state, { ...idle, right: true });
      expect(player.isGrounded).toBe(true);
    }
    expect(player.x).toBeGreaterThan(walkStartX);
    expect(Math.abs(player.y - walkStartY)).toBeLessThan(10);
    const playerFloor = tiltedFloorYAt(state, player.x + player.width / 2, 1, player.y + player.height - 1);
    expect(Math.abs(player.y + player.height - playerFloor)).toBeLessThan(3);
  });

  it('atravessa o meio da arena sem ser empurrado para trás nos dois sentidos da inclinação', () => {
    for (const direction of [1, -1] as const) {
      const { state, boss } = startPinkBoss();
      for (let i = 0; i < 6; i++) stompBoss(state);
      boss.stage = 3;
      boss.pinkMode = 'flying';
      boss.pinkGroundTiltDirection = direction;
      boss.attackTimer = 10000;

      const player = state.player;
      player.x = boss.arenaLeftPx + 120;
      player.y = tiltedFloorYAt(state, player.x + player.width / 2, direction, player.y) - player.height;
      player.vx = 0; player.vy = 0; player.isGrounded = true;
      player.invincibleFrames = 10000;

      let crossedCenter = false;
      for (let i = 0; i < 180; i++) {
        const previousX = player.x;
        updateGame(state, { ...idle, right: true });
        expect(player.x).toBeGreaterThanOrEqual(previousX - 0.01);
        expect(player.isGrounded).toBe(true);
        if (player.x > boss.arenaLeftPx + CANVAS_WIDTH / 2 + 80) {
          crossedCenter = true;
          break;
        }
      }
      expect(crossedCenter).toBe(true);
    }
  });

  it('anda mais devagar subindo a inclinação e mais rápido descendo', () => {
    for (const slopeDirection of [1, -1] as const) {
      const distanceAfterFrames = (movementDirection: 1 | -1) => {
        const { state, boss } = startPinkBoss();
        for (let i = 0; i < 6; i++) stompBoss(state);
        boss.stage = 3;
        boss.pinkMode = 'flying';
        boss.pinkGroundTiltDirection = slopeDirection;
        boss.attackTimer = 10000;

        const player = state.player;
        const startX = state.cameraX + CANVAS_WIDTH / 2 - player.width / 2;
        player.x = startX;
        player.y = tiltedFloorYAt(state, startX + player.width / 2, slopeDirection, player.y) - player.height;
        player.vx = 0; player.vy = 0; player.isGrounded = true;
        player.invincibleFrames = 10000;
        for (let i = 0; i < 30; i++) {
          updateGame(state, { ...idle, left: movementDirection < 0, right: movementDirection > 0 });
          expect(player.isGrounded).toBe(true);
        }
        return Math.abs(player.x - startX);
      };

      const downhillDistance = distanceAfterFrames(slopeDirection);
      const uphillDistance = distanceAfterFrames(-slopeDirection);
      expect(downhillDistance).toBeGreaterThan(uphillDistance * 1.25);
    }
  });

  it('pula e aterrissa nas duas inclinações, sem suspender durante a caminhada', () => {
    for (const direction of [1, -1] as const) {
      const { state, boss } = startPinkBoss();
      for (let i = 0; i < 6; i++) stompBoss(state);
      boss.stage = 3;
      boss.pinkMode = 'flying';
      boss.pinkGroundTiltDirection = direction;
      boss.pinkEggsLaid = 0;
      boss.pinkChicksDefeated = 0;
      boss.attackTimer = 10000;

      const player = state.player;
      player.x = boss.arenaLeftPx + 200;
      const footX = player.x + player.width / 2;
      player.y = tiltedFloorYAt(state, footX, direction, player.y) - player.height;
      player.vx = 0; player.vy = 0; player.isGrounded = true;
      player.invincibleFrames = 10000;

      updateGame(state, { ...idle, jump: true, jumpPressed: true });
      expect(player.isGrounded).toBe(false);
      let landed = false;
      for (let i = 0; i < 120; i++) {
        updateGame(state, idle);
        if (player.isGrounded) { landed = true; break; }
      }
      expect(landed).toBe(true);
      const landingFloor = tiltedFloorYAt(state, player.x + player.width / 2, direction, player.y);
      expect(Math.abs(player.y + player.height - landingFloor)).toBeLessThan(3);

      const walkDirection = direction > 0 ? 1 : -1;
      for (let i = 0; i < 8; i++) {
        updateGame(state, { ...idle, right: walkDirection > 0, left: walkDirection < 0 });
        expect(player.isGrounded).toBe(true);
      }
    }
  });

  it('vira para o alvo antes do mergulho e mantém o lado do sprite durante a queda', () => {
    const { state, boss } = startPinkBoss();
    boss.x = (boss.arenaLeftPx + boss.arenaRightPx) / 2;
    boss.vx = 0;
    boss.pinkMode = 'pre_dive';
    boss.pinkModeTimer = 179;
    state.player.x = boss.x - 80;
    state.player.vx = -4.5;

    updateGame(state, idle);
    expect(boss.pinkMode).toBe('dive_lock');
    updateGame(state, idle);
    expect(boss.pinkMode).toBe('dive');
    expect(boss.pinkFacing).toBe(-1);
    boss.diveTargetX = boss.x + 150;
    updateGame(state, idle);
    expect(boss.pinkFacing).toBe(-1);
  });

  it('mantém ovos pequenos e filhotes no tamanho normal na fase final ampliada', () => {
    const { state, boss } = startPinkBoss();
    for (let i = 0; i < 6; i++) stompBoss(state);
    expect(boss.stage).toBe(3);

    const floorY = floorYAt(state, boss.x, boss.y);
    boss.pinkMode = 'flying';
    boss.pinkModeTimer = 0;
    boss.pinkEggsLaid = 3;
    boss.pinkChicksDefeated = 0;
    boss.attackTimer = 10000;
    boss.copies = [];
    boss.eggs = [{ x: boss.x, y: floorY - 20, vx: 0, vy: 1.8, kind: 'egg', life: 300, spin: 0 }];
    for (let i = 0; i < 4; i++) updateGame(state, idle);

    expect(boss.copies).toHaveLength(1);
    expect(boss.copies![0].width).toBe(34);
    expect(boss.copies![0].height).toBe(32);
  });

  it('não fere o jogador que pousa no chefe ampliado enquanto está vulnerável', () => {
    const { state, boss } = startPinkBoss();
    boss.stage = 3;
    boss.pinkMode = 'stunned';
    boss.vulnerableFrames = 120;
    boss.hitInvincible = 0;
    boss.y = floorYAt(state, boss.x, boss.y);
    state.player.invincibleFrames = 0;
    state.player.x = boss.x + 75;
    state.player.y = boss.y - 72 * 1.55 - state.player.height + 5;
    state.player.vy = 4;
    state.player.isGrounded = false;
    const hpBefore = boss.hp;
    const livesBefore = state.lives;

    updateGame(state, idle);

    expect(boss.hp).toBe(hpBefore - 1);
    expect(state.lives).toBe(livesBefore);
    expect(state.player.vy).toBeLessThan(0);
  });

  it('conta o pisão na borda da asa grande quando a chefe está caída, sem ferir o jogador', () => {
    const { state, boss } = startPinkBoss();
    boss.stage = 3;
    boss.pinkMode = 'stunned';
    boss.vulnerableFrames = 120;
    boss.hitInvincible = 0;
    boss.y = floorYAt(state, boss.x, boss.y);
    state.player.invincibleFrames = 0;
    state.player.x = boss.x + 100;
    state.player.y = boss.y - 72 * 1.55 - state.player.height + 5;
    state.player.vy = 4;
    state.player.isGrounded = false;
    const hpBefore = boss.hp;
    const livesBefore = state.lives;

    updateGame(state, idle);

    expect(boss.hp).toBe(hpBefore - 1);
    expect(state.lives).toBe(livesBefore);
    expect(state.player.vy).toBeLessThan(0);
  });

  it('deixa o jogador pular na cabeça do chefe ampliado sem dano fora da janela vulnerável', () => {
    const { state, boss } = startPinkBoss();
    boss.stage = 3;
    boss.pinkMode = 'flying';
    boss.pinkEggsLaid = 3;
    boss.attackTimer = 10000;
    boss.vx = 0;
    state.player.invincibleFrames = 10000;
    updateGame(state, idle);
    state.player.invincibleFrames = 0;
    state.player.x = boss.x - state.player.width / 2;
    state.player.y = boss.y - 72 * 1.55 - state.player.height + 5;
    state.player.vy = 4;
    state.player.isGrounded = false;
    const hpBefore = boss.hp;
    const livesBefore = state.lives;

    updateGame(state, idle);

    expect(boss.hp).toBe(hpBefore);
    expect(state.lives).toBe(livesBefore);
    expect(state.player.vy).toBeLessThan(0);
  });

  it('protege o jogador por alguns quadros no rebote após pisar na cabeça ou asa', () => {
    const { state, boss } = startPinkBoss();
    boss.stage = 3;
    boss.pinkMode = 'stunned';
    boss.vulnerableFrames = 120;
    boss.hitInvincible = 30;
    boss.y = floorYAt(state, boss.x, boss.y);
    state.player.invincibleFrames = 0;
    state.player.x = boss.x + 68;
    state.player.y = boss.y - 72 * 1.55 - state.player.height + 18;
    state.player.vy = 4;
    state.player.isGrounded = false;
    const livesBefore = state.lives;

    updateGame(state, idle);
    expect(boss.pinkStompGraceFrames).toBeGreaterThan(0);
    expect(state.player.vy).toBeLessThan(0);
    expect(state.lives).toBe(livesBefore);

    updateGame(state, idle);
    expect(state.lives).toBe(livesBefore);
  });

  it('não fere o jogador por contato enquanto a forma final ampliada permanece voando', () => {
    const { state, boss } = startPinkBoss();
    boss.stage = 3;
    boss.pinkMode = 'flying';
    boss.pinkEggsLaid = 3;
    boss.attackTimer = 10000;
    boss.vx = 2.4;
    state.player.invincibleFrames = 0;
    state.player.x = boss.x + 70;
    state.player.y = boss.y - 32;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.isGrounded = false;
    const livesBefore = state.lives;

    updateGame(state, idle);

    expect(boss.pinkMode).toBe('flying');
    expect(state.lives).toBe(livesBefore);
  });

  it('protege o jogador no sexto acerto que transforma o chefe rosa na fase final ampliada', () => {
    const { state, boss } = startPinkBoss();
    for (let i = 0; i < 5; i++) stompBoss(state);
    expect(boss.hp).toBe(4);
    expect(boss.stage).toBe(2);
    const livesBefore = state.lives;

    stompBoss(state);

    expect(boss.hp).toBe(3);
    expect(boss.stage).toBe(3);
    expect(state.player.invincibleFrames).toBeGreaterThan(0);
    expect(state.lives).toBe(livesBefore);
    for (let i = 0; i < 8; i++) updateGame(state, idle);
    expect(state.lives).toBe(livesBefore);
  });
});
