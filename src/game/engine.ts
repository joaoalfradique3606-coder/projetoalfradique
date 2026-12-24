import { GameState, InputState, Tile, Enemy, PowerUp } from './types';
import { findGrayChaserBrickLandingRow, findGrayChaserFloorSurfaceY, getOrSetGrayChaserFixedAimY, grayChaserBrickOverlapsPlayer, grayChaserHasObstacleAt, grayChaserHasSupport, moveGrayChaserWithTileCollision } from './grayChaserBricks';
import { createAllyBird } from './allyBird';
import { stepStageCamera, stepStageCameraX } from './camera';
import {
  TILE_SIZE, GRAVITY, WALK_SPEED, RUN_SPEED,
  ACCELERATION, FRICTION, JUMP_IMPULSE,
  JUMP_HOLD_GRAVITY_FACTOR, JUMP_HOLD_MAX_FRAMES,
  FIREBALL_SPEED, ENEMY_SPEED, CANVAS_WIDTH, CANVAS_HEIGHT, COINS_FOR_LIFE,
} from './constants';
import { playJumpSfx, playSpringSfx, playBlockHitSfx, playStompSfx, playCoinSfx, playAlienKillSfx, playDeathSfx, playDamageSfx, playTromboneSfx, playShadowVanishSfx, playShadowSceneMusic, playEggCrackSfx, playBirdChirpSfx, stop as stopMusic } from './music';
import { DAMAGE_FLASH_FRAMES, DAMAGE_INVINCIBLE_FRAMES, damagePlayerHeart, defeatEnemy, isEnemyOnScreen, isIndestructibleEnemy, killPlayerByPit, rewardEnemyDefeat } from './combatRules';
import { rememberShadowManSeen } from './shadowManMemory';
import { isGrayParrotBossLevel } from './level';

const FPS = 60;
export const GRAY_PARROT_ROTATION_FRAMES = 3 * FPS;
const PINK_FINAL_EGG_INTERVAL = FPS;
const SHADOW_MAN_VISIBLE_FRAMES = Math.round(FPS * 0.5);
const SPECIAL_TIMINGS: Partial<Record<GameState['selectedCharacter'], { duration?: number; cooldown: number }>> = {
  jp: { duration: 15 * FPS, cooldown: 30 * FPS },
  henry: { duration: 10 * FPS, cooldown: 30 * FPS },
  andrey: { duration: 20 * FPS, cooldown: 30 * FPS },
  larissa: { duration: 20 * FPS, cooldown: 0 },
  isabella: { duration: 15 * FPS, cooldown: 30 * FPS },
  emily: { duration: 15 * FPS, cooldown: 20 * FPS },
  jean: { duration: 10 * FPS, cooldown: 30 * FPS },
  bernardo: { cooldown: 15 * FPS },
  wallace: { duration: 10 * FPS, cooldown: 15 * FPS },
  joaopaulo: { cooldown: 20 * FPS },
  davi: { duration: 15 * FPS, cooldown: 30 * FPS },
  davisantos: { duration: 7 * FPS, cooldown: 0 },
  sther: { cooldown: 0 },
  pedro: { cooldown: 25 * FPS },
  calendario: { duration: 18 * FPS, cooldown: 25 * FPS },
  violonista: { cooldown: 30 * FPS },
  joaomiguel: { duration: 15 * FPS, cooldown: 30 * FPS },
  mariane: { duration: 15 * FPS, cooldown: 30 * FPS },
};

function specialDuration(character: GameState['selectedCharacter'], fallback = 15 * FPS) {
  return SPECIAL_TIMINGS[character]?.duration ?? fallback;
}

function specialCooldown(character: GameState['selectedCharacter'], fallback = 30 * FPS) {
  return SPECIAL_TIMINGS[character]?.cooldown ?? fallback;
}

function getTile(state: GameState, col: number, row: number): Tile {
  if (row < 0 || row >= state.levelHeight || col < 0 || col >= state.levelWidth) {
    return { type: 'empty' };
  }
  return state.tiles[row]?.[col] || { type: 'empty' };
}

function isSolid(tile: Tile): boolean {
  return ['ground', 'brick', 'question', 'question_used', 'pipe_tl', 'pipe_tr', 'pipe_bl', 'pipe_br'].includes(tile.type);
}

function blocksLaser(state: GameState, x: number, y: number): boolean {
  const col = Math.floor(x / TILE_SIZE);
  const row = Math.floor(y / TILE_SIZE);
  if (col < 0 || col >= state.levelWidth || row < 0 || row >= state.levelHeight) return true;
  const tile = getTile(state, col, row);
  return isSolid(tile) || tile.type === 'spikes';
}

function reverseAtCliff(state: GameState, enemy: Enemy): boolean {
  if (Math.abs(enemy.vx) < 0.01 || Math.abs(enemy.vy) >= 0.01) return false;
  const footRow = Math.floor((enemy.y + enemy.height + 2) / TILE_SIZE);
  const probeX = enemy.vx > 0 ? enemy.x + enemy.width + 2 : enemy.x - 2;
  const ahead = getTile(state, Math.floor(probeX / TILE_SIZE), footRow);
  // Espinhos não são uma superfície segura para a patrulha.
  if (isSolid(ahead)) return false;
  enemy.vx = -enemy.vx;
  return true;
}

function addFloatingText(state: GameState, text: string, x: number, y: number) {
  state.floatingTexts.push({ text, x, y, vy: -2, life: 40 });
}

function hurtPlayer(state: GameState, sourceX = state.player.x, hearts = 1) {
  let damaged = false;
  const player = state.player;
  for (let i = 0; i < Math.max(1, Math.floor(hearts)); i++) {
    if (i > 0) player.invincibleFrames = 0;
    const result = damagePlayerHeart(player, state.lives, sourceX, state.unlimitedLives === true);
    if (!result.damaged) break;
    state.lives = result.lives;
    damaged = true;
    if (player.isDead) break;
  }
  if (!damaged) return false;
  state.damageFlashFrames = DAMAGE_FLASH_FRAMES;
  playDamageSfx();
  addParticles(state, player.x + player.width / 2, player.y + player.height / 2, '#ef4444', 10);
  return true;
}

function bumpPlayerFromGrayChaser(state: GameState, sourceX: number) {
  const player = state.player;
  const direction = player.x + player.width / 2 < sourceX ? -1 : 1;
  player.vx = direction * 6;
  player.vy = -6;
  player.isJumping = true;
  player.isGrounded = false;
  player.invincibleFrames = Math.max(player.invincibleFrames, DAMAGE_INVINCIBLE_FRAMES);
  state.damageFlashFrames = DAMAGE_FLASH_FRAMES;
  playDamageSfx();
  addParticles(state, player.x + player.width / 2, player.y + player.height / 2, '#ef4444', 10);
}

function addParticles(state: GameState, x: number, y: number, color: string, count: number) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 6,
      vy: -Math.random() * 5 - 2,
      life: 30 + Math.random() * 20,
      maxLife: 50,
      color,
      size: 4 + Math.random() * 4,
    });
  }
}

const SHADOW_DIALOGUE_LINES = [
  'Finalmente… você chegou.',
  'Não se mova. Quero aproveitar cada segundo deste momento.',
  'Eu estive observando você desde o começo da sua jornada.',
  'Cada salto… cada batalha… cada amigo que você tentou salvar.',
  'Eu vi tudo.',
  'E devo admitir… você é muito mais habilidoso do que eu esperava.',
  'Mas habilidade não é suficiente para vencer o que está por vir.',
  'Ainda existem missões esperando por você.',
  'Tarefas mais difíceis. Desafios que vão testar os limites da sua coragem.',
  'Se falhar… seus amigos continuarão presos nas consequências da sua aventura.',
  'Mas se conseguir completar todas as minhas missões…',
  'Se conseguir cumprir todas as minhas missões, eu posso lhe dar acesso a algo capaz de colocar um ponto final nessa invasão.',
  'Uma fase secreta.',
  'Um lugar onde você poderá finalmente enfrentar o rei — o verdadeiro comandante por trás desta invasão.',
  'E, talvez… apenas talvez… salvar todos aqueles que ainda restam.',
  'Mas entenda uma coisa: depois que aceitar, não haverá como voltar atrás.',
  'Cada missão terá um preço.',
  'Cada erro será lembrado.',
  'E eu estarei observando você o tempo inteiro.',
  'Então me diga… você vai aceitar a minha proposta?',
  'Proposta tentadora.',
  'Pense bem.',
  'Porque, quando eu desaparecer, a decisão já estará em suas mãos.',
  'E quando nos encontrarmos novamente… talvez eu não esteja mais tão disposto a negociar.',
];

const ORANGE_DIALOGUE_LINES = ['Olha só, quem finalmente resolveu aparecer!', 'Fiquei sabendo que você andou passando por cima dos lacaios do rei.', 'Espera... Você não conhece o Rei Gato?', 'É ele quem está liderando esta invasão.', 'E foi ele quem me mandou aqui e ordenou que eu...', 'PASSASSE POR CIMA DE VOCÊ!'];
const PINK_DIALOGUE_LINES = ['Então é verdade mesmo...', 'Um ser humano foi capaz de derrotar o fracote do Gato Laranja.', 'E está cada vez mais próximo do trono do rei.', 'Mas sua jornada acaba aqui.', 'Você conseguiu lidar bem com inimigos terrestres.', 'Vamos ver como você lida com um inimigo aéreo!'];
function getCutsceneLines(state: GameState) { return state.boss?.kind === 'pink_bird' ? PINK_DIALOGUE_LINES : ORANGE_DIALOGUE_LINES; }
function updateOrangeCutscene(state: GameState, input: InputState): GameState {
  const p = state.player, boss = state.boss;
  if (!boss) { state.orangeCutsceneActive = false; state.orangeCutscenePhase = undefined; return state; }

  // The player never changes world position during the scene. Only the camera
  // glides forward, then the boss walks into the same arena.
  p.vx = 0; p.vy = 0; p.isJumping = false; p.isGrounded = true;

  if (state.orangeCutscenePhase === 'camera_pan') {
    const targetCameraX = Math.max(state.cameraX, p.x - 140);
    state.cameraX = Math.min(targetCameraX, state.cameraX + 3.5);
    // Keep the boss anchored beyond the right edge while the camera moves.
    // Otherwise the camera catches up with his old world position and he
    // appears on top of the player during the intro.
    boss.x = state.cameraX + CANVAS_WIDTH + 120;
    boss.y = bossGroundY(state);
    boss.vx = 0;
    if (targetCameraX - state.cameraX <= 1.5) {
      state.cameraX = targetCameraX;
      boss.x = state.cameraX + CANVAS_WIDTH + 120;
      boss.arenaLeftPx = state.cameraX;
      boss.arenaRightPx = state.cameraX + CANVAS_WIDTH;
      if (boss.kind === 'pink_bird') {
        // A câmera avança como na entrada do Gato Laranja; depois a pássara
        // cai na mesma posição de aproximação usada pelo chefe laranja.
        boss.x = state.cameraX + CANVAS_WIDTH - 180;
        boss.y = state.cameraY - 110;
        boss.pinkFacing = -1;
        state.orangeCutscenePhase = 'falling';
      } else {
        state.orangeCutscenePhase = 'entering';
      }
    }
    return state;
  }

  if (state.orangeCutscenePhase === 'falling') {
    // A base do sprite encosta exatamente no piso da arena.
    const landingY = bossGroundY(state);
    boss.vx = 0;
    boss.vy = Math.min(15, (boss.vy ?? 0) + 0.72);
    boss.y += boss.vy;
    if (boss.y >= landingY) {
      boss.y = landingY;
      boss.vy = 0;
      state.orangeCutscenePhase = 'standoff';
      state.orangeCutsceneFrames = Math.round(0.45 * FPS);
      state.cameraShakeFrames = Math.max(state.cameraShakeFrames ?? 0, 12);
      addParticles(state, boss.x, landingY, '#f9a8d4', 18);
    }
    return state;
  }

  if (state.orangeCutscenePhase === 'entering') {
    const targetX = state.cameraX + CANVAS_WIDTH - 180;
    boss.vx = 0;
    if (!Number.isFinite(boss.x)) boss.x = state.cameraX + CANVAS_WIDTH + 120;
    if (boss.x > targetX) boss.x = Math.max(targetX, boss.x - 3.5);
    else {
      boss.x = targetX;
      boss.vx = 0;
      state.orangeCutscenePhase = 'standoff';
      state.orangeCutsceneFrames = Math.round(0.35 * FPS);
    }
    return state;
  }

  if (state.orangeCutscenePhase === 'standoff') {
    const frames = Math.max(0, (state.orangeCutsceneFrames ?? 0) - 1);
    state.orangeCutsceneFrames = frames;
    if (frames === 0) {
      state.orangeCutscenePhase = 'dialogue';
      state.orangeDialogueStep = 0;
      state.orangeDialogueChars = 0;
    }
    return state;
  }

  if (state.orangeCutscenePhase === 'dialogue') {
    const step = state.orangeDialogueStep ?? 0;
    const line = getCutsceneLines(state)[step] ?? '';
    state.orangeDialogueChars = Math.min(line.length, (state.orangeDialogueChars ?? 0) + 2);
    if (input.jumpPressed || input.shootPressed || input.coffeePressed) {
      if ((state.orangeDialogueChars ?? 0) < line.length) {
        state.orangeDialogueChars = line.length;
      } else if (step < ORANGE_DIALOGUE_LINES.length - 1) {
        state.orangeDialogueStep = step + 1;
        state.orangeDialogueChars = 0;
      } else {
        // Dialogue ends directly in the live fight: no pause or repositioning.
        state.orangeCutsceneActive = false;
        state.orangeCutscenePhase = undefined;
        state.orangeCutsceneFrames = 0;
        // Briefly discard any movement input held while triggering/skipping dialogue.
        state.orangePlayerLockFrames = Math.round(0.5 * FPS);
        p.vx = 0;
        // Give the player two full seconds to react before the first charge.
        if (boss.kind === 'pink_bird') {
          // Depois da última fala, a pássara levanta voo e inicia a batalha aérea.
          // Ela decola voltada para o protagonista e sobe até a altura normal de patrulha.
          boss.pinkMode = 'flying';
          boss.pinkModeTimer = 0;
          boss.vx = -2.4;
          boss.vy = 0;
          boss.pinkFacing = -1;
          boss.introTimer = 0;
        } else {
          boss.vx = -6.8;
          boss.orangeFirstRun = true;
          boss.introTimer = 2 * FPS;
        }
      }
    }
    return state;
  }

  return state;
}

function lockShadowPlayer(state: GameState) {
  const p = state.player;
  p.vx = 0; p.vy = 0; p.isJumping = false; p.isGrounded = true;
}

function updateShadowCutscene(state: GameState, input: InputState): GameState {
  const enemy = state.enemies.find(e => e.type === 'shadow_man_v3');
  if (!enemy) return state;
  lockShadowPlayer(state);
  if (state.cameraShakeFrames && state.cameraShakeFrames > 0) state.cameraShakeFrames--;
  const phase = state.shadowCutscenePhase;
  let frames = state.shadowCutsceneFrames ?? 0;
  if (phase === 'freeze') {
    frames = Math.max(0, frames - 1); state.shadowCutsceneFrames = frames;
    if (frames === 0) {
      stopMusic(); enemy.shadowActivated = true; enemy.shadowFallFrames = 60;
      enemy.y = (enemy.shadowTargetY ?? enemy.y) - TILE_SIZE * 8;
      state.shadowCutscenePhase = 'falling'; state.shadowCutsceneFrames = 60;
    }
    return state;
  }
  if (phase === 'falling') {
    frames = Math.max(0, frames - 1);
    const targetY = enemy.shadowTargetY ?? enemy.y;
    enemy.y += (targetY - enemy.y) / Math.max(1, frames + 1);
    state.shadowCutsceneFrames = frames;
    if (frames === 0 || enemy.y >= targetY) {
      enemy.y = targetY; enemy.shadowLanded = true; state.cameraShakeFrames = 60;
      playShadowSceneMusic(); state.shadowCutscenePhase = 'landed_wait'; state.shadowCutsceneFrames = 3 * FPS;
    }
    return state;
  }
  if (phase === 'landed_wait') {
    frames = Math.max(0, frames - 1); state.shadowCutsceneFrames = frames;
    if (frames === 0) {
      state.shadowDialogueActive = true; state.shadowDialogueStep = 0; state.shadowDialogueChars = 0;
      state.shadowCutscenePhase = 'dialogue';
    }
    return state;
  }
  if (phase === 'dialogue') {
    const line = SHADOW_DIALOGUE_LINES[state.shadowDialogueStep ?? 0] ?? '';
    state.shadowDialogueChars = Math.min(line.length, (state.shadowDialogueChars ?? 0) + 2);
    if (input.jumpPressed || input.shootPressed || input.coffeePressed) {
      if ((state.shadowDialogueChars ?? 0) < line.length) state.shadowDialogueChars = line.length;
      else if ((state.shadowDialogueStep ?? 0) < SHADOW_DIALOGUE_LINES.length - 1) {
        state.shadowDialogueStep = (state.shadowDialogueStep ?? 0) + 1; state.shadowDialogueChars = 0;
      } else {
        state.shadowDialogueActive = false; state.shadowCutscenePhase = 'post_dialogue'; state.shadowCutsceneFrames = 2 * FPS;
      }
    }
    return state;
  }
  if (phase === 'post_dialogue') {
    frames = Math.max(0, frames - 1); state.shadowCutsceneFrames = frames;
    if (frames === 0) {
      addParticles(state, enemy.x + enemy.width / 2, enemy.y + enemy.height * 0.55, '#090b12', 24);
      addParticles(state, enemy.x + enemy.width / 2, enemy.y + enemy.height * 0.45, '#252535', 10);
      enemy.isDead = true; enemy.deathTimer = 24; enemy.coinAwarded = true;
      state.cameraShakeFrames = 10;
      stopMusic();
      state.shadowCutscenePhase = 'vanishing'; state.shadowCutsceneFrames = 24;
    }
    return state;
  }
  if (phase === 'vanishing') {
    frames = Math.max(0, frames - 1); state.shadowCutsceneFrames = frames;
    enemy.deathTimer = Math.max(0, enemy.deathTimer - 1);
    if (frames === 0) {
      playShadowVanishSfx();
      state.shadowGlitchActive = true;
      state.shadowCutscenePhase = 'finished'; state.shadowCutsceneFrames = FPS;
    }
    return state;
  }
  if (phase === 'finished') {
    frames = Math.max(0, frames - 1); state.shadowCutsceneFrames = frames;
    if (frames === 0) {
      state.player.vx = 0; state.player.vy = 0;
      state.shadowCutsceneActive = false;
    }
    return state;
  }
  return state;
}

function beginShadowWallBossScene(state: GameState) {
  const p = state.player;
  p.vx = 0;
  p.vy = 0;
  p.isJumping = false;
  p.isGrounded = true;
  state.shadowWallBossScene = {
    active: true,
    phase: 'rising',
    timer: 0,
    x: state.cameraX - 140,
    topY: state.cameraY + CANVAS_HEIGHT + 100,
    hits: 0,
    birdX: p.x + p.width + 100,
    birdY: state.cameraY + 150,
    playerY: p.y,
    flashFrames: 0,
  };
}

function updateShadowWallBossScene(state: GameState, input: InputState): GameState {
  const scene = state.shadowWallBossScene;
  if (!scene?.active) return state;
  const p = state.player;
  const wallHeight = CANVAS_HEIGHT * 0.78;
  const wallWidth = wallHeight * (1312 / 3149);
  const playingTrombone = state.selectedCharacter === 'davisantos' && state.tromboneAnimFrame > 0;
  const speedBoost = state.coffeeActive && p.power === 'speedster' ? 1.75 : 1;
  const maxSpeed = (input.run ? RUN_SPEED : WALK_SPEED) * speedBoost;
  if (!playingTrombone && input.left) {
    p.vx = Math.max(p.vx - ACCELERATION, -maxSpeed);
    p.facing = -1;
  } else if (!playingTrombone && input.right) {
    p.vx = Math.min(p.vx + ACCELERATION, maxSpeed);
    p.facing = 1;
  } else if (Math.abs(p.vx) < FRICTION || playingTrombone) {
    p.vx = 0;
  } else {
    p.vx -= Math.sign(p.vx) * FRICTION;
  }
  p.x += p.vx;
  const minPlayerX = Math.max(0, state.cameraX + 8);
  const maxPlayerX = Math.min(state.levelWidth * TILE_SIZE - p.width, state.cameraX + CANVAS_WIDTH - p.width - 8);
  if (p.x < minPlayerX) { p.x = minPlayerX; if (p.vx < 0) p.vx = 0; }
  if (p.x > maxPlayerX) { p.x = maxPlayerX; if (p.vx > 0) p.vx = 0; }
  p.y = scene.playerY;
  p.vy = 0;
  p.isJumping = false;
  p.isGrounded = true;
  const playerCenter = p.x + p.width / 2;

  if (scene.phase === 'rising') {
    scene.timer++;
    const progress = Math.min(1, scene.timer / 120);
    const startY = state.cameraY + CANVAS_HEIGHT + 100;
    const targetY = state.cameraY + CANVAS_HEIGHT * 0.18;
    scene.topY = startY + (targetY - startY) * progress;
    if (progress >= 1) {
      scene.phase = 'approaching';
      scene.timer = 0;
    }
    return state;
  }

  if (scene.phase === 'approaching') {
    const screenRight = scene.x + wallWidth - state.cameraX;
    const screenPlayerCenter = playerCenter - state.cameraX;
    const secondHitLine = Math.max(CANVAS_WIDTH * 0.62, screenPlayerCenter - 110);
    const shouldAttack = scene.hits === 0
      ? screenRight >= CANVAS_WIDTH * 0.5
      : scene.hits === 1
        ? screenRight >= secondHitLine
        : scene.x - state.cameraX >= CANVAS_WIDTH * 0.88;
    if (shouldAttack) {
      scene.phase = 'bird_attack';
      scene.timer = 0;
      scene.birdX = playerCenter + 120;
      scene.birdY = scene.topY + wallHeight * 0.18;
    } else {
      scene.x += 1.1;
    }
    return state;
  }

  if (scene.phase === 'bird_attack') {
    scene.timer++;
    const targetX = scene.x + wallWidth * 0.58;
    if (scene.timer <= 25) {
      const t = scene.timer / 25;
      const eased = t * t * (3 - 2 * t);
      scene.birdX = playerCenter + 120 + (targetX - playerCenter - 120) * eased;
    } else {
      scene.birdX = targetX - (scene.timer - 25) * 14;
    }
    if (scene.timer === 25) {
      scene.hits = Math.min(3, scene.hits + 1);
      addParticles(state, targetX, scene.birdY, '#dbeafe', 18);
      addParticles(state, targetX, scene.birdY, '#a78bfa', 10);
    }
    if (scene.timer >= 48) {
      scene.timer = 0;
      if (scene.hits >= 3) {
        scene.phase = 'flash';
        scene.flashFrames = 18;
      } else {
        scene.phase = 'approaching';
      }
    }
    return state;
  }

  if (scene.phase === 'flash') {
    scene.timer++;
    scene.flashFrames = Math.max(0, 18 - scene.timer);
    if (scene.timer >= 18) {
      scene.phase = 'small_form';
      scene.timer = 0;
      scene.x = state.cameraX + 40;
    }
    return state;
  }

  if (scene.phase === 'small_form') {
    scene.timer++;
    if (scene.timer >= 36) scene.active = false;
  }
  return state;
}

function spawnPowerUp(state: GameState, col: number, row: number, content: string) {
  if (content === 'coin') {
    playCoinSfx();
    state.coinCount++;
    state.score += 200;
    state.tempCoins += 1; // Block ? gives +1 temp coin
    addFloatingText(state, '+1🪙', col * TILE_SIZE + TILE_SIZE / 2, row * TILE_SIZE);
    addParticles(state, col * TILE_SIZE + TILE_SIZE / 2, row * TILE_SIZE, '#FFD700', 5);
    if (state.coinCount >= COINS_FOR_LIFE) {
      state.coinCount -= COINS_FOR_LIFE;
      state.lives = Math.min(3, state.lives + 1);
    }
    return;
  }
  let type: 'mushroom' | 'fireflower' | 'coffee';
  if (content === 'coffee') {
    type = 'coffee';
  } else if (content === 'fireflower') {
    type = 'fireflower';
  } else {
    type = 'mushroom';
  }
  state.powerUps.push({
    type,
    x: col * TILE_SIZE,
    y: row * TILE_SIZE,
    vx: (type === 'mushroom' || type === 'coffee') ? 2 : 0,
    vy: 0,
    active: true,
    emerging: true,
    emergeY: row * TILE_SIZE,
  });
}

export function updateGame(state: GameState, input: InputState): GameState {
  const livingEnemies = state.enemies.filter(enemy => !enemy.isDead);
  const result = updateGameStep(state, input);
  if (livingEnemies.some(enemy => enemy.isDead && enemy.type !== 'shadow_man' && enemy.type !== 'shadow_man_v2' && enemy.type !== 'shadow_man_v3')) playAlienKillSfx();
  return result;
}

