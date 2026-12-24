import { Tile, Enemy, Coin, GameState, Player, TimeOfDay } from './types';
import { TILE_SIZE, LEVEL_TIME } from './constants';
import { getAIEnemyByChar } from './aiEnemies';


// Legend:
// . = empty, G = ground, B = brick, ? = question(coin), ! = question(mushroom), F = question(fireflower), C = question(coffee), H = bird egg
// I = Papagaio Tornado boss trigger
// * = star (level end)
// g = goomba, k = koopa, c = coin
// S = player start

const LEVEL_1_MAP = [
  // 20 rows tall, ~220 cols wide - based on Mario Maker screenshots
  // Row 0-7: sky area
  '........................................................................................................................................................................................................................................................', // 0
  '........................................................................................................................................................................................................................................................', // 1
  '........................................................................................................................................................................................................................................................', // 2
  '........................................................................................................................................................................................................................................................', // 3
  '........................................................................................................................................................................................................................................................', // 4
  '........................................................................................................................................................................................................................................................', // 5
  '..............................................................................................................B.............B...............B.........................................................................', // 6
  '........................................................................................................................................................................................................................................................', // 7
  // Row 8-9: upper floating blocks area
  '........................................................................................................................................................................................................................................................', // 8
  '.............................B?B..............................................................................................................................................................................................................', // 9
  '........................................................................................................................................................................................................................................................', // 10
  // Row 11: lower question blocks + coins area
  '.............................???...........................c.c.c.c.c.c..........................................................................................................................cccccccccccccccc.....ccccc....................', // 11
  '........................................................................................................................................................................................................................................................', // 12
  // Row 13: player area with enemies and platforms
  '........................................................................................................................................................................................................................................................', // 13
  '.S.........g...............g..............g.........................................g..............g...........g...............g...........g...............................................g...........g.........................................*..', // 14
  'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG....GGGGGGGGGGGG....GGGGGGGGG....GGGG....GGGGGGG...GGGGG..GGGG...GGGGG..GGGG...GGGGG..GGGGGGGGGGGGGGGGGGGG....GGGGGGGGGGGGGGGGGGGGGGGGG.GGGGGGGGGGGGGGGGG....GGGGGGGGGGGGGGGGGG', // 15
  'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG....GGGGGGGGGGGG....GGGGGGGGG....GGGG....GGGGGGG...GGGGG..GGGG...GGGGG..GGGG...GGGGG..GGGGGGGGGGGGGGGGGGGG....GGGGGGGGGGGGGGGGGGGGGGGGG.GGGGGGGGGGGGGGGGG....GGGGGGGGGGGGGGGGGG', // 16
  'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG....GGGGGGGGGGGG....GGGGGGGGG....GGGG....GGGGGGG...GGGGG..GGGG...GGGGG..GGGG...GGGGG..GGGGGGGGGGGGGGGGGGGG....GGGGGGGGGGGGGGGGGGGGGGGGG.GGGGGGGGGGGGGGGGG....GGGGGGGGGGGGGGGGGG', // 17
  'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG....GGGGGGGGGGGG....GGGGGGGGG....GGGG....GGGGGGG...GGGGG..GGGG...GGGGG..GGGG...GGGGG..GGGGGGGGGGGGGGGGGGGG....GGGGGGGGGGGGGGGGGGGGGGGGG.GGGGGGGGGGGGGGGGG....GGGGGGGGGGGGGGGGGG', // 18
  'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG....GGGGGGGGGGGG....GGGGGGGGG....GGGG....GGGGGGG...GGGGG..GGGG...GGGGG..GGGG...GGGGG..GGGGGGGGGGGGGGGGGGGG....GGGGGGGGGGGGGGGGGGGGGGGGG.GGGGGGGGGGGGGGGGG....GGGGGGGGGGGGGGGGGG', // 19
];

