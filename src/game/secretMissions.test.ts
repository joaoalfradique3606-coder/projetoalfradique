import { beforeEach, describe, expect, it } from 'vitest';
import { SECRET_MISSIONS, loadSecretMissionState, recordSecretMissionRun, unlockSecretMissions } from './secretMissions';

describe('secret missions', () => {
  beforeEach(() => localStorage.clear());

  it('defines nine missions and unlocks the area with zero keys initially', () => {
    expect(SECRET_MISSIONS).toHaveLength(9);
    const state = unlockSecretMissions('player-1');
    expect(state.unlocked).toBe(true);
    expect(state.keys).toBe(0);
  });

  it('records coins, cat kills and awards each completed mission once', () => {
    unlockSecretMissions('player-1');
    const state = recordSecretMissionRun('player-1', {
      coins: 500, catKills: 30, enemyKills: 0, score: 0,
      completedLevel: false, bossDefeated: false, gotStar: false,
    });
    expect(state.progress.coins).toBe(500);
    expect(state.progress.cats).toBe(30);
    expect(state.keys).toBe(2);
    expect(loadSecretMissionState('player-1').keys).toBe(2);
  });
});