function updateGameStep(state: GameState, input: InputState): GameState {
  const grayFlipBoss = state.enemies.find(e => e.type === 'gray_chaser' && !e.isDead);
  const spinningBoss = grayFlipBoss?.grayChaserPhase === 'gray_flip_spin';
  if (spinningBoss) input = { ...input, left: false, right: false, run: false, jump: false, jumpPressed: false, shoot: false, shootPressed: false, coffeePressed: false };
  else if ((grayFlipBoss as any)?.grayChaserFlipped) input = { ...input, left: input.right, right: input.left };
  // Play the death jingle exactly once when the player dies
  {
    const s = state as any;
    if (state.player.isDead && !s._deathSfxPlayed) { s._deathSfxPlayed = true; playDeathSfx(); }
    else if (!state.player.isDead && s._deathSfxPlayed) { s._deathSfxPlayed = false; }
  }
  if (state.player.isDead || state.levelComplete || state.gameOver) state.shadowGlitchActive = false;
  if (state.levelComplete || state.gameOver || state.paused) return state;
  if (state.shadowCutsceneActive) return updateShadowCutscene(state, input);
  if (state.orangeCutsceneActive) return updateOrangeCutscene(state, input);
  if ((state.orangePlayerLockFrames ?? 0) > 0) {
    state.orangePlayerLockFrames = Math.max(0, (state.orangePlayerLockFrames ?? 0) - 1);
    state.player.vx = 0;
    input = { ...input, left: false, right: false, run: false };
  }
  if (state.shadowWallBossScene?.active) return updateShadowWallBossScene(state, input);
  if (state.shadowObserverFrames && state.shadowObserverFrames > 0) {
    state.shadowObserverFrames--;
    if (state.shadowObserverFrames === 0) state.shadowGlitchActive = true;
    return state;
  }
  if (state.damageFlashFrames > 0) state.damageFlashFrames--;
  if (state.cameraShakeFrames && state.cameraShakeFrames > 0) state.cameraShakeFrames--;

  const p = state.player;
  const activeBossShield = state.boss?.kind !== 'parrot_tornado' && state.boss?.active && state.boss.phase !== 'defeated';
  if (activeBossShield && input.coffeePressed) {
    const charges = state.bossShieldCharges ?? 0;
    if (!p.isDead && charges > 0 && p.invincibleFrames <= 0) {
      state.bossShieldCharges = charges - 1;
      // The timer is decremented later in this same frame; 121 leaves exactly 120 protected frames.
      p.invincibleFrames = 121;
      state.bossShieldFrames = 121;
      addFloatingText(state, `ESCUDO! ${charges - 1}/3`, p.x + p.width / 2, p.y - 14);
      addParticles(state, p.x + p.width / 2, p.y + p.height / 2, '#67e8f9', 16);
    } else if (!p.isDead && charges > 0) {
      addFloatingText(state, 'ESCUDO ATIVO!', p.x + p.width / 2, p.y - 14);
    } else if (!p.isDead) {
      addFloatingText(state, 'SEM ESCUDOS!', p.x + p.width / 2, p.y - 14);
    }
    // During every boss fight, S is reserved for shields instead of character specials.
    input = { ...input, coffeePressed: false };
  }
  const bossParalyzed = state.boss?.kind !== 'parrot_tornado' && (state.boss?.paralyzeFrames ?? 0) > 0;
  if (bossParalyzed) {
    input = { ...input, left: false, right: false, jump: false, run: false, shoot: false, shootPressed: false, jumpPressed: false, coffeePressed: false };
    p.vx = 0;
    p.vy = 0;
  }

  if (p.isDead) {
    p.deathAnimFrame++;
    if (p.deathAnimFrame < 20) {
      p.vy = -5;
    } else {
      p.vy += GRAVITY;
    }
    p.y += p.vy;
    if (p.deathAnimFrame > 120) {
      if (state.lives <= 0) {
        state.gameOver = true;
      } else {
        state.needsReset = true;
      }
    }
    return state;
  }

  // Coffee transformation ritual (player frozen during animation)
  if (state.coffeeTransforming) {
    const isHenryTransform = state.selectedCharacter === 'henry';
    const isAndreyTransform = state.selectedCharacter === 'andrey';
    
    // Hennry: instant transformation with smoke puff (no ritual)
    if (isHenryTransform) {
      state.coffeeTransforming = false;
      state.coffeeTransformFrame = 0;
      state.coffeeTransformPhase = 0;
      state.coffeeActive = true;
      state.coffeeTimer = specialDuration(state.selectedCharacter);
      p.power = 'acting';
      // Big smoke puff covering the character
      for (let i = 0; i < 20; i++) {
        state.particles.push({
          x: p.x + p.width / 2 + (Math.random() - 0.5) * 50,
          y: p.y + p.height / 2 + (Math.random() - 0.5) * 50,
          vx: (Math.random() - 0.5) * 4,
          vy: -Math.random() * 4 - 1,
          life: 35 + Math.random() * 25,
          maxLife: 60,
          color: ['#AAAAAA', '#CCCCCC', '#DDDDDD', '#EEEEEE'][Math.floor(Math.random() * 4)],
          size: 10 + Math.random() * 15,
        });
      }
      // Don't return - let the game continue immediately
    } else if (isAndreyTransform) {
      // Andrey: instant transformation, spawns paper parrot, blue ink burst
      state.coffeeTransforming = false;
      state.coffeeTransformFrame = 0;
      state.coffeeTransformPhase = 0;
      state.coffeeActive = true;
      state.coffeeTimer = specialDuration(state.selectedCharacter); // duração do poder
      p.power = 'parrot';
      // Spawn the paper parrot just above and behind the player
      state.paperParrot = {
        x: p.x + p.width / 2,
        y: p.y - 20,
        vx: 0,
        vy: 0,
        targetEnemyIndex: null,
        active: true,
        hoverPhase: 0,
        facing: p.facing,
        returning: false,
        restFrames: 0,
      };
      // Blue ink burst particles
      for (let i = 0; i < 22; i++) {
        state.particles.push({
          x: p.x + p.width / 2 + (Math.random() - 0.5) * 40,
          y: p.y + p.height / 2 + (Math.random() - 0.5) * 40,
          vx: (Math.random() - 0.5) * 5,
          vy: -Math.random() * 4 - 1,
          life: 30 + Math.random() * 20,
          maxLife: 50,
          color: ['#1e3a8a', '#3b82f6', '#60a5fa', '#bfdbfe', '#ffffff'][Math.floor(Math.random() * 5)],
          size: 6 + Math.random() * 10,
        });
      }
    } else if (state.selectedCharacter === 'larissa') {
      // Larissa: summon ceramic pet for 30s (costs 3 shards, gated already on S press)
      state.coffeeTransforming = false;
      state.coffeeTransformFrame = 0;
      state.coffeeTransformPhase = 0;
      state.coffeeActive = true;
      state.coffeeTimer = specialDuration(state.selectedCharacter);
      p.power = 'phones';
      state.ceramicPet = {
        x: p.x + p.width / 2 - p.facing * 40,
        y: p.y + p.height,
        vx: 0, vy: 0,
        facing: p.facing,
        timer: specialDuration(state.selectedCharacter),
        shootCooldown: 180,
        walkPhase: 0,
        isGrounded: false,
        shotsFired: 0,
      };
      // (no particle burst — keep the pet summon clean per request)


    } else if (state.selectedCharacter === 'davi' || state.selectedCharacter === 'emily' || state.selectedCharacter === 'isabella') {
      // Davi: bubbles power, Emily: singer (music notes orbit), Isabella: ninja (ice)
      state.coffeeTransforming = false;
      state.coffeeTransformFrame = 0;
      state.coffeeTransformPhase = 0;
      state.coffeeActive = true;
      state.coffeeTimer = specialDuration(state.selectedCharacter);
      p.power = state.selectedCharacter === 'davi' ? 'bubble' : state.selectedCharacter === 'isabella' ? 'ninja' : 'singer';
      const burstColors = state.selectedCharacter === 'davi'
        ? ['#bfe4ff', '#7ec3ff', '#ffffff', '#a8d8ff']
        : state.selectedCharacter === 'isabella'
          ? ['#e0f2ff', '#b8e0ff', '#ffffff', '#dcdcdc']
          : ['#c084fc', '#e9d5ff', '#ffffff', '#fbcfe8'];
      for (let i = 0; i < 20; i++) {
        state.particles.push({
          x: p.x + p.width / 2 + (Math.random() - 0.5) * 40,
          y: p.y + p.height / 2 + (Math.random() - 0.5) * 40,
          vx: (Math.random() - 0.5) * 5,
          vy: -Math.random() * 4 - 1,
          life: 30 + Math.random() * 20,
          maxLife: 50,
          color: burstColors[Math.floor(Math.random() * burstColors.length)],
          size: 6 + Math.random() * 10,
        });
      }
    } else if (state.selectedCharacter === 'jp') {
      // João: instant yellow aura, with no freeze and no coffee transformation animation.
      state.coffeeTransforming = false;
      state.coffeeTransformFrame = 0;
      state.coffeeTransformPhase = 0;
      state.coffeeActive = true;
      state.coffeeTimer = specialDuration(state.selectedCharacter);
      p.power = 'coffee';
      addParticles(state, p.x + p.width / 2, p.y + p.height / 2, '#facc15', 12);
    } else {
      state.coffeeTransformFrame++;
      const PHASE_DURATION = 40;
      state.coffeeTransformPhase = Math.min(2, Math.floor(state.coffeeTransformFrame / PHASE_DURATION));
      
      p.vx = 0;
      
      if (state.coffeeTransformFrame >= PHASE_DURATION * 3) {
        state.coffeeTransforming = false;
        state.coffeeTransformFrame = 0;
        state.coffeeTransformPhase = 0;
        state.coffeeActive = true;
        state.coffeeTimer = specialDuration(state.selectedCharacter);
        p.power = 'coffee';
        addParticles(state, p.x + p.width / 2, p.y + p.height / 2, '#FF4500', 12);
        addParticles(state, p.x + p.width / 2, p.y + p.height / 2, '#FFD700', 8);
      }
      
      return state; // JP stays frozen during ritual
    }
  }

  // Coffee ability timers
  if (state.coffeeActive && !state.teleportFrozen) {
    state.coffeeTimer--;

    if (state.coffeeTimer <= 0) {
      state.coffeeActive = false;
      state.coffeeTimer = 0;
      state.coffeeCooldown = specialCooldown(state.selectedCharacter);
      if (p.power === 'pajama' || p.power === 'phonecall' || p.power === 'writer' || p.power === 'teleport' || p.power === 'speedster' || p.power === 'guitar' || p.power === 'storm') {
        p.power = 'small';
        state.phoneDrones = [];
        state.alphabetLetters = [];
        state.teleportsLeft = 0;
        state.pendingTeleport = null;
        state.coffeeCooldown = specialCooldown(state.selectedCharacter);
      }
      if (p.power === 'coffee' || p.power === 'acting' || p.power === 'parrot' || p.power === 'phones' || p.power === 'bubble' || p.power === 'ninja' || p.power === 'singer') {
        const wasParrot = p.power === 'parrot';
        const wasPhones = p.power === 'phones';
        p.power = 'small';
        if (state.selectedCharacter === 'henry') {
          for (let i = 0; i < 10; i++) {
            state.particles.push({
              x: p.x + p.width / 2 + (Math.random() - 0.5) * 30,
              y: p.y + p.height / 2 + (Math.random() - 0.5) * 30,
              vx: (Math.random() - 0.5) * 2,
              vy: -Math.random() * 2 - 0.5,
              life: 25 + Math.random() * 15,
              maxLife: 40,
              color: '#BBBBBB',
              size: 6 + Math.random() * 8,
            });
          }
        }
        if (wasParrot && state.paperParrot) {
          const px = state.paperParrot.x;
          const py = state.paperParrot.y;
          for (let i = 0; i < 18; i++) {
            state.particles.push({
              x: px + (Math.random() - 0.5) * 20,
              y: py + (Math.random() - 0.5) * 20,
              vx: (Math.random() - 0.5) * 3,
              vy: -Math.random() * 2 - 0.5,
              life: 25 + Math.random() * 20,
              maxLife: 45,
              color: ['#1e3a8a', '#3b82f6', '#bfdbfe', '#ffffff'][Math.floor(Math.random() * 4)],
              size: 5 + Math.random() * 8,
            });
          }
          state.paperParrot = null;
        }
        if (wasPhones) {
          for (let i = 0; i < 18; i++) {
            state.particles.push({
              x: p.x + p.width / 2 + (Math.random() - 0.5) * 30,
              y: p.y + p.height / 2 + (Math.random() - 0.5) * 30,
              vx: (Math.random() - 0.5) * 4,
              vy: -Math.random() * 3 - 0.5,
              life: 25 + Math.random() * 20,
              maxLife: 45,
              color: ['#c9a87a', '#a37b4f', '#d4b896'][Math.floor(Math.random() * 3)],
              size: 5 + Math.random() * 8,
            });
          }
          state.phoneOrbit = null;
          state.ceramicPet = null;
          // Larissa has no cooldown — ability is gated by shard collection
          state.coffeeCooldown = 0;
        }
      }
    }
  }
  if (state.coffeeCooldown > 0) {
    state.coffeeCooldown--;
  }

  // Ensure Sther's pom pet is always spawned (immortal follower)
  if (state.selectedCharacter === 'sther' && !state.pomPet) {
    state.pomPet = {
      x: p.x + p.width / 2 - 40, y: p.y + p.height,
      vx: 0, vy: 0, facing: 1, walkPhase: 0, isGrounded: false,
    };
  } else if (state.selectedCharacter !== 'sther' && state.pomPet) {
    state.pomPet = null;
  }

  // Davi Santos: emit immediately and keep the playing pose only while the wave travels.
  if (input.coffeePressed && state.selectedCharacter === 'davisantos' &&
      state.tromboneAnimFrame <= 0 && state.daviBreath > 0) {
    state.tromboneAnimFrame = 108;
    state.coffeeActive = true;
    state.coffeeTimer = 108;
    state.tromboneChargedBreath = state.daviBreath;
    state.daviBreath = 0;
    p.vx = 0;
    const breath = state.tromboneChargedBreath;
    state.soundRings.push({
      x: p.x + p.width / 2, y: p.y + p.height / 2,
      radius: 20, maxRadius: breath >= 5 ? CANVAS_WIDTH * 1.1 : 60 + breath * 55,
      life: 108, maxLife: 108, hitIds: [],
    });
    addParticles(state, p.x + p.width / 2, p.y + p.height / 2, '#fbbf24', 12);
    playTromboneSfx();
  }

  // While trombone is playing: freeze horizontal movement; damage still applies.
  if (state.selectedCharacter === 'davisantos' && state.tromboneAnimFrame > 0) {
    p.vx = 0;
  }




  // Sther: lançar panqueca com S (mantém os IDs internos waffle por compatibilidade)
  if (input.coffeePressed && state.selectedCharacter === 'sther' && state.stherWaffles > 0) {
    state.stherWaffles -= 1;
    state.waffleShots.push({
      x: p.x + (p.facing === 1 ? p.width : 0),
      y: p.y + p.height / 2,
      vx: p.facing * 8, vy: 0, active: true, life: 180,
    });
    addFloatingText(state, '🥞', p.x + p.width / 2, p.y - 10);
    return state;
  }

  // Pedro: pick up the bazooka with S key (3 rockets)
  if (input.coffeePressed && state.selectedCharacter === 'pedro' &&
      state.pedroAmmo <= 0 && state.coffeeCooldown <= 0) {
    state.pedroAmmo = 3;
    p.power = 'bazooka';
    addFloatingText(state, '🚀 x3', p.x + p.width / 2, p.y - 10);
    for (let i = 0; i < 14; i++) {
      state.particles.push({
        x: p.x + p.width / 2 + (Math.random() - 0.5) * 30,
        y: p.y + p.height / 2 + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 3 - 1,
        life: 25 + Math.random() * 15, maxLife: 40,
        color: ['#fbbf24', '#f97316', '#ffffff'][Math.floor(Math.random() * 3)],
        size: 5 + Math.random() * 7,
      });
    }
    return state;
  }

  // Mariane: activate jester super with S key
  if (input.coffeePressed && state.selectedCharacter === 'mariane' &&
      !state.coffeeActive && state.coffeeCooldown <= 0 && !state.coffeeTransforming) {
    state.coffeeActive = true;
    state.coffeeTimer = specialDuration(state.selectedCharacter);
    p.power = 'jester';
    state.marianeAirJumpUsed = false;
    for (let i = 0; i < 18; i++) {
      state.particles.push({
        x: p.x + p.width / 2 + (Math.random() - 0.5) * 40,
        y: p.y + p.height / 2 + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 5,
        vy: -Math.random() * 4 - 1,
        life: 30 + Math.random() * 20, maxLife: 50,
        color: ['#ef4444', '#3b82f6', '#facc15', '#ffffff'][Math.floor(Math.random() * 4)],
        size: 6 + Math.random() * 10,
      });
    }
    return state;
  }

  // ---- New roster specials (no JP coffee ritual) ----
  const NEW_ABILITY_CHARS = ['joaomiguel', 'bernardo', 'jean', 'joaopaulo', 'wallace', 'calendario'];
  if (input.coffeePressed && NEW_ABILITY_CHARS.includes(state.selectedCharacter) &&
      !state.coffeeActive && state.coffeeCooldown <= 0) {
    state.coffeeActive = true;
    state.coffeeTimer = specialDuration(state.selectedCharacter);
    const c = state.selectedCharacter;
    if (c === 'joaomiguel') {
      p.power = 'pajama';
      addFloatingText(state, 'Hora de dormir! 😴', p.x + p.width / 2, p.y - 12);
      addParticles(state, p.x + p.width / 2, p.y + p.height / 2, '#a5b4fc', 16);
    } else if (c === 'bernardo') {
      p.power = 'phonecall';
      state.coffeeTimer = 99999; // sem cronômetro total; termina quando os celulares acabam
      for (let i = 0; i < 3; i++) {
        state.phoneDrones.push({
          x: p.x + p.width / 2, y: p.y + p.height / 2,
          vx: 0, vy: 0, active: true, life: 900, spin: 0, targetIndex: null, slot: i,
        });
      }
      addFloatingText(state, '📱 x3', p.x + p.width / 2, p.y - 12);
    } else if (c === 'jean') {
      p.power = 'writer';
      addFloatingText(state, 'Chuva de letras! 📚', p.x + p.width / 2, p.y - 12);
    } else if (c === 'joaopaulo') {
      p.power = 'teleport';
      state.teleportsLeft = 1;
      state.pendingTeleport = null;
      state.teleportFrozen = true;
      state.coffeeTimer = 99999; // frozen until the player taps
      p.vx = 0;
      addFloatingText(state, 'Toque para teleportar', p.x + p.width / 2, p.y - 12);
    } else if (c === 'calendario') {
      p.power = 'storm';
      (state as any)._stormCd = 180;
      addFloatingText(state, 'Tempestade! ⚡', p.x + p.width / 2, p.y - 12);
    } else {
      p.power = 'speedster';
      addFloatingText(state, 'Velocidade! 💨', p.x + p.width / 2, p.y - 12);
    }
    addParticles(state, p.x + p.width / 2, p.y + p.height / 2, '#ffffff', 12);
    return state;
  }

  // João Paulo: re-arm the frozen teleport while charges remain
  if (input.coffeePressed && state.selectedCharacter === 'joaopaulo' && state.coffeeActive
      && p.power === 'teleport' && state.teleportsLeft > 0 && !state.teleportFrozen) {
    state.teleportFrozen = true;
    state.coffeeTimer = 99999;
    p.vx = 0; p.vy = 0;
    return state;
  }

  // João Paulo: consume a queued screen tap as a teleport
  if (state.pendingTeleport && state.coffeeActive && p.power === 'teleport' && state.teleportsLeft > 0) {
    const t = state.pendingTeleport;
    state.pendingTeleport = null;
    addParticles(state, p.x + p.width / 2, p.y + p.height / 2, '#67e8f9', 14);
    p.x = Math.max(state.cameraX, Math.min(state.levelWidth * TILE_SIZE - p.width, t.x - p.width / 2));
    p.y = Math.max(0, Math.min(state.levelHeight * TILE_SIZE - p.height, t.y - p.height / 2));
    p.vx = 0; p.vy = 0;
    state.teleportsLeft--;
    state.teleportFrozen = false;
    addParticles(state, p.x + p.width / 2, p.y + p.height / 2, '#67e8f9', 16);
    if (state.teleportsLeft <= 0) {
      state.coffeeTimer = 1;
    } else {
      state.coffeeTimer = 1; // uma ativação concede exatamente um teletransporte
    }
  }
  if (!state.coffeeActive || p.power !== 'teleport') { state.pendingTeleport = null; state.teleportFrozen = false; }

  // While frozen everything in the level stands still and João Paulo can't move
  if (state.teleportFrozen) {
    p.vx = 0; p.vy = 0;
    return state;
  }


  // Activate ability with S key - coffee for JP, acting for Hennry, parrot for Andrey, ceramic pet for Larissa (needs 3 shards)
  // NOTE: davisantos, sther and mariane have their OWN S handlers above — never fall back to JP coffee.
  const noJpCoffeeChar = state.selectedCharacter === 'davisantos'
    || state.selectedCharacter === 'sther'
    || state.selectedCharacter === 'mariane'
    || state.selectedCharacter === 'pedro'
    || NEW_ABILITY_CHARS.includes(state.selectedCharacter);
  if (input.coffeePressed && !noJpCoffeeChar && !state.coffeeActive && state.coffeeCooldown <= 0 && !state.coffeeTransforming) {
    const isLarissa = state.selectedCharacter === 'larissa';
    if (isLarissa && state.larissaShards < 3) {
      addFloatingText(state, 'Precisa 3 cacos!', p.x + p.width / 2, p.y - 12);
    } else {
      if (isLarissa) state.larissaShards -= 3;
      state.coffeeTransformFrame = 0;
      state.coffeeTransformPhase = 0;
      if (state.selectedCharacter === 'jp') {
        state.coffeeTransforming = false;
        state.coffeeActive = true;
        state.coffeeTimer = specialDuration(state.selectedCharacter);
        p.power = 'coffee';
        addParticles(state, p.x + p.width / 2, p.y + p.height / 2, '#facc15', 12);
      } else {
        state.coffeeTransforming = true;
        p.vx = 0;
        return state;
      }
    }
  }



  // Timer
  state.timeAccumulator++;
  if (state.timeAccumulator >= 60) {
    state.timeAccumulator = 0;
    state.time--;
    if (state.time <= 0) {
      state.time = 0;
      p.invincibleFrames = 0;
      hurtPlayer(state);
      if (!p.isDead) state.needsReset = true;
    }
  }

  // Player dimensions based on power
  // Coffee keeps same collision size as small — the visual change is in the renderer only
  const oldHeight = p.height;
  if (p.power === 'small' || p.power === 'coffee') {
    p.height = TILE_SIZE - 4;
  } else {
    p.height = TILE_SIZE * 2 - 4;
  }
  // Adjust Y so feet stay on ground when height changes
  if (p.height !== oldHeight && p.isGrounded) {
    p.y -= (p.height - oldHeight);
  }

  // Horizontal movement
  const playingTrombone = state.selectedCharacter === 'davisantos' && state.tromboneAnimFrame > 0;
  const speedBoost = (state.coffeeActive && p.power === 'speedster') ? 1.75 : 1;
  const pinkTilt = pinkFloorTiltAngle(state);
  const inputDirection = input.left ? -1 : input.right ? 1 : 0;
  const slopeSpeedMultiplier = p.isGrounded && pinkTilt !== 0 && inputDirection !== 0
    ? (inputDirection * Math.sign(pinkTilt) > 0 ? 1.2 : 0.75)
    : 1;
  const maxSpeed = (input.run ? RUN_SPEED : WALK_SPEED) * speedBoost * slopeSpeedMultiplier;
  const movementAcceleration = ACCELERATION * slopeSpeedMultiplier;
  // Todos os personagens mantêm controle horizontal normal também no ar.
  // O chefe cinza tem a própria trava de direção em updateGrayChaser.
  if (!playingTrombone) {
    if (input.left) {
      p.vx = Math.max(p.vx - movementAcceleration, -maxSpeed);
      p.facing = -1;
    } else if (input.right) {
      p.vx = Math.min(p.vx + movementAcceleration, maxSpeed);
      p.facing = 1;
    } else {
      if (Math.abs(p.vx) < FRICTION) {
        p.vx = 0;
      } else {
        p.vx -= Math.sign(p.vx) * FRICTION;
      }
    }
  } else {
    p.vx = 0;
  }

  // A tilted pink-bird floor slowly pulls an idle player toward its lower side.
  const pinkTiltDirection = state.boss?.pinkGroundTiltDirection;
  if (p.isGrounded && pinkTilt !== 0 && pinkTiltDirection && !p.isDead && !input.left && !input.right) {
    // Nudge position directly so the floor gently carries an idle player
    // without adding walking velocity or switching the sprite to its walk pose.
    p.x += pinkTiltDirection * 0.8;
  }

  // Jump
  if (input.jumpPressed && p.isGrounded && !playingTrombone) {
    p.vy = JUMP_IMPULSE;
    p.isJumping = true;
    p.isGrounded = false;
    p.jumpHoldFrames = 0;
    if (state.selectedCharacter === 'mariane') state.marianeAirJumpUsed = false;
    playJumpSfx();

  } else if (input.jumpPressed && !p.isGrounded &&
             state.selectedCharacter === 'mariane' && state.coffeeActive &&
             p.power === 'jester' && !state.marianeAirJumpUsed) {
    // Mariane jester: double jump
    p.vy = JUMP_IMPULSE * 0.95;
    p.isJumping = true;
    p.jumpHoldFrames = 0;
    state.marianeAirJumpUsed = true;
    addParticles(state, p.x + p.width / 2, p.y + p.height, '#facc15', 8);
    playJumpSfx();
  }

  // Variable jump height
  if (p.isJumping && input.jump && p.jumpHoldFrames < JUMP_HOLD_MAX_FRAMES) {
    p.vy += GRAVITY * JUMP_HOLD_GRAVITY_FACTOR;
    p.jumpHoldFrames++;
  } else {
    p.vy += GRAVITY;
    if (p.vy > 0) p.isJumping = false;
  }

  if (p.isGrounded && (p as any).grayChaserFastFall) (p as any).grayChaserFastFall = false;
  const maxFallSpeed = (p as any).grayChaserFastFall ? 34 : 12;
  if (p.vy > maxFallSpeed) p.vy = maxFallSpeed;

  // Davi soap bubble: lançamento manual com intervalo mínimo de 2 segundos.
  if (p.power === 'bubble') {
    const s = state as any;
    s._daviBubbleCd = Math.max(0, (s._daviBubbleCd ?? 0) - 1);
    if (input.shootPressed && s._daviBubbleCd <= 0 && state.soapBubbles.length < 4) {
      s._daviBubbleCd = 2 * FPS;
      const bw = p.width * 1.1;
      state.soapBubbles.push({
        x: p.x + (p.facing === 1 ? p.width : -bw),
        y: p.y + p.height / 2 - bw / 2,
        vx: p.facing * 1.8, vy: 0,
        active: true, life: 600, captured: false, width: bw, height: bw,
      });
    }
  }

  // Shoot with P
  if (input.shootPressed && p.power !== 'acting' && p.power !== 'parrot' && p.power !== 'bubble') {
    if (state.selectedCharacter === 'pedro' && state.pedroAmmo > 0) {
      // Pedro: fast homing star rocket
      state.pedroAmmo--;
      let best: number | null = null; let bestD = Infinity;
      state.enemies.forEach((e, i) => {
        if (e.isDead) return;
        const d = Math.abs(e.x - p.x);
        if (d < bestD && d < 700) { bestD = d; best = i; }
      });
      state.starShots.push({
        x: p.x + (p.facing === 1 ? p.width : 0),
        y: p.y + p.height / 2,
        vx: p.facing * 9, vy: 0,
        active: true, life: 200, spin: 0, targetIndex: best,
      });
      if (state.pedroAmmo <= 0) {
        p.power = 'small';
        state.coffeeCooldown = specialCooldown(state.selectedCharacter);
        addFloatingText(state, 'Bazuca acabou!', p.x + p.width / 2, p.y - 12);
      }
    } else if (p.power === 'guitar' && state.theoNotes > 0) {
      // Téo: musical note that explodes on impact
      state.theoNotes--;
      state.starShots.push({
        x: p.x + (p.facing === 1 ? p.width : 0),
        y: p.y + p.height / 2,
        vx: p.facing * 8, vy: 0,
        active: true, life: 200, spin: 0, targetIndex: null, note: true,
      });
      if (state.theoNotes <= 0) {
        p.power = 'small';
        state.coffeeActive = false;
        state.coffeeCooldown = specialCooldown(state.selectedCharacter);
        addFloatingText(state, 'Notas acabaram!', p.x + p.width / 2, p.y - 12);
      }
    } else if (p.power === 'ninja' && state.iceShots.length < 3) {
      // Isabella: ice flake
      state.iceShots.push({
        x: p.x + (p.facing === 1 ? p.width : 0),
        y: p.y + p.height / 2,
        vx: p.facing * (FIREBALL_SPEED - 1),
        vy: 0, active: true, life: 180,
      });
    } else if (state.selectedCharacter === 'jp' && state.coffeeActive && p.power === 'coffee' && state.fireballs.length < 2) {
      // João can throw fireballs only during his active special.
      state.fireballs.push({
        x: p.x + (p.facing === 1 ? p.width : 0),
        y: p.y + p.height / 2,
        vx: p.facing * FIREBALL_SPEED,
        vy: 0,
        bounces: 0,
        active: true,
      });
    }
  }

  // Move X
  p.x += p.vx;
  if (p.x < 0) { p.x = 0; p.vx = 0; }

  // Collision X
  resolveCollisionX(state);

  // Follow a newly tilted floor before gravity, so the player stays attached
  // instead of being left below a side that has risen.
  if (p.isGrounded && pinkTilt !== 0) {
    const footX = p.x + p.width / 2;
    const baseFloor = tileFloorAt(state, footX, p.y);
    if (baseFloor !== null) p.y = pinkFloorYAt(state, footX, baseFloor) - p.height;
  }

  // Move Y
  p.y += p.vy;

  // Collision Y
  p.isGrounded = false;
  resolveCollisionY(state);

  // Falling into a pit costs all 3 hearts instantly.
  if (p.y > state.levelHeight * TILE_SIZE + 100) {
    if (killPlayerByPit(p)) {
      if (!state.unlimitedLives) state.lives = 0;
      state.damageFlashFrames = DAMAGE_FLASH_FRAMES;
      playDeathSfx();
    }
  }

  // Invincibility timer
  if (p.invincibleFrames > 0) p.invincibleFrames--;
  if ((state.bossShieldFrames ?? 0) > 0) state.bossShieldFrames!--;

  // A câmera acompanha o jogador até o ovo aparecer. Depois se aproxima
  // do ovo sem empurrar o personagem para as bordas do enquadramento.
  let eggCameraTarget: { x: number; y: number } | null = null;
  for (let row = 0; row < state.tiles.length && !eggCameraTarget; row++) {
    const col = state.tiles[row]?.findIndex(tile => tile.type === 'bird_egg') ?? -1;
    if (col >= 0) {
      eggCameraTarget = {
        x: col * TILE_SIZE + TILE_SIZE / 2,
        y: row * TILE_SIZE + TILE_SIZE / 2,
      };
    }
  }

  if (eggCameraTarget) {
    const eggIsVisible = eggCameraTarget.x >= state.cameraX &&
      eggCameraTarget.x <= state.cameraX + CANVAS_WIDTH &&
      eggCameraTarget.y >= state.cameraY &&
      eggCameraTarget.y <= state.cameraY + CANVAS_HEIGHT;
    const maxCameraX = Math.max(0, state.levelWidth * TILE_SIZE - CANVAS_WIDTH);
    const desiredX = Math.max(0, Math.min(maxCameraX, eggCameraTarget.x - CANVAS_WIDTH / 2));

    if (!state.birdEggCameraCentering && !state.birdEggCameraLocked && eggIsVisible) {
      state.birdEggCameraCentering = true;
      state.birdEggCameraHoldY = state.cameraY;
    }

    if (state.birdEggCameraCentering || state.birdEggCameraLocked) {
      if (state.birdEggCameraHoldY === undefined) state.birdEggCameraHoldY = state.cameraY;

      if (state.birdEggCameraCentering) {
        // Mantém o jogador longe dos cantos durante a panorâmica.
        const safeMinCameraX = Math.max(0, p.x - CANVAS_WIDTH * 0.72);
        const safeMaxCameraX = Math.min(maxCameraX, p.x - CANVAS_WIDTH * 0.28);
        const safeTargetX = Math.max(safeMinCameraX, Math.min(safeMaxCameraX, desiredX));
        const remaining = safeTargetX - state.cameraX;
        state.cameraX += remaining * 0.055;
        if (Math.abs(remaining) < 0.45) {
          state.cameraX = safeTargetX;
          // Se o ovo ainda não chegou ao centro, não força o jogador para o canto:
          // encerra a panorâmica no enquadramento seguro.
          state.birdEggCameraLocked = true;
          state.birdEggCameraCentering = false;
        }
      }
      // Altura totalmente fixa: a tela não desce durante a cena.
      state.cameraY = state.birdEggCameraHoldY;
    } else if (state.boss && state.boss.active && state.boss.kind !== 'parrot_tornado') {
      state.cameraX = state.boss.arenaLeftPx;
      state.cameraY = stepStageCamera(state.cameraY, p.y, state.levelHeight * TILE_SIZE, CANVAS_HEIGHT);
    } else {
      const targetCameraX = stepStageCameraX(p.x, state.levelWidth * TILE_SIZE, CANVAS_WIDTH);
      state.cameraX += (targetCameraX - state.cameraX) * 0.12;
      state.cameraY = stepStageCamera(state.cameraY, p.y, state.levelHeight * TILE_SIZE, CANVAS_HEIGHT);
    }
  } else {
    state.birdEggCameraLocked = false;
    state.birdEggCameraCentering = false;
    state.birdEggCameraHoldY = undefined;
    // O chefe cinza transforma a tela atual em uma arena fixa assim que entra na tela.
    const grayBoss = state.enemies.find(e => !e.isDead && e.type === 'gray_chaser');
    if (grayBoss && grayBoss.grayChaserCameraX === undefined &&
        grayBoss.x + grayBoss.width >= state.cameraX &&
        grayBoss.x <= state.cameraX + CANVAS_WIDTH &&
        grayBoss.y + grayBoss.height >= state.cameraY &&
        grayBoss.y <= state.cameraY + CANVAS_HEIGHT) {
      // Enquadra a arena no instante em que o chefe aparece: o jogador e o chão
      // ficam mais baixos no quadro, com espaço livre para a sequência aérea.
      // Depois desse ajuste inicial, a câmera não acompanha mais o voo vertical.
      const maxCameraY = Math.max(0, state.levelHeight * TILE_SIZE - CANVAS_HEIGHT);
      const arenaCameraY = Math.max(
        0,
        Math.min(maxCameraY, p.y + p.height / 2 - CANVAS_HEIGHT * 0.62)
      );
      grayBoss.grayChaserCameraX = state.cameraX;
      grayBoss.grayChaserCameraY = arenaCameraY;
      state.cameraY = arenaCameraY;
    }
    if (grayBoss && grayBoss.grayChaserCameraX !== undefined) {
      // A arena do papagaio cinza fica totalmente fixa nos dois eixos.
      // O motor limita o lançamento para que o jogador continue visível no quadro.
      state.cameraX = grayBoss.grayChaserCameraX;
      state.cameraY = grayBoss.grayChaserCameraY ?? state.cameraY;
    } else if (state.boss && state.boss.active && state.boss.kind !== 'parrot_tornado') {
      state.cameraX = state.boss.arenaLeftPx;
      state.cameraY = stepStageCamera(state.cameraY, p.y, state.levelHeight * TILE_SIZE, CANVAS_HEIGHT);
    } else {
      state.cameraX = stepStageCameraX(p.x, state.levelWidth * TILE_SIZE, CANVAS_WIDTH);
      state.cameraY = stepStageCamera(state.cameraY, p.y, state.levelHeight * TILE_SIZE, CANVAS_HEIGHT);
    }
  }

  // Durante a cena do ovo, a câmera fica parada e o jogador não pode sair da tela.
  if (state.birdEggCameraCentering || state.birdEggCameraLocked) {
    const minPlayerX = state.cameraX + 8;
    const maxPlayerX = state.cameraX + CANVAS_WIDTH - p.width - 8;
    if (p.x < minPlayerX) {
      p.x = minPlayerX;
      if (p.vx < 0) p.vx = 0;
    } else if (p.x > maxPlayerX) {
      p.x = maxPlayerX;
      if (p.vx > 0) p.vx = 0;
    }
  }

  // Enquanto o chefe cinza estiver ativo, o jogador não sai da tela parada.
  const grayArena = state.enemies.find(e => !e.isDead && e.type === 'gray_chaser' && e.grayChaserCameraX !== undefined);
  if (grayArena) {
    const minPlayerX = state.cameraX + 64;
    const maxPlayerX = state.cameraX + CANVAS_WIDTH - p.width - 64;
    if (p.x < minPlayerX) { p.x = minPlayerX; if (p.vx < 0) p.vx = 0; }
    if (p.x > maxPlayerX) { p.x = maxPlayerX; if (p.vx > 0) p.vx = 0; }
  }

  // Boss arena: clamp player horizontally
  if (state.boss && state.boss.active && state.boss.kind !== 'parrot_tornado') {
    const b = state.boss;
    if (p.x < b.arenaLeftPx) { p.x = b.arenaLeftPx; if (p.vx < 0) p.vx = 0; }
    if (p.x + p.width > b.arenaRightPx) { p.x = b.arenaRightPx - p.width; if (p.vx > 0) p.vx = 0; }
  }

  // Enemies
  updateEnemies(state, input);
  updateLasers(state);

  // Paper parrot (Andrey)
  updatePaperParrot(state);

  // Phone orbit (legacy, unused with new Larissa)
  updatePhoneOrbit(state);

  // Larissa ceramic system
  updateCeramicShards(state);
  updateCeramicPet(state);
  updateSeeds(state);
  updateFlowers(state);

  // New abilities
  updateIceShots(state);
  updateStarShots(state);
  updatePhoneDrones(state);
  updateAlphabetRain(state);
  updateStorm(state);
  updateSoapBubbles(state);
  updatePomPet(state);
  updateMusicDrops(state);
  updateWaffleDrops(state);
  updateWaffleShots(state);
  updateSoundRings(state);
  updateTromboneAnim(state);

  // Boss
  updateBoss(state);

  // Player-enemy collision
  checkEnemyCollision(state);

  // Spring / spikes tile interaction + boss trigger
  checkTileInteractions(state);


  // Coins (floating)
  state.coins.forEach(coin => {
    if (coin.collected) return;
    const dx = p.x + p.width / 2 - coin.x;
    const dy = p.y + p.height / 2 - coin.y;
    if (Math.abs(dx) < TILE_SIZE && Math.abs(dy) < TILE_SIZE) {
      coin.collected = true;
      state.coinCount++;
      state.score += 200;
      state.tempCoins += 1; // Floating coin gives +1
      addFloatingText(state, '+1🪙', coin.x, coin.y);
      addParticles(state, coin.x, coin.y, '#FFD700', 5);
      playCoinSfx();
      if (!state.coffeeActive && state.coffeeCooldown > 0) {
        state.coffeeCooldown = Math.max(0, state.coffeeCooldown - 60);
      }
      if (state.coinCount >= COINS_FOR_LIFE) {
        state.coinCount -= COINS_FOR_LIFE;
        state.lives = Math.min(3, state.lives + 1);
      }
    }
  });

  // PowerUps
  updatePowerUps(state);

  // Fireballs
  updateFireballs(state);

  // Emily's music notes damage enemies they touch — perfect circle, slow
  if (state.coffeeActive && state.selectedCharacter === 'emily' && state.player.power === 'singer') {
    const t = Date.now() / 320; // slower rotation
    const cx = state.player.x + state.player.width / 2;
    const cy = state.player.y + state.player.height / 2 - 6;
    const R = 70, hit = 18; // perfect circle
    for (let i = 0; i < 3; i++) {
      const a = t + (i * Math.PI * 2) / 3;
      const ox = cx + Math.cos(a) * R;
      const oy = cy + Math.sin(a) * R;
      for (const enemy of state.enemies) {
        if (enemy.isDead) continue;
        if (ox > enemy.x - hit && ox < enemy.x + enemy.width + hit &&
            oy > enemy.y - hit && oy < enemy.y + enemy.height + hit) {
          defeatEnemy(enemy, 20);
          state.score += 200;
          addParticles(state, ox, oy, '#a855f7', 6);
        }
      }
    }
  }


  // Particles
  state.particles = state.particles.filter(pt => {
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.vy += 0.15;
    pt.life--;
    return pt.life > 0;
  });

  // Floating texts
  state.floatingTexts = state.floatingTexts.filter(ft => {
    ft.y += ft.vy;
    ft.life--;
    return ft.life > 0;
  });

  // Pios e corações acontecem somente durante a comemoração do nascimento.
  if (state.allyBird && (state.allyBirdBirthEffectFrames ?? 0) > 0) {
    state.allyBirdBirthEffectFrames = Math.max(0, state.allyBirdBirthEffectFrames - 1);
    state.allyBirdChirpTimer = (state.allyBirdChirpTimer ?? 0) + 1;
    if (state.allyBirdChirpTimer >= 150) {
      state.allyBirdChirpTimer = 0;
      playBirdChirpSfx();
    }
    state.allyBirdHeartTimer = (state.allyBirdHeartTimer ?? 0) + 1;
    if (state.allyBirdHeartTimer >= 48) {
      state.allyBirdHeartTimer = 0;
      addFloatingText(state, '♥', state.allyBird.x, state.allyBird.y - 14);
    }
  }

  // Star check (level end)
  const pRight = p.x + p.width;
  const pBottom = p.y + p.height;
  const firstCol = Math.floor(p.x / TILE_SIZE);
  const lastCol = Math.floor((pRight - 0.001) / TILE_SIZE);
  const firstRow = Math.floor(p.y / TILE_SIZE);
  const lastRow = Math.floor((pBottom - 0.001) / TILE_SIZE);
  let touchedFinish = false;
  for (let r = firstRow; r <= lastRow && !touchedFinish; r++) {
    for (let c = firstCol; c <= lastCol; c++) {
      const tile = getTile(state, c, r);
      if (tile.type === 'star' || tile.type === 'flag_pole' || tile.type === 'flag_top') {
        const tileX = c * TILE_SIZE;
        const tileY = r * TILE_SIZE;
        if (p.x < tileX + TILE_SIZE && pRight > tileX && p.y < tileY + TILE_SIZE && pBottom > tileY) {
          touchedFinish = true;
          break;
        }
      }
    }
  }
  if (touchedFinish) {
    state.levelComplete = true;
    const timeBonus = state.time * 50;
    state.score += timeBonus;
  }

  return state;
}

