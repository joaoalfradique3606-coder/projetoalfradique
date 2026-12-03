import { describe, expect, it } from 'vitest';
import { collisionMove, recoil } from './cityTransit';
import { CITY_CARS, carAt } from './cityObstacles';
import { walkableAt } from './worldMap';

const point = (x: number, y: number) => ({ x: x * 1402 / 954, y: y * 1122 / 768 });

describe('city street and car collisions', () => {
  it('opens the width of visible asphalt instead of just the road centre', () => {
    for (const [x, y] of [[357, 260], [380, 260], [392, 600], [416, 600], [450, 347], [450, 373]]) {
      const p = point(x, y);
      expect(walkableAt(p.x, p.y)).toBe(true);
    }
  });
  it('keeps building interiors blocked', () => {
    const p = point(480, 420);
    expect(walkableAt(p.x, p.y)).toBe(false);
  });
  it('blocks every traced parked car', () => {
    for (const car of CITY_CARS) expect(walkableAt(car.x, car.y)).toBe(false);
  });
  it('detects contact, moves back slightly, and never crosses a car', () => {
    const car = CITY_CARS[8];
    const start = { x: car.x - car.w / 2 - 6, y: car.y };
    expect(walkableAt(start.x, start.y)).toBe(true);
    const hit = collisionMove(start, 50, 0);
    expect(hit.collision).toBe('car');
    expect(carAt(hit.point.x, hit.point.y)).toBeUndefined();
    const back = recoil(hit.point, 1, 0);
    expect(back.x).toBeCloseTo(hit.point.x - 20);
    expect(walkableAt(back.x, back.y)).toBe(true);
  });
  it('slides along a street edge without entering a building', () => {
    const start = point(416, 600);
    const result = collisionMove(start, 20, 10);
    expect(result.collision).toBe('wall');
    expect(result.point.y).toBeGreaterThan(start.y);
    expect(walkableAt(result.point.x, result.point.y)).toBe(true);
  });
});
