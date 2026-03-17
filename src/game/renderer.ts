import { GameState } from './types';
import { TILE_SIZE, CANVAS_WIDTH, CANVAS_HEIGHT, COLORS } from './constants';
import playerSpriteUrl from '../assets/player-sprite.png';
import enemyCatUrl from '../assets/enemy-cat.png';

// Preload sprites
const playerSprite = new Image();
playerSprite.src = playerSpriteUrl;
const enemyCatImg = new Image();
enemyCatImg.src = enemyCatUrl;

export function renderGame(ctx: CanvasRenderingContext2D, state: GameState) {
  const cam = state.cameraX;

  // Sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  skyGrad.addColorStop(0, COLORS.skyTop);
  skyGrad.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Background hills
  drawBackground(ctx, cam);

  ctx.save();
  ctx.translate(-cam, 0);

  // Tiles
  const startCol = Math.max(0, Math.floor(cam / TILE_SIZE) - 1);
  const endCol = Math.min(state.levelWidth, Math.ceil((cam + CANVAS_WIDTH) / TILE_SIZE) + 1);

  for (let r = 0; r < state.levelHeight; r++) {
    for (let c = startCol; c < endCol; c++) {
      const tile = state.tiles[r]?.[c];
      if (!tile || tile.type === 'empty') continue;
      drawTile(ctx, tile.type, c * TILE_SIZE, r * TILE_SIZE);
    }
  }

  // Coins (floating)
  state.coins.forEach(coin => {
    if (coin.collected) return;
    drawCoin(ctx, coin.x, coin.y);
  });

  // Power-ups
  state.powerUps.forEach(pu => {
    if (!pu.active) return;
    if (pu.type === 'mushroom') {
      drawMushroom(ctx, pu.x, pu.y);
    } else {
      drawFireFlower(ctx, pu.x, pu.y);
    }
  });

  // Enemies
  state.enemies.forEach(enemy => {
    if (enemy.isDead && enemy.deathTimer <= 0) return;
    if (enemy.isDead) {
      // Squished
      ctx.globalAlpha = enemy.deathTimer / 30;
      ctx.fillStyle = COLORS.goomba;
      ctx.fillRect(enemy.x, enemy.y + enemy.height - 12, enemy.width, 12);
      ctx.globalAlpha = 1;
      return;
    }
    if (enemy.type === 'goomba') {
      drawGoomba(ctx, enemy.x, enemy.y, enemy.width, enemy.height);
    }
  });

  // Fireballs
  state.fireballs.forEach(fb => {
    if (!fb.active) return;
    ctx.fillStyle = COLORS.fireball;
    ctx.beginPath();
    ctx.arc(fb.x, fb.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FF8C00';
    ctx.beginPath();
    ctx.arc(fb.x, fb.y, 3, 0, Math.PI * 2);
    ctx.fill();
  });

  // Player
  drawPlayer(ctx, state);

  // Particles
  state.particles.forEach(pt => {
    ctx.globalAlpha = pt.life / pt.maxLife;
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  });
  ctx.globalAlpha = 1;

  // Floating texts
  state.floatingTexts.forEach(ft => {
    ctx.globalAlpha = ft.life / 40;
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 16px "Public Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ft.text, ft.x, ft.y);
  });
  ctx.globalAlpha = 1;

  ctx.restore();

  // Overlays
  if (state.levelComplete) {
    drawOverlay(ctx, 'LEVEL 1-1 COMPLETE', `SCORE: ${state.score.toLocaleString()}`);
  }
  if (state.gameOver) {
    drawOverlay(ctx, 'CRITICAL COLLISION', 'PRESS ENTER TO RESTART');
  }
}

function drawBackground(ctx: CanvasRenderingContext2D, cam: number) {
  // Clouds
  const cloudPositions = [200, 600, 1100, 1800, 2500, 3200, 4000];
  ctx.fillStyle = COLORS.cloud;
  cloudPositions.forEach(cx => {
    const x = cx - cam * 0.3;
    if (x > -100 && x < CANVAS_WIDTH + 100) {
      drawCloud(ctx, x, 60 + (cx % 80));
    }
  });

  // Hills
  const hillPositions = [100, 800, 1600, 2800, 3800];
  hillPositions.forEach(hx => {
    const x = hx - cam * 0.5;
    if (x > -200 && x < CANVAS_WIDTH + 200) {
      ctx.fillStyle = COLORS.hill;
      ctx.beginPath();
      ctx.moveTo(x - 80, CANVAS_HEIGHT - TILE_SIZE * 2);
      ctx.quadraticCurveTo(x, CANVAS_HEIGHT - TILE_SIZE * 2 - 100, x + 80, CANVAS_HEIGHT - TILE_SIZE * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.hillDark;
      ctx.beginPath();
      ctx.moveTo(x - 40, CANVAS_HEIGHT - TILE_SIZE * 2);
      ctx.quadraticCurveTo(x, CANVAS_HEIGHT - TILE_SIZE * 2 - 60, x + 40, CANVAS_HEIGHT - TILE_SIZE * 2);
      ctx.fill();
    }
  });
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.beginPath();
  ctx.arc(x, y, 25, 0, Math.PI * 2);
  ctx.arc(x + 25, y - 10, 30, 0, Math.PI * 2);
  ctx.arc(x + 55, y, 25, 0, Math.PI * 2);
  ctx.arc(x + 25, y + 5, 20, 0, Math.PI * 2);
  ctx.fill();
}

function drawTile(ctx: CanvasRenderingContext2D, type: string, x: number, y: number) {
  switch (type) {
    case 'ground':
      ctx.fillStyle = COLORS.ground;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = COLORS.groundDark;
      ctx.fillRect(x, y, TILE_SIZE, 4);
      // Grid lines
      ctx.strokeStyle = 'rgba(0,0,0,0.15)';
      ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
      break;
    case 'brick':
      ctx.fillStyle = COLORS.brick;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      ctx.strokeStyle = COLORS.brickDark;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      // Brick lines
      ctx.beginPath();
      ctx.moveTo(x, y + TILE_SIZE / 2);
      ctx.lineTo(x + TILE_SIZE, y + TILE_SIZE / 2);
      ctx.moveTo(x + TILE_SIZE / 2, y);
      ctx.lineTo(x + TILE_SIZE / 2, y + TILE_SIZE / 2);
      ctx.moveTo(x + TILE_SIZE / 4, y + TILE_SIZE / 2);
      ctx.lineTo(x + TILE_SIZE / 4, y + TILE_SIZE);
      ctx.moveTo(x + TILE_SIZE * 3 / 4, y + TILE_SIZE / 2);
      ctx.lineTo(x + TILE_SIZE * 3 / 4, y + TILE_SIZE);
      ctx.stroke();
      ctx.lineWidth = 1;
      break;
    case 'question':
      ctx.fillStyle = COLORS.question;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      ctx.strokeStyle = COLORS.questionDark;
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      ctx.lineWidth = 1;
      ctx.fillStyle = COLORS.questionMark;
      ctx.font = `bold ${TILE_SIZE * 0.6}px "Public Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', x + TILE_SIZE / 2, y + TILE_SIZE / 2 + 2);
      break;
    case 'question_used':
      ctx.fillStyle = '#666';
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      ctx.strokeStyle = '#555';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      ctx.lineWidth = 1;
      break;
    case 'pipe_tl':
      ctx.fillStyle = COLORS.pipe;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = COLORS.pipeHighlight;
      ctx.fillRect(x, y, 8, TILE_SIZE);
      ctx.fillStyle = COLORS.pipeDark;
      ctx.fillRect(x + TILE_SIZE - 4, y, 4, TILE_SIZE);
      ctx.fillRect(x, y, TILE_SIZE, 6);
      break;
    case 'pipe_tr':
      ctx.fillStyle = COLORS.pipe;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = COLORS.pipeDark;
      ctx.fillRect(x + TILE_SIZE - 8, y, 8, TILE_SIZE);
      ctx.fillRect(x, y, TILE_SIZE, 6);
      break;
    case 'pipe_bl':
    case 'pipe_br':
      ctx.fillStyle = COLORS.pipe;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      if (type === 'pipe_bl') {
        ctx.fillStyle = COLORS.pipeHighlight;
        ctx.fillRect(x + 4, y, 6, TILE_SIZE);
      } else {
        ctx.fillStyle = COLORS.pipeDark;
        ctx.fillRect(x + TILE_SIZE - 10, y, 6, TILE_SIZE);
      }
      break;
    case 'flag_pole':
      ctx.fillStyle = COLORS.flagPole;
      ctx.fillRect(x + TILE_SIZE / 2 - 3, y, 6, TILE_SIZE);
      break;
    case 'flag_top':
      ctx.fillStyle = COLORS.flagPole;
      ctx.fillRect(x + TILE_SIZE / 2 - 3, y, 6, TILE_SIZE);
      // Flag
      ctx.fillStyle = COLORS.flagColor;
      ctx.beginPath();
      ctx.moveTo(x + TILE_SIZE / 2 + 3, y + 4);
      ctx.lineTo(x + TILE_SIZE / 2 + 28, y + 16);
      ctx.lineTo(x + TILE_SIZE / 2 + 3, y + 28);
      ctx.closePath();
      ctx.fill();
      // Ball on top
      ctx.fillStyle = COLORS.coin;
      ctx.beginPath();
      ctx.arc(x + TILE_SIZE / 2, y + 2, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
  }
}

function drawCoin(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const time = Date.now() / 300;
  const stretch = Math.abs(Math.cos(time));
  ctx.fillStyle = COLORS.coin;
  ctx.beginPath();
  ctx.ellipse(x, y, 10 * stretch, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.coinDark;
  ctx.beginPath();
  ctx.ellipse(x, y, 6 * stretch, 8, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawMushroom(ctx: CanvasRenderingContext2D, x: number, y: number) {
  // Cap
  ctx.fillStyle = COLORS.mushroom;
  ctx.beginPath();
  ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE / 3, TILE_SIZE / 2.5, Math.PI, 0);
  ctx.fill();
  // Spots
  ctx.fillStyle = COLORS.mushroomSpots;
  ctx.beginPath();
  ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE / 4, 6, 0, Math.PI * 2);
  ctx.fill();
  // Stem
  ctx.fillStyle = '#F5DEB3';
  ctx.fillRect(x + TILE_SIZE / 2 - 10, y + TILE_SIZE / 3, 20, TILE_SIZE / 2);
}

function drawFireFlower(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const time = Date.now() / 200;
  const colors = ['#FF4500', '#FFD700', '#FFF', '#FF6347'];
  const colorIdx = Math.floor(time) % colors.length;
  // Stem
  ctx.fillStyle = '#2E8B3A';
  ctx.fillRect(x + TILE_SIZE / 2 - 4, y + TILE_SIZE / 2, 8, TILE_SIZE / 2);
  // Petals
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI / 2) + time * 0.5;
    ctx.fillStyle = colors[(colorIdx + i) % colors.length];
    ctx.beginPath();
    ctx.arc(
      x + TILE_SIZE / 2 + Math.cos(angle) * 10,
      y + TILE_SIZE / 3 + Math.sin(angle) * 10,
      7, 0, Math.PI * 2
    );
    ctx.fill();
  }
  // Center
  ctx.fillStyle = COLORS.fireFlowerWhite;
  ctx.beginPath();
  ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE / 3, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawGoomba(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  // Body
  ctx.fillStyle = COLORS.goomba;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h - w / 2, w / 2, 0, Math.PI * 2);
  ctx.fill();
  // Head (wider)
  ctx.fillStyle = COLORS.goomba;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h / 3, w / 1.6, h / 3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eyes
  ctx.fillStyle = '#FFF';
  ctx.beginPath();
  ctx.arc(x + w / 3, y + h / 3 - 2, 5, 0, Math.PI * 2);
  ctx.arc(x + w * 2 / 3, y + h / 3 - 2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(x + w / 3 + 1, y + h / 3 - 1, 2.5, 0, Math.PI * 2);
  ctx.arc(x + w * 2 / 3 - 1, y + h / 3 - 1, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Feet
  ctx.fillStyle = COLORS.goombaDark;
  ctx.fillRect(x + 2, y + h - 8, w / 2 - 4, 8);
  ctx.fillRect(x + w / 2 + 2, y + h - 8, w / 2 - 4, 8);
}

function drawPlayer(ctx: CanvasRenderingContext2D, state: GameState) {
  const p = state.player;
  if (p.isDead) {
    // Dead pose
    ctx.fillStyle = COLORS.player;
    ctx.fillRect(p.x + 4, p.y + 4, p.width - 8, p.height - 8);
    return;
  }

  if (p.invincibleFrames > 0 && Math.floor(p.invincibleFrames / 4) % 2 === 0) {
    return; // Blink
  }

  const cx = p.x + p.width / 2;
  const dir = p.facing;
  const isSmall = p.power === 'small';
  const bodyColor = p.power === 'fire' ? '#FFF' : COLORS.player;
  const overallsColor = p.power === 'fire' ? COLORS.player : '#4444DD';

  if (isSmall) {
    // Small Mario - simple
    // Hat
    ctx.fillStyle = bodyColor;
    ctx.fillRect(p.x + 4, p.y + 2, p.width - 8, 14);
    // Face
    ctx.fillStyle = COLORS.playerSkin;
    ctx.fillRect(p.x + 6, p.y + 16, p.width - 12, 10);
    // Eye
    ctx.fillStyle = '#000';
    ctx.fillRect(cx + dir * 4, p.y + 18, 3, 4);
    // Body
    ctx.fillStyle = overallsColor;
    ctx.fillRect(p.x + 4, p.y + 26, p.width - 8, 16);
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(p.x + 4, p.y + p.height - 4, p.width - 8, 4);
  } else {
    // Big / Fire Mario
    // Hat
    ctx.fillStyle = bodyColor;
    ctx.fillRect(p.x + 2, p.y + 4, p.width - 4, 18);
    ctx.fillRect(p.x - 2 + (dir > 0 ? 4 : 0), p.y + 8, p.width + 2, 8);
    // Face
    ctx.fillStyle = COLORS.playerSkin;
    ctx.fillRect(p.x + 4, p.y + 22, p.width - 8, 14);
    // Eye
    ctx.fillStyle = '#000';
    ctx.fillRect(cx + dir * 5, p.y + 26, 3, 5);
    // Mustache
    ctx.fillStyle = COLORS.playerDark;
    ctx.fillRect(p.x + 6 + (dir > 0 ? 2 : 0), p.y + 32, p.width - 14, 3);
    // Shirt
    ctx.fillStyle = bodyColor;
    ctx.fillRect(p.x + 2, p.y + 36, p.width - 4, 18);
    // Overalls
    ctx.fillStyle = overallsColor;
    ctx.fillRect(p.x + 4, p.y + 42, p.width - 8, 14);
    // Buttons
    ctx.fillStyle = COLORS.coin;
    ctx.fillRect(cx - 2, p.y + 46, 4, 4);
    // Legs
    ctx.fillStyle = overallsColor;
    ctx.fillRect(p.x + 4, p.y + 56, (p.width - 12) / 2, 20);
    ctx.fillRect(cx + 2, p.y + 56, (p.width - 12) / 2, 20);
    // Shoes
    ctx.fillStyle = COLORS.playerDark;
    ctx.fillRect(p.x + 2, p.y + p.height - 10, p.width / 2 - 2, 10);
    ctx.fillRect(cx, p.y + p.height - 10, p.width / 2 - 2, 10);
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(p.x + 2, p.y + p.height - 4, p.width - 4, 4);
  }
}

function drawOverlay(ctx: CanvasRenderingContext2D, title: string, subtitle: string) {
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#FFF';
  ctx.font = 'bold 36px "Public Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 30);
  ctx.font = '20px "Public Sans", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText(subtitle, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20);
}
