import { afterEach, describe, expect, it } from 'vitest';
import { createInitialState, setActiveLevelMap } from './level';
import { startBoss, updateGame, GRAY_PARROT_ROTATION_FRAMES } from './engine';
import type { InputState } from './types';

const idle: InputState = {
  left: false, right: false, jump: false, run: false,
  shoot: false, shootPressed: false, jumpPressed: false, coffeePressed: false,
};

const phaseEightMap = [
  ...Array.from({ length: 16 }, () => '.'.repeat(60)),
  '.S............................K.............................',
  'G'.repeat(60), 'G'.repeat(60), 'G'.repeat(60),
];

afterEach(() => setActiveLevelMap(null));

describe('PAPAGAIO_CINZA', () => {
  it('não causa dano no estado tornado da segunda parte', () => {
    setActiveLevelMap(phaseEightMap);
    const state = createInitialState();
    startBoss(state, 'gray_parrot');
    const boss = state.boss!;
    boss.introTimer = 0;
    boss.grayMode = 'tornado_hit';
    boss.grayTornadoFrames = 10;
    boss.x = state.player.x + state.player.width / 2;
    boss.y = state.player.y + state.player.height;
    state.player.vy = 0;
    const lives = state.lives;

    updateGame(state, idle);

    expect(state.lives).toBe(lives);
  });

  it('mantém a saída em tornado sem dano e conclui a rotação em 180 frames invertida', () => {
    setActiveLevelMap(phaseEightMap);
    const state = createInitialState();
    startBoss(state, 'gray_parrot');
    const boss = state.boss!;
    boss.introTimer = 0;
    boss.grayMode = 'map_rotating';
    boss.grayRotationFrames = GRAY_PARROT_ROTATION_FRAMES;
    boss.grayMapRotation = 0;
    const lives = state.lives;

    for (let frame = 0; frame < GRAY_PARROT_ROTATION_FRAMES; frame++) {
      state.player.invincibleFrames = 0;
      updateGame(state, idle);
    }

    expect(GRAY_PARROT_ROTATION_FRAMES).toBe(180);
    expect(boss.grayRotationFrames).toBe(0);
    expect(boss.grayMapRotation).toBe(Math.PI);
    expect(boss.grayMode).toBe('tornado_exit');
    expect(state.lives).toBe(lives);
  });
});