function resolveCollisionX(state: GameState) {
  const p = state.player;
  const top = Math.floor(p.y / TILE_SIZE);
  const bottom = Math.floor((p.y + p.height - 1) / TILE_SIZE);
  // The floor graphics are rotated but the tile cells are not. Their stale
  // side collisions can snap the player backward mid-arena; arena bounds are
  // clamped separately and vertical landing uses the sloped-floor solver.
  if (pinkFloorTiltAngle(state) !== 0) return;
  const left = Math.floor(p.x / TILE_SIZE);
  const right = Math.floor((p.x + p.width - 1) / TILE_SIZE);

  for (let r = top; r <= bottom; r++) {
    // Right collision
    const rightTile = getTile(state, right, r);
    if (isSolid(rightTile) && p.vx > 0) {
      p.x = right * TILE_SIZE - p.width;
      p.vx = 0;
    }
    // Left collision
    const leftTile = getTile(state, left, r);
    if (isSolid(leftTile) && p.vx < 0) {
      p.x = (left + 1) * TILE_SIZE;
      p.vx = 0;
    }
  }
}

function resolveCollisionY(state: GameState) {
  const p = state.player;
  const left = Math.floor(p.x / TILE_SIZE);
  const right = Math.floor((p.x + p.width - 1) / TILE_SIZE);

  if (p.vy >= 0) {
    const tilt = pinkFloorTiltAngle(state);
    if (tilt !== 0) {
      const previousFeet = p.y + p.height - p.vy;
      const nextFeet = p.y + p.height;
      const previousTop = p.y - p.vy;
      const centerX = p.x + p.width / 2;
      for (let col = left; col <= right; col++) {
        const footX = Math.max(col * TILE_SIZE + 1, Math.min((col + 1) * TILE_SIZE - 1, centerX));
        // Find the first supporting tile below the player's previous top. The
        // lower solid rows are the ground's body, not extra floating platforms.
        const baseFloor = tileFloorAt(state, footX, Math.max(0, previousTop));
        if (baseFloor === null) continue;
        const floorY = pinkFloorYAt(state, footX, baseFloor);
        if (previousFeet <= floorY + 0.01 && nextFeet >= floorY - 0.01) {
          p.y = floorY - p.height;
          p.vy = 0;
          p.isGrounded = true;
          p.isJumping = false;
          return;
        }
      }
      return;
    }
    // Falling - check below
    const bottom = Math.floor((p.y + p.height) / TILE_SIZE);
    for (let c = left; c <= right; c++) {
      const tile = getTile(state, c, bottom);
      const tileTop = bottom * TILE_SIZE;
      const previousFeet = p.y + p.height - p.vy;
      const landsOnEgg = tile.type === 'bird_egg' && previousFeet <= tileTop + 2;
      if (landsOnEgg || isSolid(tile)) {
        p.y = tileTop - p.height;
        p.vy = 0;
        p.isGrounded = true;
        p.isJumping = false;
      }
    }
  } else {
    // Rising - check above
    const top = Math.floor(p.y / TILE_SIZE);
    for (let c = left; c <= right; c++) {
      const tile = getTile(state, c, top);
      if (isSolid(tile)) {
        p.y = (top + 1) * TILE_SIZE;
        p.vy = 0;
        // Hit block from below
        handleBlockHit(state, c, top);
      }
    }
  }
}

export function handleBlockHit(state: GameState, col: number, row: number) {
  const tile = state.tiles[row]?.[col];
  if (!tile) return;
  playBlockHitSfx(tile.type === 'question' || tile.type === 'question_used');


  if (tile.type === 'question' && tile.content) {
    if (state.player.power === 'small' && tile.content === 'mushroom') {
      spawnPowerUp(state, col, row, 'mushroom');
    } else if (state.player.power !== 'small' && tile.content === 'mushroom') {
      spawnPowerUp(state, col, row, 'fireflower');
    } else {
      spawnPowerUp(state, col, row, tile.content);
    }
    tile.type = 'question_used';
    tile.content = undefined;
    addParticles(state, col * TILE_SIZE + TILE_SIZE / 2, row * TILE_SIZE, '#FFD700', 3);
  } else if (tile.type === 'brick') {
    if (state.player.power !== 'small') {
      tile.type = 'empty';
      tile.broken = true;
      state.score += 50;
      addParticles(state, col * TILE_SIZE + TILE_SIZE / 2, row * TILE_SIZE + TILE_SIZE / 2, '#B85C3A', 8);
    } else {
      // Bump animation (just particles)
      addParticles(state, col * TILE_SIZE + TILE_SIZE / 2, row * TILE_SIZE, '#B85C3A', 2);
    }
  }
}

export function updateDrillCat(state: GameState, enemy: Enemy) {
  if (!isEnemyOnScreen(enemy, state.cameraX, state.cameraY, CANVAS_WIDTH, CANVAS_HEIGHT)) return;
  enemy.vx = 0;
  enemy.drillImpactFrames = Math.max(0, (enemy.drillImpactFrames || 0) - 1);
  enemy.drillTimer = (enemy.drillTimer ?? 119) + 1;
  const previousFeet = enemy.y + enemy.height;
  enemy.vy = Math.min(12, enemy.vy + GRAVITY);
  const nextFeet = previousFeet + enemy.vy;
  let landed = false;
  // Only descending feet can land; sweep every crossed row to avoid tunneling.
  if (enemy.vy >= 0) {
    for (let row = Math.floor(previousFeet / TILE_SIZE); row <= Math.floor(nextFeet / TILE_SIZE); row++) {
      if (row * TILE_SIZE < previousFeet - 0.01) continue;
      for (let col = Math.floor(enemy.x / TILE_SIZE); col <= Math.floor((enemy.x + enemy.width - 1) / TILE_SIZE); col++) {
        if (!isSolid(getTile(state, col, row))) continue;
        enemy.y = row * TILE_SIZE - enemy.height;
        enemy.vy = 0;
        landed = true;
        break;
      }
      if (landed) break;
    }
  }
  if (!landed) enemy.y += enemy.vy;
  if (landed && enemy.drillJumping) {
    enemy.drillJumping = false;
    enemy.drillImpactFrames = 18;
    state.cameraShakeFrames = 18;
    const impactX = enemy.x + enemy.width / 2;
    addParticles(state, impactX, enemy.y + enemy.height, '#c08457', 18);
    const p = state.player;
    if (p.isGrounded && !p.isDead) {
      p.vx = (p.x + p.width / 2 < impactX ? -1 : 1) * 8;
      p.vy = -7.5;
      p.isJumping = true;
      p.isGrounded = false;
    }
  }
  if (landed && !enemy.drillJumping && enemy.drillTimer >= 120) {
    enemy.drillTimer = 0;
    enemy.drillJumping = true;
    enemy.vy = -10;
  }
}

function updateSpecialCat(state: GameState, enemy: Enemy) {
  const p = state.player;
  const pcx = p.x + p.width / 2;
  const ecx = enemy.x + enemy.width / 2;

  if (enemy.type === 'yellow_cat') {
    // Flying cat: only chases while visible on the player's screen
    enemy.flyPhase = (enemy.flyPhase || 0) + 0.08;
    const visible = enemy.x + enemy.width > state.cameraX && enemy.x < state.cameraX + CANVAS_WIDTH;
    if (!visible) {
      enemy.vx *= 0.9; enemy.vy *= 0.9;
      enemy.y += Math.sin(enemy.flyPhase) * 0.3;
      return;
    }
    const dx = pcx - ecx;
    const dy = (p.y + p.height / 2) - (enemy.y + enemy.height / 2);
    const dist = Math.hypot(dx, dy) || 1;
    const speed = 1.6;
    enemy.vx += (dx / dist) * 0.08;
    enemy.vy += (dy / dist) * 0.08;
    enemy.vx = Math.max(-speed, Math.min(speed, enemy.vx));
    enemy.vy = Math.max(-speed, Math.min(speed, enemy.vy));
    enemy.x += enemy.vx;
    enemy.y += enemy.vy + Math.sin(enemy.flyPhase) * 0.5;
    enemy.walkDir = dx >= 0 ? 1 : -1;
    return;
  }


  if (enemy.type === 'robot_cat') {
    // Stays still and fires in the fixed direction saved in the level map.
    enemy.walkDir = enemy.walkDir ?? -1;
    enemy.vx = 0;
    enemy.vy += GRAVITY;
    if (enemy.vy > 8) enemy.vy = 8;
    enemy.y += enemy.vy;
    const bot = Math.floor((enemy.y + enemy.height) / TILE_SIZE);
    for (let c = Math.floor(enemy.x / TILE_SIZE); c <= Math.floor((enemy.x + enemy.width - 1) / TILE_SIZE); c++) {
      if (isSolid(getTile(state, c, bot))) { enemy.y = bot * TILE_SIZE - enemy.height; enemy.vy = 0; }
    }
    if (enemy.poweredByGreenBeam) {
      enemy.laserTimer = 0;
      return;
    }
    enemy.laserTimer = (enemy.laserTimer || 0) + 1;
    if (enemy.laserTimer >= 110) {
      enemy.laserTimer = 0;
      if (!state.lasers) state.lasers = [];
      state.lasers.push({
        x: ecx + enemy.walkDir * (enemy.width / 2),
        y: enemy.y + enemy.height * 0.32,
        vx: enemy.walkDir * 6.5, vy: 0, active: true, life: 200,
      });
    }
    return;
  }

  if (enemy.type === 'blue_cat') {
    enemy.vy += GRAVITY;
    if (enemy.vy > 8) enemy.vy = 8;
    enemy.y += enemy.vy;
    const blueBot = Math.floor((enemy.y + enemy.height) / TILE_SIZE);
    for (let c = Math.floor(enemy.x / TILE_SIZE); c <= Math.floor((enemy.x + enemy.width - 1) / TILE_SIZE); c++) {
      if (isSolid(getTile(state, c, blueBot))) { enemy.y = blueBot * TILE_SIZE - enemy.height; enemy.vy = 0; }
    }
    enemy.x += enemy.vx;
    reverseAtCliff(state, enemy);
    enemy.walkDir = enemy.vx >= 0 ? 1 : -1;
    return;
  }

  if (enemy.type === 'green_cat') {
    updateGreenCat(state, enemy);
    return;
  }

  if (enemy.type === 'drill_cat') {
    updateDrillCat(state, enemy);
    return;
  }

  if (enemy.type === 'white_cat') {
    updateWhiteRocketCat(state, enemy);
    return;
  }

  // Red cat: sits, then hops forward towards the player
  enemy.vy += GRAVITY;
  if (enemy.vy > 8) enemy.vy = 8;
  enemy.y += enemy.vy;
  let grounded = false;
  const bot = Math.floor((enemy.y + enemy.height) / TILE_SIZE);
  for (let c = Math.floor(enemy.x / TILE_SIZE); c <= Math.floor((enemy.x + enemy.width - 1) / TILE_SIZE); c++) {
    if (isSolid(getTile(state, c, bot))) { enemy.y = bot * TILE_SIZE - enemy.height; enemy.vy = 0; grounded = true; }
  }
  if (grounded) {
    enemy.isHopping = false;
    enemy.vx *= 0.6;
    if (Math.abs(enemy.vx) < 0.1) enemy.vx = 0;
    enemy.hopTimer = (enemy.hopTimer || 0) + 1;
    if (enemy.hopTimer >= 70) {
      enemy.hopTimer = 0;
      const dir = pcx >= ecx ? 1 : -1;
      enemy.walkDir = dir as 1 | -1;
      enemy.vx = dir * 3.2;
      enemy.vy = -6.5;
      enemy.isHopping = true;
    }
  } else {
    enemy.isHopping = true;
  }
  enemy.x += enemy.vx;
  if (grounded) reverseAtCliff(state, enemy);
  // Wall collision
  const top = Math.floor(enemy.y / TILE_SIZE);
  const btm = Math.floor((enemy.y + enemy.height - 1) / TILE_SIZE);
  for (let r = top; r <= btm; r++) {
    if (enemy.vx > 0 && isSolid(getTile(state, Math.floor((enemy.x + enemy.width) / TILE_SIZE), r))) {
      enemy.x = Math.floor((enemy.x + enemy.width) / TILE_SIZE) * TILE_SIZE - enemy.width - 0.1; enemy.vx = 0;
    } else if (enemy.vx < 0 && isSolid(getTile(state, Math.floor(enemy.x / TILE_SIZE), r))) {
      enemy.x = (Math.floor(enemy.x / TILE_SIZE) + 1) * TILE_SIZE + 0.1; enemy.vx = 0;
    }
  }
  if (enemy.vx !== 0) enemy.walkDir = enemy.vx > 0 ? 1 : -1;
}

export function updateGreenCat(state: GameState, enemy: Enemy) {
  // O ciclo continua mesmo fora da câmera. Ao voltar, o laser reflete
  // exatamente o tempo real transcorrido.
  enemy.vx = 0; enemy.vy = 0;
  const cycle = enemy.laserTimer || 0;
  const firing = cycle < 300; // 5 s soltando laser, 3 s sem (total 480 frames)
  enemy.laserTimer = (cycle + 1) % 480;
  if (!firing) return;

  const ecx = enemy.x + enemy.width / 2;
  // Quando o gato está visível, o feixe nasce exatamente nele. Só estendemos
  // o feixe até o topo da câmera quando o gato ficou abaixo da tela, para que
  // ele continue aparecendo sem parecer que sai do céu enquanto está visível.
  const sourceTop = enemy.y + enemy.height;
  const enemyBelowCamera = enemy.y > state.cameraY + CANVAS_HEIGHT;
  const beamTop = enemyBelowCamera ? state.cameraY : sourceTop;
  let beamBottom = state.levelHeight * TILE_SIZE;

  // Check if a robot_cat sits directly underneath this green_cat
  let hitRobot: Enemy | null = null;
  for (const other of state.enemies) {
    if (other.isDead || other.type !== 'robot_cat') continue;
    const rcx = other.x + other.width / 2;
    if (Math.abs(rcx - ecx) < TILE_SIZE * 0.9 && other.y >= enemy.y + enemy.height - 8 && other.y < beamBottom) {
      beamBottom = other.y + other.height * 0.32;
      hitRobot = other;
    }
  }

  if (!state.lasers) state.lasers = [];
  state.lasers.push({
    x: ecx, y: beamTop, vx: 0, vy: 0, active: true, life: 2,
    beam: true, solid: true, width: 14, height: Math.max(12, beamBottom - beamTop),
  });

  if (hitRobot) {
    hitRobot.poweredByGreenBeam = true;
    const dir: 1 | -1 = (hitRobot.walkDir || (state.player.x + state.player.width / 2 >= hitRobot.x + hitRobot.width / 2 ? 1 : -1)) as 1 | -1;
    const originX = hitRobot.x + hitRobot.width / 2 + dir * (hitRobot.width / 2);
    const originY = hitRobot.y + hitRobot.height * 0.32;
    const specialInfiniteRange = !!enemy.greenBeamInfiniteRobotLaser;
    const maxLen = specialInfiniteRange ? (state.levelWidth + 1) * TILE_SIZE : CANVAS_WIDTH;
    let endX = originX + dir * maxLen;
    const step = TILE_SIZE / 2;
    for (let dist = step; dist <= maxLen; dist += step) {
      const tx = originX + dir * dist;
      const col = Math.floor(tx / TILE_SIZE);
      const blocked = specialInfiniteRange
        ? blocksLaser(state, tx, originY)
        : isSolid(getTile(state, col, Math.floor(originY / TILE_SIZE)));
      if (blocked) {
        endX = dir > 0 ? col * TILE_SIZE : (col + 1) * TILE_SIZE;
        break;
      }
    }
    const leftX = Math.min(originX, endX);
    const spanW = Math.max(18, Math.abs(endX - originX));
    state.lasers.push({
      x: leftX, y: originY, vx: 0, vy: 0, active: true, life: 2,
      beam: true, horizontal: true, pushOnly: true, pushDir: dir, width: spanW, height: 6,
    });
    if (cycle % 4 === 0) {
      addParticles(state, originX, originY, '#22d3ee', 3);
    }
  }
}

export function updateWhiteRocketCat(state: GameState, enemy: Enemy) {
  const p = state.player;
  // O ramo do papagaio que usa a rotina de foguete também precisa consultar
  // a mesma coordenada fixa; nunca deve derivá-la da altura do chão.
  const fixedAimY = getOrSetGrayChaserFixedAimY(enemy, state.cameraY, CANVAS_HEIGHT);
  const phase = enemy.rocketPhase || 'idle';
  enemy.rocketTimer = (enemy.rocketTimer || 0) + 1;
  if (phase === 'idle') {
    enemy.vx = 0;
    enemy.vy = Math.min(8, enemy.vy + GRAVITY);
    enemy.y += enemy.vy;
    const bot = Math.floor((enemy.y + enemy.height) / TILE_SIZE);
    for (let c = Math.floor(enemy.x / TILE_SIZE); c <= Math.floor((enemy.x + enemy.width - 1) / TILE_SIZE); c++) {
      if (isSolid(getTile(state, c, bot))) { enemy.y = bot * TILE_SIZE - enemy.height; enemy.vy = 0; }
    }
  }
  if (phase === 'idle' && (enemy.rocketTimer || 0) >= 120) {
    enemy.rocketPhase = 'launching'; enemy.rocketTimer = 0;
    enemy.rocketTargetX = p.x + p.width / 2; enemy.rocketTargetY = p.y + p.height / 2;
    return;
  }
  if (phase === 'launching') {
    enemy.y -= 14;
    if (enemy.y + enemy.height < state.cameraY - 20 || (enemy.rocketTimer || 0) >= 45) {
      enemy.rocketPhase = 'tracking'; enemy.rocketTimer = 0;
    }
    return;
  }
  if (phase === 'tracking' && (enemy.grayChaserBrickBatch ?? 0) > 0) {
    // Segunda etapa: o jogador conserva a física normal. A mira controla apenas X.
    const groundY = enemy.grayChaserGroundY ?? (enemy.y + enemy.height);
    if (enemy.grayChaserLaunchTimer === undefined) enemy.grayChaserLaunchTimer = 24;
    if (enemy.grayChaserLaunchTimer > 0) enemy.grayChaserLaunchTimer--;
    if (enemy.grayChaserLaunchTimer <= 0 && !(enemy as any).grayChaserAimLocked) {
      const aimMinX = state.cameraX + 32, aimMaxX = state.cameraX + CANVAS_WIDTH - 32;
      enemy.grayChaserAimX = Math.max(aimMinX, Math.min(aimMaxX, p.x + p.width / 2));
      enemy.grayChaserAimY = fixedAimY;
    }
    // O papagaio colide com paredes e pousa sobre qualquer tijolo da pilha.
    stepGrayChaserBrickJump(state, enemy);
    enemy.grayChaserTimer = Math.max(0, (enemy.grayChaserTimer ?? 0) - 1);
    if (enemy.grayChaserTimer <= 0 && !(enemy as any).grayChaserAimLocked) {
      (enemy as any).grayChaserAimLocked = true;
      enemy.grayChaserTimer = 2 * FPS;
    } else if (enemy.grayChaserTimer <= 0 && (enemy as any).grayChaserAimLocked) {
      enemy.grayChaserPhase = 'strike';
      enemy.grayChaserTimer = 0;
    }
    return;
  }
  if (phase === 'tracking') {
    enemy.rocketTargetX = p.x + p.width / 2; enemy.rocketTargetY = p.y + p.height / 2;
    if ((enemy.rocketTimer || 0) >= 180) { enemy.rocketPhase = 'locked'; enemy.rocketTimer = 0; }
    return;
  }
  if (phase === 'locked') {
    // A mira fica parada por exatamente 1 segundo antes da queda.
    if ((enemy.rocketTimer || 0) >= 60) {
      enemy.rocketPhase = 'descending';
      enemy.rocketTimer = 0;
      // Reposiciona o gato acima da área visível, mantendo o X travado.
      enemy.x = (enemy.rocketTargetX ?? p.x + p.width / 2) - enemy.width / 2;
      enemy.y = state.cameraY - enemy.height - 24;
      enemy.vy = 24;
    }
    return;
  }
  if (phase === 'descending') {
    const ty = (enemy.rocketTargetY ?? p.y + p.height / 2) - enemy.height / 2;
    // Queda reta: o alvo horizontal foi travado pela mira e não é atualizado.
    enemy.y += enemy.vy || 24;
    if (enemy.y >= ty - 2) {
      const ex = enemy.x + enemy.width / 2, ey = enemy.y + enemy.height / 2;
      const blastRadius = 88;
      state.cameraShakeFrames = 14;
      addParticles(state, ex, ey, '#f8fafc', 42);
      state.soundRings.push({ x: ex, y: ey, radius: 16, maxRadius: blastRadius, life: 30, maxLife: 30, hitIds: [] });
      if (Math.hypot(p.x + p.width / 2 - ex, p.y + p.height / 2 - ey) < blastRadius) hurtPlayer(state, ex);
      enemy.isDead = true; enemy.deathTimer = 30;
    }
  }
}

export function updateLasers(state: GameState) {
  if (!state.lasers) { state.lasers = []; return; }
  const p = state.player;
  state.lasers = state.lasers.filter(l => {
    if (!l.active) return false;
    l.x += l.vx; l.y += l.vy;
    l.life--;
    if (l.life <= 0) return false;
    if (!l.beam && isSolid(getTile(state, Math.floor(l.x / TILE_SIZE), Math.floor(l.y / TILE_SIZE)))) {
      addParticles(state, l.x, l.y, '#22d3ee', 4);
      return false;
    }
    if (!l.beam && (l.x < state.cameraX - 120 || l.x > state.cameraX + CANVAS_WIDTH + 120)) return false;
    const isDisguised = state.coffeeActive && p.power === 'acting';
    if (l.beam && !l.horizontal) {
      const halfW = (l.width || 12) / 2;
      const beamH = l.height || 200;
      const overlaps = p.x < l.x + halfW && p.x + p.width > l.x - halfW && p.y + p.height > l.y && p.y < l.y + beamH;
      if (overlaps) {
        if (l.solid) {
          if (p.x + p.width / 2 < l.x) { p.x = l.x - halfW - p.width; if (p.vx > 0) p.vx = 0; }
          else { p.x = l.x + halfW; if (p.vx < 0) p.vx = 0; }
        }
        if (!p.isDead && !isDisguised && p.invincibleFrames <= 0) {
          hurtPlayer(state, l.x);
          addParticles(state, l.x, p.y + p.height / 2, '#86efac', 8);
        }
      }
      return true;
    }
    if (l.beam && l.horizontal) {
      const beamW = l.width || 18;
      const beamH = l.height || 4;
      const overlaps = p.x < l.x + beamW && p.x + p.width > l.x && p.y + p.height > l.y - beamH / 2 && p.y < l.y + beamH / 2;
      if (overlaps && !p.isDead) {
        const dir = l.pushDir || (p.x + p.width / 2 < l.x + beamW / 2 ? -1 : 1);
        p.vx = dir * 7;
        if (l.pushOnly) {
          addParticles(state, p.x + p.width / 2, l.y, '#22d3ee', 2);
        } else if (!isDisguised && p.invincibleFrames <= 0) {
          hurtPlayer(state, l.x);
          addParticles(state, p.x + p.width / 2, l.y, '#22d3ee', 8);
        }
      }
      return true;
    }
    const laserHit = l.x > p.x && l.x < p.x + p.width && l.y > p.y && l.y < p.y + p.height;
    if (!p.isDead && !isDisguised && p.invincibleFrames <= 0 && laserHit) {
      hurtPlayer(state, l.x);
      addParticles(state, l.x, l.y, '#22d3ee', 8);
      return false;
    }
    return true;
  });
}

function stepGrayChaserBrickJump(state: GameState, enemy: Enemy) {
  const minX = state.cameraX + 24;
  const maxX = state.cameraX + CANVAS_WIDTH - enemy.width - 24;
  if (enemy.walkDir !== -1 && enemy.walkDir !== 1) enemy.walkDir = 1;
  // Só decola quando está realmente apoiado em um tile sólido. Bater no teto
  // zera a velocidade, mas não pode ser confundido com uma aterrissagem.
  if (enemy.vy === 0 && grayChaserHasSupport(state.tiles, enemy, TILE_SIZE)) {
    enemy.vy = -9;
  }
  const horizontal = moveGrayChaserWithTileCollision(
    state.tiles, enemy, enemy.walkDir * 4.5, 0, TILE_SIZE,
  );
  if (horizontal.hitWall) enemy.walkDir = enemy.walkDir === -1 ? 1 : -1;
  if (enemy.x <= minX) { enemy.x = minX; enemy.walkDir = 1; }
  if (enemy.x >= maxX) { enemy.x = maxX; enemy.walkDir = -1; }
  enemy.vy = Math.min(12, enemy.vy + GRAVITY);
  const vertical = moveGrayChaserWithTileCollision(state.tiles, enemy, 0, enemy.vy, TILE_SIZE);
  if (vertical.landed) {
    enemy.vy = 0;
    // Atualiza o piso de referência para o topo do tijolo em que pousou.
    enemy.grayChaserGroundY = enemy.y + enemy.height;
  } else if (vertical.hitCeiling) {
    enemy.vy = 0;
  }
  enemy.vx = enemy.walkDir * 4.5;
}

