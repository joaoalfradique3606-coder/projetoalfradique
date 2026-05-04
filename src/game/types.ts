export type PowerState = 'small' | 'big' | 'fire' | 'coffee' | 'acting' | 'parrot';

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  facing: 1 | -1;
  isGrounded: boolean;
  isJumping: boolean;
  jumpHoldFrames: number;
  power: PowerState;
  invincibleFrames: number;
  isDead: boolean;
  deathAnimFrame: number;
}

export type TileType = 
  | 'empty' | 'ground' | 'brick' | 'question' 
  | 'question_used' | 'pipe_tl' | 'pipe_tr' | 'pipe_bl' | 'pipe_br'
  | 'flag_pole' | 'flag_top' | 'star' | 'invisible'
  | 'spring' | 'spikes';

export interface Tile {
  type: TileType;
  content?: 'coin' | 'mushroom' | 'fireflower' | 'star' | 'coffee';
  broken?: boolean;
}

export type EnemyType = 'goomba' | 'koopa' | 'car';

export interface Enemy {
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  isDead: boolean;
  deathTimer: number;
  isShell?: boolean;
  shellMoving?: boolean;
  // Movement direction visual (for cats): 1 = forward (current facing), -1 = walking backward
  walkDir?: 1 | -1;
  // Spring bounce visual cooldown
}

export interface Coin {
  x: number;
  y: number;
  collected: boolean;
}

export interface Fireball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  bounces: number;
  active: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface PowerUp {
  type: 'mushroom' | 'fireflower' | 'coffee';
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
  emerging: boolean;
  emergeY: number;
}

export interface FloatingText {
  text: string;
  x: number;
  y: number;
  vy: number;
  life: number;
}

export type CharacterId = 'jp' | 'henry' | 'andrey';

export interface PaperParrot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetEnemyIndex: number | null;
  active: boolean;
  hoverPhase: number; // for idle hovering animation
  facing: 1 | -1;
}

export interface GameState {
  player: Player;
  selectedCharacter: CharacterId;
  tiles: Tile[][];
  enemies: Enemy[];
  coins: Coin[];
  fireballs: Fireball[];
  particles: Particle[];
  powerUps: PowerUp[];
  floatingTexts: FloatingText[];
  cameraX: number;
  cameraY: number;
  score: number;
  coinCount: number;
  lives: number;
  time: number;
  timeAccumulator: number;
  levelComplete: boolean;
  gameOver: boolean;
  paused: boolean;
  levelWidth: number;
  levelHeight: number;
  attempts: number;
  needsReset?: boolean;
  coffeeActive: boolean;
  coffeeTimer: number;
  coffeeCooldown: number;
  coffeeTransforming: boolean;
  coffeeTransformFrame: number;
  coffeeTransformPhase: number;
  tempCoins: number;
  paperParrot: PaperParrot | null;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  run: boolean;
  shoot: boolean;
  shootPressed: boolean;
  jumpPressed: boolean;
  coffeePressed: boolean;
}