let activeMap: string[] = LEVEL_1_MAP;
export function setActiveLevelMap(map: string[] | null) {
  activeMap = map && map.length > 0 ? map : LEVEL_1_MAP;
}
export function getActiveLevelMap(): string[] { return activeMap; }

// The recovered phase 8 is the only K-boss map with this exact compact layout.
// Ordinary K markers therefore continue to spawn the generic alien boss.
export function isGrayParrotBossLevel(): boolean {
  return activeMap.length === 20 && Math.max(...activeMap.map(row => row.length)) === 60 &&
    activeMap.some(row => row.includes('K'));
}

let activeTime: TimeOfDay = 'day';
export function setActiveLevelTime(t: TimeOfDay | null | undefined) { activeTime = t || 'day'; }
export function getActiveLevelTime(): TimeOfDay { return activeTime; }

export function buildLevel(): { tiles: Tile[][], enemies: Enemy[], coins: Coin[], playerStart: { x: number, y: number }, width: number, height: number } {
  const map = activeMap;
  const rows = map.length;
  const cols = Math.max(...map.map(r => r.length));
  const tiles: Tile[][] = [];
  const enemies: Enemy[] = [];
  const coins: Coin[] = [];
  let playerStart = { x: TILE_SIZE * 2, y: TILE_SIZE * 12 };

  for (let r = 0; r < rows; r++) {
    tiles[r] = [];
    for (let c = 0; c < cols; c++) {
      const ch = map[r]?.[c] || '.';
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
        case 'H': // Ninho com ovo que choca após seis pisadas
          tiles[r][c] = { type: 'bird_egg', stompCount: 0, pressed: false };
          break;
        case 'h': // Gatilho invisível / Chefe muralha serpentino
          tiles[r][c] = { type: 'shadow_wall_trigger' };
          break;
        case 'E': // Caveira rosa / chefe pássaro
          tiles[r][c] = { type: 'pink_boss_trigger' };
          break;
        case 'I': // Papagaio Tornado: chefe da segunda fase
          tiles[r][c] = { type: 'parrot_tornado_boss_trigger' };
          break;
        case 'T':
          tiles[r][c] = { type: 'flag_top' };
          break;
        case '*':
          tiles[r][c] = { type: 'star' };
          break;
        case 'M': // Mola / Spring
          tiles[r][c] = { type: 'spring' };
          break;
        case 'X': // Espinhos
          tiles[r][c] = { type: 'spikes', spikeDirection: 'up' };
          break;
        case '>':
          tiles[r][c] = { type: 'spikes', spikeDirection: 'right' };
          break;
        case 'x':
          tiles[r][c] = { type: 'spikes', spikeDirection: 'down' };
          break;
        case '<':
          tiles[r][c] = { type: 'spikes', spikeDirection: 'left' };
          break;
        case 'K': // Caveira / Boss trigger
          tiles[r][c] = { type: 'boss_trigger' };
          break;
        case 'L': // Caveirinha verde / Gato-rei
          tiles[r][c] = { type: 'cat_boss_trigger' };
          break;
        case 'g':
          tiles[r][c] = { type: 'empty' };
          enemies.push({
            type: 'goomba',
            x: c * TILE_SIZE,
            y: r * TILE_SIZE,
            vx: -1.5,
            vy: 0,
            width: TILE_SIZE - 6,
            height: TILE_SIZE - 6,
            isDead: false,
            deathTimer: 0,
            walkDir: 1,
          });
          break;
        case 'V': // Carro inimigo
          tiles[r][c] = { type: 'empty' };
          enemies.push({
            type: 'car',
            x: c * TILE_SIZE,
            y: r * TILE_SIZE,
            vx: -2.6,
            vy: 0,
            width: TILE_SIZE * 1.6,
            height: TILE_SIZE - 6,
            isDead: false,
            deathTimer: 0,
            walkDir: 1,
          });
          break;
        case 'R': // Gato vermelho (pula perseguindo)
          tiles[r][c] = { type: 'empty' };
          enemies.push({
            type: 'red_cat', x: c * TILE_SIZE, y: r * TILE_SIZE,
            vx: 0, vy: 0, width: TILE_SIZE - 6, height: TILE_SIZE - 6,
            isDead: false, deathTimer: 0, walkDir: 1, hopTimer: 0, isHopping: false,
          });
          break;
        case 'Y': // Gato amarelo (voa atras do jogador)
          tiles[r][c] = { type: 'empty' };
          enemies.push({
            type: 'yellow_cat', x: c * TILE_SIZE, y: r * TILE_SIZE,
            vx: 0, vy: 0, width: TILE_SIZE - 6, height: TILE_SIZE - 6,
            isDead: false, deathTimer: 0, walkDir: 1, flyPhase: Math.random() * 6,
          });
          break;
        case 'Z': // Gato robô virado para a esquerda
        case 'z': // Gato robô virado para a direita
          tiles[r][c] = { type: 'empty' };
          enemies.push({
            type: 'robot_cat', x: c * TILE_SIZE, y: r * TILE_SIZE,
            vx: 0, vy: 0, width: TILE_SIZE - 6, height: TILE_SIZE - 6,
            isDead: false, deathTimer: 0, walkDir: ch === 'Z' ? -1 : 1, laserTimer: 0,
          });
          break;
        case 'U': // Gato azul (empurra e muda para roxo ao ser atingido)
          tiles[r][c] = { type: 'empty' };
          enemies.push({
            type: 'blue_cat', x: c * TILE_SIZE, y: r * TILE_SIZE,
            vx: -1.2, vy: 0, width: TILE_SIZE - 6, height: TILE_SIZE - 6,
            isDead: false, deathTimer: 0, walkDir: -1,
          });
          break;
        case 'D':
        case 'd': // Gato verde marcado no editor com caveira
          tiles[r][c] = { type: 'empty' };
          enemies.push({
            type: 'green_cat', x: c * TILE_SIZE, y: r * TILE_SIZE,
            vx: 0, vy: 0, width: TILE_SIZE - 6, height: TILE_SIZE - 6,
            isDead: false, deathTimer: 0, walkDir: 1, laserTimer: 0,
            greenBeamInfiniteRobotLaser: ch === 'd',
          });
          break;
        case 'W': // Gato branco com foguete e mira
          tiles[r][c] = { type: 'empty' };
          enemies.push({
            type: 'white_cat', x: c * TILE_SIZE, y: r * TILE_SIZE,
            vx: 0, vy: 0, width: TILE_SIZE - 6, height: TILE_SIZE - 6,
            isDead: false, deathTimer: 0, walkDir: -1,
            rocketPhase: 'idle', rocketTimer: 0,
          });
          break;
        case 'Q': // Gato perfurador: pula e causa impacto no chão
          tiles[r][c] = { type: 'empty' };
          enemies.push({
            type: 'drill_cat', x: c * TILE_SIZE, y: r * TILE_SIZE,
            vx: 0, vy: 0, width: TILE_SIZE - 6, height: TILE_SIZE - 6,
            isDead: false, deathTimer: 0, walkDir: 1, drillTimer: 0, drillJumping: false,
          });
          break;
        case 'N': // Homem sombrio: aparece por um segundo e desaparece em fumaça
          tiles[r][c] = { type: 'empty' };
          enemies.push({
            type: 'shadow_man', x: c * TILE_SIZE, y: r * TILE_SIZE,
            vx: 0, vy: 0, width: TILE_SIZE * 0.8, height: TILE_SIZE,
            isDead: false, deathTimer: 0, shadowTimer: 0,
          });
          break;
        case 'O': // Homem sombrio v2: apaga a tela e observa o jogador
          tiles[r][c] = { type: 'empty' };
          enemies.push({
            type: 'shadow_man_v2', x: c * TILE_SIZE, y: r * TILE_SIZE,
            vx: 0, vy: 0, width: TILE_SIZE * 0.8, height: TILE_SIZE,
            isDead: false, deathTimer: 0, shadowTimer: 0,
          });
          break;
        case 'A': // Marcador visual do chefe laranja
          tiles[r][c] = { type: 'empty' };
          break;
        case '%': // Gatilho invisível do chefe laranja
          tiles[r][c] = { type: 'orange_boss_trigger' };
          break;
        case '&': // Chefe retângulo cinza: perseguição, mira e queda invulnerável
          tiles[r][c] = { type: 'empty' };
          enemies.push({ type: 'gray_chaser', x: c * TILE_SIZE, y: r * TILE_SIZE, vx: 0, vy: 0, width: TILE_SIZE - 2, height: TILE_SIZE - 2, isDead: false, deathTimer: 0, walkDir: 1, hp: 4, grayChaserJumps: 0, grayChaserPhase: 'chase', grayChaserTimer: 0, grayChaserGrounded: false, grayChaserSpinElapsed: 0 });
          break;
        case 'J': // Homem sombrio v3: queda acionada pela marca dez blocos atrás
          tiles[r][c] = { type: 'empty' };
          enemies.push({
            type: 'shadow_man_v3', x: c * TILE_SIZE, y: r * TILE_SIZE,
            vx: 0, vy: 0, width: TILE_SIZE * 0.8, height: TILE_SIZE,
            isDead: false, deathTimer: 0, shadowTimer: 0,
            shadowTriggerX: Math.max(0, (c - 10) * TILE_SIZE), shadowTargetY: r * TILE_SIZE,
            shadowActivated: false, shadowFallFrames: 0, shadowLanded: false,
          });
          break;
        case '@':
          tiles[r][c] = { type: 'empty' };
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
        default: {
          // AI enemies registered via the IA Creator (chars '1'..'9')
          const aiDef = /^[1-9]$/.test(ch) ? getAIEnemyByChar(ch) : undefined;
          if (aiDef) {
            tiles[r][c] = { type: 'empty' };
            const s = aiDef.spec;
            const isFly = s.behaviors.includes('fly');
            enemies.push({
              type: 'ai',
              x: c * TILE_SIZE,
              y: r * TILE_SIZE + (TILE_SIZE - s.height),
              vx: s.behaviors.includes('static') ? 0 : -s.speed,
              vy: 0,
              width: s.width,
              height: s.height,
              isDead: false,
              deathTimer: 0,
              walkDir: 1,
              aiId: aiDef.id,
              aiSpec: s,
              aiSpriteUrl: aiDef.spriteUrl,
              aiTimer: 0,
              aiShootTimer: 0,
              ...(isFly ? { savedVx: 0 } : {}),
            });
          } else {
            tiles[r][c] = { type: 'empty' };
          }
        }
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
    coffeeCooldown: 900,
    coffeeTransforming: false,
    coffeeTransformFrame: 0,
    coffeeTransformPhase: 0,
    tempCoins: 0,
    paperParrot: null,
    phoneOrbit: null,
    boss: null,
    larissaShards: 0,
    ceramicShards: [],
    ceramicPet: null,
    seeds: [],
    flowers: [],
    iceShots: [],
    soapBubbles: [],
    daviBreath: 0,
    musicDrops: [],
    soundRings: [],
    tromboneAnimFrame: 0,
    tromboneChargedBreath: 0,
    pomPet: null,
    waffleDrops: [],
    waffleShots: [],
    stherWaffles: 0,
    stherLastAirborne: false,
    marianeAirJumpUsed: false,
    pedroAmmo: 0,
    starShots: [],
    theoNotes: 0,
    phoneDrones: [],
    alphabetLetters: [],
    teleportsLeft: 0,
    pendingTeleport: null,
    teleportFrozen: false,
    lasers: [],
    damageFlashFrames: 0,
    shadowGlitchActive: false,
    shadowObserverFrames: 0,
    shadowDialogueActive: false,
    shadowDialogueStep: 0,

  };
}