function updateGrayChaser(state: GameState, enemy: Enemy, input: InputState) {
  // Três acertos bastam para derrotar o chefe (em vez de quatro).
  if (!(enemy as any).grayChaserHealthInitialized) {
    enemy.hp = 3;
    (enemy as any).grayChaserHealthInitialized = true;
  }
  const p = state.player;
  // Uma única coordenada vertical mundial para a mira durante toda a luta.
  // Mudanças no chão, nas pilhas e nos saltos do chefe não a recalculam.
  const fixedAimY = getOrSetGrayChaserFixedAimY(enemy, state.cameraY, CANVAS_HEIGHT);
  const phase = enemy.grayChaserPhase || 'chase';
  if (enemy.grayChaserFinishBirdFrames !== undefined) {
    const framesLeft = enemy.grayChaserFinishBirdFrames;
    const elapsed = 49 - framesLeft;
    const progress = Math.max(0, Math.min(1, elapsed / 48));
    const horizontalProgress = progress <= 0.5 ? progress * 2 : (1 - progress) * 2;
    const targetX = enemy.x + enemy.width / 2;
    const startX = enemy.grayChaserFinishBirdStartX ?? targetX + 140;
    const startY = state.cameraY + 24;
    const tornadoHeight = enemy.height * 2.45;
    const impactY = enemy.y + enemy.height - tornadoHeight + 24;
    enemy.grayChaserFinishBirdX = startX + (targetX - startX) * horizontalProgress;
    enemy.grayChaserFinishBirdY = startY + (impactY - startY) * 4 * progress * (1 - progress);
    if (elapsed >= 24 && !enemy.grayChaserFinishBirdImpactDone) {
      enemy.grayChaserFinishBirdImpactDone = true;
      playDamageSfx();
      addParticles(state, targetX, impactY, '#fef08a', 18);
      addParticles(state, targetX, impactY, '#ffffff', 10);
      addFloatingText(state, 'GOLPE AÉREO!', targetX, impactY - 20);
    }
    enemy.grayChaserFinishBirdFrames = Math.max(0, framesLeft - 1);
    if (framesLeft <= 1) {
      defeatEnemy(enemy, 30);
      enemy.grayChaserPhase = 'chase';
      enemy.grayChaserFinishBirdFrames = undefined;
      playAlienKillSfx();
      return;
    }
  }
  if (phase === 'gray_flip_spin') {
    const spinElapsed = (enemy as any).grayChaserSpinElapsed ?? 0;
    enemy.x = state.cameraX + CANVAS_WIDTH / 2 - enemy.width / 2;
    const tornadoH = enemy.height * 2.45;
    enemy.y = state.cameraY + CANVAS_HEIGHT / 2 - enemy.height + tornadoH / 2;
    enemy.vx = 0;
    enemy.vy = 0;
    (enemy as any).grayChaserSpinElapsed = Math.min(5 * FPS, spinElapsed + 1);
    enemy.grayChaserTimer = Math.max(0, (enemy.grayChaserTimer ?? 0) - 1);
    if (enemy.grayChaserTimer <= 0) {
      (enemy as any).grayChaserFlipped = true;
      enemy.grayChaserPhase = 'brick_exit';
      enemy.walkDir = 1;
      enemy.vx = 7;
    }
    return;
  }
  if (phase === 'brick_exit') {
    // Desce até a superfície real dos tiles visíveis, não até uma altura
    // inventada a partir da borda inferior da tela.
    if (!(enemy as any).grayChaserExitGrounded) {
      const bottomVisibleRow = Math.min(
        state.levelHeight - 1,
        Math.floor((state.cameraY + CANVAS_HEIGHT - 1) / TILE_SIZE),
      );
      const centerCol = Math.max(0, Math.min(
        state.levelWidth - 1,
        Math.floor((enemy.x + enemy.width / 2) / TILE_SIZE),
      ));
      let landingRow = findGrayChaserBrickLandingRow(state.tiles, centerCol, bottomVisibleRow);
      if (landingRow === null) {
        let bestDistance = Infinity;
        for (let col = 0; col < state.levelWidth; col++) {
          const candidate = findGrayChaserBrickLandingRow(state.tiles, col, bottomVisibleRow);
          if (candidate === null) continue;
          const distance = Math.abs(col * TILE_SIZE + TILE_SIZE / 2 - (enemy.x + enemy.width / 2));
          if (distance < bestDistance) { bestDistance = distance; landingRow = candidate; }
        }
      }
      if (landingRow === null) return;
      const floorSurfaceY = (landingRow + 1) * TILE_SIZE;
      const floorEnemyY = floorSurfaceY - enemy.height;
      enemy.x = Math.max(state.cameraX + 16, Math.min(state.cameraX + CANVAS_WIDTH - enemy.width - 16, enemy.x));
      enemy.y = Math.min(floorEnemyY, enemy.y + 12);
      enemy.vx = 0;
      enemy.vy = 0;
      if (enemy.y >= floorEnemyY) {
        enemy.y = floorEnemyY;
        enemy.grayChaserGroundY = floorSurfaceY;
        (enemy as any).grayChaserExitGrounded = true;
        enemy.walkDir = 1;
      }
      return;
    }
    enemy.x += (enemy.walkDir || 1) * 7;
    if (enemy.x > state.cameraX + CANVAS_WIDTH + enemy.width ||
        enemy.x + enemy.width < state.cameraX - enemy.width) {
      enemy.grayChaserPhase = 'brick_rain';
      (enemy as any).grayChaserBrickBatch = 0;
      (enemy as any).grayChaserBrickSpawnTimer = 0;
      (enemy as any).grayChaserFallingBricks = [];
      (enemy as any).grayChaserBrickQueue = undefined;
      (enemy as any).grayChaserBrickAiming = undefined;
      enemy.vx = 0;
      enemy.vy = 0;
    }
    return;
  }
  if (phase === 'gray_rise') {
    if ((enemy.grayChaserRiseDelay ?? 0) > 0) {
      enemy.grayChaserRiseDelay--;
      enemy.vx = 0;
      enemy.vy = 0;
      return;
    }
    enemy.grayChaserRiseDelay = undefined;
    const skyY = state.cameraY - enemy.height - 4;
    enemy.vx = 0;
    enemy.vy = -12;
    enemy.y = Math.max(skyY, enemy.y - 12);
    if (enemy.y <= skyY) {
      enemy.y = skyY;
      enemy.vy = 0;
      (enemy as any).grayChaserTornadoForm = true;
      if ((enemy as any).grayChaserRainAfterRise) {
        // Acertar o chefe na segunda fase faz a subida seguinte iniciar dez novos tijolos.
        (enemy as any).grayChaserRainAfterRise = false;
        (enemy as any).grayChaserRetryAfterRise = false;
        enemy.grayChaserPhase = 'brick_rain';
        (enemy as any).grayChaserBrickQueue = undefined;
        (enemy as any).grayChaserBrickAiming = [];
        (enemy as any).grayChaserFallingBricks = [];
        (enemy as any).grayChaserBrickSpawnTimer = 0;
      } else if ((enemy as any).grayChaserRetryAfterRise) {
        // Se errar, volta direto à mira sem convocar outra chuva.
        (enemy as any).grayChaserRetryAfterRise = false;
        enemy.grayChaserPhase = 'launch';
        enemy.grayChaserTimer = 5 * FPS;
        (enemy as any).grayChaserAimLocked = false;
        enemy.grayChaserAimX = Math.max(state.cameraX + 32, Math.min(
          state.cameraX + CANVAS_WIDTH - 32, p.x + p.width / 2,
        ));
        enemy.grayChaserAimY = fixedAimY;
      } else {
        enemy.grayChaserPhase = 'brick_rain';
        (enemy as any).grayChaserBrickQueue = undefined;
        (enemy as any).grayChaserBrickAiming = [];
        (enemy as any).grayChaserFallingBricks = [];
        (enemy as any).grayChaserBrickSpawnTimer = 0;
      }
    }
    return;
  }
  if (phase === 'brick_rain') {
    const batch = (enemy as any).grayChaserBrickBatch ?? 0;
    let bottomVisibleRow = Math.min(
      state.levelHeight - 1,
      Math.floor((state.cameraY + CANVAS_HEIGHT - 1) / TILE_SIZE),
    );

    let queue = (enemy as any).grayChaserBrickQueue as number[] | undefined;
    let aiming = (enemy as any).grayChaserBrickAiming as any[] | undefined;
    let falling = (enemy as any).grayChaserFallingBricks as any[] | undefined;
    let spawnTimer = (enemy as any).grayChaserBrickSpawnTimer ?? 0;
    const minCol = Math.max(1, Math.floor(state.cameraX / TILE_SIZE) + 1);
    const maxCol = Math.min(state.levelWidth - 2, Math.ceil((state.cameraX + CANVAS_WIDTH) / TILE_SIZE) - 2);
    const getLandingRow = (col: number) =>
      findGrayChaserBrickLandingRow(state.tiles, col, bottomVisibleRow);

    if (!queue) {
      const columnCount = Math.max(1, maxCol - minCol + 1);
      queue = Array.from({ length: 10 }, () => minCol + Math.floor(Math.random() * columnCount));
      (enemy as any).grayChaserBrickQueue = queue;
      (enemy as any).grayChaserBrickAiming = [];
      (enemy as any).grayChaserFallingBricks = [];
      spawnTimer = 0;
      aiming = (enemy as any).grayChaserBrickAiming;
      falling = (enemy as any).grayChaserFallingBricks;
    }
    if (spawnTimer > 0) spawnTimer--;

    const addRowsAboveArena = () => {
      const rowsToAdd = 2;
      const shift = TILE_SIZE * rowsToAdd;
      const newRows = Array.from({ length: rowsToAdd }, () =>
        Array.from({ length: state.levelWidth }, () => ({ type: 'empty' as const }))
      );
      state.tiles.unshift(...newRows);
      state.levelHeight += rowsToAdd;
      const shiftObject = (obj: any) => {
        if (!obj || typeof obj !== 'object') return;
        if (typeof obj.y === 'number') obj.y += shift;
        for (const key of ['grayChaserGroundY', 'grayChaserAimY', 'grayChaserFixedAimY', 'grayChaserHoldY', 'grayChaserAirHuntY']) {
          if (typeof obj[key] === 'number') obj[key] += shift;
        }
      };
      shiftObject(state.player);
      shiftObject(state.boss);
      shiftObject(state.allyBird);
      shiftObject(state.paperParrot);
      shiftObject(state.phoneOrbit);
      for (const key of Object.keys(state)) {
        const value = (state as any)[key];
        if (Array.isArray(value) && key !== 'tiles') value.forEach(shiftObject);
      }
      // Objetos da chuva ficam aninhados no inimigo e precisam acompanhar
      // a mesma mudança de coordenadas do mapa.
      for (const brick of falling) if (typeof brick.y === 'number') brick.y += shift;
      for (const marker of aiming) marker.targetRow += rowsToAdd;
      for (const brick of falling) brick.targetRow += rowsToAdd;
      state.cameraY += shift;
      bottomVisibleRow += rowsToAdd;
    };

    const playerColumnRange = () => ({
      left: Math.floor(p.x / TILE_SIZE),
      right: Math.floor((p.x + p.width - 1) / TILE_SIZE),
    });
    const getSafeColumn = (preferred: number): number | null => {
      const playerCols = playerColumnRange();
      const candidates: number[] = [];
      for (let col = minCol; col <= maxCol; col++) {
        if (col >= playerCols.left && col <= playerCols.right) continue;
        if (getLandingRow(col) !== null) candidates.push(col);
      }
      if (!candidates.length) return null;
      return candidates.reduce((best, col) =>
        Math.abs(col - preferred) < Math.abs(best - preferred) ? col : best, candidates[0]);
    };

    // No máximo duas marcas ficam ativas, com intervalo para que a segunda
    // apareça enquanto a primeira ainda avisa ou cai.
    while (queue.length && aiming.length < 2 && spawnTimer <= 0) {
      const preferredCol = queue.shift()!;
      const col = getSafeColumn(preferredCol);
      if (col === null) {
        queue.unshift(preferredCol);
        break;
      }
      let targetRow = getLandingRow(col);
      if (targetRow === null) {
        queue.unshift(preferredCol);
        break;
      }
      // Abre espaço no topo do mapa quando uma pilha fica alta.
      if (targetRow <= 1) {
        addRowsAboveArena();
        targetRow = getLandingRow(col);
      }
      if (targetRow === null || targetRow < 0) {
        queue.unshift(preferredCol);
        break;
      }
      aiming.push({ col, targetRow, timer: FPS });
      spawnTimer = Math.round(FPS * 0.4);
    }
    (enemy as any).grayChaserBrickSpawnTimer = spawnTimer;

    for (let i = aiming.length - 1; i >= 0; i--) {
      const marker = aiming[i];
      // A mira fica visível durante a contagem e continua travada no alvo
      // enquanto o tijolo percorre a queda. Só some quando ele pousa/cancela.
      if (marker.launched) continue;
      marker.timer--;
      if (marker.timer <= 0) {
        // Mantém a coluna anunciada: o tijolo pode cair exatamente na cabeça do jogador.
        const targetRow = getLandingRow(marker.col);
        if (targetRow === null) { marker.timer = 1; continue; }
        marker.targetRow = targetRow;
        marker.timer = 0;
        marker.launched = true;
        falling.push({
          x: marker.col * TILE_SIZE,
          y: state.cameraY - TILE_SIZE * 2,
          col: marker.col,
          targetRow,
          vy: 0,
          marker,
        });
      }
    }

    for (let i = falling.length - 1; i >= 0; i--) {
      const brick = falling[i];
      const previousBrickY = brick.y;
      brick.vy = Math.min(48, brick.vy + 8);
      brick.y += brick.vy;

      // Tijolo que atinge o jogador durante a queda causa três corações de dano.
      // A caixa varrida entre a posição anterior e a atual evita atravessar o jogador
      // mesmo quando o tijolo acelera vários pixels por quadro.
      const hitsPlayerOnPath =
        brick.x < p.x + p.width && brick.x + TILE_SIZE > p.x &&
        previousBrickY < p.y + p.height && brick.y + TILE_SIZE > p.y;
      if (hitsPlayerOnPath) {
        hurtPlayer(state, brick.x + TILE_SIZE / 2, 3);
        const markerIndex = aiming.indexOf(brick.marker);
        if (markerIndex >= 0) aiming.splice(markerIndex, 1);
        falling.splice(i, 1);
        continue;
      }

      const targetRow = getLandingRow(brick.col);
      if (targetRow === null) {
        falling.splice(i, 1);
        continue;
      }
      brick.targetRow = targetRow;
      const targetY = targetRow * TILE_SIZE;
      if (brick.y >= targetY) {
        if (!grayChaserBrickOverlapsPlayer(brick.x, targetY, TILE_SIZE, p) &&
            state.tiles[targetRow] && brick.col >= 0 && brick.col < state.levelWidth) {
          state.tiles[targetRow][brick.col] = { type: 'brick' };
          brick.y = targetY;
        }
        const markerIndex = aiming.indexOf(brick.marker);
        if (markerIndex >= 0) aiming.splice(markerIndex, 1);
        falling.splice(i, 1);
      }
    }

    if (queue.length === 0 && aiming.length === 0 && falling.length === 0) {
      (enemy as any).grayChaserBrickBatch = batch + 1;
      // Depois que todos os tijolos pousam, o papagaio permanece fora da tela.
      // A mira acompanha o jogador por 5 segundos, trava por mais 2 e só então
      // o chefe mergulha de volta na arena.
      enemy.x = Math.max(state.cameraX + 12, Math.min(state.cameraX + CANVAS_WIDTH - enemy.width - 12, p.x + p.width / 2 - enemy.width / 2));
      enemy.y = state.cameraY - enemy.height - 4;
      enemy.vx = 0;
      enemy.vy = 0;
      const landingCol = Math.floor((enemy.x + enemy.width / 2) / TILE_SIZE);
      enemy.grayChaserGroundY = findGrayChaserFloorSurfaceY(state.tiles, landingCol, bottomVisibleRow, TILE_SIZE)
        ?? Math.min(bottomVisibleRow * TILE_SIZE, state.cameraY + CANVAS_HEIGHT);
      // A altura vertical da mira é definida uma vez e não acompanha pilhas
      // que cresçam nem os saltos do chefe.
      if (!Number.isFinite((enemy as any).grayChaserFixedAimY)) {
        (enemy as any).grayChaserFixedAimY = state.cameraY + CANVAS_HEIGHT * 0.5;
      }
      const aimMinX = state.cameraX + 32;
      const aimMaxX = state.cameraX + CANVAS_WIDTH - 32;
      enemy.grayChaserAimX = Math.max(aimMinX, Math.min(aimMaxX, p.x + p.width / 2));
      enemy.grayChaserAimY = fixedAimY;
      enemy.grayChaserTimer = 5 * FPS;
      (enemy as any).grayChaserAimLocked = false;
      enemy.grayChaserPhase = 'launch';
    }
    return;
  }
  const groundRow = Math.floor((enemy.y + enemy.height + 1) / TILE_SIZE);
  let grounded = false;
  // A checagem de chão vale para a perseguição normal. Durante a caça aérea,
  // o chefe mantém a altura e não pode ser puxado para o piso ao tocar uma borda.
  if (phase === 'chase') {
    for (let c = Math.floor(enemy.x / TILE_SIZE); c <= Math.floor((enemy.x + enemy.width - 1) / TILE_SIZE); c++) {
      if (isSolid(getTile(state, c, groundRow)) && enemy.vy >= 0) {
        enemy.y = groundRow * TILE_SIZE - enemy.height; enemy.vy = 0; grounded = true;
      }
    }
  }
  enemy.grayChaserGrounded = grounded;
  if (phase === 'chase') {
    // Só escolhe a direção quando está no chão; durante todo o salto
    // conserva a velocidade horizontal definida na decolagem.
    if (grounded) {
      let dir = p.x + p.width / 2 >= enemy.x + enemy.width / 2 ? 1 : -1;
      if (grayChaserHasObstacleAt(state.tiles, enemy.x + dir * 2.8, enemy.y, enemy.width, enemy.height, TILE_SIZE)) dir *= -1;
      enemy.walkDir = dir;
      enemy.vx = dir * 2.8;
    } else if (grayChaserHasObstacleAt(state.tiles, enemy.x + enemy.vx, enemy.y, enemy.width, enemy.height, TILE_SIZE)) {
      enemy.walkDir = enemy.walkDir === -1 ? 1 : -1;
      enemy.vx = enemy.walkDir * 2.8;
    }
    enemy.x += enemy.vx;
    // Mantém também o sprite visual inteiro dentro da arena durante a perseguição normal.
    // O tornado é desenhado maior que a hitbox, então usamos uma margem extra.
    const visualEdgeMargin = Math.max(24, enemy.width * 0.75);
    const chaseLeft = state.cameraX + visualEdgeMargin;
    const chaseRight = Math.max(chaseLeft, state.cameraX + CANVAS_WIDTH - enemy.width - visualEdgeMargin);
    if (enemy.x <= chaseLeft) {
      enemy.x = chaseLeft;
      enemy.walkDir = 1;
      enemy.vx = Math.abs(enemy.vx);
    } else if (enemy.x >= chaseRight) {
      enemy.x = chaseRight;
      enemy.walkDir = -1;
      enemy.vx = -Math.abs(enemy.vx);
    }
    if (grounded) {
      if ((enemy.grayChaserJumps || 0) >= 15) {
        // Super pulo do papagaio: ele sai da tela por cinco segundos.
        // A mira acompanha a posição do jogador enquanto o chefe está no alto.
        enemy.grayChaserPhase = 'launch';
        // Guarda a linha do chão antes do chefe sair da tela.
        enemy.grayChaserGroundY = enemy.y + enemy.height;
        enemy.grayChaserTimer = 5 * FPS;
        const safeAimMinX = state.cameraX + 64;
        const safeAimMaxX = state.cameraX + CANVAS_WIDTH - 64;
        enemy.grayChaserAimX = Math.max(safeAimMinX, Math.min(safeAimMaxX, p.x + p.width / 2));
        enemy.grayChaserAimY = fixedAimY;
        enemy.grayChaserPatrolCenterX = enemy.x + enemy.width / 2;
        enemy.grayChaserHoldX = undefined;
        enemy.grayChaserHoldY = undefined;
        enemy.vx = 0;
        enemy.vy = -16;
      } else {
        // Salta assim que toca o chão: não entra em estado de caminhada.
        enemy.vy = -8.5;
        enemy.grayChaserJumps = (enemy.grayChaserJumps || 0) + 1;
      }
    } else {
      enemy.vy = Math.min(12, enemy.vy + GRAVITY);
    }
    enemy.y += enemy.vy;
    return;
  }
  if (phase === 'launch') {
    enemy.vx = 0;
    // Sobe somente até o corpo inteiro passar da borda superior.
    // Depois congela a posição: não continua voando para longe da tela.
    if (enemy.y + enemy.height > state.cameraY - 4) {
      enemy.vy = Math.min(-8, enemy.vy + GRAVITY * 0.25);
      enemy.y += enemy.vy;
      if (enemy.y + enemy.height <= state.cameraY - 4) {
        enemy.y = state.cameraY - enemy.height - 4;
        enemy.vy = 0;
      }
    } else {
      enemy.y = state.cameraY - enemy.height - 4;
      enemy.vy = 0;
    }
    // A mira escolhe somente a coluna de queda; a altura fica presa ao piso.
    if (!(enemy as any).grayChaserAimLocked) {
      const aimMinX = state.cameraX + 32;
      const aimMaxX = state.cameraX + CANVAS_WIDTH - 32;
      enemy.grayChaserAimX = Math.max(aimMinX, Math.min(aimMaxX, p.x + p.width / 2));
      enemy.grayChaserAimY = fixedAimY;
    }
    enemy.grayChaserTimer = Math.max(0, (enemy.grayChaserTimer ?? 0) - 1);
    if (enemy.grayChaserTimer <= 0 && !(enemy as any).grayChaserAimLocked) {
      // Ao zerar, trava a mira por dois segundos antes do mergulho.
      (enemy as any).grayChaserAimLocked = true;
      enemy.grayChaserTimer = 2 * FPS;
      enemy.vy = 0;
    } else if (enemy.grayChaserTimer <= 0 && (enemy as any).grayChaserAimLocked) {
      const left = state.cameraX + 12;
      const right = state.cameraX + CANVAS_WIDTH - enemy.width - 12;
      enemy.x = Math.max(left, Math.min(right, (enemy.grayChaserAimX ?? p.x) - enemy.width / 2));
      // O chefe mergulha até o chão; a mira nunca determina a altura.
      enemy.grayChaserDiveTargetY = undefined;
      // Ao terminar os 2 segundos, começa a cair imediatamente da borda.
      enemy.y = state.cameraY - enemy.height - 1;
      enemy.vy = 24;
      enemy.grayChaserPhase = 'fall';
    }
    return;
  }
  if (phase === 'air_hunt') {
    // O tornado fica parado enquanto o jogador ainda está no ar.
    // A colisão de pisão é verificada aqui para não depender do loop genérico de inimigos.
    const playerBottom = p.y + p.height;
    const previousBottom = playerBottom - p.vy;
    // A arte do tornado é muito maior que a hitbox física do chefe:
    // 2,45x a altura e 0,903 de proporção. Use a área visual inteira
    // para que acertar as pontas também conte como acerto.
    const tornadoHeight = enemy.height * 2.45;
    const tornadoWidth = tornadoHeight * 0.9034707158;
    const minTornadoTop = state.cameraY + 4;
    const maxTornadoTop = state.cameraY + CANVAS_HEIGHT - tornadoHeight - 4;
    const rawTornadoTop = enemy.y + enemy.height - tornadoHeight;
    const tornadoTop = Math.max(minTornadoTop, Math.min(maxTornadoTop, rawTornadoTop));
    if (tornadoTop !== rawTornadoTop) enemy.y += tornadoTop - rawTornadoTop;
    const tornadoLeft = enemy.x + enemy.width / 2 - tornadoWidth / 2;
    const tornadoRight = tornadoLeft + tornadoWidth;
    const horizontalOverlap = p.x + p.width > tornadoLeft && p.x < tornadoRight;
    const crossedTornado = p.vy > 0 &&
      previousBottom <= tornadoTop &&
      playerBottom >= tornadoTop;
    // Só a queda rápida iniciada pela mira pode ferir o tornado; saltos
    // normais continuam sem causar dano.
    const isAimedFastFall = (p as any).grayChaserFastFall === true;
    if (!p.isDead && isAimedFastFall && horizontalOverlap && crossedTornado) {
      p.y = tornadoTop - p.height;
      p.vy = -10;
      (p as any).grayChaserFastFall = false;
      p.isGrounded = false;
      p.isJumping = true;
      enemy.grayChaserHits = (enemy.grayChaserHits ?? 0) + 1;
      enemy.hp = Math.max(0, (enemy.hp ?? 6) - 1);
      (enemy as any).grayChaserTornadoForm = true;
      if (enemy.hp === 2 && !(enemy as any).grayChaserFlipTriggered) {
        // Mantém a tela em pé: o chefe apenas arremessa o jogador para o lado.
        (enemy as any).grayChaserFlipTriggered = true;
        const launchDir = p.x + p.width / 2 < enemy.x + enemy.width / 2 ? -1 : 1;
        p.vx = launchDir * 13;
        p.vy = -5;
        p.isGrounded = false;
        p.isJumping = true;
        enemy.vx = 0;
        enemy.vy = 0;
        (enemy as any).grayChaserAirHuntY = undefined;
        (p as any).grayChaserFastFall = false;
      }
      state.score += 100;
      addParticles(state, enemy.x + enemy.width / 2, enemy.y, '#ffffff', 14);
      addFloatingText(state, 'ACERTOU!', enemy.x + enemy.width / 2, enemy.y - 18);
      playStompSfx();
      enemy.grayChaserAimX = undefined;
      enemy.grayChaserAimY = undefined;
      if (enemy.hp <= 0) {
        // O pássaro desce e sobe em arco; durante toda a trajetória o chefe
        // permanece vivo e segue andando até o golpe visual terminar.
        enemy.grayChaserPhase = 'chase';
        (enemy as any).grayChaserFallingBricks = [];
        enemy.grayChaserJumps = 0;
        enemy.vy = 0;
        enemy.vx = (enemy.walkDir || 1) * 2.8;
        enemy.grayChaserFinishBirdFrames = 48;
        enemy.grayChaserFinishBirdStartX = Math.max(
          state.cameraX + 40,
          Math.min(state.cameraX + CANVAS_WIDTH - 40, enemy.x + enemy.width / 2 + 140),
        );
        enemy.grayChaserFinishBirdImpactDone = false;
      } else {
        // O primeiro acerto (3 -> 2 vidas) inicia a transformação:
        // o tornado gira por cinco segundos, sem girar/inverter a tela.
        (enemy as any).grayChaserBrickQueue = undefined;
        (enemy as any).grayChaserFallingBricks = [];
        (enemy as any).grayChaserBrickAiming = [];
        (enemy as any).grayChaserBrickSpawnTimer = 0;
        if (enemy.hp === 2 && (enemy as any).grayChaserFlipTriggered) {
          enemy.grayChaserPhase = 'gray_flip_spin';
          enemy.grayChaserTimer = 5 * FPS;
          (enemy as any).grayChaserSpinElapsed = 0;
          (enemy as any).grayChaserFlipped = false;
          (enemy as any).grayChaserExitGrounded = false;
        } else {
          // Depois do impacto, ele sobe em forma de tornado e só então
          // reinicia outro ataque de dez blocos.
          enemy.grayChaserPhase = 'gray_rise';
          enemy.grayChaserRiseDelay = 2 * FPS;
          (enemy as any).grayChaserRetryAfterRise = true;
          (enemy as any).grayChaserRainAfterRise = (enemy.grayChaserBrickBatch ?? 0) > 0;
        }
        enemy.vx = 0;
        enemy.vy = 0;
      }
      return;
    }
    const playerHasLanded = (p.isGrounded && p.vy === 0) ||
      (!(p as any).grayChaserFastFall && p.vy === 0);
    if (playerHasLanded) {
      // Se a mira errou, o chefe volta ao chão e recomeça a sequência de 15 pulos.
      enemy.y = (enemy.grayChaserGroundY ?? (enemy.y + enemy.height)) - enemy.height;
      enemy.grayChaserJumps = 0;
      enemy.vy = 0;
      enemy.vx = 0;
      enemy.grayChaserTimer = 0;
      enemy.grayChaserAimX = undefined;
      enemy.grayChaserAimY = undefined;
      enemy.grayChaserAimControlX = undefined;
      enemy.grayChaserHoldX = undefined;
      enemy.grayChaserHoldY = undefined;
      enemy.grayChaserLaunchTimer = undefined;
      // Errou: retorna à forma completa de tornado, espera dois segundos
      // e sobe para iniciar uma nova perseguição com mira.
      enemy.grayChaserPhase = 'gray_rise';
      enemy.grayChaserRiseDelay = 2 * FPS;
      (enemy as any).grayChaserRetryAfterRise = true;
      (enemy as any).grayChaserTornadoForm = true;
      (enemy as any).grayChaserAimLocked = false;
      (p as any).grayChaserFastFall = false;
      return;
    }
    // Na segunda fase o papagaio salta de um lado para o outro enquanto o jogador cai.
    if ((enemy.grayChaserBrickBatch ?? 0) > 0) {
      const groundY = enemy.grayChaserGroundY ?? (enemy.y + enemy.height);
      stepGrayChaserBrickJump(state, enemy);
      if (!(enemy as any).grayChaserAimLocked) {
        const aimMinX = state.cameraX + 32, aimMaxX = state.cameraX + CANVAS_WIDTH - 32;
        enemy.grayChaserAimX = Math.max(aimMinX, Math.min(aimMaxX, p.x + p.width / 2));
        enemy.grayChaserAimY = fixedAimY;
      }
    } else {
      (enemy as any).grayChaserTornadoForm = true;
      enemy.vx = 0;
      enemy.vy = 0;
    }
    return;
  }
  if (phase === 'tracking') {
    // First launch the player high into the air; only then hold them for aiming.
    const safePlayerMinX = state.cameraX + 64;
    const safePlayerMaxX = state.cameraX + CANVAS_WIDTH - p.width - 64;
    enemy.grayChaserHoldX = Math.max(safePlayerMinX, Math.min(safePlayerMaxX, enemy.grayChaserHoldX ?? p.x));
    enemy.grayChaserLaunchTimer ??= 24;
    if (!Number.isFinite(enemy.grayChaserAimX)) {
      enemy.grayChaserAimX = Math.max(state.cameraX + 32, Math.min(state.cameraX + CANVAS_WIDTH - 32, p.x + p.width / 2));
    }
    if (!Number.isFinite(enemy.grayChaserAimY)) {
      enemy.grayChaserAimY = fixedAimY;
    }
    // Segura o ponto de lançamento durante a subida inicial; depois libera o direcional para controlar a mira.
    if (enemy.grayChaserLaunchTimer > 0) {
      p.x = enemy.grayChaserHoldX;
      p.vx = 0;
    } else {
      const arenaMinX = state.cameraX + 32;
      const arenaMaxX = state.cameraX + CANVAS_WIDTH - 32;
      enemy.grayChaserAimControlX ??= p.x + p.width / 2;
      const horizontalInput = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      enemy.grayChaserAimControlX = Math.max(arenaMinX, Math.min(arenaMaxX, enemy.grayChaserAimControlX + horizontalInput * 6));
      p.x = Math.max(safePlayerMinX, Math.min(safePlayerMaxX, enemy.grayChaserAimControlX - p.width / 2));
      // A mira não herda velocidade residual do movimento normal do jogador.
      p.vx = 0;
    }
    p.isGrounded = false;
    p.isJumping = true;

    // O chefe salta lateralmente na segunda fase; na primeira mantém a patrulha original.
    const arenaLeft = state.cameraX + 24;
    const arenaRight = Math.max(arenaLeft, state.cameraX + CANVAS_WIDTH - enemy.width - 24);
    if (enemy.walkDir !== -1 && enemy.walkDir !== 1) enemy.walkDir = 1;
    if ((enemy.grayChaserBrickBatch ?? 0) > 0) {
      // Usa colisão contínua também durante a mira da segunda fase.
      stepGrayChaserBrickJump(state, enemy);
      enemy.x = Math.max(arenaLeft, Math.min(arenaRight, enemy.x));
    } else {
      const patrolNextX = enemy.x + enemy.walkDir * 4.5;
      if (patrolNextX <= arenaLeft) { enemy.x = arenaLeft; enemy.walkDir = 1; }
      else if (patrolNextX >= arenaRight) { enemy.x = arenaRight; enemy.walkDir = -1; }
      else enemy.x = patrolNextX;
      enemy.vx = enemy.walkDir * 4.5;
      enemy.vy = 0;
    }

    const flightTop = state.cameraY - p.height - 8;
    if (enemy.grayChaserLaunchTimer > 0) {
      p.vy = -18;
      // O protagonista sai do quadro; a câmera da arena permanece fixa.
      if (p.y <= flightTop) {
        p.y = flightTop;
        p.vy = 0;
      }
      enemy.grayChaserLaunchTimer--;
      return;
    }

    enemy.grayChaserHoldY = flightTop;
    p.y = flightTop;
    p.vy = 0;

    // Fora da tela, o direcional move a mira horizontalmente; o alvo fica no chão.
    const arenaMinX = state.cameraX + 32;
    const arenaMaxX = state.cameraX + CANVAS_WIDTH - 32;
    enemy.grayChaserAimControlX = Math.max(arenaMinX, Math.min(arenaMaxX, p.x + p.width / 2));
    enemy.grayChaserAimX = enemy.grayChaserAimControlX;
    enemy.grayChaserAimY = fixedAimY;
    enemy.grayChaserTimer = (enemy.grayChaserTimer || 0) - 1;
    if (enemy.grayChaserTimer <= 0) {
      enemy.grayChaserPhase = 'strike';
      enemy.grayChaserTimer = 0;
    }
    return;
  }
  if (phase === 'strike') {
    // Release the player from the current airborne position: no teleport and
    // no mid-air steering. The normal physics carries the player straight down.
    enemy.vx = 0;
    enemy.vy = 0;
    enemy.grayChaserAimControlX = undefined;
    // O personagem cai exatamente no X escolhido pela mira.
    const targetX = enemy.grayChaserAimX ?? (p.x + p.width / 2);
    p.x = Math.max(state.cameraX, Math.min(state.cameraX + CANVAS_WIDTH - p.width, targetX - p.width / 2));
    p.vx = 0;
    p.vy = 34;
    (p as any).grayChaserFastFall = true;
    p.isGrounded = false;
    p.isJumping = true;
    // Enquanto o protagonista está no ar, o papagaio patrulha andando.
    enemy.grayChaserPhase = 'air_hunt';
    (enemy as any).grayChaserAirHuntY = enemy.y;
    enemy.grayChaserPatrolCenterX = enemy.x + enemy.width / 2;
    enemy.grayChaserJumps = 0;
    enemy.grayChaserHoldX = undefined;
    enemy.grayChaserHoldY = undefined;
    enemy.grayChaserLaunchTimer = undefined;
    (enemy as any).grayChaserAimLocked = false;
    return;
  }
  if (phase === 'locked') {
    enemy.grayChaserPhase = 'strike';
    return;
  }
  if (phase === 'fall') {
    enemy.vy = Math.min(24, enemy.vy + 1.5);
    const previousBottom = enemy.y + enemy.height; enemy.y += enemy.vy;
    if ((enemy.grayChaserBrickBatch ?? 0) > 0) {
      const bottomVisibleRow = Math.min(state.levelHeight - 1, Math.floor((state.cameraY + CANVAS_HEIGHT - 1) / TILE_SIZE));
      const landingCol = Math.floor((enemy.x + enemy.width / 2) / TILE_SIZE);
      const floorY = findGrayChaserFloorSurfaceY(state.tiles, landingCol, bottomVisibleRow, TILE_SIZE)
        ?? enemy.grayChaserGroundY
        ?? Math.min(bottomVisibleRow * TILE_SIZE, state.cameraY + CANVAS_HEIGHT);
      // Colisão vertical com o piso real: nunca usa a altura da mira e nunca atravessa o chão.
      if (enemy.y + enemy.height >= floorY) {
        enemy.y = floorY - enemy.height;
        enemy.grayChaserGroundY = floorY;
        enemy.vy = 0;
        if (!p.isDead) {
          p.vy = -18; p.vx = 0; p.isGrounded = false; p.isJumping = true;
        }
        enemy.grayChaserPhase = 'tracking';
        enemy.grayChaserDiveTargetY = undefined;
        enemy.grayChaserTimer = 5 * FPS;
        (enemy as any).grayChaserAimLocked = false;
        enemy.grayChaserLaunchTimer = 24;
        enemy.grayChaserHoldX = p.x;
        enemy.grayChaserHoldY = undefined;
        enemy.grayChaserAimX = p.x + p.width / 2;
        enemy.grayChaserAimY = fixedAimY;
        enemy.grayChaserPatrolCenterX = enemy.x + enemy.width / 2;
        enemy.walkDir = enemy.walkDir === -1 ? -1 : 1;
        state.cameraShakeFrames = 18;
        addParticles(state, enemy.x + enemy.width / 2, floorY, '#9ca3af', 18);
      }
      return;
    }
    const row = Math.floor((enemy.y + enemy.height) / TILE_SIZE);
    for (let c = Math.floor(enemy.x / TILE_SIZE); c <= Math.floor((enemy.x + enemy.width - 1) / TILE_SIZE); c++) {
      if (isSolid(getTile(state, c, row)) && previousBottom <= row * TILE_SIZE) {
        enemy.y = row * TILE_SIZE - enemy.height; enemy.vy = 0;
        // A queda do papagaio é o que lança o jogador para o alto.
        if (!p.isDead) {
          p.vy = -18;
          p.vx = 0;
          p.isGrounded = false; p.isJumping = true;
        }
        enemy.grayChaserPhase = 'tracking';
        enemy.grayChaserGroundY = enemy.y + enemy.height;
        enemy.grayChaserTimer = 5 * FPS;
        (enemy as any).grayChaserAimLocked = false;
        enemy.grayChaserLaunchTimer = 24;
        enemy.grayChaserHoldX = p.x;
        enemy.grayChaserHoldY = undefined;
        enemy.grayChaserAimX = p.x + p.width / 2;
        enemy.grayChaserAimY = fixedAimY;
        enemy.grayChaserPatrolCenterX = enemy.x + enemy.width / 2;
        enemy.walkDir = enemy.walkDir === -1 ? -1 : 1;
        state.cameraShakeFrames = 18;
        addParticles(state, enemy.x + enemy.width / 2, enemy.y + enemy.height, '#9ca3af', 18);
        break;
      }
    }
  }
}

