import { GameState } from './types';
import { stageBackgroundY } from './camera';
import bossUfoCatAsset from '../assets/boss-ufo-cat.png.asset.json';
import bossDogAsset from '../assets/boss-dog.png.asset.json';
import { PlayerSyncData } from './multiplayer';
import { TILE_SIZE, CANVAS_WIDTH, CANVAS_HEIGHT, COLORS } from './constants';
import joaoIngameAsset from '../assets/sprites/joao-ingame-v2.png.asset.json';
const playerSpriteUrl = joaoIngameAsset.url;
import playerCoffeeSpriteUrl from '../assets/player-coffee-sprite.png';
import coffeeRitualSpriteUrl from '../assets/coffee-ritual-sprite.png';
import henrySpriteAsset from '../assets/sprites/hennry-base-v2.png.asset.json';
import henryActingSpriteAsset from '../assets/sprites/hennry-acting-v2.png.asset.json';
import andreySpriteAsset from '../assets/sprites/andrey-base-v2.png.asset.json';
import andreyDrawingSpriteAsset from '../assets/sprites/andrey-parrot-form-v2.png.asset.json';
const henrySpriteUrl = henrySpriteAsset.url;
const henryActingSpriteUrl = henryActingSpriteAsset.url;
const andreySpriteUrl = andreySpriteAsset.url;
const andreyDrawingSpriteUrl = andreyDrawingSpriteAsset.url;
import larissaSheetAsset from '../assets/sprites/larissa-sprite.png.asset.json';
const larissaSpriteUrl = larissaSheetAsset.url;

import daviSpriteUrl from '../assets/davi-sprite.png';
import emilySpriteUrl from '../assets/emily-sprite.png';
import isabellaSpriteUrl from '../assets/isabella-sprite.png';
import phoneWeaponUrl from '../assets/phone-weapon.png';
import ufoBossUrl from '../assets/ufo-boss.png';
import paperParrotAsset from '../assets/sprites/andrey-parrot-v2.png.asset.json';
import enemyCatAsset from '../assets/enemies/alien-cat-v2.png.asset.json';
const paperParrotUrl = paperParrotAsset.url;
const enemyCatUrl = enemyCatAsset.url;
import enemyCatBackUrl from '../assets/enemy-cat-back.png';
import carEnemyUrl from '../assets/car-enemy.png';
import springUrl from '../assets/spring.png';
import spikesUrl from '../assets/spikes.png';
import cityBgUrl from '../assets/city-background.png';
import bgDayAsset from '../assets/backgrounds/bg-day.webp.asset.json';
import bgSunsetUrl from '../assets/backgrounds/bg-sunset-hd.webp';
import bgNightUrl from '../assets/backgrounds/bg-night-hd.webp';
import bgGreenSkyUrl from '../assets/backgrounds/bg-green-sky-hd.webp';
import coffeePowerUpUrl from '../assets/coffee-powerup.png';
import ceramicPetUrl from '../assets/ceramic-pet.png';
import ceramicShardUrl from '../assets/ceramic-shard.png';
import flowerBudUrl from '../assets/flower-bud.png';
import flowerBloomUrl from '../assets/flower-bloom.png';
import seedUrl from '../assets/seed.png';
import daviBubbleAsset from '../assets/davi-bubble-sprite.png.asset.json';
import isabellaNinjaAsset from '../assets/isabella-ninja-sprite.png.asset.json';
import emilyMicAsset from '../assets/emily-mic-sprite.png.asset.json';
import bubbleFxAsset from '../assets/bubble-fx.png.asset.json';
import snowflakeFxAsset from '../assets/snowflake-fx.png.asset.json';
import musicNoteAsset from '../assets/music-note.png.asset.json';
import stherPortraitAsset from '../assets/portraits/sther.png.asset.json';
import daviSantosPortraitAsset from '../assets/portraits/davi-santos.png.asset.json';
import marianeSpriteAsset from '../assets/mariane-sprite.png.asset.json';
import stherSpriteAsset from '../assets/sther-sprite.png.asset.json';
import daviSantosSpriteAsset from '../assets/davi-santos-sprite.png.asset.json';
import pedroSpriteAsset from '../assets/pedro-sprite.png.asset.json';
import pedroBazookaAsset from '../assets/pedro-bazooka.png.asset.json';
import joaoMiguelSheetAsset from '../assets/sprites/joao-miguel-sprite.png.asset.json';
import bernardoSheetAsset from '../assets/sprites/bernardo-sprite.png.asset.json';
import jeanSheetAsset from '../assets/sprites/jean-sprite.png.asset.json';
import joaoPauloSheetAsset from '../assets/sprites/joaopaulo-sprite.png.asset.json';
import wallaceSheetAsset from '../assets/sprites/wallace-sprite.png.asset.json';
import joaoMiguelPajamaAsset from '../assets/sprites/joao-miguel-pajama.png.asset.json';
import jeanWriterAsset from '../assets/sprites/jean-writer.png.asset.json';
import calendarioSheetAsset from '../assets/sprites/calendario-valente.png.asset.json';
import calendarioGuitarAsset from '../assets/sprites/calendario-valente-guitar.png.asset.json';
import violonistaSheetAsset from '../assets/sprites/theo-sprite.png.asset.json';
import violonistaGuitarAsset from '../assets/sprites/theo-guitar.png.asset.json';

import daviSantosTromboneAsset from '../assets/davi-santos-trombone-solo.png.asset.json';
import pompomPetAsset from '../assets/pompom-pet.png.asset.json';
import waffleAsset from '../assets/waffle.png.asset.json';
import marianeJesterAsset from '../assets/mariane-jester.png.asset.json';
import redCatSitAsset from '../assets/enemies/red-cat-sit-v2.png.asset.json';
import redCatJumpAsset from '../assets/enemies/red-cat-jump-v2.png.asset.json';
import yellowCatAsset from '../assets/enemies/yellow-cat-v2.png.asset.json';
import robotCatAsset from '../assets/enemies/robot-cat-v2.png.asset.json';
import { getActiveLevelTime } from './level';

const redCatSitImg = new Image(); redCatSitImg.src = redCatSitAsset.url;
const redCatJumpImg = new Image(); redCatJumpImg.src = redCatJumpAsset.url;
const yellowCatImg = new Image(); yellowCatImg.src = yellowCatAsset.url;
const robotCatImg = new Image(); robotCatImg.src = robotCatAsset.url;

function drawCatSprite(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, faceRight: boolean, sourceFacesLeft = false) {
  if (!img.complete || img.naturalWidth === 0) return;
  const scale = Math.min((w * 1.15) / img.naturalWidth, (h * 1.15) / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  const dx = x + w / 2 - dw / 2;
  const dy = y + h - dh;
  const flip = sourceFacesLeft ? faceRight : !faceRight;
  ctx.save();
  if (flip) { ctx.translate(dx + dw, dy); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, dw, dh); }
  else { ctx.drawImage(img, dx, dy, dw, dh); }
  ctx.restore();
}



// Cache of generated AI enemy sprites (keyed by data URL)
const aiSpriteCache = new Map<string, HTMLImageElement>();
function getAISprite(url: string): HTMLImageElement {
  let img = aiSpriteCache.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    aiSpriteCache.set(url, img);
  }
  return img;
}


