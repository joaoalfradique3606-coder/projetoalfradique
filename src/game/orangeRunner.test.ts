import { describe, expect, it } from 'vitest';
import { createInitialState } from './level';
import { startBoss, updateGame } from './engine';
import type { GameState, InputState } from './types';

const idle: InputState = {
  left: false, right: false, jump: false, run: false,
  shoot: false, shootPressed: false, jumpPressed: false, coffeePressed: false,
};

function startOrangeBoss() {
  const state = createInitialState();
  startBoss(state, 'orange_runner');
  const boss = state.boss!;
  boss.introTimer = 0;
  boss.phase = 'idle';
  boss.orangeFirstRun = false;
  boss.orangeManeuver = 'straight';
  boss.orangeManeuverDone = false;
  return { state, boss };
}

function finishOnePass(state: GameState) {
  const boss = state.boss!;
  boss.x = boss.arenaRightPx + 63;
  boss.vx = 1;
  boss.orangeManeuver = 'straight';
  boss.orangeManeuverDone = false;
  state.player.invincibleFrames = 1000;
  updateGame(state, idle);
}

describe('chefe corredor laranja', () => {
  it('repete 2–4 passagens vermelhas para cada passagem laranja', () => {
    const { state, boss } = startOrangeBoss();
    boss.orangeForm = 'red';
    boss.orangeRedPassesRemaining = 3;
    boss.orangePassArmed = true;

    finishOnePass(state);
    expect(boss.orangeForm).toBe('red');
    expect(boss.orangeRedPassesRemaining).toBe(2);
    finishOnePass(state);
    expect(boss.orangeRedPassesRemaining).toBe(1);
    finishOnePass(state);
    expect(boss.orangeForm).toBe('orange');
    expect(boss.orangeOrangePassesRemaining).toBe(1);

    finishOnePass(state);
    expect(boss.orangeForm).toBe('red');
    expect(boss.orangeRedPassesRemaining).toBeGreaterThanOrEqual(2);
    expect(boss.orangeRedPassesRemaining).toBeLessThanOrEqual(4);
    expect(boss.orangePassArmed).toBe(true);
  });

  it('alterna uma passagem normal com uma manobra especial aleatória, sem especiais consecutivas', () => {
    const { state, boss } = startOrangeBoss();
    boss.orangeNextManeuverNormal = false;

    finishOnePass(state);
    expect(['reverse', 'jump', 'dash']).toContain(boss.orangeManeuver);
    finishOnePass(state);
    expect(boss.orangeManeuver).toBe('straight');
    finishOnePass(state);
    expect(['reverse', 'jump', 'dash']).toContain(boss.orangeManeuver);
  });

  it('mantém o gato parado enquanto o pneu quica até sair da arena', () => {
    const { state, boss } = startOrangeBoss();
    const bossX = boss.x;
    const ground = boss.y;
    boss.orangeTire = {
      x: boss.arenaLeftPx + 400,
      y: ground - 29,
      vx: 6.4,
      vy: -9.5,
      spin: 0,
      life: 600,
    };

    for (let i = 0; i < 45; i++) {
      state.player.invincibleFrames = 1000;
      updateGame(state, idle);
    }

    expect(boss.x).toBe(bossX);
    expect(boss.orangeTire).toBeDefined();
    expect(boss.orangeTire!.y).toBeLessThan(ground - 29);
    expect(boss.orangeTire!.vy).toBeLessThan(0);

    boss.orangeTire!.x = boss.arenaRightPx - 58 + 54;
    boss.orangeTire!.vx = 6.4;
    boss.vx = 1;
    state.player.invincibleFrames = 1000;
    updateGame(state, idle);

    expect(boss.orangeTire).toBeUndefined();
    expect(boss.x).toBeGreaterThan(bossX);
  });
});