function updateEnemies(state: GameState, input: InputState) {
  // João Miguel's pajama power puts every enemy to sleep (they still damage on touch)
  const sleeping = state.coffeeActive && state.player.power === 'pajama';
  state.enemies.forEach(e => { e.poweredByGreenBeam = false; });
  state.lasers = (state.lasers || []).filter(l => !l.beam);
  state.enemies.forEach(enemy => {
    if (enemy.isDead || enemy.type !== 'green_cat') return;
    if (!sleeping && !(enemy.frozenFrames && enemy.frozenFrames > 0)) updateGreenCat(state, enemy);
  });
  state.enemies.forEach(enemy => {
    if (enemy.type === 'green_cat') return;
    if (enemy.isDead) {
      enemy.deathTimer--;
      return;
    }
    if (enemy.type === 'gray_chaser') { updateGrayChaser(state, enemy, input); return; }
    if (enemy.type === 'shadow_man_v3') {
      if (!enemy.shadowActivated) {
        if (!state.player.isGrounded) return;
        if (state.player.x + state.player.width < (enemy.shadowTriggerX ?? enemy.x)) return;
        enemy.shadowActivated = false;
        state.player.x = enemy.shadowTriggerX ?? enemy.x;
        lockShadowPlayer(state);
        if (!state.isAdmin && state.shadowManEncounterKey) rememberShadowManSeen(state.shadowManEncounterKey);
        state.shadowCutsceneActive = true;
        state.shadowCutscenePhase = 'freeze';
        state.shadowCutsceneFrames = 3 * FPS;
      }
      return;
    }
    // Off-screen enemies are completely dormant: no walking, chasing, timers or shots.
    if (!isEnemyOnScreen(enemy, state.cameraX, state.cameraY, CANVAS_WIDTH, CANVAS_HEIGHT)
        && !(enemy.type === 'white_cat' && enemy.rocketPhase && enemy.rocketPhase !== 'idle')) return;
    if (enemy.type === 'shadow_man' || enemy.type === 'shadow_man_v2') {
      if (!state.isAdmin && state.shadowManEncounterKey) rememberShadowManSeen(state.shadowManEncounterKey);
      enemy.shadowTimer = (enemy.shadowTimer || 0) + 1;
      if (enemy.shadowTimer >= SHADOW_MAN_VISIBLE_FRAMES) {
        enemy.isDead = true;
        enemy.deathTimer = 24;
        enemy.coinAwarded = true;
        state.cameraShakeFrames = 10;
        if (enemy.type === 'shadow_man_v2') {
          enemy.deathTimer = 0;
          state.shadowObserverFrames = 5 * FPS;
          state.shadowGlitchActive = false;
          stopMusic();
        } else {
          state.shadowGlitchActive = true;
        }
        addParticles(state, enemy.x + enemy.width / 2, enemy.y + enemy.height * 0.65, '#090b12', 24);
        addParticles(state, enemy.x + enemy.width / 2, enemy.y + enemy.height * 0.45, '#252535', 10);
        playShadowVanishSfx();
        stopMusic();
      }
      return;
    }
    if (sleeping) {
      if (enemy.savedVx === undefined) enemy.savedVx = enemy.vx;
      enemy.vx = 0;
      enemy.vy += GRAVITY;
      enemy.y += enemy.vy;
      const bot = Math.floor((enemy.y + enemy.height) / TILE_SIZE);
      const lf = Math.floor(enemy.x / TILE_SIZE);
      const rg = Math.floor((enemy.x + enemy.width - 1) / TILE_SIZE);
      for (let c = lf; c <= rg; c++) {
        if (isSolid(getTile(state, c, bot))) { enemy.y = bot * TILE_SIZE - enemy.height; enemy.vy = 0; }
      }
      return;
    } else if (enemy.savedVx !== undefined && (!enemy.frozenFrames || enemy.frozenFrames <= 0)) {
      enemy.vx = enemy.savedVx;
      enemy.savedVx = undefined;
    }
    // Frozen enemies stand still
    if (enemy.frozenFrames && enemy.frozenFrames > 0) {
      enemy.frozenFrames--;
      enemy.vx = 0;
      enemy.vy += GRAVITY;
      enemy.y += enemy.vy;
      const bot = Math.floor((enemy.y + enemy.height) / TILE_SIZE);
      const lf = Math.floor(enemy.x / TILE_SIZE);
      const rg = Math.floor((enemy.x + enemy.width - 1) / TILE_SIZE);
      for (let c = lf; c <= rg; c++) {
        if (isSolid(getTile(state, c, bot))) { enemy.y = bot * TILE_SIZE - enemy.height; enemy.vy = 0; }
      }
      if (enemy.frozenFrames === 0 && enemy.savedVx !== undefined) {
        enemy.vx = enemy.savedVx;
      }
      return;
    }

    // --- New alien cats ---
    if (enemy.type === 'red_cat' || enemy.type === 'yellow_cat' || enemy.type === 'robot_cat' || enemy.type === 'blue_cat' || enemy.type === 'white_cat' || enemy.type === 'drill_cat') {
      updateSpecialCat(state, enemy);
      return;
    }

    // AI enemy behavior driver
    const ai = enemy.type === 'ai' ? enemy.aiSpec : undefined;
    const aiFly = ai?.behaviors.includes('fly');
    const aiStatic = ai?.behaviors.includes('static');

    // Gravity (skip if flying or static-floating)
    if (!aiFly) {
      enemy.vy += GRAVITY;
      if (enemy.vy > 8) enemy.vy = 8;
    } else {
      enemy.vy = 0;
    }

    // AI shoot
    if (ai?.behaviors.includes('shoot')) {
      enemy.aiShootTimer = (enemy.aiShootTimer || 0) + 1;
      const interval = ai.shootIntervalFrames || 120;
      if (enemy.aiShootTimer >= interval) {
        enemy.aiShootTimer = 0;
        const dir = state.player.x < enemy.x ? -1 : 1;
        state.fireballs.push({
          x: enemy.x + enemy.width / 2,
          y: enemy.y + enemy.height / 2,
          vx: dir * 5,
          vy: 0,
          bounces: 0,
          active: true,
        });
      }
    }
    // AI jump
    if (ai?.behaviors.includes('jump') && enemy.vy === 0 && !aiFly) {
      enemy.aiTimer = (enemy.aiTimer || 0) + 1;
      const interval = ai.jumpIntervalFrames || 90;
      if (enemy.aiTimer >= interval) {
        enemy.aiTimer = 0;
        enemy.vy = -7;
      }
    }
    // Static: no horizontal move
    if (aiStatic) enemy.vx = 0;

    // Move
    enemy.x += enemy.vx;
    enemy.y += enemy.vy;

    // Ground collision (skip for flying)
    if (!aiFly) {
      const bottom = Math.floor((enemy.y + enemy.height) / TILE_SIZE);
      const left = Math.floor(enemy.x / TILE_SIZE);
      const right = Math.floor((enemy.x + enemy.width - 1) / TILE_SIZE);
      for (let c = left; c <= right; c++) {
        const tile = getTile(state, c, bottom);
        if (isSolid(tile)) {
          enemy.y = bottom * TILE_SIZE - enemy.height;
          enemy.vy = 0;
        }
      }
    }

    // Wall collision
    const top = Math.floor(enemy.y / TILE_SIZE);
    const btm = Math.floor((enemy.y + enemy.height - 1) / TILE_SIZE);
    let bumped = false;
    for (let r = top; r <= btm; r++) {
      if (enemy.vx > 0) {
        const rt = Math.floor((enemy.x + enemy.width) / TILE_SIZE);
        if (isSolid(getTile(state, rt, r))) {
          enemy.vx = -Math.abs(enemy.vx);
          bumped = true;
        }
      } else if (enemy.vx < 0) {
        const lt = Math.floor(enemy.x / TILE_SIZE);
        if (isSolid(getTile(state, lt, r))) {
          enemy.vx = Math.abs(enemy.vx);
          bumped = true;
        }
      }
    }

    // Todos os inimigos terrestres que caminham retornam antes de cair.
    if (!aiFly && !aiStatic && reverseAtCliff(state, enemy)) bumped = true;

    // Track walking direction for sprite
    if (enemy.type === 'goomba' || enemy.type === 'alien_cat' || enemy.type === 'ai') {
      enemy.walkDir = enemy.vx >= 0 ? 1 : -1;
    }

    // Fall off world
    if (enemy.y > state.levelHeight * TILE_SIZE + 100) {
      enemy.coinAwarded = true; // falling out of the map is cleanup, not a player kill
      enemy.isDead = true;
      enemy.deathTimer = 0;
    }
  });

  // Grant exactly one coin per destructible enemy, regardless of the attack used.
  for (const enemy of state.enemies) {
    if (rewardEnemyDefeat(state, enemy)) {
      addParticles(state, enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#fbbf24', 6);
      // Davi Santos: alien cats drop a music note
      if (state.selectedCharacter === 'davisantos' && (enemy.type === 'goomba' || enemy.type === 'alien_cat')) {
        spawnMusicDrop(state, enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
      }
      // Larissa and Sther receive their item from every destructible enemy.
      // The item is dropped at the defeated enemy, not copied from the player's movement.
      const dropX = enemy.x + enemy.width / 2;
      const dropY = enemy.y + enemy.height / 2;
      if (state.selectedCharacter === 'larissa') {
        dropCeramicShard(state, dropX, dropY);
      }
      if (state.selectedCharacter === 'sther' && !(enemy as any)._killedByWaffle
          && state.stherWaffles < 3) {
        spawnWaffleDrop(state, dropX, dropY);
      }
    }
  }
  // Clean up dead enemies
  state.enemies = state.enemies.filter(e => !e.isDead || e.deathTimer > 0);
}


function checkEnemyCollision(state: GameState) {
  const p = state.player;
  if (p.invincibleFrames > 0 || p.isDead) return;
  const isDisguised = state.coffeeActive && p.power === 'acting';

  state.enemies.forEach(enemy => {
    if (enemy.isDead) return;

    // AABB check
    if (
      p.x < enemy.x + enemy.width &&
      p.x + p.width > enemy.x &&
      p.y < enemy.y + enemy.height &&
      p.y + p.height > enemy.y
    ) {
      // Acting is purely defensive: Hennry must never defeat an enemy, including by stomping.
      if (isDisguised) return;
      if (enemy.type === 'gray_chaser') {
        // Só a queda rápida escolhida pela mira pode ferir a cabeça.
          // Contato normal só empurra o jogador, sem tirar uma vida.
        const aimedFall = enemy.grayChaserPhase === 'air_hunt' &&
          (p as any).grayChaserFastFall === true;
        const airborneOverBrickArena = (enemy.grayChaserBrickBatch ?? 0) > 0 && !p.isGrounded;
        // Na segunda fase, contato lateral com o chefe não tira vida enquanto
        // o jogador estiver saltando sobre a plataforma de tijolos.
        if (!aimedFall && !airborneOverBrickArena) {
          // O toque lateral do tornado só empurra o jogador e dá invencibilidade;
          // a perda de vida fica reservada aos ataques telegráficos do chefe.
          bumpPlayerFromGrayChaser(state, enemy.x + enemy.width / 2);
        }
        // Durante a queda guiada, updateGrayChaser verifica a área visual
        // completa do tornado, inclusive as pontas, e decide se houve acerto.
        return;
      }
      if (enemy.type === 'blue_cat') {
        const dir = p.x + p.width / 2 < enemy.x + enemy.width / 2 ? -1 : 1;
        if (p.vy > 0 && p.y + p.height - enemy.y < TILE_SIZE / 2) {
          p.vx = dir * 4;
          p.vy = -4.5;
          p.isJumping = true; p.isGrounded = false; p.invincibleFrames = 35;
          enemy.type = 'alien_cat';
          enemy.vx = (enemy.walkDir || -1) * ENEMY_SPEED;
          enemy.isDead = false;
          enemy.deathTimer = 0;
          addParticles(state, enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#a855f7', 14);
        } else {
          hurtPlayer(state, enemy.x + enemy.width / 2);
        }
        return;
      }
      // CAR: never kills, always knocks player away
      if (enemy.type === 'car') {
        if (isDisguised) return;
        const dir = p.x + p.width / 2 < enemy.x + enemy.width / 2 ? -1 : 1;
        p.vx = dir * 12;
        p.vy = -7;
        p.isJumping = true;
        p.isGrounded = false;
        p.invincibleFrames = 30;
        addParticles(state, p.x + p.width / 2, p.y + p.height / 2, '#FFD700', 6);
        return;
      }
      // ROBOT CAT: indestructible — throws the player far away when stomped
      if (enemy.type === 'robot_cat') {
        const dir = p.x + p.width / 2 < enemy.x + enemy.width / 2 ? -1 : 1;
        if (p.vy > 0 && p.y + p.height - enemy.y < TILE_SIZE / 2) {
          p.vx = dir * 16;
          p.vy = -10;
          p.isJumping = true;
          p.isGrounded = false;
          p.invincibleFrames = 40;
          addParticles(state, p.x + p.width / 2, p.y + p.height, '#22d3ee', 10);
        } else if (!isDisguised) {
          hurtPlayer(state, enemy.x + enemy.width / 2);
        }
        return;
      }
      // Check if stomping (player falling and feet above enemy center)
      if (p.vy > 0 && p.y + p.height - enemy.y < TILE_SIZE / 2) {
        // AI enemy that can't be stomped → hurt player
        if (enemy.type === 'ai' && enemy.aiSpec && !enemy.aiSpec.killOnStomp) {
          if (!isDisguised) {
            p.vy = JUMP_IMPULSE * 0.5;
            hurtPlayer(state, enemy.x + enemy.width / 2);
          }
          return;
        }
        // Stomp!
        defeatEnemy(enemy, 30);
        p.vy = JUMP_IMPULSE * 0.6;
        state.score += 100;
        playStompSfx();
        if (enemy.type === 'alien_cat') playAlienKillSfx();
      } else {
        // Frozen enemies don't damage on side touch
        if (enemy.frozenFrames && enemy.frozenFrames > 0) return;
        // Every hit costs one heart, including during a special.
        hurtPlayer(state, enemy.x + enemy.width / 2);
      }

    }
  });
}

// Spring (bigger jump) + spikes (death) tile interactions
// NOTE: spring/spikes tiles are placed ON the ground row. Player stands on them,
// so we trigger when the player's feet are inside the tile, not when the tile is below.
function checkTileInteractions(state: GameState) {
  const p = state.player;
  if (p.isDead) return;
  const left = Math.floor(p.x / TILE_SIZE);
  const right = Math.floor((p.x + p.width - 1) / TILE_SIZE);
  const feetRow = Math.floor((p.y + p.height - 2) / TILE_SIZE);
  // Skull: activates as soon as the player passes its column (above or below)
  if (!state.boss) {
    const pc = Math.floor((p.x + p.width / 2) / TILE_SIZE);
    for (let c = pc - 1; c <= pc; c++) for (let r = 0; r < state.levelHeight; r++) {
      const tile = getTile(state, c, r);
      if (tile.type === 'shadow_wall_trigger') {
        state.tiles[r][c] = { type: 'empty' } as any;
        beginShadowWallBossScene(state);
        return;
      }
      if (tile.type === 'boss_trigger' || tile.type === 'cat_boss_trigger' || tile.type === 'orange_boss_trigger' || tile.type === 'pink_boss_trigger' || tile.type === 'parrot_tornado_boss_trigger') {
        state.tiles[r][c] = { type: 'empty' } as any;
        const kind = tile.type === 'cat_boss_trigger' ? 'cat_king' : tile.type === 'orange_boss_trigger' ? 'orange_runner' : tile.type === 'pink_boss_trigger' ? 'pink_bird' : tile.type === 'parrot_tornado_boss_trigger' ? 'parrot_tornado' : isGrayParrotBossLevel() ? 'gray_parrot' : 'alien';
        startBoss(state, kind);
        if ((kind === 'orange_runner' || kind === 'pink_bird') && state.boss) {
          state.orangeCutsceneActive = true;
          state.orangeCutscenePhase = 'camera_pan';
          state.orangeCutsceneFrames = 0; state.orangeDialogueStep = 0; state.orangeDialogueChars = 0;
          // Os dois chefes usam a mesma aproximação de câmera e posição final.
          state.boss.x = state.cameraX + CANVAS_WIDTH + 120;
          state.boss.y = bossGroundY(state);
          state.boss.vx = 0; state.boss.vy = 0; state.boss.introTimer = 0;
          if (kind === 'pink_bird') state.boss.pinkFacing = -1;
          if (kind === 'orange_runner') state.boss.orangeFirstRun = false;
        }
      }
    }
  }

  // Aterrissar no ninho conta uma pisada; sair dele libera a próxima.
  const eggRow = Math.floor((p.y + p.height + 1) / TILE_SIZE);
  const previousEggKey = state.birdEggPressedKey;
  if (previousEggKey) {
    const [previousRow, previousCol] = previousEggKey.split(':').map(Number);
    const previousEgg = getTile(state, previousCol, previousRow);
    const stillOnPreviousEgg = previousEgg.type === 'bird_egg' && p.isGrounded &&
      eggRow === previousRow && p.x < (previousCol + 1) * TILE_SIZE && p.x + p.width > previousCol * TILE_SIZE;
    if (!stillOnPreviousEgg) {
      previousEgg.pressed = false;
      state.birdEggPressedKey = undefined;
    }
  }
  for (let c = left; c <= right; c++) {
    const egg = getTile(state, c, eggRow);
    if (egg.type !== 'bird_egg') continue;
    const eggX = c * TILE_SIZE, eggY = eggRow * TILE_SIZE;
    const onTop = p.isGrounded && p.y + p.height <= eggY + 5 &&
      p.x < eggX + TILE_SIZE && p.x + p.width > eggX;
    if (!onTop) continue;
    const eggKey = `${eggRow}:${c}`;
    if (egg.pressed) continue;
    egg.pressed = true;
    state.birdEggPressedKey = eggKey;
    egg.stompCount = Math.min(6, (egg.stompCount ?? 0) + 1);
    playEggCrackSfx();
    // Cada pisada lança o jogador para o lado e um pouco para cima.
    const knockbackDirection = p.facing; // lança para o lado em que o jogador está olhando.
    p.vx = knockbackDirection * 5.5;
    p.vy = JUMP_IMPULSE * 0.48;
    p.isJumping = true;
    p.isGrounded = false;
    addParticles(state, eggX + TILE_SIZE / 2, eggY, '#c4b5fd', 5);
    if (egg.stompCount >= 6) {
      state.tiles[eggRow][c] = { type: 'empty' };
      state.birdEggPressedKey = undefined;
      state.allyBird = createAllyBird(p);
      state.birdHatched = true;
      state.allyBirdHeartTimer = 0;
      state.allyBirdChirpTimer = 0;
      state.allyBirdBirthEffectFrames = 3 * FPS;
      playBirdChirpSfx();
      addFloatingText(state, '♥ O filhote nasceu!', p.x + p.width / 2, p.y - 30);
      addParticles(state, eggX + TILE_SIZE / 2, eggY, '#f9a8d4', 24);
    } else {
      addFloatingText(state, `${egg.stompCount}/6`, eggX + TILE_SIZE / 2, eggY - 8);
    }
  }

  for (let c = left; c <= right; c++) {
    const t = getTile(state, c, feetRow);
    if (t.type === 'spring') {
      if (p.vy < 0) continue;
      playSpringSfx();
      p.vy = JUMP_IMPULSE * 1.9;
      p.isJumping = true;
      p.isGrounded = false;
      addParticles(state, c * TILE_SIZE + TILE_SIZE / 2, feetRow * TILE_SIZE, '#3b82f6', 8);
      addFloatingText(state, 'BOING!', c * TILE_SIZE + TILE_SIZE / 2, feetRow * TILE_SIZE - 10);
    } else if (t.type === 'spikes' && p.invincibleFrames <= 0) {
      hurtPlayer(state, c * TILE_SIZE + TILE_SIZE / 2);
      return;
    }
  }
}

export function startBoss(state: GameState, kind: 'alien' | 'gray_parrot' | 'cat_king' | 'orange_runner' | 'pink_bird' | 'parrot_tornado' = 'alien') {
  const p = state.player;
  if (state.boss) return;
  if (kind === 'parrot_tornado') return;
  const bossStartX = state.cameraX + CANVAS_WIDTH / 2;
  const playerCenterX = p.x + p.width / 2;
  const orangeStartDirection: 1 | -1 = playerCenterX < bossStartX ? -1 : playerCenterX > bossStartX ? 1 : p.facing;
  {
    {
      const bossName = kind === 'cat_king' ? 'GATO-REI SOMBRIO' : kind === 'orange_runner' ? 'CORREDOR LARANJA' : kind === 'pink_bird' ? 'PÁSSARO ROSA' : kind === 'parrot_tornado' ? 'PAPAGAIO TORNADO' : kind === 'gray_parrot' ? 'PAPAGAIO CINZA' : 'CHEFE ALIENÍGENA';
      if (kind !== 'orange_runner' && kind !== 'pink_bird') addFloatingText(state, `⚠ ${bossName}!`, p.x, p.y - 30);
      state.coffeeActive = false;
      state.coffeeTimer = 0;
      state.coffeeCooldown = 900;
      state.coffeeTransforming = false;
      state.player.power = 'small';
      state.fireballs = [];
      state.lasers = [];
      state.phoneDrones = [];
      state.alphabetLetters = [];
      state.starShots = [];
      state.boss = {
        kind, active: true, x: bossStartX, y: kind === 'cat_king' ? p.y - 150 : kind === 'orange_runner' || kind === 'parrot_tornado' ? bossGroundY(state) : p.y - 180,
        vx: kind === 'orange_runner' ? orangeStartDirection * 6.8 : kind === 'pink_bird' ? 2.4 : 1.4, vy: 0, hp: kind === 'parrot_tornado' ? 6 : 9, stage: 1, phase: 'spawning_cats', phaseTimer: 0,
        attackTimer: kind === 'pink_bird' ? 180 : 60, catsSpawned: 0, catsKilled: 0, diveTargetX: 0, hitInvincible: 0,
        arenaLeftPx: state.cameraX, arenaRightPx: state.cameraX + CANVAS_WIDTH,
        introTimer: 140, cats: [], orbs: [], dogTimer: 0, defeatTimer: 0, paralyzeFrames: 0,
        copies: [], eggs: [], feathers: [], attackCount: 0, vulnerableFrames: 0,
        currentDirection: 1, currentStrength: 0.35,
        orangeManeuver: 'straight', orangeManeuverDone: false, orangeJumping: false, orangeFirstRun: kind === 'orange_runner', orangeNextManeuverNormal: false,
        orangeForm: 'orange', orangeRedPassesRemaining: 0, orangePassArmed: false,
        orangeOrangePassesRemaining: 0, orangeTirePending: false,
        pinkMode: kind === 'pink_bird' ? 'flying' : undefined, pinkModeTimer: 0, pinkEggsLaid: 0, pinkChicksDefeated: 0, pinkFeatherTimer: 300,
        pinkFacing: 1,
        pinkSlamDirection: 1, pinkSlamSequence: 0, pinkStompGraceFrames: 0, pinkTremorJumpTimer: 0,
        pinkFeatherRainFrames: 0, pinkFeatherSpawnTimer: 0,
        parrotTornadoMode: kind === 'parrot_tornado' ? 'parrot' : undefined, parrotTornadoTimer: 0, parrotJumpTimer: 45,
        grayMode: kind === 'gray_parrot' ? 'normal' : undefined,
        grayRotationFrames: 0, grayMapRotation: 0, grayTornadoFrames: 0,
      };
      state.bossShieldCharges = 3;
      state.bossShieldFrames = 0;
    }
  }
}

// Stub: phone orbit damages enemies it touches
function updatePhoneOrbit(state: GameState) {
  const orbit = state.phoneOrbit;
  if (!orbit || !state.coffeeActive) return;
  orbit.angle += 0.08;
  const p = state.player;
  const cx = p.x + p.width / 2;
  const cy = p.y + p.height / 2;
  const radius = 60;
  for (let i = 0; i < orbit.count; i++) {
    const a = orbit.angle + (i * Math.PI * 2) / orbit.count;
    const px = cx + Math.cos(a) * radius;
    const py = cy + Math.sin(a) * radius;
    for (const e of state.enemies) {
      if (e.isDead) continue;
      if (px > e.x && px < e.x + e.width && py > e.y && py < e.y + e.height) {
        defeatEnemy(e);
        e.deathTimer = 25;
        state.score += 100;
        addParticles(state, e.x + e.width / 2, e.y + e.height / 2, '#22d3ee', 8);
      }
    }
  }
}

// ============= BOSS: ALIEN CAT UFO =============
// Stage 1: flies side to side dropping alien kittens.
// Stage 2: green fire rains, then the saucer chases the player dropping heavy orbs.
// Stage 3: the saucer bounces around the arena, faster, with both attacks.
// Stomp a kitten and it shoots straight up — if it hits the saucer, the boss takes a hit.
// First solid tile top at or below fromY in the column under x.
function tileFloorAt(state: GameState, x: number, fromY: number): number | null {
  const col = Math.floor(x / TILE_SIZE);
  for (let r = Math.max(0, Math.floor(fromY / TILE_SIZE)); r < state.levelHeight; r++) {
    if (isSolid(getTile(state, col, r))) return r * TILE_SIZE;
  }
  return null;
}

function pinkFloorTiltAngle(state: GameState): number {
  const boss = state.boss;
  if (!boss?.active || boss.kind !== 'pink_bird' || boss.stage < 3 || boss.phase === 'defeated') return 0;
  if (boss.pinkMode === 'weight_dive') return (boss.pinkSlamDirection ?? 1) * 0.08;
  return boss.pinkGroundTiltDirection === undefined ? 0 : boss.pinkGroundTiltDirection * 0.08;
}

// Match the rotated floor tiles in renderer.ts, while preserving each tile
// platform's original height.
function pinkFloorYAt(state: GameState, x: number, floorY: number): number {
  const angle = pinkFloorTiltAngle(state);
  if (angle === 0) return floorY;
  const pivotX = state.cameraX + CANVAS_WIDTH / 2;
  const pivotY = state.cameraY + CANVAS_HEIGHT - 72;
  return pivotY + (floorY - pivotY) / Math.cos(angle) + Math.tan(angle) * (x - pivotX);
}

function bossGroundY(state: GameState): number {
  const p = state.player;
  const footX = p.x + p.width / 2;
  const f = tileFloorAt(state, footX, p.y);
  return pinkFloorYAt(state, footX, f ?? state.levelHeight * TILE_SIZE - TILE_SIZE * 2);
}

function bossHit(state: GameState, b: NonNullable<GameState['boss']>) {
  if (b.kind === 'parrot_tornado') return;
  if (b.kind === 'gray_parrot' && (b.grayMode === 'tornado_exit' || b.grayMode === 'tornado_hit')) return;
  if (b.kind === 'orange_runner' && b.orangeForm === 'red') return;
  if (b.kind === 'pink_bird' && b.pinkMode !== 'stunned' && !(b.pinkMode === 'central_tremor' && b.pinkFinalDiveDone)) return;
  if (b.hitInvincible > 0 && b.kind !== 'parrot_tornado') return;
  b.hp--;
  b.hitInvincible = b.kind === 'parrot_tornado' ? 0 : 70;
  state.score += 500;
  addParticles(state, b.x, b.y, '#4ade80', 20);
  addFloatingText(state, 'ACERTOU!', b.x, b.y - 40);
  playAlienKillSfx();
  if (b.kind === 'gray_parrot' && b.hp === 6) {
    b.stage = 2; b.grayMode = 'map_rotating'; b.grayRotationFrames = GRAY_PARROT_ROTATION_FRAMES;
    b.grayMapRotation = 0; b.grayTornadoFrames = 0;
    addFloatingText(state, 'O MAPA GIRA!', b.x, b.y - 45);
    return;
  }
  if (b.kind === 'gray_parrot' && b.hp === 3) {
    b.stage = 3; b.grayMode = 'tornado_hit'; b.grayTornadoFrames = 45;
    b.grayRotationFrames = 0;
    addFloatingText(state, 'TORNADO!', b.x, b.y - 45);
    return;
  }
  if (b.hp <= 0) {
    b.phase = 'defeated';
    b.defeatTimer = 150;
    b.cats = []; b.orbs = [];
    if (b.kind === 'pink_bird') {
      b.eggs = []; b.copies = []; b.feathers = []; b.pinkSkyEggs = [];
      b.pinkGroundTiltDirection = undefined;
      b.pinkSlamSequence = 0;
      b.pinkFinalDiveDone = false;
    }
    if (b.kind === 'orange_runner') delete b.orangeTire;
    state.score += 3000;
    state.tempCoins += 20;
    addFloatingText(state, 'CHEFE DERROTADO! +20🪙', b.x, b.y);
    return;
  }
  if (b.kind === 'parrot_tornado') {
    b.parrotTornadoMode = 'parrot';
    b.parrotSequencePhase = 'jumps';
    b.parrotSequenceStarted = true;
    b.parrotJumpCount = 0;
    b.parrotCountdown = 0;
    b.y = bossGroundY(state);
    b.vy = -10.5;
    b.vx = Math.sign(state.player.x - b.x || 1) * 2;
    addFloatingText(state, 'ACERTOU A CABEÇA! VOLTA AOS PULOS!', b.x, b.y - 75);
    return;
  }
  if (b.kind === 'pink_bird') {
    b.vulnerableFrames = 0;
    b.pinkModeTimer = 0;
    b.pinkEggsLaid = 0;
    b.pinkChicksDefeated = 0;
    b.attackTimer = 180;
    b.pinkFeatherTimer = 300;
    b.eggs = []; b.copies = [];
    if (b.hp === 6) {
      b.stage = 2;
      b.pinkMode = 'flying';
      addFloatingText(state, 'CHUVA DE PENAS ROSAS!', b.x, b.y - 45);
    } else if (b.hp === 3) {
      b.stage = 3;
      b.pinkSlamSequence = 1;
      b.pinkSlamDirection = 1;
      b.pinkGroundTiltDirection = undefined;
      b.pinkSlamCyclePending = false;
      b.pinkMode = 'transform_rise';
      b.pinkModeTimer = 0;
      b.pinkTransformScale = 1;
      b.pinkTremorJumpTimer = 0;
      b.pinkSkyEggs = [];
      b.pinkSkyEggsDropped = 0;
      b.pinkFinalDiveDone = false;
      addFloatingText(state, 'A ARARA VAI CRESCER!', b.x, b.y - 45);
    } else {
      if (b.stage >= 3 && b.pinkSlamSequence === 1 && b.pinkSlamCyclePending) {
        // The first corner only tilts the floor. After the full regular attack
        // cycle and a normal vulnerable dive, the next stomp triggers the other side.
        b.pinkSlamCyclePending = false;
        b.pinkSlamDirection = b.pinkSlamDirection === 1 ? -1 : 1;
        b.pinkSlamSequence = 2;
        b.pinkMode = 'weight_windup';
        addFloatingText(state, 'O OUTRO LADO!', b.x, b.y - 45);
      } else if (b.stage >= 3 && b.pinkSlamSequence === 2) {
        b.pinkSlamSequence = 3;
        b.pinkMode = 'central_windup';
        addFloatingText(state, 'IMPACTO NO CENTRO!', b.x, b.y - 45);
      } else {
        b.pinkMode = 'flying';
      }
    }
    return;
  }
  if (b.kind === 'orange_runner') {
    if (b.hp === 6) {
      b.orangeForm = 'red';
      b.orangeRedPassesRemaining = 2 + Math.floor(Math.random() * 3);
      b.orangePassArmed = false;
      b.orangeOrangePassesRemaining = 0;
      b.orangeJumping = false;
      b.vy = 0;
      b.hitInvincible = 0;
      b.phase = 'idle';
      b.phaseTimer = 0;
      addFloatingText(state, 'FORMA VERMELHA! INVENCÍVEL', b.x, b.y - 40);
    } else if (b.hp === 3) {
      b.orangeTirePending = true;
      addFloatingText(state, 'UM PNEU VEM AÍ!', b.x, b.y - 40);
    }
    return;
  }
  if (b.hp % 3 === 0 && b.stage < 3) {
    b.stage = (b.stage + 1) as 1 | 2 | 3;
    b.dogTimer = b.kind === 'cat_king' ? 0 : 200;
    // O Corredor Laranja mantém a corrida entre as fases, sem parar no centro.
    b.phase = b.kind === 'orange_runner' ? 'idle' : 'recover';
    b.phaseTimer = 0;
    addFloatingText(state, b.kind === 'cat_king' ? `FASE ${b.stage}!` : '🐶 SOCORRO!', b.x, b.y + 60);
  }
}

function spawnBossCat(state: GameState, b: NonNullable<GameState['boss']>) {
  b.cats.push({
    x: b.x - 12, y: b.y + 30, vx: (Math.random() - 0.5) * 3, vy: 1,
    width: TILE_SIZE - 10, height: TILE_SIZE - 10, mode: 'falling', life: 900,
  });
  b.catsSpawned++;
}

function updateCatKingBoss(state: GameState, b: NonNullable<GameState['boss']>) {
  const p = state.player;
  // b.y is the feet anchor, matching the normal character sprites.
  const ground = bossGroundY(state);
  const left = b.arenaLeftPx + 90;
  const right = b.arenaRightPx - 90;

  if (b.introTimer > 0) { b.introTimer--; b.y = ground - Math.max(0, b.introTimer - 60) * 1.2; return; }
  if (b.hitInvincible > 0) b.hitInvincible--;
  if ((b.paralyzeFrames ?? 0) > 0) b.paralyzeFrames = Math.max(0, (b.paralyzeFrames ?? 0) - 1);
  b.phaseTimer++;

  if (b.phase === 'defeated') {
    b.defeatTimer--;
    b.y += 1.2;
    if (b.defeatTimer % 6 === 0) addParticles(state, b.x, b.y, ['#4ade80', '#facc15', '#c084fc'][b.defeatTimer % 3], 10);
    if (b.defeatTimer <= 0) { b.active = false; addFloatingText(state, 'GATO-REI DERROTADO!', p.x, p.y - 40); }
    return;
  }

  if (b.phase === 'recover') {
    b.x += (state.cameraX + CANVAS_WIDTH / 2 - b.x) * 0.05;
    b.y = ground;
    if (b.phaseTimer > 70) { b.phase = 'idle'; b.phaseTimer = 0; b.attackTimer = 35; }
  } else {
    if (b.vy !== 0 || b.y < ground - 1) {
      b.vy += 0.55;
      b.y += b.vy;
      b.x += Math.sign((p.x + p.width / 2) - b.x) * (b.stage >= 3 ? 2.2 : 1.1);
      if (b.y >= ground) { b.y = ground; b.vy = 0; addParticles(state, b.x, ground + 85, '#4ade80', 12); state.cameraShakeFrames = 10; }
    } else {
      b.x += Math.sin(b.phaseTimer / (b.stage >= 3 ? 12 : 22)) * (b.stage >= 3 ? 1.8 : 0.8);
      b.x = Math.max(left, Math.min(right, b.x));
    }
  }

  b.attackTimer--;
  if (b.attackTimer <= 0 && b.phase !== 'recover') {
    const attacks = b.stage === 1 ? ['staff'] : b.stage === 2 ? ['staff', 'shockwave'] : ['jump', 'staff', 'paralysis', 'jump'];
    const attack = attacks[b.catsKilled++ % attacks.length];
    const dir = p.x + p.width / 2 >= b.x ? 1 : -1;
    if (attack === 'staff') {
      // The staff starts at the king's hand, crosses the arena, then turns
      // around and flies back to the same hand instead of disappearing.
      b.orbs.push({ x: b.x + dir * 27, y: b.y - 42, vx: dir * (b.stage >= 3 ? 5.6 : 4.6), vy: 0, kind: 'staff', life: 150, spin: dir * 0.25, returning: false });
      b.x = Math.max(left, Math.min(right, b.x - dir * 20));
    } else if (attack === 'shockwave') {
      b.orbs.push({ x: b.x, y: bossGroundY(state) - 12, vx: dir * 4.2, vy: 0, kind: 'shockwave', life: 110, spin: 0 });
      b.orbs.push({ x: b.x, y: bossGroundY(state) - 12, vx: -dir * 4.2, vy: 0, kind: 'shockwave', life: 110, spin: 0 });
    } else if (attack === 'paralysis') {
      b.orbs.push({ x: b.x, y: b.y - 42, vx: dir * 4.5, vy: 0, kind: 'paralysis', life: 120, spin: 0 });
    } else if (attack === 'jump') {
      b.vy = -11 - b.stage;
      addParticles(state, b.x, b.y + 80, '#c084fc', 8);
    }
    b.attackTimer = b.stage === 1 ? 150 : b.stage === 2 ? 115 : 78;
  }

  const bossLeft = b.x - 28, bossRight = b.x + 28, bossTop = b.y - 76, bossBottom = b.y;
  if (p.invincibleFrames <= 0 && !p.isDead && p.x < bossRight && p.x + p.width > bossLeft && p.y < bossBottom && p.y + p.height > bossTop) {
    if (p.vy > 0 && p.y + p.height - bossTop < 28) {
      bossHit(state, b); p.vy = JUMP_IMPULSE * 0.72; p.isGrounded = false;
    } else if (!(state.coffeeActive && p.power === 'acting')) hurtPlayer(state, b.x);
  }

  b.orbs = b.orbs.filter(o => {
    o.life--;
    if (o.kind === 'staff') {
      // After the outward leg, home in on the king's hand. The return leg
      // uses the same matte staff sprite and ends only when it reaches him.
      if (!o.returning && o.life <= 78) o.returning = true;
      if (o.returning) {
        const handX = b.x + (o.x < b.x ? -27 : 27);
        const handY = b.y - 42;
        o.vx = Math.sign(handX - o.x) * 6.5;
        o.vy = (handY - o.y) * 0.18;
        if (Math.abs(handX - o.x) < 10 && Math.abs(handY - o.y) < 10) return false;
      }
      o.spin = Math.atan2(o.vy, o.vx);
    } else {
      o.spin += 0.16;
    }
    o.x += o.vx; o.y += o.vy;
    const radius = o.kind === 'staff' ? 22 : o.kind === 'paralysis' ? 16 : 18;
    if (o.kind === 'shockwave' && (o.x < left - 40 || o.x > right + 40)) return false;
    if (o.life <= 0) return false;
    if (p.invincibleFrames <= 0 && !p.isDead && p.x < o.x + radius && p.x + p.width > o.x - radius && p.y < o.y + radius && p.y + p.height > o.y - radius) {
      if (o.kind === 'paralysis') b.paralyzeFrames = 70;
      hurtPlayer(state, o.x);
      return false;
    }
    return true;
  });
}

function bossBodyHit(state: GameState, b: NonNullable<GameState['boss']>, width: number, height: number, stompVulnerable = true, stompPadding = 0) {
  const p = state.player;
  if (b.kind === 'gray_parrot' && (b.grayMode === 'tornado_exit' || b.grayMode === 'tornado_hit')) return;
  const left = b.x - width / 2, right = b.x + width / 2, top = b.y - height, bottom = b.y;
  // Papagaio Tornado tem colisão própria: não depende da invencibilidade do
  // jogador nem do retângulo genérico, que podia descartar o contato antes do stomp.
  if (b.kind === 'parrot_tornado') {
    if (p.isDead) return;
    const parrotTop = b.y - height;
    const feet = p.y + p.height;
    const horizontalOverlap = p.x < right + 12 && p.x + p.width > left - 12;
    const crossingHead = feet >= parrotTop - 42 && feet <= parrotTop + 22;
    if (horizontalOverlap && p.vy > 0 && crossingHead) {
      bossHit(state, b);
      p.y = parrotTop - p.height + 1;
      p.vy = JUMP_IMPULSE * 0.82;
      p.isGrounded = false;
      p.isJumping = true;
      return;
    }
    const bodyOverlap = p.x < right && p.x + p.width > left &&
      p.y < bottom && feet > top;
    if (bodyOverlap && p.invincibleFrames <= 0 &&
        !(state.coffeeActive && p.power === 'acting')) hurtPlayer(state, b.x);
    return;
  }

  const pinkWingStompCandidate = b.kind === 'pink_bird' && stompPadding > 0 && p.vy > 0 &&
    p.x < right + stompPadding && p.x + p.width > left - stompPadding &&
    p.y + p.height > top - 36 && p.y + p.height < bottom;
  if (p.invincibleFrames > 0 || p.isDead || (!pinkWingStompCandidate &&
      (p.x >= right || p.x + p.width <= left || p.y >= bottom || p.y + p.height <= top))) return;

  const pinkIsAirborne = b.kind === 'pink_bird' && b.pinkMode !== 'stunned' && b.pinkMode !== 'central_tremor';
  if (b.kind === 'pink_bird' && (b.pinkStompGraceFrames ?? 0) > 0 && p.vy <= 0) return;
  const pinkStompOpen = b.kind === 'pink_bird' && (b.pinkMode === 'stunned' || (b.pinkMode === 'central_tremor' && b.pinkFinalDiveDone));
  const pinkTopStomp = b.kind === 'pink_bird' && p.vy > 0 && p.y + p.height - top < (b.stage >= 3 ? 36 : 28);
  if (pinkIsAirborne) {
    if (pinkTopStomp) {
      p.vy = JUMP_IMPULSE * 0.72;
      p.isGrounded = false;
      p.invincibleFrames = Math.max(p.invincibleFrames, 45);
      b.pinkStompGraceFrames = 10;
    }
    return;
  }
  if (pinkTopStomp) {
    if (stompVulnerable && ((b.vulnerableFrames ?? 0) > 0 || pinkStompOpen)) bossHit(state, b);
    p.vy = JUMP_IMPULSE * 0.72;
    p.isGrounded = false;
    if (b.kind === 'pink_bird') {
      b.pinkStompGraceFrames = 10;
      p.invincibleFrames = Math.max(p.invincibleFrames, 45);
    }
    return;
  }
  if (stompVulnerable && p.vy > 0 && p.y + p.height - top < 28 && ((b.vulnerableFrames ?? 0) > 0 || b.kind === 'orange_runner' || pinkStompOpen)) {
    bossHit(state, b); p.vy = JUMP_IMPULSE * 0.72; p.isGrounded = false;
  } else if (!(state.coffeeActive && p.power === 'acting')) hurtPlayer(state, b.x);
}

function updateOrangeTire(state: GameState, b: NonNullable<GameState['boss']>, ground: number, left: number, right: number) {
  const tire = b.orangeTire;
  if (!tire) return;
  const p = state.player;
  tire.life--;
  tire.x += tire.vx;
  tire.y += tire.vy;
  tire.vy += 0.48;
  tire.spin += tire.vx * 0.12;
  const tireGround = ground - 29;
  if (tire.y >= tireGround) {
    tire.y = tireGround;
    tire.vy = -9.5;
  }
  if (tire.life <= 0 || tire.x < left - 60 || tire.x > right + 60) {
    delete b.orangeTire;
    return;
  }
  if (!tire.hitPlayer && p.invincibleFrames <= 0 && !p.isDead && p.x < tire.x + 28 && p.x + p.width > tire.x - 28
    && p.y < tire.y + 28 && p.y + p.height > tire.y - 28) {
    hurtPlayer(state, tire.x);
    tire.hitPlayer = true;
  }
}

function updateOrangeRunner(state: GameState, b: NonNullable<GameState['boss']>) {
  const p = state.player, ground = bossGroundY(state);
  const left = b.arenaLeftPx + 58, right = b.arenaRightPx - 58;
  // Let the entire 76px sprite clear the screen before reversing for the next pass.
  const exitLeft = b.arenaLeftPx - 42, exitRight = b.arenaRightPx + 42;
  if (b.introTimer > 0) { b.introTimer--; b.y = ground; return; }
  if (b.hitInvincible > 0) b.hitInvincible--;
  if (b.phase === 'defeated') { b.defeatTimer--; b.y += 1.5; if (b.defeatTimer <= 0) { b.active = false; addFloatingText(state, 'CORREDOR DERROTADO!', p.x, p.y - 40); } return; }
  // O pneu continua sendo atualizado em paralelo; ele não pode congelar
  // a travessia do chefe pela tela.
  if (b.orangeTire) updateOrangeTire(state, b, ground, left, right);
  b.phaseTimer++;
  const baseSpeed = 6.8 + (b.stage - 1) * 0.4;
  const speedMultiplier = b.orangeManeuver === 'dash' ? 2 : 1;
  const speed = baseSpeed * speedMultiplier;
  if (b.orangeFirstRun) {
    b.vx = Math.sign(b.vx || 1) * baseSpeed;
    b.orangeFirstRun = false;
  } else {
    b.vx = Math.sign(b.vx || 1) * speed;
  }
  if (!b.orangeManeuver) b.orangeManeuver = 'straight';
  const midpoint = (left + right) / 2;
  const previousX = b.x;
  b.x += b.vx;
  // A manobra nunca inverte no meio da arena: o chefe só retorna depois
  // de atravessar a tela inteira e deixar o sprite completamente fora dela.
  if (!b.orangeManeuverDone && b.orangeManeuver === 'jump' &&
      ((b.vx > 0 && previousX < midpoint && b.x >= midpoint) ||
       (b.vx < 0 && previousX > midpoint && b.x <= midpoint))) {
    b.vy = -9.5;
    b.orangeJumping = true;
    b.orangeManeuverDone = true;
  }
  const chooseNextManeuver = () => {
    if (b.orangeNextManeuverNormal) {
      b.orangeManeuver = 'straight';
    } else {
      const specialManeuvers = ['jump', 'dash'] as const;
      b.orangeManeuver = specialManeuvers[Math.floor(Math.random() * specialManeuvers.length)];
    }
    b.orangeNextManeuverNormal = !b.orangeNextManeuverNormal;
    b.orangeManeuverDone = false;
  };
  // Cada passagem completa conta como turno; a primeira travessia da forma vermelha
  // pode ter começado antes da transformação, então só as seguintes são contabilizadas.
  const completePass = () => {
    if (b.orangeForm === 'red') {
      if (!b.orangePassArmed) {
        b.orangePassArmed = true;
      } else {
        b.orangeRedPassesRemaining = Math.max(0, (b.orangeRedPassesRemaining ?? 0) - 1);
        if (b.orangeRedPassesRemaining <= 0) {
          b.orangeForm = 'orange';
          b.orangePassArmed = false;
          b.orangeOrangePassesRemaining = 1;
          addFloatingText(state, 'FORMA LARANJA! AGORA PODE SER ACERTADO', b.x, b.y - 40);
        }
      }
    } else if ((b.orangeOrangePassesRemaining ?? 0) > 0) {
      b.orangeOrangePassesRemaining = 0;
      b.orangeForm = 'red';
      b.orangeRedPassesRemaining = 2 + Math.floor(Math.random() * 3);
      b.orangePassArmed = true;
      b.hitInvincible = 0;
      addFloatingText(state, 'FORMA VERMELHA! INVENCÍVEL', b.x, b.y - 40);
    }
    if (b.orangeTirePending && !b.orangeTire && Math.random() < 0.5) {
      const tireDirection: 1 | -1 = Math.random() < 0.5 ? -1 : 1;
      b.orangeTire = {
        x: tireDirection > 0 ? left - 20 : right + 20,
        y: ground - 29, vx: tireDirection * 6.4, vy: -9.5, spin: 0, life: 600,
      };
      b.orangeTirePending = false;
      addFloatingText(state, 'PNEU QUICANTE!', b.orangeTire.x, ground - 55);
    }
  };
  // Ao terminar cada passagem, sorteia o lado de entrada e a próxima manobra.
  // Turn around at the arena edges instead of wrapping to the opposite side.
  if (b.x < exitLeft) {
    completePass();
    b.vx = Math.abs(speed);
    chooseNextManeuver();
    b.introTimer = FPS;
    return;
  } else if (b.x > exitRight) {
    completePass();
    b.vx = -Math.abs(speed);
    chooseNextManeuver();
    b.introTimer = FPS;
    return;
  }
  if (b.orangeJumping) {
    b.y += b.vy;
    b.vy += 0.48;
    if (b.y >= ground) {
      b.y = ground; b.vy = 0; b.orangeJumping = false;
      b.orangeManeuver = 'straight'; b.orangeManeuverDone = false;
    }
  } else {
    b.y = ground;
  }
  bossBodyHit(state, b, 72, 60, true);
}

function spawnPinkFeatherRain(state: GameState, b: NonNullable<GameState['boss']>, count = 2) {
  const feathers = b.feathers ?? (b.feathers = []);
  const minX = b.arenaLeftPx + 24;
  const spread = Math.max(1, b.arenaRightPx - b.arenaLeftPx - 48);
  for (let i = 0; i < count; i++) {
    const x = minX + Math.random() * spread;
    const y = state.cameraY - 18 - Math.random() * 72;
    const vx = (Math.random() - 0.5) * 0.7;
    const vy = 1.2 + Math.random() * 0.6;
    feathers.push({ x, y, vx, vy, kind: 'feather', life: 360, spin: Math.atan2(vy, vx) });
  }
}

function trackPinkBirdAbovePlayer(state: GameState, b: NonNullable<GameState['boss']>, left: number, right: number, holdY?: number) {
  const p = state.player;
  const lead = Math.max(-24, Math.min(24, p.vx * 8));
  const hoverOffset = Math.sin((b.phaseTimer ?? 0) / 28) * 6;
  const targetX = Math.max(left + 32, Math.min(right - 32, p.x + p.width / 2 + lead + hoverOffset));
  const dx = targetX - b.x;
  const desiredVx = Math.max(-2.2, Math.min(2.2, dx * 0.045));
  b.vx = Math.max(-2.2, Math.min(2.2, b.vx + Math.max(-0.12, Math.min(0.12, desiredVx - b.vx))));
  if (Math.abs(dx) > 4 && Math.abs(b.vx) < 0.05) b.vx = Math.sign(dx) * 0.05;
  b.x = Math.max(left + 24, Math.min(right - 24, b.x + b.vx));
  if (holdY === undefined) {
    const scale = b.pinkTransformScale ?? (b.stage >= 3 ? 1.55 : 1);
    const targetY = Math.max(state.cameraY + 90 + 72 * scale, p.y - 18);
    b.y += Math.max(-6, Math.min(6, targetY - b.y));
  } else {
    b.y = holdY;
  }
  b.vy = 0;
  b.phaseTimer = (b.phaseTimer ?? 0) + 1;
  if (Math.abs(b.vx) > 0.08) b.pinkFacing = b.vx > 0 ? 1 : -1;
}

function updatePinkBird(state: GameState, b: NonNullable<GameState['boss']>) {
  const p = state.player, ground = bossGroundY(state), left = b.arenaLeftPx + 70, right = b.arenaRightPx - 70;
  if (b.introTimer > 0) { b.introTimer--; return; }
  if (b.hitInvincible > 0) b.hitInvincible--;
  if ((b.pinkStompGraceFrames ?? 0) > 0) b.pinkStompGraceFrames!--;
  if ((b.vulnerableFrames ?? 0) > 0) b.vulnerableFrames!--;
  if ((b.pinkBlastFrames ?? 0) > 0) b.pinkBlastFrames!--;
  if ((b.pinkSkyEggCooldown ?? 0) > 0) b.pinkSkyEggCooldown!--;
  if (b.phase === 'defeated') {
    b.defeatTimer--; b.y -= 0.5;
    if (b.defeatTimer <= 0) { b.active = false; addFloatingText(state, 'PÁSSARO DERROTADO!', p.x, p.y - 40); }
    return;
  }

  const mode = b.pinkMode ?? 'flying';
  b.pinkMode = mode;
  b.pinkModeTimer = (b.pinkModeTimer ?? 0) + 1;
  const floorAt = (x: number, fromY: number) => {
    // Start at the object's actual height, or the arena floor if it has already
    // passed it. Searching several tiles above caused false floating platforms.
    const baseFloor = tileFloorAt(state, x, Math.min(fromY, ground)) ?? ground;
    return pinkFloorYAt(state, x, baseFloor);
  };
  const groundedY = floorAt(b.x, b.y);
  const setStunned = () => {
    b.pinkMode = 'stunned'; b.pinkModeTimer = 0; b.vulnerableFrames = 120;
    b.y = floorAt(b.x, b.y); b.vy = 0;
    state.cameraShakeFrames = Math.max(state.cameraShakeFrames ?? 0, 14);
    addParticles(state, b.x, b.y - 2, '#f472b6', 14);
    addFloatingText(state, 'ATORDOADO! PULE NA CABEÇA!', b.x, b.y - 44);
  };
  const finalQuakeActive = b.stage >= 3 && b.pinkSlamSequence === 3 && !b.pinkFinalDiveDone &&
    ['central_tremor', 'sky_rise', 'sky_egg_aim', 'sky_egg_fall', 'final_bird_windup', 'final_bird_dive'].includes(mode);
  if (finalQuakeActive) {
    state.cameraShakeFrames = Math.max(state.cameraShakeFrames ?? 0, 4);
    b.pinkTremorJumpTimer = Math.max(0, (b.pinkTremorJumpTimer ?? 0) - 1);
    if (!p.isDead && p.isGrounded && (b.pinkTremorJumpTimer ?? 0) === 0) {
      p.vy = JUMP_IMPULSE * 0.28; p.isGrounded = false; p.isJumping = false; p.jumpHoldFrames = 0;
      b.pinkTremorJumpTimer = 18;
    }
  }
  const damageInArea = (x: number, y: number, radius: number) => {
    if (p.invincibleFrames > 0 || p.isDead) return;
    const closestX = Math.max(p.x, Math.min(x, p.x + p.width));
    const closestY = Math.max(p.y, Math.min(y, p.y + p.height));
    if (Math.hypot(closestX - x, closestY - y) <= radius) hurtPlayer(state, x);
  };
  const beginFeatherRain = () => {
    b.pinkMode = 'feather_rise';
    b.pinkModeTimer = 0;
    b.pinkFeatherRainFrames = 0;
    b.pinkFeatherSpawnTimer = 0;
    b.pinkFeatherTimer = -1;
    b.pinkFeatherReturnOffset = b.y - state.cameraY;
    addFloatingText(state, 'O PÁSSARO VAI SUBIR! PREPARE-SE!', b.x, b.y - 48);
  };

  if (mode === 'flying') {
    if (!Number.isFinite(b.vx) || Math.abs(b.vx) < 0.1) b.vx = (b.pinkFacing ?? 1) * 2.4;
    b.phaseTimer++;
    b.x += b.vx;
    if (b.x <= left || b.x >= right) { b.vx *= -1; b.x = Math.max(left, Math.min(right, b.x)); }
    if (b.vx !== 0) b.pinkFacing = b.vx > 0 ? 1 : -1;
    const pinkSpriteHeight = 72 * (b.stage >= 3 ? 1.55 : 1);
    b.y = Math.max(state.cameraY + 90 + pinkSpriteHeight, ground - (b.stage >= 2 ? 220 : 245) + Math.sin(b.phaseTimer / 22) * 20);
    if ((b.pinkEggsLaid ?? 0) < 3) b.attackTimer--;
    if ((b.pinkEggsLaid ?? 0) < 3 && b.attackTimer <= 0) {
      const laid = (b.pinkEggsLaid ?? 0) + 1;
      b.pinkEggsLaid = laid;
      b.pinkEggReleaseY = b.y;
      (b.eggs ?? (b.eggs = [])).push({ x: b.x, y: b.y + (b.stage >= 3 ? 34 : 24), vx: (Math.random() - 0.5) * 0.35, vy: 1.8, kind: 'egg', life: 300, spin: 0 });
      b.attackCount = (b.attackCount ?? 0) + 1;
      b.attackTimer = 180;
      if (laid >= 3) {
        addFloatingText(state, 'DERROTE 3 FILHOTES PARA FAZÊ-LO MERGULHAR!', b.x, b.y - 42);
      }
    }
  } else if (mode === 'pre_dive') {
    trackPinkBirdAbovePlayer(state, b, left, right);
    b.diveTargetX = b.x;
    if (b.pinkModeTimer >= 180) {
      b.pinkModeTimer = 0;
      b.pinkMode = 'dive_lock';
      b.diveTargetX = b.x;
    }
  } else if (mode === 'dive_lock') {
    b.vx = 0; b.vy = 0;
    if (b.pinkModeTimer >= 1) {
      b.pinkModeTimer = 0;
      b.pinkMode = 'dive';
      const diveTargetX = Math.max(left + 32, Math.min(right - 32, b.diveTargetX || b.x));
      b.diveTargetX = diveTargetX;
      if (Math.abs(diveTargetX - b.x) > 1) b.pinkFacing = diveTargetX > b.x ? 1 : -1;
      addFloatingText(state, 'MERGULHO!', b.x, b.y - 42);
    }
  } else if (mode === 'dive') {
    const targetX = Math.max(left + 32, Math.min(right - 32, b.diveTargetX || p.x + p.width / 2));
    b.x += Math.max(-16, Math.min(16, (targetX - b.x) * 0.18));
    b.y += 24;
    b.vy = 24;
    const landingY = floorAt(b.x, b.y);
    if (b.y >= landingY) {
      b.x = targetX;
      b.y = floorAt(targetX, b.y);
      setStunned();
    }
  } else if (mode === 'feather_rise') {
    const offscreenY = state.cameraY - 24;
    b.vx = 0;
    b.y = Math.max(offscreenY, b.y - 12);
    if (b.y <= offscreenY) {
      b.pinkMode = 'feather_rain';
      b.pinkModeTimer = 0;
      b.pinkFeatherRainFrames = 300;
      b.pinkFeatherSpawnTimer = 0;
      addFloatingText(state, 'CHUVA DE PENAS! PULE!', b.x, state.cameraY + 44);
    }
  } else if (mode === 'feather_rain') {
    b.vx = 0;
    b.vy = 0;
    b.y = state.cameraY - 24;
    b.pinkFeatherRainFrames = Math.max(0, (b.pinkFeatherRainFrames ?? 0) - 1);
    if (b.pinkFeatherRainFrames > 0) {
      b.pinkFeatherSpawnTimer = (b.pinkFeatherSpawnTimer ?? 0) - 1;
      if (b.pinkFeatherSpawnTimer <= 0) {
        spawnPinkFeatherRain(state, b, 2);
        b.pinkFeatherSpawnTimer = 18;
      }
    }
  } else if (mode === 'feather_descend') {
    b.vx = 0;
    b.vy = 0;
    const targetY = state.cameraY + (b.pinkFeatherReturnOffset ?? 180);
    const deltaY = targetY - b.y;
    if (Math.abs(deltaY) <= 6) {
      b.y = targetY;
      b.pinkModeTimer = 0;
      b.copies = [];
      if (b.stage >= 3 && b.pinkSlamSequence === 0) {
        // The first floor-tilting slam is delayed until the feather rain ends.
        b.pinkSlamSequence = 1;
        b.pinkSlamDirection = 1;
        b.pinkMode = 'weight_windup';
        addFloatingText(state, 'O CHÃO VAI INCLINAR!', b.x, b.y - 44);
      } else {
        b.pinkMode = 'pre_dive';
        b.diveTargetX = b.x;
        addFloatingText(state, 'TRÊS FILHOTES DERROTADOS! PREPARE-SE!', b.x, b.y - 44);
      }
    } else {
      b.y += Math.sign(deltaY) * 6;
    }
  } else if (mode === 'stunned') {
    b.y = groundedY; b.vy = 0;
    if (b.pinkModeTimer >= 120) {
      b.vulnerableFrames = 0;
      b.pinkMode = 'flying';
      b.pinkEggsLaid = 0; b.pinkChicksDefeated = 0; b.attackTimer = 180;
      b.pinkModeTimer = 0;
    }
  } else if (mode === 'transform_rise') {
    const growY = state.cameraY + 90 + 72 * 1.55;
    b.vx = 0; b.vy = 0;
    b.pinkTransformScale = 1;
    b.y = Math.max(growY, b.y - 12);
    if (b.y <= growY) {
      b.y = growY;
      b.pinkMode = 'transform_grow';
      b.pinkModeTimer = 0;
    }
  } else if (mode === 'transform_grow') {
    const growY = state.cameraY + 90 + 72 * 1.55;
    b.vx = 0; b.vy = 0; b.y = growY;
    b.pinkTransformScale = 1 + 0.55 * Math.min(1, b.pinkModeTimer / 180);
    if (b.pinkModeTimer % 12 === 0) addParticles(state, b.x, b.y - 36 * b.pinkTransformScale, '#f9a8d4', 5);
    if (b.pinkModeTimer >= 180) {
      b.pinkTransformScale = 1.55;
      b.pinkMode = 'weight_windup';
      b.pinkModeTimer = 0;
      addFloatingText(state, 'A ARARA CRESCEU!', b.x, b.y - 80);
    }
  } else if (mode === 'weight_windup') {
    const dir = b.pinkSlamDirection ?? 1;
    b.pinkFacing = dir;
    const targetX = dir > 0 ? right - 38 : left + 38;
    b.x += Math.max(-12, Math.min(12, targetX - b.x));
    b.y = Math.max(state.cameraY + 80, ground - 180 + Math.sin(b.pinkModeTimer / 3) * 5);
    if (b.pinkModeTimer >= 48) {
      b.x = targetX; b.y = ground - 180; b.vy = 27;
      b.pinkMode = 'weight_dive'; b.pinkModeTimer = 0;
    }
  } else if (mode === 'weight_dive') {
    b.y += 28; b.vy = 28;
    const landingY = floorAt(b.x, b.y);
    if (b.y >= landingY) {
      b.y = landingY; b.vy = 0;
      b.pinkGroundTiltDirection = b.pinkSlamDirection ?? 1;
      b.pinkMode = 'weight_recover'; b.pinkModeTimer = 0;
      state.cameraShakeFrames = Math.max(state.cameraShakeFrames ?? 0, 24);
      addParticles(state, b.x, b.y - 2, '#f472b6', 24);
      addFloatingText(state, 'O CHÃO INCLINOU!', b.x, b.y - 44);
    }
  } else if (mode === 'weight_recover') {
    b.y = groundedY; b.vy = 0;
    if (b.pinkModeTimer >= 23) {
      b.pinkModeTimer = 0;
      if (b.pinkSlamSequence === 1 && !b.pinkSlamCyclePending) {
        // First corner hit is invulnerable: it only tilts the floor. Resume
        // the full normal attack loop before inviting the next head stomp.
        b.pinkSlamCyclePending = true;
        b.pinkMode = 'flying';
        b.vulnerableFrames = 0;
        b.pinkEggsLaid = 0; b.pinkChicksDefeated = 0; b.attackTimer = 180;
        addFloatingText(state, 'A AVE VOLTA A ATACAR!', b.x, b.y - 44);
      } else {
        b.pinkMode = 'stunned';
        b.vulnerableFrames = 120;
        addFloatingText(state, 'AGORA! PULE NA CABEÇA!', b.x, b.y - 44);
      }
    }
  } else if (mode === 'central_windup') {
    const centerX = (left + right) / 2;
    if (Math.abs(centerX - b.x) > 1) b.pinkFacing = centerX > b.x ? 1 : -1;
    b.x += Math.max(-14, Math.min(14, centerX - b.x));
    b.y = Math.max(state.cameraY + 70, ground - 190);
    if (b.pinkModeTimer >= 38) { b.x = centerX; b.pinkMode = 'central_dive'; b.pinkModeTimer = 0; }
  } else if (mode === 'central_dive') {
    b.y += 32; b.vy = 32;
    const landingY = floorAt(b.x, b.y);
    if (b.y >= landingY) {
      b.y = landingY; b.vy = 0; b.pinkMode = 'central_tremor'; b.pinkModeTimer = 0; b.pinkTremorJumpTimer = 0;
      b.pinkGroundTiltDirection = undefined;
      b.vulnerableFrames = 0;
      b.pinkFinalDiveDone = false;
      b.pinkSkyEggsDropped = 0;
      b.pinkSkyEggs = [];
      b.pinkSkyEggCooldown = 0;
      state.cameraShakeFrames = Math.max(state.cameraShakeFrames ?? 0, 36);
      addParticles(state, b.x, b.y - 2, '#f9a8d4', 32);
      addFloatingText(state, 'O CHÃO TREME! DESVIE!', b.x, b.y - 45);
    }
  } else if (mode === 'central_tremor') {
    b.x = (left + right) / 2; b.y = groundedY; b.vy = 0;
    if (!b.pinkFinalDiveDone && b.pinkModeTimer >= 90) {
      b.pinkMode = 'sky_rise'; b.pinkModeTimer = 0;
      b.eggs = []; b.copies = []; b.feathers = []; b.pinkSkyEggs = [];
      b.pinkSkyEggsDropped = 0;
      addFloatingText(state, 'OVOS EXPLOSIVOS! DESVIE!', b.x, b.y - 45);
    }
  } else if (mode === 'sky_rise') {
    b.vx = 0; b.vy = 0;
    b.y = Math.max(state.cameraY - 120, b.y - 30);
    if (b.y <= state.cameraY - 120) {
      b.pinkMode = 'sky_egg_aim'; b.pinkModeTimer = 0;
      addFloatingText(state, 'NOVE OVOS! O DÉCIMO É A AVE!', b.x, state.cameraY + 48);
    }
  } else if (mode === 'sky_egg_aim') {
    b.vx = 0; b.vy = 0; b.y = state.cameraY - 120;
    const dropped = b.pinkSkyEggsDropped ?? 0;
    if (b.pinkModeTimer >= 30) {
      if ((b.pinkSkyEggsDropped ?? 0) < 9) {
        if ((b.pinkSkyEggCooldown ?? 0) <= 0) {
          const targetX = Math.max(left + 24, Math.min(right - 24, p.x + p.width / 2));
          b.pinkSkyEggs = [{ x: targetX, y: state.cameraY - 80, vx: 0, vy: 15, kind: 'egg', life: 180, spin: 0, targetX, giant: true }];
          b.pinkSkyEggsDropped = (b.pinkSkyEggsDropped ?? 0) + 1;
          b.pinkSkyEggCooldown = 120;
          b.pinkMode = 'sky_egg_fall'; b.pinkModeTimer = 0;
          addFloatingText(state, `OVO ${b.pinkSkyEggsDropped}/9!`, targetX, state.cameraY + 16);
        }
      } else {
        b.pinkMode = 'final_bird_windup'; b.pinkModeTimer = 0;
        b.diveTargetX = b.x;
        b.pinkEggReleaseY = b.y;
        addFloatingText(state, 'A ARARA ESTÁ TE SEGUINDO! FUJA!', b.x, state.cameraY + 150);
      }
    }
  } else if (mode === 'sky_egg_fall') {
    b.vx = 0; b.vy = 0; b.y = state.cameraY - 120;
  } else if (mode === 'final_bird_windup') {
    trackPinkBirdAbovePlayer(state, b, left, right, b.pinkEggReleaseY ?? b.y);
    b.diveTargetX = b.x;
    if (b.pinkModeTimer >= 180) {
      b.pinkMode = 'final_bird_dive'; b.pinkModeTimer = 0;
      b.diveTargetX = b.x;
    }
  } else if (mode === 'final_bird_dive') {
    b.y += 34; b.vy = 34;
    const landingY = floorAt(b.x, b.y);
    if (b.y >= landingY) {
      b.y = landingY; b.vy = 0; b.pinkMode = 'central_tremor'; b.pinkModeTimer = 0;
      b.pinkTremorJumpTimer = 0; b.pinkFinalDiveDone = true; b.vulnerableFrames = 120;
      b.pinkGroundTiltDirection = undefined;
      state.cameraShakeFrames = Math.max(state.cameraShakeFrames ?? 0, 36);
      b.pinkBlastX = b.x; b.pinkBlastY = b.y; b.pinkBlastFrames = 20;
      addParticles(state, b.x, b.y - 4, '#f9a8d4', 36);
      damageInArea(b.x, b.y, 100);
      addFloatingText(state, 'A AVE CAIU! PULE NA CABEÇA!', b.x, b.y - 45);
    }
  }

  b.eggs = (b.eggs ?? []).filter(o => {
    o.life--; o.vy += 0.22; o.x += o.vx; o.y += o.vy;
    const radius = 11;
    if (p.invincibleFrames <= 0 && !p.isDead && p.x < o.x + radius && p.x + p.width > o.x - radius && p.y < o.y + radius && p.y + p.height > o.y - radius) {
      hurtPlayer(state, o.x);
    }
    const eggFloor = floorAt(o.x, Math.min(o.y, ground));
    if (o.y >= eggFloor - 12) {
      const chickWidth = 34;
      const chickHeight = 32;
      (b.copies ?? (b.copies = [])).push({ x: o.x, y: eggFloor, vx: o.x < p.x ? 1.1 : -1.1, vy: -0.4, width: chickWidth, height: chickHeight, life: 300, flyPhase: 0 });
      addParticles(state, o.x, eggFloor - 4, '#fbcfe8', 7);
      return false;
    }
    return o.life > 0 && o.y < ground + 60;
  });
  b.pinkSkyEggs = (b.pinkSkyEggs ?? []).filter(o => {
    o.life--; o.vy = Math.min(20, o.vy + 0.18); o.y += o.vy; o.spin += 0.08;
    const impactY = floorAt(o.x, Math.min(o.y, ground));
    const eggHalfWidth = 36, eggHalfHeight = 44;
    if (p.invincibleFrames <= 0 && !p.isDead &&
        p.x < o.x + eggHalfWidth && p.x + p.width > o.x - eggHalfWidth &&
        p.y < o.y + eggHalfHeight && p.y + p.height > o.y - eggHalfHeight) {
      hurtPlayer(state, o.x);
    }
    if (o.y + 44 >= impactY) {
      b.pinkMode = 'sky_egg_aim'; b.pinkModeTimer = 0;
      return false;
    }
    return o.life > 0 && o.y < ground + 80;
  });
  b.copies = (b.copies ?? []).filter(c => {
    const dx = p.x + p.width / 2 - c.x;
    const dy = p.y + p.height / 2 - (c.y - c.height / 2);
    const distance = Math.hypot(dx, dy) || 1;
    c.flyPhase = (c.flyPhase ?? 0) + 0.08;
    c.vx += (dx / distance) * 0.08;
    c.vy += (dy / distance) * 0.08;
    c.vx = Math.max(-1.6, Math.min(1.6, c.vx));
    c.vy = Math.max(-1.6, Math.min(1.6, c.vy));
    c.x += c.vx;
    c.y += c.vy + Math.sin(c.flyPhase) * 0.5;
    // Os filhotes permanecem na arena até serem derrotados; não expiram por tempo.
    if (c.x < left + c.width / 2) { c.x = left + c.width / 2; c.vx = Math.abs(c.vx); }
    if (c.x > right - c.width / 2) { c.x = right - c.width / 2; c.vx = -Math.abs(c.vx); }
    const ceiling = state.cameraY + 48 + c.height;
    if (c.y < ceiling) { c.y = ceiling; c.vy = Math.abs(c.vy); }
    if (c.y > ground) { c.y = ground; c.vy = -Math.abs(c.vy); }
    const touchingChick = !p.isDead && p.x < c.x + c.width / 2 && p.x + p.width > c.x - c.width / 2 && p.y < c.y && p.y + p.height > c.y - c.height;
    if (touchingChick) {
      const chickOnGround = c.y >= ground - 1;
      const stomped = p.invincibleFrames <= 0 && p.vy > 0 && p.y + p.height - (c.y - c.height) < 18;
      if (chickOnGround || stomped) {
        p.vy = JUMP_IMPULSE * 0.6; p.isGrounded = false; state.score += 100; playStompSfx();
        b.pinkChicksDefeated = (b.pinkChicksDefeated ?? 0) + 1;
        addFloatingText(state, `FILHOTES ${b.pinkChicksDefeated}/3`, c.x, c.y - 20);
        return false;
      }
      if (p.invincibleFrames <= 0) hurtPlayer(state, c.x);
    }
    return true;
  });
  // Clear the fourth chick when three defeats trigger the dive, so it cannot accumulate into the next cycle.
  if (b.pinkMode === 'pre_dive') b.copies = [];
  b.feathers = (b.feathers ?? []).filter(o => {
    o.life--;
    if (o.life <= 0) return false;
    // Fixed-velocity trajectories keep each feather moving in one direction without gravity.
    o.x += o.vx; o.y += o.vy;
    const radius = 10;
    if (p.invincibleFrames <= 0 && !p.isDead && p.x < o.x + radius && p.x + p.width > o.x - radius && p.y < o.y + radius && p.y + p.height > o.y - radius) {
      hurtPlayer(state, o.x); return false;
    }
    const featherFloor = floorAt(o.x, o.y);
    if (o.y + 10 >= featherFloor) {
      addParticles(state, o.x, featherFloor - 4, '#f9a8d4', 4);
      return false;
    }
    return o.life > 0 && o.y < ground + 50 && o.x > left - 80 && o.x < right + 80;
  });

  if (b.pinkMode === 'flying' && (b.pinkEggsLaid ?? 0) >= 3 && (b.pinkChicksDefeated ?? 0) >= 3 && b.feathers.length === 0) {
    if (b.stage >= 2) {
      beginFeatherRain();
    } else {
      b.pinkMode = 'pre_dive';
      b.pinkModeTimer = 0;
      b.diveTargetX = b.x;
      b.copies = [];
      addFloatingText(state, 'TRÊS FILHOTES DERROTADOS! PREPARE-SE!', b.x, b.y - 44);
    }
  }
  if (b.pinkMode === 'feather_rain' && (b.pinkFeatherRainFrames ?? 0) <= 0 && b.feathers.length === 0) {
    b.pinkMode = 'feather_descend';
    b.pinkModeTimer = 0;
  }

  const pinkScale = b.pinkTransformScale ?? (b.stage >= 3 ? 1.55 : 1);
  const canStomp = b.pinkMode === 'stunned' || (b.pinkMode === 'central_tremor' && !!b.pinkFinalDiveDone);
  bossBodyHit(state, b, 118 * pinkScale, 72 * pinkScale, canStomp, b.stage >= 3 ? 18 : 0);
}

function updateGrayParrotBoss(state: GameState, b: NonNullable<GameState['boss']>) {
  const p = state.player;
  const ground = bossGroundY(state);
  if ((b.introTimer ?? 0) > 0) { b.introTimer--; return; }
  if (b.hitInvincible > 0) b.hitInvincible--;
  b.phaseTimer++;
  if (b.grayMode === 'map_rotating') {
    const remaining = Math.max(0, (b.grayRotationFrames ?? 0) - 1);
    b.grayRotationFrames = remaining;
    const progress = 1 - remaining / GRAY_PARROT_ROTATION_FRAMES;
    b.grayMapRotation = remaining === 0 ? Math.PI : progress * (9 * Math.PI);
    if (remaining === 0) { b.grayMode = 'tornado_exit'; b.grayTornadoFrames = 45; b.x = b.arenaRightPx + 100; }
    return;
  }
  if (b.grayMode === 'tornado_exit' || b.grayMode === 'tornado_hit') {
    b.grayTornadoFrames = Math.max(0, (b.grayTornadoFrames ?? 0) - 1);
    if (b.grayMode === 'tornado_exit') b.x += 7;
    if (b.grayTornadoFrames === 0) {
      b.grayMode = 'normal'; b.phase = 'recover'; b.phaseTimer = 0;
      b.x = state.cameraX + CANVAS_WIDTH / 2; b.y = ground - 150;
    }
    return;
  }
  const left = b.arenaLeftPx + 70, right = b.arenaRightPx - 70;
  b.x += b.vx;
  if (b.x < left || b.x > right) { b.vx *= -1; b.x = Math.max(left, Math.min(right, b.x)); }
  b.y = ground - 150 + Math.sin(b.phaseTimer / 24) * 12;
  bossBodyHit(state, b, 96, 112, true);
  if (p.invincibleFrames <= 0 && !p.isDead && p.x < b.x + 48 && p.x + p.width > b.x - 48 && p.y < b.y && p.y + p.height > b.y - 112 && p.vy <= 0) hurtPlayer(state, b.x);
}

function updateBoss(state: GameState) {
  const b = state.boss;
  if (!b || !b.active) return;
  if (b.kind === 'cat_king') { updateCatKingBoss(state, b); return; }
  if (b.kind === 'orange_runner') { updateOrangeRunner(state, b); return; }
  if (b.kind === 'pink_bird') { updatePinkBird(state, b); return; }
  if (b.kind === 'gray_parrot') { updateGrayParrotBoss(state, b); return; }
  const p = state.player;
  const groundY = bossGroundY(state);
  const left = b.arenaLeftPx + 60;
  const right = b.arenaRightPx - 60;
  // Highest the saucer can fly while still fully on screen, and its lowest pass.
  const ceilingY = Math.max(state.cameraY + 64, groundY - 320);
  const floorY = groundY - 120;

  if (b.introTimer > 0) { b.introTimer--; return; }
  if (b.hitInvincible > 0) b.hitInvincible--;
  if (b.dogTimer > 0) b.dogTimer--;
  b.phaseTimer++;

  // Defeat animation: spiral away, then unlock the screen.
  if (b.phase === 'defeated') {
    b.defeatTimer--;
    b.x += Math.sin(b.defeatTimer / 6) * 6;
    b.y += 1.4;
    if (b.defeatTimer % 8 === 0) addParticles(state, b.x, b.y, '#f87171', 8);
    if (b.defeatTimer <= 0) {
      b.active = false;
      addFloatingText(state, '🐶 O cachorrinho foi salvo!', p.x, p.y - 40);
    }
    return;
  }

  // Movement per stage
  if (b.stage === 1) {
    b.x += b.vx;
    if (b.x < left || b.x > right) { b.vx *= -1; b.x = Math.max(left, Math.min(right, b.x)); }
    b.y = ceilingY + 26 + Math.sin(b.phaseTimer / 40) * 12;
    b.vy = 0;
  } else if (b.stage === 2) {
    const targetX = p.x + p.width / 2;
    b.vx += Math.sign(targetX - b.x) * 0.06;
    b.vx = Math.max(-2, Math.min(2, b.vx));
    b.x = Math.max(left, Math.min(right, b.x + b.vx));
    b.y = ceilingY + 40 + Math.sin(b.phaseTimer / 30) * 16;
    b.vy = 0;
  } else {
    // Stage 3: zig-zag flight — constant diagonal speed, bouncing off the
    // arena walls, the top of the screen and the ground (no gravity).
    if (Math.abs(b.vy) < 1.2) b.vy = 2.2;
    if (Math.abs(b.vx) < 2) b.vx = b.vx >= 0 ? 2.6 : -2.6;
    b.x += b.vx;
    b.y += b.vy;
    if (b.x < left || b.x > right) { b.vx *= -1; b.x = Math.max(left, Math.min(right, b.x)); }
    if (b.y > floorY) { b.y = floorY; b.vy = -Math.abs(b.vy); }
    if (b.y < ceilingY) { b.y = ceilingY; b.vy = Math.abs(b.vy); }
  }

  // Attacks
  b.attackTimer--;
  // Max 2 kittens at once; each stage adds one more attack to the pattern.
  const liveCats = b.cats.length;
  if (b.attackTimer <= 0 && b.phase !== 'recover' && b.orbs.length < 2 + b.stage) {
    const pattern: string[] = ['cat', 'fire'];
    if (b.stage >= 2) pattern.push('ball');
    if (b.stage >= 3) pattern.push('rain');
    let atk = pattern[b.catsKilled++ % pattern.length];
    if (atk === 'cat' && liveCats >= 2) atk = 'fire';
    if (atk === 'cat') spawnBossCat(state, b);
    else if (atk === 'fire') b.orbs.push({ x: p.x + p.width / 2 + (Math.random() - 0.5) * 160, y: state.cameraY - 20, vx: 0, vy: 2.5, kind: 'fire', life: 400, spin: 0 });
    else if (atk === 'ball') b.orbs.push({ x: b.x, y: b.y + 30, vx: 0, vy: 2, kind: 'ball', life: 400, spin: 0 });
    else for (let i = -1; i <= 1; i++) b.orbs.push({ x: p.x + p.width / 2 + i * 90, y: state.cameraY - 20 - Math.abs(i) * 40, vx: 0, vy: 2.5, kind: 'fire', life: 400, spin: 0 });
    // Guarantee a kitten soon if none are around, so the boss stays hittable.
    if (liveCats === 0 && atk !== 'cat') spawnBossCat(state, b);
    b.attackTimer = b.stage === 1 ? 100 : b.stage === 2 ? 85 : 70;
  }
  if (b.phase === 'recover' && b.phaseTimer > 120) { b.phase = 'spawning_cats'; b.attackTimer = 40; }

  // Kittens
  b.cats = b.cats.filter(c => {
    c.life--;
    if (c.life <= 0) return false;
    if (c.mode === 'rising') {
      c.y += c.vy;
      c.vy -= 0.15;
      // hit the saucer?
      if (c.x + c.width > b.x - 58 && c.x < b.x + 58 && c.y < b.y + 30 && c.y > b.y - 40) {
        bossHit(state, b);
        addParticles(state, c.x, c.y, '#a855f7', 12);
        return false;
      }
      return c.y > groundY - 420;
    }
    c.vy = Math.min(c.vy + 0.45, 12);
    c.y += c.vy;
    c.x += c.vx;
    const cFloor = tileFloorAt(state, c.x + c.width / 2, c.y + c.height - c.vy - 2) ?? groundY;
    if (c.y + c.height >= cFloor) {
      c.y = cFloor - c.height;
      c.vy = 0;
      if (c.mode === 'falling') { c.mode = 'walking'; c.vx = c.vx >= 0 ? 1.6 : -1.6; }
    }
    if (c.mode === 'walking') {
      const midR = Math.floor((c.y + c.height / 2) / TILE_SIZE);
      const ahead = c.vx > 0 ? c.x + c.width : c.x;
      if (isSolid(getTile(state, Math.floor(ahead / TILE_SIZE), midR))) c.vx *= -1;
    }
    if (c.y > state.levelHeight * TILE_SIZE + 100) return false;
    if (c.x < left - 40 || c.x > right + 40) c.vx *= -1;

    // player interaction
    if (p.invincibleFrames <= 0 && !p.isDead &&
        p.x < c.x + c.width && p.x + p.width > c.x &&
        p.y < c.y + c.height && p.y + p.height > c.y) {
      if (p.vy > 0 && p.y + p.height - c.y < TILE_SIZE / 2) {
        // stomped: the kitten rockets upward
        c.mode = 'rising';
        c.vy = -11;
        c.vx = 0;
        p.vy = JUMP_IMPULSE * 0.6;
        state.score += 100;
        playStompSfx();
      } else if (!(state.coffeeActive && p.power === 'acting')) {
        hurtPlayer(state, c.x + c.width / 2);
      }
    }
    return true;
  });

  // Projectiles
  b.orbs = b.orbs.filter(o => {
    o.life--; o.spin += 0.2;
    if (o.life <= 0) return false;
    o.y += o.vy;
    o.x += o.vx;
    if (o.kind === 'ball') o.vy = Math.min(o.vy + 0.25, 11);
    const r = o.kind === 'ball' ? 18 : 12;
    if (o.y - r > groundY || isSolid(getTile(state, Math.floor(o.x / TILE_SIZE), Math.floor((o.y + r) / TILE_SIZE)))) {
      addParticles(state, o.x, groundY, o.kind === 'ball' ? '#94a3b8' : '#4ade80', 8);
      return false;
    }
    if (p.invincibleFrames <= 0 && !p.isDead && !(state.coffeeActive && p.power === 'acting') &&
        p.x < o.x + r && p.x + p.width > o.x - r &&
        p.y < o.y + r && p.y + p.height > o.y - r) {
      hurtPlayer(state, o.x);
      return false;
    }
    return true;
  });
}


function updatePowerUps(state: GameState) {
  const p = state.player;

  state.powerUps = state.powerUps.filter(pu => {
    if (!pu.active) return false;

    if (pu.emerging) {
      pu.y -= 1;
      if (pu.emergeY - pu.y >= TILE_SIZE) {
        pu.emerging = false;
      }
      return true;
    }

    // Gravity & movement (mushroom moves, fireflower stays)
    if (pu.type === 'mushroom' || pu.type === 'coffee') {
      pu.vy += GRAVITY;
      pu.x += pu.vx;
      pu.y += pu.vy;

      // Ground collision
      const bottom = Math.floor((pu.y + TILE_SIZE) / TILE_SIZE);
      const col = Math.floor((pu.x + TILE_SIZE / 2) / TILE_SIZE);
      if (isSolid(getTile(state, col, bottom))) {
        pu.y = bottom * TILE_SIZE - TILE_SIZE;
        pu.vy = 0;
      }

      // Wall collision
      const left = Math.floor(pu.x / TILE_SIZE);
      const right = Math.floor((pu.x + TILE_SIZE - 1) / TILE_SIZE);
      const row = Math.floor((pu.y + TILE_SIZE / 2) / TILE_SIZE);
      if (pu.vx > 0 && isSolid(getTile(state, right, row))) pu.vx = -pu.vx;
      if (pu.vx < 0 && isSolid(getTile(state, left, row))) pu.vx = -pu.vx;
    }

    // Player collision
    if (
      p.x < pu.x + TILE_SIZE &&
      p.x + p.width > pu.x &&
      p.y < pu.y + TILE_SIZE &&
      p.y + p.height > pu.y
    ) {
      if (pu.type === 'mushroom') {
        if (p.power === 'small') {
          p.power = 'big';
          p.y -= TILE_SIZE;
        }
        state.score += 1000;
        addFloatingText(state, '1000', pu.x, pu.y);
      } else if (pu.type === 'coffee') {
        p.power = 'coffee';
        state.score += 1500;
        addFloatingText(state, 'CAFÉ!', pu.x, pu.y);
      } else {
        p.power = 'fire';
        state.score += 1000;
        addFloatingText(state, '1000', pu.x, pu.y);
      }
      addParticles(state, pu.x + TILE_SIZE / 2, pu.y + TILE_SIZE / 2, '#FFD700', 8);
      return false;
    }

    // Off screen
    if (pu.y > state.levelHeight * TILE_SIZE + 100) return false;

    return true;
  });
}

function updateFireballs(state: GameState) {
  state.fireballs = state.fireballs.filter(fb => {
    if (!fb.active) return false;
    fb.x += fb.vx;
    fb.vy += GRAVITY;
    fb.y += fb.vy;

    // Ground bounce
    const bottom = Math.floor((fb.y + 8) / TILE_SIZE);
    const col = Math.floor((fb.x + 4) / TILE_SIZE);
    if (isSolid(getTile(state, col, bottom))) {
      fb.y = bottom * TILE_SIZE - 8;
      fb.vy = -4;
      fb.bounces++;
    }

    // Wall collision
    const row = Math.floor(fb.y / TILE_SIZE);
    if (isSolid(getTile(state, Math.floor(fb.x / TILE_SIZE), row))) {
      addParticles(state, fb.x, fb.y, '#FF4500', 4);
      return false;
    }

    // Enemy collision
    for (const enemy of state.enemies) {
      if (enemy.isDead) continue;
      if (
        fb.x > enemy.x && fb.x < enemy.x + enemy.width &&
        fb.y > enemy.y && fb.y < enemy.y + enemy.height
      ) {
        defeatEnemy(enemy, 20);
        state.score += 200;
        addParticles(state, fb.x, fb.y, '#FF4500', 6);
        return false;
      }
    }

    if (fb.bounces > 3) return false;
    if (fb.x < state.cameraX - 100 || fb.x > state.cameraX + CANVAS_WIDTH + 100) return false;

    return true;
  });
}

export function updatePaperParrot(state: GameState) {
  const parrot = state.paperParrot;
  if (!parrot || !parrot.active) return;
  const p = state.player;
  parrot.hoverPhase += 0.08;

  const moveHome = () => {
    const homeX = p.x + p.width / 2 - p.facing * 40;
    const homeY = p.y - 10 + Math.sin(parrot.hoverPhase) * 4;
    const dx = homeX - parrot.x;
    const dy = homeY - parrot.y;
    const dist = Math.hypot(dx, dy);
    const speed = Math.min(6.0, dist * 0.22);
    parrot.vx = dist > 0 ? dx / dist * speed : 0;
    parrot.vy = dist > 0 ? dy / dist * speed : 0;
    parrot.facing = p.facing;
    parrot.x += parrot.vx;
    parrot.y += parrot.vy;
    return dist;
  };

  // After every attack, return home first and only then rest for two seconds.
  if (parrot.returning) {
    parrot.targetEnemyIndex = null;
    if (moveHome() < 12) {
      parrot.returning = false;
      parrot.restFrames = 120;
    }
    return;
  }
  if (parrot.restFrames > 0) {
    parrot.restFrames--;
    parrot.targetEnemyIndex = null;
    moveHome();
    return;
  }

  let targetIdx: number | null = null;
  let targetDist = Infinity;
  for (let i = 0; i < state.enemies.length; i++) {
    const e = state.enemies[i];
    if (e.isDead || isIndestructibleEnemy(e)) continue;
    if (!isEnemyOnScreen(e, state.cameraX, state.cameraY, CANVAS_WIDTH, CANVAS_HEIGHT)) continue;
    const dx = e.x - parrot.x;
    const dy = e.y - parrot.y;
    const d = dx * dx + dy * dy;
    if (d < targetDist) { targetDist = d; targetIdx = i; }
  }
  parrot.targetEnemyIndex = targetIdx;
  if (targetIdx === null) { moveHome(); return; }

  const enemy = state.enemies[targetIdx];
  const dx = enemy.x + enemy.width / 2 - parrot.x;
  const dy = enemy.y + enemy.height / 2 - parrot.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = 6.5;
  parrot.vx = dx / dist * speed;
  parrot.vy = dy / dist * speed;
  parrot.facing = parrot.vx >= 0 ? 1 : -1;
  parrot.x += parrot.vx;
  parrot.y += parrot.vy;

  if (parrot.x > enemy.x && parrot.x < enemy.x + enemy.width &&
      parrot.y > enemy.y && parrot.y < enemy.y + enemy.height) {
    if (defeatEnemy(enemy, 25)) {
      state.score += 150;
      for (let i = 0; i < 14; i++) {
        state.particles.push({
          x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2,
          vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 4 - 1,
          life: 25 + Math.random() * 15, maxLife: 40,
          color: ['#1e3a8a', '#3b82f6', '#bfdbfe'][Math.floor(Math.random() * 3)],
          size: 4 + Math.random() * 6,
        });
      }
    }
    parrot.returning = true;
    parrot.targetEnemyIndex = null;
  }
}


// ============= LARISSA: CERAMIC SHARDS / PET / SEEDS / FLOWERS =============

function dropCeramicShard(state: GameState, x: number, y: number) {
  state.ceramicShards.push({
    x, y,
    vx: (Math.random() - 0.5) * 3,
    vy: -3 - Math.random() * 2,
    grounded: false,
    life: 600, // ~10s before disappearing if not collected
    collected: false,
  });
}

function updateCeramicShards(state: GameState) {
  const p = state.player;
  state.ceramicShards = state.ceramicShards.filter(s => {
    if (s.collected) return false;
    s.life--;
    if (s.life <= 0) return false;
    if (!s.grounded) {
      s.vy += GRAVITY;
      if (s.vy > 8) s.vy = 8;
      s.x += s.vx;
      s.y += s.vy;
      // Ground collision
      const col = Math.floor(s.x / TILE_SIZE);
      const row = Math.floor((s.y + 12) / TILE_SIZE);
      if (isSolid(getTile(state, col, row))) {
        s.y = row * TILE_SIZE - 12;
        s.vy = 0;
        s.vx *= 0.6;
        if (Math.abs(s.vx) < 0.3) { s.vx = 0; s.grounded = true; }
      }
    }
    // Collect on touch
    if (state.selectedCharacter === 'larissa' &&
        Math.abs(p.x + p.width / 2 - s.x) < 24 &&
        Math.abs(p.y + p.height / 2 - s.y) < 28) {
      state.larissaShards = Math.min(99, state.larissaShards + 1);
      addFloatingText(state, '+🏺', s.x, s.y - 8);
      addParticles(state, s.x, s.y, '#c9a87a', 5);
      return false;
    }
    return true;
  });
}

export function updateCeramicPet(state: GameState) {
  const pet = state.ceramicPet;
  if (!pet) return;
  const p = state.player;
  pet.timer--;
  if (pet.timer <= 0) { state.ceramicPet = null; return; }

  pet.walkPhase += 0.15;

  // Follow behind Larissa smoothly on the ground, like Sther's dog
  const homeX = p.x + p.width / 2 - p.facing * 45;
  const dx = homeX - pet.x;
  const targetVx = Math.max(-3.2, Math.min(3.2, dx * 0.11));
  pet.vx = pet.vx * 0.7 + targetVx * 0.3;
  if (Math.abs(pet.vx) > 0.2) {
    pet.facing = (pet.vx >= 0 ? 1 : -1) as 1 | -1;
  }

  // Gravity
  pet.vy += GRAVITY;
  if (pet.vy > 14) pet.vy = 14;

  const petW = 28;
  const petH = 28;

  // Horizontal move + wall collision
  pet.x += pet.vx;
  const dir = pet.vx > 0 ? 1 : -1;
  const probeX = pet.x + (dir > 0 ? petW / 2 : -petW / 2);
  const midRow = Math.floor((pet.y - petH / 2) / TILE_SIZE);
  const topRow = Math.floor((pet.y - petH + 2) / TILE_SIZE);
  const col = Math.floor(probeX / TILE_SIZE);
  let hitWall = false;
  if (Math.abs(pet.vx) > 0.05 && (isSolid(getTile(state, col, midRow)) || isSolid(getTile(state, col, topRow)))) {
    if (dir > 0) pet.x = col * TILE_SIZE - petW / 2 - 0.1;
    else pet.x = (col + 1) * TILE_SIZE + petW / 2 + 0.1;
    pet.vx = 0;
    hitWall = true;
  }

  // Vertical move + ground collision (pet.y is feet)
  pet.y += pet.vy;
  pet.isGrounded = false;
  const footCol = Math.floor(pet.x / TILE_SIZE);
  const footRow = Math.floor(pet.y / TILE_SIZE);
  if (pet.vy >= 0 && isSolid(getTile(state, footCol, footRow))) {
    pet.y = footRow * TILE_SIZE;
    pet.vy = 0;
    pet.isGrounded = true;
  }

  // Jump when Larissa jumps, hits a wall, or lags behind
  const playerJumping = !p.isGrounded && p.vy < -1;
  if (pet.isGrounded && (playerJumping || hitWall || Math.abs(dx) > 90)) {
    pet.vy = -8;
    pet.isGrounded = false;
  }

  // Only snap back if it falls out of the level or gets very far behind
  const distToPlayer = Math.hypot(p.x - pet.x, p.y - pet.y);
  if (pet.y > state.levelHeight * TILE_SIZE + 20 || distToPlayer > 380) {
    pet.x = p.x + p.width / 2 - p.facing * 30;
    pet.y = p.y + p.height;
    pet.vx = 0;
    pet.vy = 0;
  }

  // Shoot a seed every 3s. The 3rd shot (every cycle) is a guaranteed hit.
  pet.shootCooldown--;
  if (pet.shootCooldown <= 0) {
    pet.shootCooldown = 180;
    pet.shotsFired = (pet.shotsFired || 0) + 1;
    const isGuaranteed = true; // Larissa's pet always aims for the nearest enemy

    let targetIdx = -1;
    let bestDist = Infinity;
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.isDead) continue;
      if (e.type !== 'goomba' && e.type !== 'alien_cat') continue;
      const dx = (e.x + e.width / 2) - pet.x;
      const dy = (e.y + e.height / 2) - pet.y;
      const d = Math.hypot(dx, dy);
      if (d < bestDist && d < 480) { bestDist = d; targetIdx = i; }
    }

    let vx: number, vy: number;
    if (isGuaranteed && targetIdx >= 0) {
      const e = state.enemies[targetIdx];
      const dx = (e.x + e.width / 2) - pet.x;
      const dy = (e.y + e.height / 2 - 10) - pet.y;
      const d = Math.hypot(dx, dy) || 1;
      const speed = 9;
      vx = (dx / d) * speed;
      vy = (dy / d) * speed;
    } else {
      const angle = -Math.PI / 2 + (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 0.4);
      const speed = 6 + Math.random() * 1.5;
      vx = Math.cos(angle) * speed;
      vy = Math.sin(angle) * speed;
    }

    state.seeds.push({
      x: pet.x,
      y: pet.y - 10,
      vx, vy,
      life: 240,
      active: true,
      aimed: isGuaranteed,
      targetIndex: isGuaranteed ? targetIdx : -1,
    });
    // (no shoot particles — keep it clean)
  }

}

function updateSeeds(state: GameState) {
  state.seeds = state.seeds.filter(sd => {
    if (!sd.active) return false;
    sd.life--;
    if (sd.life <= 0) return false;

    if (sd.aimed && sd.targetIndex != null && sd.targetIndex >= 0) {
      const e = state.enemies[sd.targetIndex];
      if (e && !e.isDead) {
        const dx = (e.x + e.width / 2) - sd.x;
        const dy = (e.y + e.height / 2) - sd.y;
        const d = Math.hypot(dx, dy) || 1;
        const speed = 9;
        sd.vx = sd.vx * 0.55 + (dx / d) * speed * 0.45;
        sd.vy = sd.vy * 0.55 + (dy / d) * speed * 0.45;
      } else {
        sd.vy += GRAVITY * 0.6;
      }
    } else {
      sd.vy += GRAVITY * 0.6;
    }
    sd.x += sd.vx;
    sd.y += sd.vy;

    // Ground collision
    const col = Math.floor(sd.x / TILE_SIZE);
    const row = Math.floor((sd.y + 6) / TILE_SIZE);
    if (isSolid(getTile(state, col, row))) {
      return false;
    }
    // Only aimed seeds can hit enemies; missed shots fly past harmlessly
    if (!sd.aimed) {
      if (sd.y > state.levelHeight * TILE_SIZE + 50) return false;
      return true;
    }
    for (const e of state.enemies) {
      if (e.isDead) continue;
      if (e.type !== 'goomba' && e.type !== 'alien_cat') continue;
      if (sd.x > e.x && sd.x < e.x + e.width && sd.y > e.y && sd.y < e.y + e.height) {
        defeatEnemy(e);
        e.deathTimer = 25;
        state.score += 120;
        // Find ground under the enemy
        const fx = e.x + e.width / 2;
        let fy = e.y + e.height;
        for (let r = Math.floor(fy / TILE_SIZE); r < state.levelHeight; r++) {
          if (isSolid(getTile(state, Math.floor(fx / TILE_SIZE), r))) {
            fy = r * TILE_SIZE;
            break;
          }
        }
        state.flowers.push({ x: fx, y: fy, phase: 0, bloomed: false, released: false });
        addParticles(state, e.x + e.width / 2, e.y + e.height / 2, '#e84a6a', 8);
        addFloatingText(state, '🌸', e.x + e.width / 2, e.y);
        return false;
      }
    }
    if (sd.y > state.levelHeight * TILE_SIZE + 50) return false;
    return true;
  });
}

function updateFlowers(state: GameState) {
  state.flowers = state.flowers.filter(f => {
    f.phase++;
    if (!f.bloomed && f.phase > 60) {
      f.bloomed = true;
    }
    if (f.bloomed && !f.released) {
      f.released = true;
      // Spawn 3 coins flying up
      for (let i = 0; i < 3; i++) {
        const offX = (i - 1) * 14;
        state.coins.push({ x: f.x + offX, y: f.y - 28 - i * 6, collected: false });
        addParticles(state, f.x + offX, f.y - 28, '#FFD700', 6);
      }
    }
    if (f.phase > 600) return false; // remove flower after 10s
    return true;
  });
}

// ============= ISABELLA: ICE SHOTS =============
function updateIceShots(state: GameState) {
  state.iceShots = state.iceShots.filter(s => {
    if (!s.active) return false;
    s.life--;
    if (s.life <= 0) return false;
    s.x += s.vx;
    s.y += s.vy;
    // Mild gravity for a slow arc
    s.vy += GRAVITY * 0.4;
    // Wall/ground collision
    const col = Math.floor(s.x / TILE_SIZE);
    const row = Math.floor(s.y / TILE_SIZE);
    if (isSolid(getTile(state, col, row))) {
      addParticles(state, s.x, s.y, '#b8e0ff', 5);
      return false;
    }
    // Enemy collision: freeze 3s
    for (const e of state.enemies) {
      if (e.isDead) continue;
      if (e.type === 'car') continue;
      if (e.frozenFrames && e.frozenFrames > 0) continue;
      if (s.x > e.x && s.x < e.x + e.width && s.y > e.y && s.y < e.y + e.height) {
        e.savedVx = e.vx;
        e.frozenFrames = 180; // 3s @60fps
        addParticles(state, e.x + e.width / 2, e.y + e.height / 2, '#bfe4ff', 10);
        addFloatingText(state, '❄', e.x + e.width / 2, e.y);
        return false;
      }
    }
    if (s.x < state.cameraX - 100 || s.x > state.cameraX + CANVAS_WIDTH + 100) return false;
    return true;
  });
}

// ============= PEDRO: HOMING STAR ROCKETS =============
function explodeTheoNote(state: GameState, x: number, y: number) {
  const radius = 72;
  state.soundRings.push({ x, y, radius: 14, maxRadius: radius, life: 22, maxLife: 22, hitIds: [] });
  addParticles(state, x, y, '#fbbf24', 14);
  for (const e of state.enemies) {
    if (e.isDead || isIndestructibleEnemy(e)) continue;
    const d = Math.hypot(e.x + e.width / 2 - x, e.y + e.height / 2 - y);
    if (d <= radius) { defeatEnemy(e, 30); state.score += 200; }
  }
}

function updateStarShots(state: GameState) {
  state.starShots = state.starShots.filter(s => {
    if (!s.active) return false;
    s.life--; s.spin += 0.4;
    if (s.life <= 0) {
      if (s.note) explodeTheoNote(state, s.x, s.y);
      return false;
    }
    // Only Pedro's stars home. Theo's musical notes always stay on a straight line.
    if (!s.note) {
      const t = s.targetIndex != null ? state.enemies[s.targetIndex] : null;
      if (!t || t.isDead) {
        let best: number | null = null; let bestD = Infinity;
        state.enemies.forEach((e, i) => {
          if (e.isDead || isIndestructibleEnemy(e)) return;
          const d = Math.hypot(e.x - s.x, e.y - s.y);
          if (d < bestD && d < 600) { bestD = d; best = i; }
        });
        s.targetIndex = best;
      }
      const tgt = s.targetIndex != null ? state.enemies[s.targetIndex] : null;
      if (tgt && !tgt.isDead) {
        const dx = tgt.x + tgt.width / 2 - s.x;
        const dy = tgt.y + tgt.height / 2 - s.y;
        const len = Math.hypot(dx, dy) || 1;
        const SPD = 10;
        s.vx += (dx / len) * SPD * 0.25;
        s.vy += (dy / len) * SPD * 0.25;
        const cur = Math.hypot(s.vx, s.vy) || 1;
        s.vx = (s.vx / cur) * SPD;
        s.vy = (s.vy / cur) * SPD;
      }
    }
    s.x += s.vx; s.y += s.vy;
    if (s.note && state.enemies.some(e => !e.isDead && Math.hypot(e.x + e.width / 2 - s.x, e.y + e.height / 2 - s.y) <= 60)) {
      explodeTheoNote(state, s.x, s.y);
      return false;
    }
    for (const e of state.enemies) {
      if (e.isDead) continue;
      if (s.x > e.x && s.x < e.x + e.width && s.y > e.y && s.y < e.y + e.height) {
        defeatEnemy(e); e.deathTimer = 30;
        if (e.type === 'alien_cat') playAlienKillSfx();
        if (s.note) explodeTheoNote(state, s.x, s.y);
        state.score += 200;
        addParticles(state, e.x + e.width / 2, e.y + e.height / 2, '#fbbf24', 14);
        addFloatingText(state, '200', e.x + e.width / 2, e.y);
        return false;
      }
    }
    if (s.x < state.cameraX - 120 || s.x > state.cameraX + CANVAS_WIDTH + 120) return false;
    return true;
  });
}

// ============= DAVI: SOAP BUBBLES =============
function updateSoapBubbles(state: GameState) {
  const p = state.player;
  state.soapBubbles = state.soapBubbles.filter(b => {
    if (!b.active) return false;
    b.life--;
    if (b.life <= 0) return false;
    if (!b.captured) {
      b.x += b.vx;
      // Try capture an enemy
      for (const e of state.enemies) {
        if (e.isDead) continue;
      if (isIndestructibleEnemy(e)) continue;
      if (b.x + b.width > e.x && b.x < e.x + e.width &&
            b.y + b.height > e.y && b.y < e.y + e.height) {
          defeatEnemy(e); e.deathTimer = 1;
          b.captured = true;
          b.vx = 0;
          addParticles(state, e.x + e.width / 2, e.y + e.height / 2, '#bfe4ff', 8);
          break;
        }
      }
    }
    // Davi only bounces when falling onto the top of a bubble; side contact does not launch him.
    if (p.vy > 0 && p.x + p.width > b.x + 4 && p.x < b.x + b.width - 4 &&
        p.y + p.height >= b.y && p.y + p.height <= b.y + 16) {
      // Trampoline impulse
      p.vy = JUMP_IMPULSE * 1.25;
      p.isJumping = true;
      p.isGrounded = false;
      addParticles(state, b.x + b.width / 2, b.y + b.height / 2, '#bfe4ff', 14);
      if (b.captured) {
        // Coin pickup on pop
        state.coinCount++;
        state.score += 200;
        state.tempCoins += 1;
                if (state.coinCount >= COINS_FOR_LIFE) {
          state.coinCount -= COINS_FOR_LIFE;
          state.lives = Math.min(3, state.lives + 1);
        }
      }
      return false; // bubble pops
    }
    // Collect coin if captured bubble touches player from above-side
    if (b.captured && p.x + p.width > b.x && p.x < b.x + b.width &&
        p.y + p.height > b.y && p.y < b.y + b.height) {
      state.coinCount++;
      state.score += 200;
      state.tempCoins += 1;
            addParticles(state, b.x + b.width / 2, b.y + b.height / 2, '#FFD700', 8);
      if (state.coinCount >= COINS_FOR_LIFE) {
        state.coinCount -= COINS_FOR_LIFE;
        state.lives = Math.min(3, state.lives + 1);
      }
      return false;
    }
    if (b.x < state.cameraX - 200 || b.x > state.cameraX + CANVAS_WIDTH + 200) return false;
    return true;
  });
}

// ============= DAVI SANTOS: MUSIC NOTES + TROMBONE =============
function spawnMusicDrop(state: GameState, x: number, y: number) {
  state.musicDrops.push({
    x, y,
    vx: (Math.random() - 0.5) * 2,
    vy: -3 - Math.random() * 1.5,
    life: 600, grounded: false, collected: false,
  });
}

function updateMusicDrops(state: GameState) {
  const p = state.player;
  state.musicDrops = state.musicDrops.filter(m => {
    if (m.collected) return false;
    m.life--;
    if (m.life <= 0) return false;
    if (!m.grounded) {
      m.vy += GRAVITY;
      if (m.vy > 8) m.vy = 8;
      m.x += m.vx;
      m.y += m.vy;
      const col = Math.floor(m.x / TILE_SIZE);
      const row = Math.floor((m.y + 12) / TILE_SIZE);
      if (isSolid(getTile(state, col, row))) {
        m.y = row * TILE_SIZE - 12;
        m.vy = 0; m.vx *= 0.5;
        if (Math.abs(m.vx) < 0.3) { m.vx = 0; m.grounded = true; }
      }
    }
    if (state.selectedCharacter === 'davisantos' && state.daviBreath < 5 &&
        Math.abs(p.x + p.width / 2 - m.x) < 26 &&
        Math.abs(p.y + p.height / 2 - m.y) < 30) {
      state.daviBreath = Math.min(5, state.daviBreath + 1);
      addFloatingText(state, `🎵 ${state.daviBreath}/5`, m.x, m.y - 8);
      addParticles(state, m.x, m.y, '#a855f7', 6);
      return false;
    }
    return true;
  });
}

function updateTromboneAnim(state: GameState) {
  if (state.tromboneAnimFrame <= 0) return;
  state.tromboneAnimFrame--;
  if (state.tromboneAnimFrame === 0) {
    state.coffeeActive = false;
    state.coffeeTimer = 0;
    state.tromboneChargedBreath = 0;
  }
}


function updateSoundRings(state: GameState) {
  state.soundRings = state.soundRings.filter(r => {
    r.life--;
    const t = 1 - (r.life / r.maxLife);
    r.radius = 20 + (r.maxRadius - 20) * t;
    // Damage enemies inside the ring, once each
    state.enemies.forEach((e, i) => {
      if (e.isDead) return;
      if (r.hitIds.includes(i)) return;
      const ex = e.x + e.width / 2;
      const ey = e.y + e.height / 2;
      const d = Math.hypot(ex - r.x, ey - r.y);
      if (d <= r.radius) {
        r.hitIds.push(i);
        defeatEnemy(e);
        e.deathTimer = 20;
        state.score += 150;
        addParticles(state, ex, ey, '#fbbf24', 8);
      }
    });
    return r.life > 0;
  });
}

// ============= STHER: POM PET + WAFFLES =============
function spawnWaffleDrop(state: GameState, x: number, y: number) {
  state.waffleDrops.push({
    x, y,
    vx: (Math.random() - 0.5) * 2,
    vy: -3 - Math.random() * 1.5,
    life: 600, grounded: false, collected: false,
  });
}

function updatePomPet(state: GameState) {
  const pet = state.pomPet;
  if (!pet) return;
  const p = state.player;
  pet.walkPhase += 0.15;

  // Follow behind Sther
  const homeX = p.x + p.width / 2 - p.facing * 45;
  const dx = homeX - pet.x;
  const targetVx = Math.max(-3.2, Math.min(3.2, dx * 0.11));
  pet.vx = pet.vx * 0.7 + targetVx * 0.3;
  if (Math.abs(pet.vx) > 0.2) pet.facing = (pet.vx >= 0 ? 1 : -1) as 1 | -1;

  pet.vy += GRAVITY;
  if (pet.vy > 14) pet.vy = 14;

  // Pet body dims (matches renderer footprint roughly)
  const petW = 28;
  const petH = 28;

  // --- Horizontal move + wall collision ---
  pet.x += pet.vx;
  const dir = pet.vx > 0 ? 1 : -1;
  const probeX = pet.x + (dir > 0 ? petW / 2 : -petW / 2);
  const midRow = Math.floor((pet.y - petH / 2) / TILE_SIZE);
  const topRow = Math.floor((pet.y - petH + 2) / TILE_SIZE);
  const col = Math.floor(probeX / TILE_SIZE);
  let hitWall = false;
  if (Math.abs(pet.vx) > 0.05 && (isSolid(getTile(state, col, midRow)) || isSolid(getTile(state, col, topRow)))) {
    // Push back out of wall
    if (dir > 0) pet.x = col * TILE_SIZE - petW / 2 - 0.1;
    else pet.x = (col + 1) * TILE_SIZE + petW / 2 + 0.1;
    pet.vx = 0;
    hitWall = true;
  }

  // --- Vertical move + ground collision ---
  pet.y += pet.vy;
  pet.isGrounded = false;
  const footCol = Math.floor(pet.x / TILE_SIZE);
  const footRow = Math.floor(pet.y / TILE_SIZE);
  if (pet.vy >= 0 && isSolid(getTile(state, footCol, footRow))) {
    pet.y = footRow * TILE_SIZE;
    pet.vy = 0;
    pet.isGrounded = true;
  }

  // Jump: when Sther is jumping, or when the pet is grounded and hit a wall / is far behind
  const playerJumping = !p.isGrounded && p.vy < -1;
  const shouldJump = pet.isGrounded && (playerJumping || hitWall || Math.abs(dx) > 90);
  if (shouldJump) {
    pet.vy = -8;
    pet.isGrounded = false;
  }

  // Immortal: if the pet falls off world or lags too far behind, snap it to Sther
  const distToPlayer = Math.hypot(p.x - pet.x, p.y - pet.y);
  if (pet.y > state.levelHeight * TILE_SIZE + 20 || distToPlayer > 380) {

    pet.x = p.x + p.width / 2 - p.facing * 30;
    pet.y = p.y + p.height;
    pet.vx = 0; pet.vy = 0;
  }
}

function updateWaffleDrops(state: GameState) {
  const p = state.player;
  state.waffleDrops = state.waffleDrops.filter(w => {
    if (w.collected) return false;
    w.life--;
    if (w.life <= 0) return false;
    if (!w.grounded) {
      w.vy += GRAVITY;
      if (w.vy > 8) w.vy = 8;
      w.x += w.vx;
      w.y += w.vy;
      const col = Math.floor(w.x / TILE_SIZE);
      const row = Math.floor((w.y + 13) / TILE_SIZE);
      if (isSolid(getTile(state, col, row))) {
        w.y = row * TILE_SIZE - 13;
        w.vy = 0; w.vx *= 0.5;
        if (Math.abs(w.vx) < 0.3) { w.vx = 0; w.grounded = true; }
      }
    }
    if (state.selectedCharacter === 'sther' && state.stherWaffles < 3 &&
        Math.abs(p.x + p.width / 2 - w.x) < 26 &&
        Math.abs(p.y + p.height / 2 - w.y) < 30) {
      state.stherWaffles += 1;
      addFloatingText(state, `🥞 ${state.stherWaffles}/3`, w.x, w.y - 8);
      addParticles(state, w.x, w.y, '#f59e0b', 6);
      return false;
    }
    return true;
  });
}

function updateWaffleShots(state: GameState) {
  state.waffleShots = state.waffleShots.filter(s => {
    if (!s.active) return false;
    s.life--;
    if (s.life <= 0) return false;
    s.x += s.vx;
    // Wall
    const col = Math.floor(s.x / TILE_SIZE);
    const row = Math.floor(s.y / TILE_SIZE);
    if (isSolid(getTile(state, col, row))) {
      addParticles(state, s.x, s.y, '#f59e0b', 5);
      return false;
    }
    // Enemy hit — kills first cat in path
    for (const e of state.enemies) {
      if (e.isDead) continue;
      if (e.type !== 'goomba' && e.type !== 'alien_cat' && e.type !== 'ai') continue;
      const hitPadding = 18;
      if (s.x > e.x - hitPadding && s.x < e.x + e.width + hitPadding &&
          s.y > e.y - 24 && s.y < e.y + e.height + 24) {
        (e as any)._killedByWaffle = true;
        defeatEnemy(e);
        e.deathTimer = 20;
        state.score += 150;
        addParticles(state, s.x, s.y, '#f59e0b', 8);
        return false;
      }
    }
    if (s.x < state.cameraX - 100 || s.x > state.cameraX + CANVAS_WIDTH + 100) return false;
    return true;
  });
}



// ---- Bernardo: homing phones that self-destruct with their target ----
function updatePhoneDrones(state: GameState) {
  if (!state.phoneDrones.length) {
    if (state.coffeeActive && state.player.power === 'phonecall') {
      state.coffeeActive = false;
      state.player.power = 'small';
      state.coffeeTimer = 0;
      state.coffeeCooldown = specialCooldown(state.selectedCharacter);
    }
    return;
  }
  const p = state.player;
  state.phoneDrones = state.phoneDrones.filter(d => {
    if (!d.active) return false;
    d.life--;
    if (d.life <= 0) return false;
    d.spin += 0.25;

    // (Re)acquire nearest living enemy
    let target: number | null = null; let bestD = Infinity;
    state.enemies.forEach((e, i) => {
      if (e.isDead || isIndestructibleEnemy(e)) return;
      const dx = e.x - d.x, dy = e.y - d.y;
      const dist = Math.hypot(dx, dy);
      if (dist < bestD && dist < 900) { bestD = dist; target = i; }
    });
    d.targetIndex = target;

    if (target !== null) {
      const e = state.enemies[target];
      const dx = (e.x + e.width / 2) - d.x;
      const dy = (e.y + e.height / 2) - d.y;
      const len = Math.hypot(dx, dy) || 1;
      d.vx += (dx / len) * 0.75;
      d.vy += (dy / len) * 0.75;
    } else {
      // Hover around the player in a wide triangle (1 above, 2 below/sides)
      const slot = d.slot ?? 0;
      const R = 78;
      const ang = -Math.PI / 2 + (slot * 2 * Math.PI) / 3;
      const tx = p.x + p.width / 2 + Math.cos(ang) * R;
      const ty = p.y + p.height / 2 + Math.sin(ang) * R;
      const dx = tx - d.x;
      const dy = ty - d.y;
      d.vx += dx * 0.05; d.vy += dy * 0.05;
      d.vx *= 0.85; d.vy *= 0.85;

    }
    const sp = Math.hypot(d.vx, d.vy);
    const max = 6.5;
    if (sp > max) { d.vx = (d.vx / sp) * max; d.vy = (d.vy / sp) * max; }
    d.x += d.vx; d.y += d.vy;

    // Impact
    for (const e of state.enemies) {
      if (e.isDead) continue;
      if (d.x > e.x && d.x < e.x + e.width && d.y > e.y && d.y < e.y + e.height) {
        defeatEnemy(e); e.deathTimer = 30;
        state.score += 200;
        addFloatingText(state, '200', e.x, e.y);
        addParticles(state, e.x + e.width / 2, e.y + e.height / 2, '#38bdf8', 14);
        addParticles(state, d.x, d.y, '#ffffff', 10);
        try { playAlienKillSfx(); } catch {}
        return false; // phone self-destructs
      }
    }
    return true;
  });
}

// ---- Calebe: lightning on a random on-screen enemy every 5s ----
function updateStorm(state: GameState) {
  const s = state as any;
  if (s._bolts) s._bolts = s._bolts.filter((b: any) => --b.t > 0);
  if (!(state.coffeeActive && state.player.power === 'storm')) return;
  s._stormCd = (s._stormCd ?? 300) - 1;
  if (s._stormCd > 0) return;
  s._stormCd = 180;
  const vis = state.enemies.filter(e => !e.isDead && !isIndestructibleEnemy(e) && isEnemyOnScreen(e, state.cameraX, state.cameraY, CANVAS_WIDTH, CANVAS_HEIGHT));
  if (!vis.length) { s._stormCd = 0; return; }
  const t = vis[Math.floor(Math.random() * vis.length)];
  const cx = t.x + t.width / 2, cy = t.y + t.height / 2, R = 110;
  (s._bolts ||= []).push({ x: cx, y: cy, t: 18 });
  for (const e of state.enemies) {
    if (e.isDead) continue;
    if (Math.hypot(e.x + e.width / 2 - cx, e.y + e.height / 2 - cy) <= R) {
      defeatEnemy(e); e.deathTimer = 30; state.score += 200;
      addFloatingText(state, '200', e.x, e.y);
    }
  }
  addParticles(state, cx, cy, '#fde047', 20);
  try { playAlienKillSfx(); } catch {}
}

// ---- Jean: alphabet rain that kills whatever it hits ----
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function updateAlphabetRain(state: GameState) {
  const p = state.player;
  if (state.coffeeActive && p.power === 'writer') {
    const s = state as any;
    s._jeanRainCd = (s._jeanRainCd ?? 0) - 1;
    if (s._jeanRainCd <= 0) {
      s._jeanRainCd = 8;
      for (let i = 0; i < 2; i++) {
        state.alphabetLetters.push({
          x: state.cameraX + Math.random() * CANVAS_WIDTH,
          y: state.cameraY - 30 - Math.random() * 80,
          vy: 3.5 + Math.random() * 2,
          vx: (Math.random() - 0.5) * 0.8,
          ch: ALPHABET[Math.floor(Math.random() * ALPHABET.length)],
          rot: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 0.2,
          active: true,
        });
      }
    }
  }
  if (!state.alphabetLetters.length) return;
  state.alphabetLetters = state.alphabetLetters.filter(l => {
    l.x += l.vx; l.y += l.vy; l.rot += l.spin;
    if (l.y > (state.levelHeight + 2) * TILE_SIZE) return false;
    for (const e of state.enemies) {
      if (e.isDead) continue;
      if (l.x > e.x && l.x < e.x + e.width && l.y > e.y && l.y < e.y + e.height) {
        defeatEnemy(e); e.deathTimer = 30;
        state.score += 150;
        addFloatingText(state, '150', e.x, e.y);
        addParticles(state, e.x + e.width / 2, e.y + e.height / 2, '#fbbf24', 12);
        try { playAlienKillSfx(); } catch {}
        return false;
      }
    }
    return true;
  });
}