// Preload sprites
const playerSprite = new Image();
playerSprite.src = playerSpriteUrl;
const playerCoffeeSprite = new Image();
playerCoffeeSprite.src = playerCoffeeSpriteUrl;
const coffeeRitualSprite = new Image();
coffeeRitualSprite.src = coffeeRitualSpriteUrl;
const enemyCatImg = new Image();
enemyCatImg.src = enemyCatUrl;
const enemyCatBackImg = new Image();
enemyCatBackImg.src = enemyCatBackUrl;
const carEnemyImg = new Image();
carEnemyImg.src = carEnemyUrl;
const springImg = new Image();
springImg.src = springUrl;
const spikesImg = new Image();
spikesImg.src = spikesUrl;
const cityBg = new Image();
cityBg.src = cityBgUrl;
const stageBackgrounds: Record<'day' | 'sunset' | 'night' | 'green_sky', HTMLImageElement> = {
  day: new Image(),
  sunset: new Image(),
  night: new Image(),
  green_sky: new Image(),
};
stageBackgrounds.day.src = bgDayAsset.url;
stageBackgrounds.sunset.src = bgSunsetUrl;
stageBackgrounds.night.src = bgNightUrl;
stageBackgrounds.green_sky.src = bgGreenSkyUrl;
const coffeeImg = new Image();
coffeeImg.src = coffeePowerUpUrl;
const henrySprite = new Image();
henrySprite.src = henrySpriteUrl;
const henryActingSprite = new Image();
henryActingSprite.src = henryActingSpriteUrl;
const andreySprite = new Image();
andreySprite.src = andreySpriteUrl;
const andreyDrawingSprite = new Image();
andreyDrawingSprite.src = andreyDrawingSpriteUrl;
const larissaSprite = new Image();
larissaSprite.src = larissaSpriteUrl;
// NOTE: The original davi-sprite.png binary is actually the girl-with-scarf (Isabella),
// and isabella-sprite.png is the Senac boy (Davi). Swap the URLs so each character id
// renders the correct person.
const daviSprite = new Image(); daviSprite.src = isabellaSpriteUrl;
const emilySprite = new Image(); emilySprite.src = emilySpriteUrl;
const isabellaSprite = new Image(); isabellaSprite.src = daviSpriteUrl;
const phoneWeaponImg = new Image();
phoneWeaponImg.src = phoneWeaponUrl;
const ufoBossImg = new Image();
ufoBossImg.src = ufoBossUrl;
const bossUfoCatImg = new Image();
bossUfoCatImg.src = bossUfoCatAsset.url;
const bossDogImg = new Image();
bossDogImg.src = bossDogAsset.url;
const paperParrotImg = new Image();
paperParrotImg.src = paperParrotUrl;
const ceramicPetImg = new Image();
ceramicPetImg.src = ceramicPetUrl;
const ceramicShardImg = new Image();
ceramicShardImg.src = ceramicShardUrl;
const flowerBudImg = new Image();
flowerBudImg.src = flowerBudUrl;
const flowerBloomImg = new Image();
flowerBloomImg.src = flowerBloomUrl;
const seedImg = new Image();
seedImg.src = seedUrl;
const daviBubbleSprite = new Image(); daviBubbleSprite.src = daviBubbleAsset.url;
const isabellaNinjaSprite = new Image(); isabellaNinjaSprite.src = isabellaNinjaAsset.url;
const emilyMicSprite = new Image(); emilyMicSprite.src = emilyMicAsset.url;
const bubbleFxImg = new Image(); bubbleFxImg.src = bubbleFxAsset.url;
const snowflakeFxImg = new Image(); snowflakeFxImg.src = snowflakeFxAsset.url;
const musicNoteImg = new Image(); musicNoteImg.src = musicNoteAsset.url;
const stherPortraitImg = new Image(); stherPortraitImg.src = stherPortraitAsset.url;
const daviSantosPortraitImg = new Image(); daviSantosPortraitImg.src = daviSantosPortraitAsset.url;
const marianeSpriteImg = new Image(); marianeSpriteImg.src = marianeSpriteAsset.url;
const stherSpriteImg = new Image(); stherSpriteImg.src = stherSpriteAsset.url;
const pedroSpriteImg = new Image(); pedroSpriteImg.src = pedroSpriteAsset.url;
const pedroBazookaImg = new Image(); pedroBazookaImg.src = pedroBazookaAsset.url;
const NEW_SHEETS: Record<string, HTMLImageElement> = {};
{
  const defs: [string, string][] = [
    ['joaomiguel', joaoMiguelSheetAsset.url],
    ['bernardo', bernardoSheetAsset.url],
    ['jean', jeanSheetAsset.url],
    ['joaopaulo', joaoPauloSheetAsset.url],
    ['wallace', wallaceSheetAsset.url],
    ['larissa', larissaSheetAsset.url],
    ['violonista', violonistaSheetAsset.url],
    ['calendario', calendarioSheetAsset.url],

  ];
  for (const [k, url] of defs) { const im = new Image(); im.src = url; NEW_SHEETS[k] = im; }
}
const daviSantosSpriteImg = new Image(); daviSantosSpriteImg.src = daviSantosSpriteAsset.url;
const daviSantosTromboneImg = new Image(); daviSantosTromboneImg.src = daviSantosTromboneAsset.url;
const pompomPetImg = new Image(); pompomPetImg.src = pompomPetAsset.url;
const waffleImg = new Image(); waffleImg.src = waffleAsset.url;
const marianeJesterImg = new Image(); marianeJesterImg.src = marianeJesterAsset.url;
const joaoMiguelPajamaImg = new Image(); joaoMiguelPajamaImg.src = joaoMiguelPajamaAsset.url;
const jeanWriterImg = new Image(); jeanWriterImg.src = jeanWriterAsset.url;
const calendarioGuitarImg = new Image(); calendarioGuitarImg.src = calendarioGuitarAsset.url;
const violonistaGuitarImg = new Image(); violonistaGuitarImg.src = violonistaGuitarAsset.url;



