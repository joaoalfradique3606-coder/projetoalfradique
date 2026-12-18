import type { AllyBirdState, Player } from './types';

export interface FollowerPoint {
  x: number;
  y: number;
}

export type FollowerDirection = 'up' | 'down' | 'left' | 'right';

export function createAllyBird(player: Player): AllyBirdState {
  const target = stageBirdTarget(player);
  return { ...target, facing: player.facing, hoverPhase: 0 };
}

export function updateAllyBird(bird: AllyBirdState, player: Player, deltaSeconds = 1 / 60): AllyBirdState {
  const target = stageBirdTarget(player);
  const point = followPoint(bird, target, deltaSeconds, 7.5, 220);
  return {
    ...bird,
    ...point,
    facing: player.facing,
    hoverPhase: bird.hoverPhase + Math.max(0, deltaSeconds) * 8,
  };
}

function stageBirdTarget(player: Player): FollowerPoint {
  return {
    x: player.x + player.width / 2 - player.facing * 34,
    y: player.y + player.height * 0.46 - 8,
  };
}

export function worldBirdTarget(x: number, y: number, direction: FollowerDirection, gap = 26): FollowerPoint {
  if (direction === 'down') return { x, y: y - gap };
  if (direction === 'up') return { x, y: y + gap };
  if (direction === 'left') return { x: x + gap, y };
  return { x: x - gap, y };
}

export function followPoint(
  current: FollowerPoint,
  target: FollowerPoint,
  deltaSeconds: number,
  followRate = 7.5,
  snapDistance = 220,
): FollowerPoint {
  const distance = Math.hypot(target.x - current.x, target.y - current.y);
  if (distance > snapDistance) return { ...target };
  const blend = 1 - Math.exp(-followRate * Math.max(0, deltaSeconds));
  return {
    x: current.x + (target.x - current.x) * blend,
    y: current.y + (target.y - current.y) * blend,
  };
}
