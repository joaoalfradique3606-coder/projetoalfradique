import { describe, expect, it } from 'vitest';
import { createInitialState } from './level';
import { updateGame } from './engine';
import { TILE_SIZE } from './constants';
import type { InputState } from './types';

const idle: InputState = {
  left: false, right: false, jump: false, run: false,
  shoot: false, shootPressed: false, jumpPressed: false, coffeePressed: false,
};

describe('gato-rei sombrio', () => {
  it('ativa pela caveirinha verde com 4 de 9 de vida e remove os poderes', () => {
    const state = createInitialState();
    const col = Math.floor((state.player.x + state.player.width / 2) / TILE_SIZE);
    state.tiles[0][col] = { type: 'cat_boss_trigger' };
    state.player.power = 'fire';
    state.coffeeActive = true;
    state.coffeeTimer = 300;

    updateGame(state, idle);

    expect(state.boss?.kind).toBe('cat_king');
    expect(state.boss?.hp).toBe(4);
    expect(state.boss?.active).toBe(true);
    expect(state.player.power).toBe('small');
    expect(state.coffeeActive).toBe(false);
    expect(state.tiles[0][col].type).toBe('empty');
  });

  it('mantém a paralisação separada do movimento normal do jogador', () => {
    const state = createInitialState();
    const col = Math.floor((state.player.x + state.player.width / 2) / TILE_SIZE);
    state.tiles[0][col] = { type: 'cat_boss_trigger' };
    updateGame(state, idle);
    state.boss!.paralyzeFrames = 10;
    state.player.vx = 4;
    updateGame(state, { ...idle, right: true });
    expect(state.player.vx).toBe(0);
  });

  it('lança o cajado e inicia o retorno para a mão do Gato-Rei', () => {
    const state = createInitialState();
    const col = Math.floor((state.player.x + state.player.width / 2) / TILE_SIZE);
    state.tiles[0][col] = { type: 'cat_boss_trigger' };
    updateGame(state, idle);

    let sawReturningStaff = false;
    for (let i = 0; i < 360; i++) {
      state.player.invincibleFrames = 10;
      updateGame(state, idle);
      if (state.boss?.orbs.some(o => o.kind === 'staff' && o.returning)) sawReturningStaff = true;
    }

    expect(sawReturningStaff).toBe(true);
  });
});
