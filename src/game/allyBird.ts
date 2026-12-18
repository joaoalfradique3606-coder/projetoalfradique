import type { AllyBirdState, Player } from './types';

export interface FollowerPoint {
  x: number;
  y: number;
}

export type FollowerDirection = 'up' | 'down' | 'left' | 'right';

export function createAllyBird(player: Player): AllyBirdState {
  const target = stageBirdTarget(player, 0);
  return { ...target, facing: player.facing, hoverPhase: 0 };
}

export function updateAllyBird(bird: AllyBirdState, player: Player, deltaSeconds = 1 / 60): AllyBirdState {
  const hoverPhase = bird.hoverPhase + Math.max(0, deltaSeconds) * 0.75;
  const target = stageBirdTarget(player, hoverPhase);
  const point = followPoint(bird, target, deltaSeconds, 2.4, 360);
  return {
    ...bird,
    ...point,
    facing: player.facing,
    hoverPhase,
  };
}

function stageBirdTarget(player: Player, phase: number): FollowerPoint {
  return {
    x: player.x + player.width / 2 - player.facing * 86 + Math.sin(phase * 0.48) * 132,
    y: player.y + player.height / 2 - 30 + Math.sin(phase * 0.63) * 75,
  };
}

export function worldBirdTarget(x: number, y: number, direction: FollowerDirection, gap = 26): FollowerPoint {
  if (direction === 'down') return { x, y: y - gap };
  if (direction === 'up') return { x, y: y + gap };
  if (direction === 'left') return { x: x + gap, y };
  return { x: x - gap, y };
}

export function worldBirdOrbitTarget(x: number, y: number, direction: FollowerDirection, phase: number): FollowerPoint {
  const offsets: Record<FollowerDirection, FollowerPoint> = {
    up: { x: 0, y: 12 },
    down: { x: 0, y: -20 },
    left: { x: 16, y: -8 },
    right: { x: -16, y: -8 },
  };
  const lead = offsets[direction];
  return {
    x: x + lead.x + Math.cos(phase * 0.72) * 42,
    y: y + lead.y + Math.sin(phase) * 28,
  };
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
