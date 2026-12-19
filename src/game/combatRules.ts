import type { Enemy, Player } from './types';

export const DAMAGE_FLASH_FRAMES = 60;
export const DAMAGE_INVINCIBLE_FRAMES = 90;
export const SPECIAL_DURATION_FRAMES = 1800;
export const SPECIAL_COOLDOWN_FRAMES = 1800;

export function isEnemyOnScreen(
  enemy: Pick<Enemy, 'x' | 'y' | 'width' | 'height'>,
  cameraX: number,
  cameraY: number,
  viewportWidth: number,
  viewportHeight: number,
) {
  return enemy.x + enemy.width > cameraX && enemy.x < cameraX + viewportWidth &&
    enemy.y + enemy.height > cameraY && enemy.y < cameraY + viewportHeight;
}

export function isIndestructibleEnemy(enemy: Pick<Enemy, 'type'>) {
  return enemy.type === 'robot_cat' || enemy.type === 'car' || enemy.type === 'gray_chaser';
}

export function defeatEnemy(enemy: Enemy, deathTimer = 30) {
  if (enemy.isDead || isIndestructibleEnemy(enemy)) return false;
  enemy.isDead = true;
  enemy.deathTimer = deathTimer;
  return true;
}

export function rewardEnemyDefeat(
  state: { tempCoins: number; score: number },
  enemy: Enemy,
) {
  if (!enemy.isDead || enemy.coinAwarded || isIndestructibleEnemy(enemy)) return false;
  enemy.coinAwarded = true;
  state.tempCoins += 1;
  state.score += 50;
  return true;
}

export function damagePlayerHeart(player: Player, lives: number, sourceX = player.x, unlimitedLives = false) {
  if (player.isDead || player.invincibleFrames > 0) return { lives, damaged: false };
  const remaining = unlimitedLives ? lives : Math.max(0, lives - 1);
  const direction = player.x + player.width / 2 < sourceX ? -1 : 1;
  player.vx = direction * 6;
  player.vy = -6;
  player.isJumping = true;
  player.isGrounded = false;
  player.invincibleFrames = DAMAGE_INVINCIBLE_FRAMES;
  if (remaining === 0) {
    player.isDead = true;
    player.deathAnimFrame = 0;
    player.invincibleFrames = 0;
    player.vy = -10;
  }
  return { lives: remaining, damaged: true };
}

export function killPlayerByPit(player: Player) {
  if (player.isDead) return false;
  player.isDead = true;
  player.deathAnimFrame = 50;
  player.invincibleFrames = 0;
  player.vx = 0;
  player.vy = 0;
  return true;
}

export function getSpecialBarFill(
  coffeeActive: boolean,
  coffeeTimer: number,
  coffeeCooldown: number,
  maxTimer = SPECIAL_DURATION_FRAMES,
  maxCooldown = SPECIAL_COOLDOWN_FRAMES,
) {
  if (coffeeActive) {
    if (coffeeTimer > maxTimer) return 1;
    return Math.max(0, Math.min(1, coffeeTimer / maxTimer));
  }
  return Math.max(0, Math.min(1, 1 - coffeeCooldown / maxCooldown));
}
