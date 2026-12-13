import { beforeEach, describe, expect, it } from 'vitest';
import {
  CITY_ARRIVAL_MESSAGES, CITY_TUNNEL_EXIT, CITY_TUNNEL_EXIT_SECONDS,
  CITY_TUNNEL_START, cityArrivalPosition, initialCityArrivalPhase, markCityArrivalSeen, shouldShowCityArrival,
} from './cityArrival';
import { walkableAt } from './worldMap';

const mapPoint = (x: number, y: number) => ({ x: x * 1402 / 954, y: y * 1122 / 768 });

describe('first city arrival through the tunnel', () => {
  beforeEach(() => localStorage.clear());

  it('plays once for each account and never repeats after both messages', () => {
    expect(shouldShowCityArrival('account-a')).toBe(true);
    expect(shouldShowCityArrival('account-b')).toBe(true);
    markCityArrivalSeen('account-a');
    expect(shouldShowCityArrival('account-a')).toBe(false);
    expect(shouldShowCityArrival('account-b')).toBe(true);
  });

  it('does not block movement with the first-visit intro in cooperative city mode', () => {
    expect(initialCityArrivalPhase('account-new')).toBe('exiting');
    expect(initialCityArrivalPhase('account-new', true)).toBeNull();
    expect(shouldShowCityArrival('account-new')).toBe(true);
  });

  it('moves João from inside the tunnel to the street in 2.4 seconds', () => {
    expect(cityArrivalPosition(0)).toEqual(CITY_TUNNEL_START);
    expect(cityArrivalPosition(CITY_TUNNEL_EXIT_SECONDS / 2).y).toBeGreaterThan(CITY_TUNNEL_START.y);
    expect(cityArrivalPosition(CITY_TUNNEL_EXIT_SECONDS)).toEqual(CITY_TUNNEL_EXIT);
    expect(CITY_ARRIVAL_MESSAGES.message1).toBe('Você precisa deter os gatos e salvar seus amigos.');
    expect(CITY_ARRIVAL_MESSAGES.message2).toBe('Explore a cidade e ache as fases.');
  });

  it('keeps the whole tunnel entrance and exit walkable', () => {
    for (const [x, y] of [[490, 25], [490, 45], [490, 65], [490, 85]]) {
      const p = mapPoint(x, y);
      expect(walkableAt(p.x, p.y)).toBe(true);
    }
  });
});