export function renderGame(ctx: CanvasRenderingContext2D, state: GameState, remotePlayer?: PlayerSyncData | null, remoteCharacter?: string) {
  const camX = state.cameraX;
  const camY = state.cameraY;

  // Clear canvas fully first
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Dedicated panoramic background per time-of-day (day / sunset / night / green_sky)
  {
    const tod = getActiveLevelTime();
    const dedicatedBg = stageBackgrounds[tod] ?? stageBackgrounds.day;
    if (dedicatedBg.complete && dedicatedBg.naturalWidth > 0) {
      // Use one vertical scale for every panorama. The old short sunset/night/green arts
      // were stretched to twice the day's magnification, which made them look blurry.
      const scaledH = Math.round(CANVAS_HEIGHT * 1.5);
      const scaledW = Math.max(1, Math.round((dedicatedBg.naturalWidth / dedicatedBg.naturalHeight) * scaledH));
      let offset = Math.round(-(camX * 0.25) % scaledW);
      if (offset > 0) offset -= scaledW;
      // Keep the city baseline near the ground instead of leaving a large navy band above it.
      const bgY = stageBackgroundY(CANVAS_HEIGHT);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      for (let x = offset; x < CANVAS_WIDTH; x += scaledW) {
        ctx.drawImage(dedicatedBg, x, bgY, scaledW, scaledH);
      }
      ctx.restore();

      // Turn the panoramic art's flat lower band into a soft, dark abyss. This is
      // painted before the tiles, so solid ground keeps its original colors.
      const cityFloorY = bgY + scaledH * 0.578;
      const abyssStart = Math.max(0, cityFloorY - 28);
      const abyss = ctx.createLinearGradient(0, abyssStart, 0, CANVAS_HEIGHT);
      abyss.addColorStop(0, 'rgba(5, 7, 15, 0)');
      abyss.addColorStop(0.2, 'rgba(5, 7, 15, 0.78)');
      abyss.addColorStop(1, 'rgba(5, 7, 15, 1)');
      ctx.fillStyle = abyss;
      ctx.fillRect(0, abyssStart, CANVAS_WIDTH, CANVAS_HEIGHT - abyssStart);
    } else if (cityBg.complete && cityBg.naturalWidth > 0) {
      const bgH = cityBg.naturalHeight;
      const bgScale = Math.max(CANVAS_HEIGHT / bgH, 1.2);
      const scaledW = cityBg.naturalWidth * bgScale;
      const scaledH = bgH * bgScale;
      let offset = -(camX * 0.3) % scaledW;
      if (offset > 0) offset -= scaledW;
      const bgY = Math.max(CANVAS_HEIGHT - scaledH, stageBackgroundY(CANVAS_HEIGHT));
      for (let x = offset; x < CANVAS_WIDTH; x += scaledW) {
        ctx.drawImage(cityBg, x, bgY, scaledW, scaledH);
      }
    } else {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      skyGrad.addColorStop(0, COLORS.skyTop);
      skyGrad.addColorStop(1, COLORS.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
  }

  ctx.save();
  ctx.translate(-camX, -camY);

  // Tiles
  const startCol = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
  const endCol = Math.min(state.levelWidth, Math.ceil((camX + CANVAS_WIDTH) / TILE_SIZE) + 1);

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
    } else if (pu.type === 'coffee') {
      drawCoffee(ctx, pu.x, pu.y);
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
    const frozen = !!(enemy.frozenFrames && enemy.frozenFrames > 0);
    if (frozen) {
      ctx.save();
      ctx.filter = 'hue-rotate(180deg) saturate(2) brightness(1.1)';
    }
    if (enemy.type === 'goomba' || enemy.type === 'alien_cat') {
      drawCatSprite(ctx, enemyCatImg, enemy.x, enemy.y, enemy.width, enemy.height, enemy.walkDir === 1, true);
    } else if (enemy.type === 'car') {
      drawCar(ctx, enemy.x, enemy.y, enemy.width, enemy.height, enemy.vx >= 0 ? 1 : -1);
    } else if (enemy.type === 'red_cat') {
      const hopping = !!enemy.isHopping;
      drawCatSprite(ctx, hopping ? redCatJumpImg : redCatSitImg, enemy.x, enemy.y, enemy.width, enemy.height, enemy.walkDir === 1, hopping);
    } else if (enemy.type === 'yellow_cat') {
      drawCatSprite(ctx, yellowCatImg, enemy.x, enemy.y, enemy.width, enemy.height, enemy.walkDir === 1, true);
    } else if (enemy.type === 'robot_cat') {
      drawCatSprite(ctx, robotCatImg, enemy.x, enemy.y, enemy.width, enemy.height, enemy.walkDir === 1, true);

      // glowing eyes charge
      const t = (enemy.laserTimer || 0) / 110;
      ctx.globalAlpha = 0.4 + 0.6 * t;
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(enemy.x + enemy.width / 2 + (enemy.walkDir === 1 ? 8 : -8), enemy.y + enemy.height * 0.3, 3 + 3 * t, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (enemy.type === 'ai' && enemy.aiSpriteUrl) {
      const img = getAISprite(enemy.aiSpriteUrl);
      const flip = enemy.walkDir === -1;
      if (img.complete && img.naturalWidth > 0) {
        ctx.save();
        if (flip) { ctx.translate(enemy.x + enemy.width, enemy.y); ctx.scale(-1, 1); }
        else { ctx.translate(enemy.x, enemy.y); }
        ctx.drawImage(img, 0, 0, enemy.width, enemy.height);
        ctx.restore();
      } else {
        ctx.fillStyle = '#9333ea';
        ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
      }
    }

    if (frozen) {
      // ice cube overlay
      ctx.fillStyle = 'rgba(180,220,255,0.35)';
      ctx.fillRect(enemy.x - 4, enemy.y - 4, enemy.width + 8, enemy.height + 8);
      ctx.strokeStyle = '#bfe4ff'; ctx.lineWidth = 2;
      ctx.strokeRect(enemy.x - 4, enemy.y - 4, enemy.width + 8, enemy.height + 8);
      ctx.restore();
    }
    if (state.paperParrot && state.paperParrot.active && !enemy.isDead && enemy.type !== 'car' && enemy.type !== 'robot_cat') {
      drawTargetReticle(ctx, enemy.x + enemy.width / 2, enemy.y + enemy.height / 2,
        state.paperParrot.targetEnemyIndex !== null && state.enemies[state.paperParrot.targetEnemyIndex] === enemy);
    }
  });

  // Robot cat lasers
  (state.lasers || []).forEach(l => {
    ctx.save();
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#a5f3fc';
    ctx.fillRect(l.x - (l.vx > 0 ? 18 : 0), l.y - 2, 18, 4);
    ctx.restore();
  });

  // Boss UFO with the alien cat inside
  if (state.boss && state.boss.active) {
    const b = state.boss;
    const bw = 140, bh = 88;
    const img = bossUfoCatImg.complete && bossUfoCatImg.naturalWidth > 0 ? bossUfoCatImg : ufoBossImg;

    // Kittens thrown by the boss
    b.cats.forEach(c => {
      const catImg = enemyCatImg.complete && enemyCatImg.naturalWidth > 0 ? enemyCatImg : null;
      ctx.save();
      if (c.mode === 'rising') { ctx.shadowColor = '#c084fc'; ctx.shadowBlur = 14; }
      if (catImg) ctx.drawImage(catImg, c.x, c.y, c.width, c.height);
      else { ctx.fillStyle = '#a855f7'; ctx.fillRect(c.x, c.y, c.width, c.height); }
      ctx.restore();
    });

    // Green fire / heavy orbs
    b.orbs.forEach(o => {
      ctx.save();
      if (o.kind === 'fire') {
        ctx.shadowColor = '#4ade80'; ctx.shadowBlur = 16;
        const grd = ctx.createRadialGradient(o.x, o.y, 2, o.x, o.y, 12);
        grd.addColorStop(0, '#eaffea'); grd.addColorStop(0.5, '#4ade80'); grd.addColorStop(1, '#065f46');
        ctx.fillStyle = grd;
        ctx.beginPath(); ctx.arc(o.x, o.y, 12, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#475569';
        ctx.beginPath(); ctx.arc(o.x, o.y, 18, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.arc(o.x - 5, o.y - 4, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(o.x + 4, o.y - 5, 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });

    ctx.save();
    if (b.hitInvincible > 0 && Math.floor(b.hitInvincible / 4) % 2 === 0) ctx.globalAlpha = 0.4;
    ctx.drawImage(img, b.x - bw / 2, b.y - bh / 2, bw, bh);
    ctx.restore();

    // Captured dog crying for help between stages
    if (b.dogTimer > 0 && bossDogImg.complete && bossDogImg.naturalWidth > 0) {
      const dy = b.y - 70 + Math.sin(Date.now() / 200) * 4;
      ctx.drawImage(bossDogImg, b.x + 40, dy, 52, 52);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SOCORRO!', b.x + 66, dy - 6);
    }

    // Boss HP bar: top of screen, 3 notches (one per stage)
    {
      const bx = state.cameraX + CANVAS_WIDTH / 2 - 160, by = state.cameraY + 30, bwid = 320;
      ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(bx - 4, by - 4, bwid + 8, 22);
      ctx.fillStyle = '#3f0d0d'; ctx.fillRect(bx, by, bwid, 14);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(bx, by, bwid * Math.max(0, b.hp) / 9, 14);
      ctx.fillStyle = '#fff';
      for (let i = 1; i < 3; i++) ctx.fillRect(bx + (bwid * i) / 3 - 1.5, by - 3, 3, 20);
      ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
      ctx.fillText('CHEFE ALIENÍGENA', bx + bwid / 2, by - 8);
    }

    if (b.introTimer > 0) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 22px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CHEFE ALIENÍGENA!', state.cameraX + CANVAS_WIDTH / 2, state.cameraY + 80);
    }
  }

  // Larissa: ceramic shards on the ground
  state.ceramicShards.forEach(s => {
    if (ceramicShardImg.complete && ceramicShardImg.naturalWidth > 0) {
      const sz = 22;
      ctx.save();
      ctx.translate(s.x, s.y);
      if (!s.grounded) ctx.rotate(s.life * 0.15);
      ctx.drawImage(ceramicShardImg, -sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    } else {
      ctx.fillStyle = '#a37b4f';
      ctx.fillRect(s.x - 6, s.y - 6, 12, 12);
    }
  });

  // Larissa: flowers (bud -> bloom)
  state.flowers.forEach(f => {
    const img = f.bloomed ? flowerBloomImg : flowerBudImg;
    if (img.complete && img.naturalWidth > 0) {
      const aspect = img.naturalWidth / img.naturalHeight;
      const h = f.bloomed ? 36 : 28;
      const w = h * aspect;
      // small pop scale on bloom
      const t = Math.min(1, f.phase / 60);
      const scale = f.bloomed ? 1 + Math.sin(f.phase * 0.15) * 0.04 : t;
      ctx.drawImage(img, f.x - (w * scale) / 2, f.y - h * scale, w * scale, h * scale);
    }
  });

  // Larissa: flying seeds
  state.seeds.forEach(sd => {
    if (seedImg.complete && seedImg.naturalWidth > 0) {
      const sz = 14;
      ctx.save();
      ctx.translate(sd.x, sd.y);
      ctx.rotate(Math.atan2(sd.vy, sd.vx) + Math.PI / 2);
      ctx.drawImage(seedImg, -sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    } else {
      ctx.fillStyle = '#5b3a1e';
      ctx.fillRect(sd.x - 3, sd.y - 5, 6, 10);
    }
  });

  // Larissa: ceramic pet (vase) — 3-frame horizontal sheet: idle, walk, jump
  if (state.ceramicPet) {
    const pet = state.ceramicPet;
    if (ceramicPetImg.complete && ceramicPetImg.naturalWidth > 0) {
      const frameW = ceramicPetImg.naturalWidth / 3;
      const frameH = ceramicPetImg.naturalHeight;
      let frameIdx = 0;
      if (!pet.isGrounded) frameIdx = 2;
      else if (Math.abs(pet.vx) > 0.4) frameIdx = 1;
      const drawH = 72;
      const drawW = drawH * (frameW / frameH);
      ctx.save();
      ctx.translate(pet.x, 0);
      if (pet.facing === 1) ctx.scale(-1, 1);
      // pet.y is the feet anchor; small overhang so the base sinks onto the brown ground line
      const petFootOverhang = 6;
      ctx.drawImage(ceramicPetImg, frameIdx * frameW, 0, frameW, frameH,
        -drawW / 2, pet.y - drawH + petFootOverhang, drawW, drawH);
      ctx.restore();
    } else {
      ctx.fillStyle = '#c9a87a';
      ctx.fillRect(pet.x - 14, pet.y - 28, 28, 28);
    }
  }

  // Davi: soap bubbles (and captured coin)
  state.soapBubbles.forEach(b => {
    const cx = b.x + b.width / 2;
    const cy = b.y + b.height / 2;
    if (bubbleFxImg.complete && bubbleFxImg.naturalWidth > 0) {
      ctx.globalAlpha = b.captured ? 0.95 : 0.85;
      // Slight padding so the bubble sprite isn't visually clipped at the edges
      const pad = 6;
      ctx.drawImage(bubbleFxImg, b.x - pad, b.y - pad, b.width + pad * 2, b.height + pad * 2);
      ctx.globalAlpha = 1;
    } else {
      ctx.strokeStyle = '#7ec3ff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, b.width / 2, 0, Math.PI * 2); ctx.stroke();
    }
    if (b.captured) {
      // Coin inside
      ctx.fillStyle = '#FFD700';
      ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#DAA520';
      ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill();
    }
  });

  // Isabella: ice shots
  state.iceShots.forEach(s => {
    if (snowflakeFxImg.complete && snowflakeFxImg.naturalWidth > 0) {
      const sz = 22;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate((Date.now() / 60 + s.x) * 0.05);
      ctx.drawImage(snowflakeFxImg, -sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    } else {
      ctx.fillStyle = '#bfe4ff';
      ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, Math.PI * 2); ctx.fill();
    }
  });

  // Pedro: homing star rockets
  state.starShots.forEach(sh => {
    if (sh.note) {
      ctx.save();
      ctx.shadowColor = 'rgba(56,189,248,0.9)';
      ctx.shadowBlur = 16;
      if (musicNoteImg.complete && musicNoteImg.naturalWidth > 0) {
        ctx.drawImage(musicNoteImg, sh.x - 14, sh.y - 14, 28, 28);
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(sh.x, sh.y, 9, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.rotate(sh.spin);
    ctx.shadowColor = 'rgba(251,191,36,0.9)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 12 : 5;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  });

  // Emily: 3 music notes orbiting in a wide, fast ring AROUND her (not inside)
  if (state.coffeeActive && state.selectedCharacter === 'emily' && state.player.power === 'singer') {
    const t = Date.now() / 320; // slower, matches engine
    const cx = state.player.x + state.player.width / 2;
    const cy = state.player.y + state.player.height / 2 - 6;
    const R = 70; // perfect circle
    for (let i = 0; i < 3; i++) {
      const a = t + (i * Math.PI * 2) / 3;
      const ox = cx + Math.cos(a) * R;
      const oy = cy + Math.sin(a) * R;
      if (musicNoteImg.complete && musicNoteImg.naturalWidth > 0) {
        const sz = 24;
        ctx.drawImage(musicNoteImg, ox - sz / 2, oy - sz / 2, sz, sz);
      } else {
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(ox - 4, oy - 8, 4, 12);
        ctx.beginPath(); ctx.arc(ox - 4, oy + 4, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
  }






  // Paper parrot (Andrey ability)
  if (state.paperParrot && state.paperParrot.active) {
    drawPaperParrot(ctx, state.paperParrot.x, state.paperParrot.y, state.paperParrot.facing);
  }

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

  // Sther's pom pet (immortal follower)
  if (state.pomPet && pompomPetImg.complete && pompomPetImg.naturalWidth > 0) {
    const pet = state.pomPet;
    const frameW = pompomPetImg.naturalWidth / 3;
    const frameH = pompomPetImg.naturalHeight;
    let idx = 0;
    if (!pet.isGrounded) idx = 2;
    else if (Math.abs(pet.vx) > 0.4) idx = 1;
    const drawH = 52;
    const drawW = drawH * (frameW / frameH);
    // pet.y is the feet anchor — align sprite feet to the ground.
    const petDrawY = pet.y - drawH + 4;
    ctx.save();
    ctx.translate(pet.x, 0);
    if (pet.facing === -1) ctx.scale(-1, 1);
    ctx.drawImage(pompomPetImg, idx * frameW, 0, frameW, frameH,
      -drawW / 2, petDrawY, drawW, drawH);
    ctx.restore();

  }

  // Music note drops (Davi Santos)
  state.musicDrops.forEach(m => {
    if (m.collected) return;
    if (musicNoteImg.complete && musicNoteImg.naturalWidth > 0) {
      const sz = 24;
      const bob = m.grounded ? Math.sin(Date.now() / 200 + m.x) * 3 : 0;
      ctx.drawImage(musicNoteImg, m.x - sz / 2, m.y - sz / 2 + bob, sz, sz);
    }
  });

  // Waffle drops (Sther)
  state.waffleDrops.forEach(w => {
    if (w.collected) return;
    if (waffleImg.complete && waffleImg.naturalWidth > 0) {
      const sz = 26;
      const bob = w.grounded ? Math.sin(Date.now() / 200 + w.x) * 3 : 0;
      ctx.drawImage(waffleImg, w.x - sz / 2, w.y - sz / 2 + bob, sz, sz);
    }
  });

  // Waffle shots (Sther projectile)
  state.waffleShots.forEach(s => {
    if (!s.active) return;
    if (waffleImg.complete && waffleImg.naturalWidth > 0) {
      const sz = 26;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate((Date.now() / 60) * 0.3);
      ctx.drawImage(waffleImg, -sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    }
  });

  // Sound rings (Davi Santos trombone)
  state.soundRings.forEach(r => {
    const alpha = Math.max(0, r.life / r.maxLife);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 215, 100, ${alpha})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.7})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius * 0.85, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  // Bernardo: homing phones
  state.phoneDrones.forEach(d => {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(Math.sin(d.spin) * 0.4);
    ctx.shadowColor = 'rgba(56,189,248,0.9)'; ctx.shadowBlur = 12;
    ctx.fillStyle = '#111827';
    ctx.fillRect(-9, -16, 18, 32);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-7, -13, 14, 22);
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(-3, 11, 6, 2);
    ctx.restore();
  });

  // Calendário: rain while the storm special is active
  if (state.coffeeActive && state.player.power === 'storm') {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.translate(camX, camY);
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const t = ((state as any)._rainT = ((state as any)._rainT ?? 0) + 1);
    for (let i = 0; i < 90; i++) {
      const rx = ((i * 137 + t * 9) % (CANVAS_WIDTH + 60)) - 30;
      const ry = ((i * 211 + t * 16) % (CANVAS_HEIGHT + 40)) - 20;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 12);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Jean: alphabet rain
  ((state as any)._bolts || []).forEach((b: any) => {
    ctx.save();
    ctx.globalAlpha = Math.min(1, b.t / 10);
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 5; ctx.shadowColor = '#facc15'; ctx.shadowBlur = 20;
    ctx.beginPath();
    let x = b.x, y = camY - 10;
    ctx.moveTo(x, y);
    while (y < b.y) { y += 28; x = b.x + (Math.random() - 0.5) * 30; ctx.lineTo(x, Math.min(y, b.y)); }
    ctx.stroke();
    ctx.beginPath(); ctx.arc(b.x, b.y, 110 * (1 - b.t / 18) + 10, 0, Math.PI * 2);
    ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  });
  state.alphabetLetters.forEach(l => {
    ctx.save();
    ctx.translate(l.x, l.y);
    ctx.rotate(l.rot);
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1f2937';
    ctx.strokeText(l.ch, 0, 0);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(l.ch, 0, 0);
    ctx.restore();
  });

  // João Miguel: sleeping Z's over every enemy
  if (state.coffeeActive && state.player.power === 'pajama') {
    const t = Date.now() / 400;
    state.enemies.forEach((e, i) => {
      if (e.isDead) return;
      for (let k = 0; k < 3; k++) {
        const ph = (t + i * 0.4 + k * 0.33) % 1;
        ctx.save();
        ctx.globalAlpha = 1 - ph;
        ctx.font = `bold ${14 + k * 5}px monospace`;
        ctx.fillStyle = '#e0e7ff';
        ctx.strokeStyle = '#3730a3';
        ctx.lineWidth = 3;
        const zx = e.x + e.width / 2 + 10 + ph * 16;
        const zy = e.y - 6 - ph * 34;
        ctx.strokeText('Z', zx, zy);
        ctx.fillText('Z', zx, zy);
        ctx.restore();
      }
    });
  }

  // Player
  drawPlayer(ctx, state);

  // Remote player (multiplayer)
  if (remotePlayer && !remotePlayer.isDead) {
    drawRemotePlayer(ctx, remotePlayer, remoteCharacter || 'jp');
  }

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

  // João Paulo: frozen-time blue overlay
  if (state.teleportFrozen) {
    ctx.save();
    ctx.fillStyle = 'rgba(56,140,255,0.30)';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.strokeStyle = 'rgba(103,232,249,0.8)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, ctx.canvas.width - 4, ctx.canvas.height - 4);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 22px "Public Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`TOQUE PARA TELEPORTAR (${state.teleportsLeft})`, ctx.canvas.width / 2, 60);
    ctx.restore();
  }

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
    case 'pipe_tr':
    case 'pipe_bl':
    case 'pipe_br':
      // Pipes removed - render as empty
      break;
    case 'flag_pole':
    case 'flag_top':
      // Flag removed - render as empty
      break;
    case 'star':
      // Draw a golden rotating star
      const time = Date.now() / 500;
      const glow = 0.7 + 0.3 * Math.sin(Date.now() / 200);
      ctx.save();
      ctx.translate(x + TILE_SIZE / 2, y + TILE_SIZE / 2);
      ctx.rotate(time);
      ctx.globalAlpha = glow;
      // Outer glow
      ctx.fillStyle = '#FFD700';
      ctx.shadowColor = '#FFD700';
      ctx.shadowBlur = 15;
      drawStarShape(ctx, 0, 0, TILE_SIZE * 0.45, TILE_SIZE * 0.2, 5);
      ctx.shadowBlur = 0;
      // Inner bright
      ctx.fillStyle = '#FFF8DC';
      drawStarShape(ctx, 0, 0, TILE_SIZE * 0.25, TILE_SIZE * 0.1, 5);
      ctx.globalAlpha = 1;
      ctx.restore();
      break;
    case 'spring':
      if (springImg.complete && springImg.naturalWidth > 0) {
        // Sprite has ~10% empty space below; shift down so it sits on ground
        const offset = TILE_SIZE * 0.1;
        ctx.drawImage(springImg, x, y + offset, TILE_SIZE, TILE_SIZE);
      } else {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(x + 6, y + 12, TILE_SIZE - 12, TILE_SIZE - 14);
      }
      break;
    case 'spikes':
      if (spikesImg.complete && spikesImg.naturalWidth > 0) {
        ctx.drawImage(spikesImg, x, y, TILE_SIZE, TILE_SIZE);
      } else {
        ctx.fillStyle = '#9ca3af';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(x + i * 12, y + TILE_SIZE);
          ctx.lineTo(x + i * 12 + 6, y + TILE_SIZE - 24);
          ctx.lineTo(x + i * 12 + 12, y + TILE_SIZE);
          ctx.fill();
        }
      }
      break;
    case 'boss_trigger':
      ctx.fillStyle = '#1a1a2e';
      ctx.fillRect(x + 8, y + 8, TILE_SIZE - 16, TILE_SIZE - 16);
      ctx.fillStyle = '#fff';
      ctx.font = `${TILE_SIZE * 0.7}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('💀', x + TILE_SIZE / 2, y + TILE_SIZE / 2);
      break;
  }
}

function drawStarShape(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number, points: number) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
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

function drawCoffee(ctx: CanvasRenderingContext2D, x: number, y: number) {
  if (coffeeImg.complete && coffeeImg.naturalWidth > 0) {
    const size = TILE_SIZE * 1.2;
    ctx.drawImage(coffeeImg, x + (TILE_SIZE - size) / 2, y + (TILE_SIZE - size) / 2, size, size);
  } else {
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(x + TILE_SIZE * 0.2, y + TILE_SIZE * 0.3, TILE_SIZE * 0.6, TILE_SIZE * 0.5);
    ctx.fillStyle = '#D2691E';
    ctx.fillRect(x + TILE_SIZE * 0.25, y + TILE_SIZE * 0.35, TILE_SIZE * 0.5, TILE_SIZE * 0.2);
  }
}

function drawGoomba(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, walkBack = false) {
  // Use the same sprite, flipped horizontally when walking back
  const sheet = enemyCatImg;
  if (sheet.complete && sheet.naturalWidth > 0) {
    const catW = w * 2.0;
    const catH = h * 1.5;
    const footOffset = catH * 0.25;
    const dx = x - w * 0.5;
    const dy = y + h - catH + footOffset;
    if (walkBack) {
      ctx.save();
      ctx.translate(dx + catW / 2, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(sheet, 0, 0, sheet.naturalWidth, sheet.naturalHeight, -catW / 2, dy, catW, catH);
      ctx.restore();
    } else {
      ctx.drawImage(sheet, 0, 0, sheet.naturalWidth, sheet.naturalHeight, dx, dy, catW, catH);
    }
  } else {
    ctx.fillStyle = COLORS.goomba;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h - w / 2, w / 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, facing: 1 | -1) {
  if (carEnemyImg.complete && carEnemyImg.naturalWidth > 0) {
    // Use only the first frame and mirror it. Default art faces LEFT, so to render
    // the car facing right we must flip horizontally.
    const frameW = carEnemyImg.naturalWidth / 2;
    const frameH = carEnemyImg.naturalHeight;
    const drawW = w * 1.6;
    const drawH = h * 1.6;
    // Empty space below content ≈ 0.377 of frame height — subtract so wheels touch ground
    const footOffset = drawH * 0.377;
    const dx = x + w / 2 - drawW / 2;
    const dy = y + h - drawH + footOffset;
    if (facing === 1) {
      ctx.save();
      ctx.translate(dx + drawW / 2, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(carEnemyImg, 0, 0, frameW, frameH, -drawW / 2, dy, drawW, drawH);
      ctx.restore();
    } else {
      ctx.drawImage(carEnemyImg, 0, 0, frameW, frameH, dx, dy, drawW, drawH);
    }
  } else {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(x, y + h * 0.3, w, h * 0.7);
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, state: GameState) {
  const p = state.player;

  // Fixed visual size for all forms; collision stays independent
  const FIXED_DRAW_H = 70;
  const HENRY_DRAW_H = 84;
  const ANDREY_DRAW_H = 84;

  // Ground alignment per-frame
  const FOOT_GROUND_OVERHANG = 4;
  const PLAYER_FOOT_MARGIN_RATIO = [40 / 900, 40 / 900, 40 / 900] as const;
  const HENRY_FOOT_MARGIN_RATIO = [12 / 187, 12 / 187, 27 / 187] as const;
  const HENRY_ACTING_FOOT_MARGIN_RATIO = [5 / 188, 5 / 188, 10 / 188] as const;
  const ANDREY_BASE_FOOT_MARGIN_RATIO = [4 / 188, 6 / 188, 9 / 188] as const;
  const ANDREY_FOOT_MARGIN_RATIO = [7 / 187, 7 / 187, 9 / 187] as const;
  // Larissa shares the same proportions as Andrey
  const LARISSA_FOOT_MARGIN_RATIO = [0.20, 0.21, 0.28] as const;
  const RITUAL_FOOT_MARGIN_RATIO = [42 / 623, 37 / 623, 37 / 623] as const;

  // Coffee ritual animation (JP only - Hennry uses instant smoke)
  if (state.coffeeTransforming) {
    const isHenryTransform = state.selectedCharacter === 'henry' || state.selectedCharacter === 'jp';
    
    if (isHenryTransform) {
      // Hennry & João: skip coffee ritual sheet and keep normal sprite
      // (don't return early - fall through to normal sprite drawing below)
    } else if (coffeeRitualSprite.complete && coffeeRitualSprite.naturalWidth > 0) {
      const frameW = coffeeRitualSprite.naturalWidth / 3;
      const phase = Math.max(0, Math.min(2, state.coffeeTransformPhase));

      const drawH = FIXED_DRAW_H;
      const drawW = drawH * (frameW / coffeeRitualSprite.naturalHeight);
      const drawX = p.x + p.width / 2 - drawW / 2;
      const ritualFootOffset = drawH * RITUAL_FOOT_MARGIN_RATIO[phase] + FOOT_GROUND_OVERHANG;
      const drawY = p.y + p.height - drawH + ritualFootOffset;

      ctx.save();
      if (p.facing === -1) {
        ctx.translate(p.x + p.width / 2, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(coffeeRitualSprite, phase * frameW, 0, frameW, coffeeRitualSprite.naturalHeight, -drawW / 2, drawY, drawW, drawH);
      } else {
        ctx.drawImage(coffeeRitualSprite, phase * frameW, 0, frameW, coffeeRitualSprite.naturalHeight, drawX, drawY, drawW, drawH);
      }
      ctx.restore();
      return;
    }
  }

  // Coffee form reuses the base sprite to avoid white backgrounds/edges
  const coffeeFormActive = state.coffeeActive;
  const isHenry = state.selectedCharacter === 'henry';
  const isAndrey = state.selectedCharacter === 'andrey';
  const isLarissa = state.selectedCharacter === 'larissa';
  const isDavi = state.selectedCharacter === 'davi';
  const isEmily = state.selectedCharacter === 'emily';
  const isIsabella = state.selectedCharacter === 'isabella';
  const isActing = isHenry && coffeeFormActive;
  const isDrawing = isAndrey && coffeeFormActive;
  const sprite = isHenry
    ? (isActing && henryActingSprite.complete && henryActingSprite.naturalWidth > 0 ? henryActingSprite : henrySprite)
    : isAndrey
      ? (isDrawing && andreyDrawingSprite.complete && andreyDrawingSprite.naturalWidth > 0 ? andreyDrawingSprite : andreySprite)
      : isLarissa ? larissaSprite
      : isDavi
        ? (coffeeFormActive && daviBubbleSprite.complete && daviBubbleSprite.naturalWidth > 0 ? daviBubbleSprite : daviSprite)
      : isEmily
        ? (coffeeFormActive && emilyMicSprite.complete && emilyMicSprite.naturalWidth > 0 ? emilyMicSprite : emilySprite)
      : isIsabella
        ? (coffeeFormActive && isabellaNinjaSprite.complete && isabellaNinjaSprite.naturalWidth > 0 ? isabellaNinjaSprite : isabellaSprite)
      : playerSprite;
  const isCustomSprite = isHenry || isAndrey || isLarissa || isDavi || isEmily || isIsabella;

  if (p.isDead) {
    // Pick the right sprite for the character so death doesn't turn them into JP
    let deathSheet: HTMLImageElement = sprite;
    let deathH = isAndrey ? ANDREY_DRAW_H : (isCustomSprite ? HENRY_DRAW_H : FIXED_DRAW_H);
    if (state.selectedCharacter === 'sther') { deathSheet = stherSpriteImg; deathH = 110; }
    if (state.selectedCharacter === 'pedro') { deathSheet = pedroSpriteImg; deathH = 96; }
    else if (state.selectedCharacter === 'davisantos') { deathSheet = daviSantosSpriteImg; deathH = 96; }
    else if (state.selectedCharacter === 'mariane') { deathSheet = marianeSpriteImg; deathH = 96; }
    else if (NEW_SHEETS[state.selectedCharacter]) { deathSheet = NEW_SHEETS[state.selectedCharacter]; deathH = 84; }
    if (deathSheet.complete && deathSheet.naturalWidth > 0) {
      ctx.save();
      ctx.translate(p.x + p.width / 2, p.y + p.height / 2);
      ctx.rotate(Math.PI);
      const frameW = deathSheet.naturalWidth / 3;
      const drawW = deathH * (frameW / deathSheet.naturalHeight);
      ctx.drawImage(deathSheet, 0, 0, frameW, deathSheet.naturalHeight, -drawW / 2, -deathH / 2, drawW, deathH);
      ctx.restore();
    }
    return;
  }

  // Skip invulnerability blink during trombone so Davi Santos stays visible while playing.
  const tromboneBlinkSkip = state.selectedCharacter === 'davisantos' && state.tromboneAnimFrame > 0;
  if (!tromboneBlinkSkip && p.invincibleFrames > 0 && Math.floor(p.invincibleFrames / 4) % 2 === 0) {
    return;
  }

  // Sther / Davi Santos: 3-frame sprite sheets (idle, walk, jump), like everyone else.
  // Davi Santos: while `tromboneAnimFrame > 0`, render a SINGLE static trombone sprite.
  if (state.selectedCharacter === 'sther' || state.selectedCharacter === 'davisantos') {
    const isSther = state.selectedCharacter === 'sther';
    const tromboneActive = !isSther && state.tromboneAnimFrame > 0;

    if (tromboneActive && daviSantosTromboneImg.complete && daviSantosTromboneImg.naturalWidth > 0) {
      // Single-frame trombone sprite — keep same body size as normal sprite (96 tall)
      // so switching to trombone doesn't visually enlarge Davi Santos.
      const img = daviSantosTromboneImg;
      const drawH = 96; // same as normal sprite
      const drawW = drawH * (img.naturalWidth / img.naturalHeight);
      const footOffset = drawH * 0.20 + FOOT_GROUND_OVERHANG; // same anchor as normal
      const drawY = p.y + p.height - drawH + footOffset;
      const bob = Math.sin(performance.now() / 140) * 1;
      ctx.save();
      if (p.facing === -1) {
        ctx.translate(p.x + p.width / 2, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, -drawW / 2, drawY + bob, drawW, drawH);
      } else {
        ctx.drawImage(img, p.x + p.width / 2 - drawW / 2, drawY + bob, drawW, drawH);
      }
      ctx.restore();
      return;
    }

    const sheet = isSther ? stherSpriteImg : daviSantosSpriteImg;
    if (sheet.complete && sheet.naturalWidth > 0) {
      const frameW = sheet.naturalWidth / 3;
      let frameIdx = 0;
      if (!p.isGrounded) {
        frameIdx = 2;
      } else if (Math.abs(p.vx) > 0.5) {
        frameIdx = 1;
      }
      const drawH = isSther ? 110 : 96;
      const drawW = drawH * (frameW / sheet.naturalHeight);
      const footOffset = drawH * 0.20 + FOOT_GROUND_OVERHANG;
      const drawY = p.y + p.height - drawH + footOffset;
      ctx.save();
      if (p.facing === -1) {
        ctx.translate(p.x + p.width / 2, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(sheet, frameIdx * frameW, 0, frameW, sheet.naturalHeight, -drawW / 2, drawY, drawW, drawH);
      } else {
        ctx.drawImage(sheet, frameIdx * frameW, 0, frameW, sheet.naturalHeight, p.x + p.width / 2 - drawW / 2, drawY, drawW, drawH);
      }
      ctx.restore();
    }
    return;
  }


  // Pedro: 3-frame sheet; swaps to bazooka sheet while he carries rockets.
  if (state.selectedCharacter === 'pedro') {
    const hasBazooka = state.pedroAmmo > 0 && pedroBazookaImg.complete && pedroBazookaImg.naturalWidth > 0;
    const sheet = hasBazooka ? pedroBazookaImg : pedroSpriteImg;
    if (sheet.complete && sheet.naturalWidth > 0) {
      const frameW = sheet.naturalWidth / 3;
      let frameIdx = 0;
      if (!p.isGrounded) frameIdx = 2;
      else if (Math.abs(p.vx) > 0.5) frameIdx = 1;
      // Pedro's sheet is tightly cropped: no empty space under his feet,
      // so anchor his feet directly on the ground (no 20% offset) and keep
      // him the same height as the rest of the roster.
      const drawH = 84;
      const drawW = drawH * (frameW / sheet.naturalHeight);
      const drawY = p.y + p.height - drawH + FOOT_GROUND_OVERHANG;
      ctx.save();
      if (p.facing === -1) {
        ctx.translate(p.x + p.width / 2, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(sheet, frameIdx * frameW, 0, frameW, sheet.naturalHeight, -drawW / 2, drawY, drawW, drawH);
      } else {
        ctx.drawImage(sheet, frameIdx * frameW, 0, frameW, sheet.naturalHeight, p.x + p.width / 2 - drawW / 2, drawY, drawW, drawH);
      }
      ctx.restore();
    }
    return;
  }

  // João Miguel / Bernardo / Jean / João Paulo / Wallace: shared 3-frame sheets.
  let newSheet = NEW_SHEETS[state.selectedCharacter];
  if (newSheet) {
    // Super forms: João Miguel pajama, Jean writer (book + pencil)
    if (state.coffeeActive && p.power === 'pajama' && joaoMiguelPajamaImg.complete && joaoMiguelPajamaImg.naturalWidth > 0) newSheet = joaoMiguelPajamaImg;
    if (state.coffeeActive && p.power === 'writer' && jeanWriterImg.complete && jeanWriterImg.naturalWidth > 0) newSheet = jeanWriterImg;
    if (state.coffeeActive && p.power === 'guitar' && violonistaGuitarImg.complete && violonistaGuitarImg.naturalWidth > 0) newSheet = violonistaGuitarImg;
    if (state.coffeeActive && p.power === 'storm' && calendarioGuitarImg.complete && calendarioGuitarImg.naturalWidth > 0) newSheet = calendarioGuitarImg;
    if (newSheet.complete && newSheet.naturalWidth > 0) {

      const frameW = newSheet.naturalWidth / 3;
      let frameIdx = 0;
      if (!p.isGrounded) frameIdx = 2;
      else if (Math.abs(p.vx) > 0.5) frameIdx = 1;
      // Théo's sheet is cropped tighter than the others: his character fills ~60% of the
      // frame vs ~74%, so scale him up to match everyone's on-screen body height.
      const isTheo = state.selectedCharacter === 'violonista';
      const drawH = isTheo ? 104 : 84;
      const drawW = drawH * (frameW / newSheet.naturalHeight);
      // Sheets have empty space below the shoes — compensate so feet touch ground.
      const theoFootRatios = [0.036, 0.036, 0.078] as const;
      const footRatio = isTheo
        ? theoFootRatios[frameIdx]
        : state.selectedCharacter === 'larissa' ? 0.20 : state.selectedCharacter === 'calendario' ? 0.10 : 0.14;
      const footOffset = drawH * footRatio + FOOT_GROUND_OVERHANG;

      const drawY = p.y + p.height - drawH + footOffset;
      ctx.save();
      if (state.coffeeActive) {
        const glow: Record<string, string> = {
          pajama: 'rgba(165,180,252,0.95)',
          phonecall: 'rgba(56,189,248,0.95)',
          writer: 'rgba(251,191,36,0.95)',
          teleport: 'rgba(103,232,249,0.95)',
          speedster: 'rgba(74,222,128,0.95)',
          guitar: 'rgba(251,146,60,0.95)',
          storm: 'rgba(253,224,71,0.95)',
        };
        const g = glow[p.power];
        if (g) { ctx.shadowColor = g; ctx.shadowBlur = 18 + 6 * Math.sin(Date.now() / 120); }
      }
      if (p.facing === -1) {
        ctx.translate(p.x + p.width / 2, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(newSheet, frameIdx * frameW, 0, frameW, newSheet.naturalHeight, -drawW / 2, drawY, drawW, drawH);
      } else {
        ctx.drawImage(newSheet, frameIdx * frameW, 0, frameW, newSheet.naturalHeight, p.x + p.width / 2 - drawW / 2, drawY, drawW, drawH);
      }
      ctx.restore();
    }
    return;
  }


  // Mariane: 3-frame sprite sheet. During jester super, swap to jester sheet + glow.
  if (state.selectedCharacter === 'mariane') {
    const jesterActive = state.coffeeActive && p.power === 'jester';
    const sheet = jesterActive && marianeJesterImg.complete && marianeJesterImg.naturalWidth > 0
      ? marianeJesterImg
      : marianeSpriteImg;
    if (sheet.complete && sheet.naturalWidth > 0) {
      const frameW = sheet.naturalWidth / 3;
      let frameIdx = 0;
      if (!p.isGrounded) frameIdx = 2;
      else if (Math.abs(p.vx) > 0.5) frameIdx = 1;
      const drawH = 96;
      const drawW = drawH * (frameW / sheet.naturalHeight);
      const footOffset = drawH * 0.20 + FOOT_GROUND_OVERHANG;
      const drawY = p.y + p.height - drawH + footOffset;
      ctx.save();
      if (jesterActive) {
        const t = Date.now() / 120;
        ctx.shadowColor = `rgba(255,200,60,${0.6 + 0.3 * Math.sin(t)})`;
        ctx.shadowBlur = 18 + 6 * Math.sin(t * 1.3);
      }
      if (p.facing === -1) {
        ctx.translate(p.x + p.width / 2, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(sheet, frameIdx * frameW, 0, frameW, sheet.naturalHeight, -drawW / 2, drawY, drawW, drawH);
      } else {
        ctx.drawImage(sheet, frameIdx * frameW, 0, frameW, sheet.naturalHeight, p.x + p.width / 2 - drawW / 2, drawY, drawW, drawH);
      }
      ctx.restore();
    }
    return;
  }




  if (sprite.complete && sprite.naturalWidth > 0) {
    const frameW = sprite.naturalWidth / 3;
    let frameIdx = 0;
    if (!p.isGrounded) {
      frameIdx = 2;
    } else if (Math.abs(p.vx) > 0.5) {
      frameIdx = 1;
    }

    // All custom-roster characters (Henry/Larissa/Davi/Emily/Isabella) use the SAME
    // size as JP so they look consistent. Only Andrey uses his own height.
    // Davi/Emily/Isabella sprite sheets are tightly cropped, so they visually appear
    // larger than JP at the same drawH — shrink them to normalize on-screen size.
    const isNewRosterShrink = isDavi || isEmily || isIsabella;
    const drawH = isAndrey
      ? ANDREY_DRAW_H
      : isNewRosterShrink ? 84
      : (isCustomSprite ? HENRY_DRAW_H : FIXED_DRAW_H);
    const drawW = drawH * (frameW / sprite.naturalHeight);
    const drawX = p.x + p.width / 2 - drawW / 2;
    // Unified foot ratio for the new roster so their feet sit on the brown ground line.
    const NEW_ROSTER_FOOT_MARGIN_RATIO = [0.18, 0.18, 0.24] as const;
    const isNewRoster = isDavi || isEmily || isIsabella;
    const footRatios = isAndrey
      ? (isDrawing ? ANDREY_FOOT_MARGIN_RATIO : ANDREY_BASE_FOOT_MARGIN_RATIO)
      : isLarissa
        ? LARISSA_FOOT_MARGIN_RATIO
        : isNewRoster
          ? NEW_ROSTER_FOOT_MARGIN_RATIO
          : (isActing
              ? HENRY_ACTING_FOOT_MARGIN_RATIO
              : (isCustomSprite ? HENRY_FOOT_MARGIN_RATIO : PLAYER_FOOT_MARGIN_RATIO));
    const playerFootOffset = drawH * footRatios[frameIdx] + FOOT_GROUND_OVERHANG;
    const drawY = p.y + p.height - drawH + playerFootOffset;

    ctx.save();

    // Subtle yellow aura during João's super (no coffee transformation sheet)
    if (coffeeFormActive && !isCustomSprite) {
      const t = Date.now() / 140;
      const glowIntensity = 0.45 + 0.25 * Math.sin(t);
      ctx.shadowColor = `rgba(255, 220, 60, ${glowIntensity})`;
      ctx.shadowBlur = 12 + 4 * Math.sin(t * 1.3);
    } else if (coffeeFormActive && isAndrey) {
      // Andrey: blue magical aura
      const t = Date.now() / 120;
      const glowIntensity = 0.5 + 0.3 * Math.sin(t);
      ctx.shadowColor = `rgba(80, 140, 255, ${glowIntensity})`;
      ctx.shadowBlur = 18 + 6 * Math.sin(t * 1.3);
    }

    if (p.facing === -1) {
      ctx.translate(p.x + p.width / 2, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(sprite, frameIdx * frameW, 0, frameW, sprite.naturalHeight, -drawW / 2, drawY, drawW, drawH);
    } else {
      ctx.drawImage(sprite, frameIdx * frameW, 0, frameW, sprite.naturalHeight, drawX, drawY, drawW, drawH);
    }

    ctx.shadowBlur = 0;
    ctx.filter = 'none';
    ctx.restore();
  } else {
    ctx.fillStyle = COLORS.player;
    ctx.fillRect(p.x, p.y, p.width, p.height);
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

function drawRemotePlayer(ctx: CanvasRenderingContext2D, remote: PlayerSyncData, character: string) {
  const sprite = character === 'henry' ? henrySprite : playerSprite;
  if (!sprite.complete || sprite.naturalWidth <= 0) return;

  const frameW = sprite.naturalWidth / 3;
  const DRAW_H = character === 'henry' ? 84 : 70;
  const drawW = DRAW_H * (frameW / sprite.naturalHeight);
  const drawX = remote.x - drawW / 2 + (TILE_SIZE - 16) / 2;
  const footRatio = character === 'henry'
    ? [12 / 187, 12 / 187, 27 / 187][remote.frameIdx] || 12 / 187
    : 40 / 900;
  const footOffset = DRAW_H * footRatio + 4;
  const playerH = TILE_SIZE - 4;
  const drawY = remote.y + playerH - DRAW_H + footOffset;

  ctx.save();
  ctx.globalAlpha = 0.85;

  if (remote.facing === -1) {
    ctx.translate(remote.x + (TILE_SIZE - 16) / 2, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(sprite, remote.frameIdx * frameW, 0, frameW, sprite.naturalHeight, -drawW / 2, drawY, drawW, DRAW_H);
  } else {
    ctx.drawImage(sprite, remote.frameIdx * frameW, 0, frameW, sprite.naturalHeight, drawX, drawY, drawW, DRAW_H);
  }

  ctx.globalAlpha = 1;

  // Name tag above remote player
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  const tagX = remote.x + (TILE_SIZE - 16) / 2;
  const tagY = drawY - 8;
  ctx.font = 'bold 10px "Public Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFD700';
  ctx.fillText('P2', tagX, tagY);

  ctx.restore();
}

function drawTargetReticle(ctx: CanvasRenderingContext2D, cx: number, cy: number, isActive: boolean) {
  const t = Date.now() / 200;
  const pulse = 0.7 + 0.3 * Math.sin(t * 2);
  const r = (isActive ? 22 : 18) * pulse;
  ctx.save();
  ctx.strokeStyle = isActive ? '#ff3333' : '#ff7777';
  ctx.lineWidth = isActive ? 2.5 : 1.5;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  // Crosshair
  ctx.beginPath();
  ctx.moveTo(cx - r - 4, cy); ctx.lineTo(cx - r + 4, cy);
  ctx.moveTo(cx + r - 4, cy); ctx.lineTo(cx + r + 4, cy);
  ctx.moveTo(cx, cy - r - 4); ctx.lineTo(cx, cy - r + 4);
  ctx.moveTo(cx, cy + r - 4); ctx.lineTo(cx, cy + r + 4);
  ctx.stroke();
  ctx.restore();
}

function drawPaperParrot(ctx: CanvasRenderingContext2D, x: number, y: number, facing: 1 | -1) {
  const size = 48;
  ctx.save();
  if (paperParrotImg.complete && paperParrotImg.naturalWidth > 0) {
    if (facing === -1) {
      ctx.translate(x, y);
      ctx.scale(-1, 1);
      ctx.drawImage(paperParrotImg, -size / 2, -size / 2, size, size);
    } else {
      ctx.drawImage(paperParrotImg, x - size / 2, y - size / 2, size, size);
    }
  } else {
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
