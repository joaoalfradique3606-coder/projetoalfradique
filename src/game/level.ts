import { Tile, Enemy, Coin, GameState, Player } from './types';
import { TILE_SIZE, LEVEL_TIME } from './constants';

// Legend:
// . = empty, G = ground, B = brick, ? = question(coin), ! = question(mushroom), F = question(fireflower), C = question(coffee)
// * = star (level end)
// g = goomba, k = koopa, c = coin
// S = player start
//
// Design constraints (based on physics: jump ~4 tiles high, ~5-6 tiles gap max):
// - All platforms reachable
// - Gaps never exceed 5 tiles
// - Vertical jumps never exceed 3 tiles
// - Long level (~400 cols) for ~5+ min playtime
// - 20 rows tall. Ground baseline = row 16. Rows 17-19 are filler ground.

const LEVEL_1_MAP = [
  // 0         1         2         3         4         5         6         7         8         9         10        11        12        13        14        15        16        17        18        19        20        21        22        23        24        25        26        27        28        29        30        31        32        33        34        35        36        37        38        39
  // 0123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890123456789012345
  '....................................................................................................................................................................................................................................................................................................................................................................................................', // 0
  '....................................................................................................................................................................................................................................................................................................................................................................................................', // 1
  '....................................................................................................................................................................................................................................................................................................................................................................................................', // 2
  '....................................................................................................................................................................................................................................................................................................................................................................................................', // 3
  '....................................................................................................................................................................................................................................................................................................................................................................................................', // 4
  '....................................................................................................................................................................................................................................................................................................................................................................................................', // 5
  '....................................................................................................................................................................................................................................................................................................................................................................................................', // 6
  '....................................................................................................................................................................................................................................................................................................................................................................................................', // 7
  '....................................................................................................................................................................................................................................................................................................................................................................................................', // 8
  '....................................................................................................................................................................................................................................................................................................................................................................................................', // 9
  '..........................................................................................c.c.c..............................................................................................................c.c.c.c..................................................................................................................c.c.c..................................................................', // 10
  '....................................................................................................................................................................................................................................................................................................................................................................................................', // 11
  '....................c.c..............................?...........................................................BB?BB....................................................c.c.c.c.c..................................?B?B?......................................................c.c.c.c.c.c.c.....................................................................................................', // 12
  '....................BBB.................................................................................................................................................................................................................................................................................................................................................................c.c.c.....', // 13
  '...........................................c..c..c.....................................g.....g..............................................g........g.....g........................c..c.....g........g........g........................................g..g..g..g..g..............................................c..............................................g.....g..............BBBB.....', // 14
  '..............................?B!B?......BBBB..BBBB....g.....g....BBB.........................BBBBB.........BBBB....g.....k.....g....BBB...........BBB....BBB......BBB....g.....g.....BBBB...BBB....BBB....BBB..........BB?BB.................BBBB...........BBB................g.....g.....k.....BB!BB.....BBBB.....g.....g.....g....BBBB.......BBBB.........BBB....g.....g....BBB.........BBBB.....', // 15
  '.S......g....g.....GGGGGGGG..........g........g.......GGGGGGG......................g....g.....................................GGGGGGGG..........GGGGGGG.......................g..k.................................g.....g....g....GGGGGGGGGG..............GGGGGGGGGGG.................................GGGGGGGGGGGGG.....................GGGGGGGG......................g....g....g....GGGGGGGGGGGG..*.', // 16
  'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG...GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG....GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG.....GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG....GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG.....GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG', // 17
  'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG...GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG....GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG.....GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG....GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG.....GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG', // 18
  'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG...GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG....GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG.....GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG....GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG.....GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG', // 19
];

export function buildLevel(): { tiles: Tile[][], enemies: Enemy[], coins: Coin[], playerStart: { x: number, y: number }, width: number, height: number } {
  const rows = LEVEL_1_MAP.length;
  const cols = LEVEL_1_MAP[0].length;
  const tiles: Tile[][] = [];
  const enemies: Enemy[] = [];
  const coins: Coin[] = [];
  let playerStart = { x: TILE_SIZE * 2, y: TILE_SIZE * 12 };

  for (let r = 0; r < rows; r++) {
    tiles[r] = [];
    for (let c = 0; c < cols; c++) {
      const ch = LEVEL_1_MAP[r]?.[c] || '.';
      switch (ch) {
        case 'G':
          tiles[r][c] = { type: 'ground' };
          break;
        case 'B':
          tiles[r][c] = { type: 'brick' };
          break;
        case '?':
          tiles[r][c] = { type: 'question', content: 'coin' };
          break;
        case '!':
          tiles[r][c] = { type: 'question', content: 'mushroom' };
          break;
        case 'F':
          tiles[r][c] = { type: 'question', content: 'fireflower' };
          break;
        case 'C':
          tiles[r][c] = { type: 'question', content: 'coffee' };
          break;
        case '[':
          tiles[r][c] = { type: 'pipe_tl' };
          break;
        case ']':
          tiles[r][c] = { type: 'pipe_tr' };
          break;
        case '{':
          tiles[r][c] = { type: 'pipe_bl' };
          break;
        case '}':
          tiles[r][c] = { type: 'pipe_br' };
          break;
        case 'P':
          tiles[r][c] = { type: 'flag_pole' };
          break;
        case 'T':
          tiles[r][c] = { type: 'flag_top' };
          break;
        case '*':
          tiles[r][c] = { type: 'star' };
          break;
        case 'g':
          tiles[r][c] = { type: 'empty' };
          enemies.push({
            type: 'goomba',
            x: c * TILE_SIZE,
            y: r * TILE_SIZE,
            vx: -1.5,
            vy: 0,
            width: TILE_SIZE - 8,
            height: TILE_SIZE - 8,
            isDead: false,
            deathTimer: 0,
          });
          break;
        case 'k':
          tiles[r][c] = { type: 'empty' };
          enemies.push({
            type: 'koopa',
            x: c * TILE_SIZE,
            y: r * TILE_SIZE - TILE_SIZE * 0.3,
            vx: -1.5,
            vy: 0,
            width: TILE_SIZE - 8,
            height: TILE_SIZE * 1.2,
            isDead: false,
            deathTimer: 0,
          });
          break;
        case 'c':
          tiles[r][c] = { type: 'empty' };
          coins.push({ x: c * TILE_SIZE + TILE_SIZE / 2, y: r * TILE_SIZE + TILE_SIZE / 2, collected: false });
          break;
        case 'S':
          tiles[r][c] = { type: 'empty' };
          playerStart = { x: c * TILE_SIZE, y: (r - 1) * TILE_SIZE };
          break;
        default:
          tiles[r][c] = { type: 'empty' };
      }
    }
  }

  return { tiles, enemies, coins, playerStart, width: cols, height: rows };
}

export function createInitialState(): GameState {
  const level = buildLevel();
  const player: Player = {
    x: level.playerStart.x,
    y: level.playerStart.y,
    vx: 0,
    vy: 0,
    width: TILE_SIZE - 16,
    height: TILE_SIZE - 4,
    facing: 1,
    isGrounded: false,
    isJumping: false,
    jumpHoldFrames: 0,
    power: 'small',
    invincibleFrames: 0,
    isDead: false,
    deathAnimFrame: 0,
  };

  return {
    player,
    selectedCharacter: 'jp' as const,
    tiles: level.tiles,
    enemies: level.enemies,
    coins: level.coins,
    fireballs: [],
    particles: [],
    powerUps: [],
    floatingTexts: [],
    cameraX: 0,
    cameraY: 0,
    score: 0,
    coinCount: 0,
    lives: 3,
    time: LEVEL_TIME,
    timeAccumulator: 0,
    levelComplete: false,
    gameOver: false,
    paused: false,
    levelWidth: level.width,
    levelHeight: level.height,
    attempts: 1,
    coffeeActive: false,
    coffeeTimer: 0,
    coffeeCooldown: 0,
    coffeeTransforming: false,
    coffeeTransformFrame: 0,
    coffeeTransformPhase: 0,
    tempCoins: 0,
  };
}
