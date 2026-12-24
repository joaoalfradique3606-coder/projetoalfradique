import { GameState, Boss } from './types';
import { stageBackgroundY } from './camera';
import { isGrayChaserAimVisible } from './grayChaserBricks';
import bossUfoCatAsset from '../assets/boss-ufo-cat.png.asset.json';
import bossDogAsset from '../assets/boss-dog.png.asset.json';
import grayChaserParrotUrl from '../assets/gray-chaser-tornado.webp';
import grayChaserTornadoOnlyUrl from '../assets/gray-tornado-only.png';
import { TILE_SIZE, CANVAS_WIDTH, CANVAS_HEIGHT, COLORS } from './constants';
import joaoIngameAsset from '../assets/sprites/joao-v3.png.asset.json';
const playerSpriteUrl = joaoIngameAsset.url;
import playerCoffeeSpriteUrl from '../assets/player-coffee-sprite.png';
import coffeeRitualSpriteUrl from '../assets/coffee-ritual-sprite.png';
import allyBirdLevelUrl from '../assets/ally-bird/level.png';
import eggNestSheetUrl from '../assets/bird-egg-nest-sheet.png';
import allyBirdWorldLeftUrl from '../assets/ally-bird/world-left.png';
import allyBirdWorldRightUrl from '../assets/ally-bird/world-right.png';
import allyBirdWorldUpUrl from '../assets/ally-bird/world-up.png';
import allyBirdWorldDownUrl from '../assets/ally-bird/world-down.png';
import henrySpriteAsset from '../assets/sprites/hennry-base-v3.png.asset.json';
import henryActingSpriteAsset from '../assets/sprites/hennry-acting-v3.png.asset.json';
import andreySpriteAsset from '../assets/sprites/andrey-base-v3.png.asset.json';
import andreyDrawingSpriteAsset from '../assets/sprites/andrey-parrot-form-v3.png.asset.json';
const henrySpriteUrl = henrySpriteAsset.url;
const henryActingSpriteUrl = henryActingSpriteAsset.url;
const andreySpriteUrl = andreySpriteAsset.url;
const andreyDrawingSpriteUrl = andreyDrawingSpriteAsset.url;
import larissaSheetAsset from '../assets/sprites/larissa-v2.png.asset.json';
const larissaSpriteUrl = larissaSheetAsset.url;

import daviSpriteAsset from '../assets/sprites/davi-v2.png.asset.json';
import emilySpriteAsset from '../assets/sprites/emily-v2.png.asset.json';
import isabellaSpriteAsset from '../assets/sprites/isabella-v3.png.asset.json';
const daviSpriteUrl = daviSpriteAsset.url;
const emilySpriteUrl = emilySpriteAsset.url;
const isabellaSpriteUrl = isabellaSpriteAsset.url;
import phoneWeaponUrl from '../assets/phone-weapon.png';
import ufoBossUrl from '../assets/ufo-boss.png';
import catKingUrl from '../assets/gato-rei-verde-pixel.png';
import catKingStaffSheetUrl from '../assets/gato-rei-cajado-pixel-final-sheet.png';
import catKingBattleSheetUrl from '../assets/gato-rei-batalha-pixel-final-sheet.png';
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
import ceramicPetAsset from '../assets/sprites/ceramic-pet-v2.png.asset.json';
const ceramicPetUrl = ceramicPetAsset.url;
import ceramicShardUrl from '../assets/ceramic-shard.png';
import flowerBudUrl from '../assets/flower-bud.png';
import flowerBloomUrl from '../assets/flower-bloom.png';
import seedUrl from '../assets/seed.png';
import daviBubbleAsset from '../assets/sprites/davi-bubble-v2.png.asset.json';
import isabellaNinjaAsset from '../assets/sprites/isabella-ninja-v3.png.asset.json';
import emilyMicAsset from '../assets/sprites/emily-mic-v2.png.asset.json';
import snowflakeFxAsset from '../assets/snowflake-fx.png.asset.json';
import musicNoteAsset from '../assets/music-note.png.asset.json';
import stherPortraitAsset from '../assets/portraits/sther.png.asset.json';
import daviSantosPortraitAsset from '../assets/portraits/davi-santos.png.asset.json';
import marianeSpriteAsset from '../assets/sprites/mariane-v2.png.asset.json';
import stherSpriteAsset from '../assets/sprites/sther-v2.png.asset.json';
import daviSantosSpriteAsset from '../assets/sprites/davi-santos-v2.png.asset.json';
import pedroSpriteAsset from '../assets/sprites/pedro-v2.png.asset.json';
import pedroBazookaAsset from '../assets/sprites/pedro-bazooka-v2.png.asset.json';
import joaoMiguelSheetAsset from '../assets/sprites/joao-miguel-v2.png.asset.json';
import bernardoSheetAsset from '../assets/sprites/bernardo-v3.png.asset.json';
import jeanSheetAsset from '../assets/sprites/jean-v3.png.asset.json';
import joaoPauloSheetAsset from '../assets/sprites/joaopaulo-v2.png.asset.json';
import wallaceSheetAsset from '../assets/sprites/wallace-v3.png.asset.json';
import joaoMiguelPajamaAsset from '../assets/sprites/joao-miguel-pajama-v2.png.asset.json';
import jeanWriterAsset from '../assets/sprites/jean-writer-v2.png.asset.json';
import calendarioSheetAsset from '../assets/sprites/calebe-v2.png.asset.json';
import calendarioGuitarAsset from '../assets/sprites/calebe-guitar-v2.png.asset.json';
import violonistaSheetAsset from '../assets/sprites/theo-v2.png.asset.json';
import violonistaGuitarAsset from '../assets/sprites/theo-guitar-v2.png.asset.json';

import daviSantosTromboneAsset from '../assets/sprites/davi-santos-trombone-v2.png.asset.json';
import pompomPetAsset from '../assets/pompom-pet.png.asset.json';
import waffleAsset from '../assets/waffle.png.asset.json';
import marianeJesterAsset from '../assets/sprites/mariane-jester-v2.png.asset.json';
import redCatSitAsset from '../assets/enemies/red-cat-sit-v2.png.asset.json';
import redCatJumpAsset from '../assets/enemies/red-cat-jump-v2.png.asset.json';
import yellowCatAsset from '../assets/enemies/yellow-cat-v2.png.asset.json';
import robotCatAsset from '../assets/enemies/robot-cat-v2.png.asset.json';
import greenCatUfoAsset from '../assets/enemies/green-cat-ufo-v2.png.asset.json';
import blueCatAsset from '../assets/enemies/blue-cat-v2.png.asset.json';
import whiteCatIdleAsset from '../assets/enemies/white-cat-idle.png.asset.json';
import whiteCatLaunchAsset from '../assets/enemies/white-cat-launch.png.asset.json';
import whiteCatFallAsset from '../assets/enemies/white-cat-fall.png.asset.json';
import drillCatIdleAsset from '../assets/enemies/drill-cat-idle-v3.png.asset.json';
import drillCatFallAsset from '../assets/enemies/drill-cat-fall-v3.png.asset.json';
import shadowManUrl from '../assets/enemies/shadow-man.png';
import shadowManFallUrl from '../assets/enemies/shadow-man-fall.png';
import { getActiveLevelTime } from './level';
import orangeBossUrl from '../assets/world/boss-orange-vehicle-pdf-restored.png';
import redBossUrl from '../assets/world/boss-red-vehicle-pdf-restored.png';
import tireUrl from '../assets/world/boss-tire-bounce.png';
import pinkSideUrl from '../assets/world/boss-pink-side-pdf.png';
import grayParrotUrl from '../assets/world/papagaio-cinza.png';
import featherUrl from '../assets/world/boss-pink-feather-pdf.png';
import pinkChickUrl from '../assets/world/boss-pink-chick-pdf.png';
import eggUrl from '../assets/world/boss-pink-egg-pdf.png';
import shadowWallBossUrl from '../assets/boss/shadow-serpent-wall.png';

const redCatSitImg = new Image(); redCatSitImg.src = redCatSitAsset.url;
const redCatJumpImg = new Image(); redCatJumpImg.src = redCatJumpAsset.url;
const yellowCatImg = new Image(); yellowCatImg.src = yellowCatAsset.url;
const robotCatImg = new Image(); robotCatImg.src = robotCatAsset.url;
const greenCatUfoImg = new Image(); greenCatUfoImg.src = greenCatUfoAsset.url;
const blueCatImg = new Image(); blueCatImg.src = blueCatAsset.url;
const whiteCatIdleImg = new Image(); whiteCatIdleImg.src = whiteCatIdleAsset.url;
const whiteCatLaunchImg = new Image(); whiteCatLaunchImg.src = whiteCatLaunchAsset.url;
const whiteCatFallImg = new Image(); whiteCatFallImg.src = whiteCatFallAsset.url;
const drillCatIdleImg = new Image(); drillCatIdleImg.src = drillCatIdleAsset.url;
const drillCatFallImg = new Image(); drillCatFallImg.src = drillCatFallAsset.url;
const shadowManImg = new Image(); shadowManImg.src = shadowManUrl;
const shadowManFallImg = new Image(); shadowManFallImg.src = shadowManFallUrl;
const transparentSpriteCache = new Map<string, HTMLCanvasElement>();
const orangeBossImg = new Image(); orangeBossImg.src = orangeBossUrl;
const redBossImg = new Image(); redBossImg.src = redBossUrl;
const orangeTireImg = new Image(); orangeTireImg.src = tireUrl;
const grayParrotImg = new Image();
grayParrotImg.src = grayParrotUrl;
const pinkSideImg = new Image(); pinkSideImg.src = pinkSideUrl;
const featherImg = new Image(); featherImg.src = featherUrl;
const pinkChickImg = new Image(); pinkChickImg.src = pinkChickUrl;
const eggImg = new Image(); eggImg.src = eggUrl;
const shadowWallBossImg = new Image(); shadowWallBossImg.src = shadowWallBossUrl;

function drawTransparentSprite(ctx: CanvasRenderingContext2D, image: HTMLImageElement,
  sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number) {
  if (!image.complete || !image.naturalWidth) return false;
  const key = `${image.src}:${sx}:${sy}:${sw}:${sh}`;
  let prepared = transparentSpriteCache.get(key);
  if (!prepared) {
    prepared = document.createElement('canvas');
    prepared.width = Math.max(1, Math.round(sw)); prepared.height = Math.max(1, Math.round(sh));
    const pctx = prepared.getContext('2d');
    if (!pctx) return false;
    pctx.drawImage(image, sx, sy, sw, sh, 0, 0, prepared.width, prepared.height);
    const pixels = pctx.getImageData(0, 0, prepared.width, prepared.height);
    for (let i = 0; i < pixels.data.length; i += 4) {
      if (pixels.data[i] < 24 && pixels.data[i + 1] < 24 && pixels.data[i + 2] < 24) pixels.data[i + 3] = 0;
    }
    pctx.putImageData(pixels, 0, 0);
    transparentSpriteCache.set(key, prepared);
  }
  ctx.drawImage(prepared, dx, dy, dw, dh);
  return true;
}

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

function drawShadowMan(ctx: CanvasRenderingContext2D, enemy: GameState['enemies'][number]) {
  if (!shadowManImg.complete || shadowManImg.naturalWidth === 0 || shadowManImg.naturalHeight === 0) return;
  const spriteH = enemy.height * 1.45;
  const spriteW = spriteH * shadowManImg.naturalWidth / shadowManImg.naturalHeight;
  const spriteX = enemy.x + (enemy.width - spriteW) / 2;
  const spriteY = enemy.y + enemy.height - spriteH;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(shadowManImg, spriteX, spriteY, spriteW, spriteH);
  ctx.restore();
}

function drawShadowManFall(ctx: CanvasRenderingContext2D, enemy: GameState['enemies'][number]) {
  if (!shadowManFallImg.complete || shadowManFallImg.naturalWidth === 0) return;
  const frameW = shadowManFallImg.naturalWidth / 2;
  const frame = enemy.shadowLanded ? 0 : 1;
  const sourceY = frame === 0 ? 303 : 296;
  const sourceH = frame === 0 ? 1057 : 1025;
  const spriteH = enemy.height * 1.45 * sourceH / shadowManFallImg.naturalHeight;
  const spriteW = spriteH * frameW / sourceH;
  const feetCenterX = frame === 0 ? 754 : 350;
  const feetOffsetX = (feetCenterX - frameW / 2) / frameW * spriteW;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(shadowManFallImg, frame * frameW, sourceY, frameW, sourceH,
    enemy.x + (enemy.width - spriteW) / 2 - feetOffsetX, enemy.y + enemy.height - spriteH, spriteW, spriteH);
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
const daviSprite = new Image(); daviSprite.src = daviSpriteUrl;
const emilySprite = new Image(); emilySprite.src = emilySpriteUrl;
const isabellaSprite = new Image(); isabellaSprite.src = isabellaSpriteUrl;
const phoneWeaponImg = new Image();
phoneWeaponImg.src = phoneWeaponUrl;
const ufoBossImg = new Image();
ufoBossImg.src = ufoBossUrl;
const bossUfoCatImg = new Image();
bossUfoCatImg.src = bossUfoCatAsset.url;
const bossDogImg = new Image();
bossDogImg.src = bossDogAsset.url;
const grayChaserParrotImg = new Image();
grayChaserParrotImg.src = grayChaserParrotUrl;
const grayChaserTornadoOnlyImg = new Image();
grayChaserTornadoOnlyImg.src = grayChaserTornadoOnlyUrl;
const catKingImg = new Image();
catKingImg.src = catKingUrl;
const catKingStaffSheetImg = new Image();
catKingStaffSheetImg.src = catKingStaffSheetUrl;
const catKingBattleSheetImg = new Image();
catKingBattleSheetImg.src = catKingBattleSheetUrl;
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
const allyBirdLevelImg = new Image(); allyBirdLevelImg.src = allyBirdLevelUrl;
const eggNestSheetImg = new Image(); eggNestSheetImg.src = eggNestSheetUrl;
const allyBirdFlightImgs = [allyBirdWorldLeftUrl, allyBirdWorldRightUrl, allyBirdWorldUpUrl, allyBirdWorldDownUrl].map(url => {
  const image = new Image(); image.src = url; return image;
});
const waffleImg = new Image(); waffleImg.src = waffleAsset.url;
const marianeJesterImg = new Image(); marianeJesterImg.src = marianeJesterAsset.url;
const joaoMiguelPajamaImg = new Image(); joaoMiguelPajamaImg.src = joaoMiguelPajamaAsset.url;
const jeanWriterImg = new Image(); jeanWriterImg.src = jeanWriterAsset.url;
const calendarioGuitarImg = new Image(); calendarioGuitarImg.src = calendarioGuitarAsset.url;
const violonistaGuitarImg = new Image(); violonistaGuitarImg.src = violonistaGuitarAsset.url;



export function renderGame(ctx: CanvasRenderingContext2D, state: GameState) {
  const shake = state.cameraShakeFrames && state.cameraShakeFrames > 0 ? 3 : 0;
  const camX = state.cameraX + (shake ? (Math.random() - 0.5) * shake * 2 : 0);
  const camY = state.cameraY + (shake ? (Math.random() - 0.5) * shake * 2 : 0);

  // Clear canvas fully first
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // A tela gira durante a transformação e permanece invertida depois dela.
  const flipBoss = state.enemies.find(e => e.type === 'gray_chaser' && !e.isDead);
  let screenRotation = 0;
  if (flipBoss?.grayChaserPhase === 'gray_flip_spin') {
    const progress = Math.min(1, Math.max(0, ((flipBoss as any).grayChaserSpinElapsed ?? 0) / (5 * 60)));
    screenRotation = Math.PI * progress;
  } else if ((flipBoss as any)?.grayChaserFlipped) screenRotation = Math.PI;
  ctx.save();
  if (screenRotation !== 0) {
    ctx.translate(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
    ctx.rotate(screenRotation);
    ctx.translate(-CANVAS_WIDTH / 2, -CANVAS_HEIGHT / 2);
  }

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

  const pinkFloorAngle = getPinkFloorTiltAngle(state);
  const grayMapAngle = state.boss?.kind === 'gray_parrot' ? (state.boss.grayMapRotation ?? 0) : 0;
  const mapAngle = grayMapAngle || pinkFloorAngle;
  ctx.save();
  if (mapAngle !== 0) {
    const pivotX = camX + CANVAS_WIDTH / 2;
    const pivotY = camY + CANVAS_HEIGHT - 72;
    ctx.translate(pivotX, pivotY);
    ctx.rotate(mapAngle);
    ctx.translate(-pivotX, -pivotY);
  }
  for (let r = 0; r < state.levelHeight; r++) {
    for (let c = startCol; c < endCol; c++) {
      const tile = state.tiles[r]?.[c];
      if (!tile || tile.type === 'empty') continue;
      drawTile(ctx, tile.type, c * TILE_SIZE, r * TILE_SIZE, tile.spikeDirection, tile.stompCount ?? 0);
    }
  }
  // Tijolos ainda no ar são desenhados como blocos reais; só viram colisão ao pousar.
  state.enemies.forEach(enemy => {
    if (enemy.type !== 'gray_chaser' || enemy.isDead) return;
    const falling = (enemy as any).grayChaserFallingBricks as Array<{x:number;y:number}> | undefined;
    falling?.forEach(brick => drawTile(ctx, 'brick', brick.x, brick.y));
  });

  ctx.restore();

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
    if (enemy.type === 'shadow_man_v3' && !enemy.shadowActivated) return;
    if (enemy.isDead && enemy.deathTimer <= 0) return;
    if (enemy.isDead) {
      if (enemy.type === 'shadow_man' || enemy.type === 'shadow_man_v2' || enemy.type === 'shadow_man_v3') {
        ctx.save();
        ctx.globalAlpha = Math.max(0, enemy.deathTimer / 24);
        enemy.type === 'shadow_man_v3' ? drawShadowManFall(ctx, enemy) : drawShadowMan(ctx, enemy);
        ctx.restore();
        return;
      }
      if (enemy.type === 'blue_cat') {
        ctx.save();
        ctx.globalAlpha = Math.max(0, enemy.deathTimer / 30);
        ctx.filter = 'grayscale(1) sepia(1) hue-rotate(235deg) saturate(7) brightness(1.15)';
        drawCatSprite(ctx, enemyCatImg, enemy.x, enemy.y, enemy.width, enemy.height, enemy.walkDir === 1, true);
        ctx.restore();
        return;
      }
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
    if (enemy.type === 'gray_chaser') {
      const phase = enemy.grayChaserPhase || '';
      const postBrickChase = phase === 'chase' && (enemy.grayChaserBrickBatch ?? 0) > 0;
      const jumpingAgain = phase === 'chase' && !postBrickChase;
      const postBrickParrot = (enemy.grayChaserBrickBatch ?? 0) > 0 &&
        (phase === 'tracking' || phase === 'strike' || phase === 'air_hunt' || phase === 'fall');
      const tornadoOnly = !postBrickParrot && (postBrickChase || !jumpingAgain && (
        phase === 'air_hunt' ||
        !!enemy.grayChaserTornadoForm ||
        !!(enemy as any).grayChaserFlipped ||
        phase === 'gray_flip_spin' ||
        phase === 'brick_exit' ||
        phase === 'gray_rise' ||
        phase === 'tracking' ||
        phase === 'strike' ||
        (phase === 'fall' && (enemy.grayChaserBrickBatch ?? 0) > 0)));
      const activeSprite = tornadoOnly ? grayChaserTornadoOnlyImg : grayChaserParrotImg;
      if (activeSprite.complete && activeSprite.naturalWidth > 0) {
        const spriteH = enemy.height * 2.45;
        const spriteW = spriteH * activeSprite.naturalWidth / activeSprite.naturalHeight;
        const rawSpriteY = enemy.y + enemy.height - spriteH;
        const visibleTornado = tornadoOnly && (phase === 'air_hunt' || phase === 'gray_flip_spin' || phase === 'brick_exit');
        const spriteY = visibleTornado
          ? Math.max(state.cameraY + 4, Math.min(state.cameraY + CANVAS_HEIGHT - spriteH - 4, rawSpriteY))
          : rawSpriteY;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(enemy.x + enemy.width / 2, 0);
        ctx.scale(enemy.walkDir === 1 ? -1 : 1, 1);
        ctx.drawImage(activeSprite, -spriteW / 2, spriteY, spriteW, spriteH);
        ctx.restore();
      }
      if (enemy.grayChaserFinishBirdFrames !== undefined &&
          enemy.grayChaserFinishBirdX !== undefined && enemy.grayChaserFinishBirdY !== undefined &&
          allyBirdLevelImg.complete && allyBirdLevelImg.naturalWidth > 0) {
        const birdH = 38;
        const birdW = birdH * allyBirdLevelImg.naturalWidth / allyBirdLevelImg.naturalHeight;
        ctx.save();
        ctx.drawImage(allyBirdLevelImg, enemy.grayChaserFinishBirdX - birdW / 2,
          enemy.grayChaserFinishBirdY - birdH / 2, birdW, birdH);
        ctx.restore();
      }
    } else if (enemy.type === 'goomba' || enemy.type === 'alien_cat') {
      drawCatSprite(ctx, enemyCatImg, enemy.x, enemy.y, enemy.width, enemy.height, enemy.walkDir === 1, true);
    } else if (enemy.type === 'shadow_man' || enemy.type === 'shadow_man_v2' || enemy.type === 'shadow_man_v3') {
      enemy.type === 'shadow_man_v3' ? drawShadowManFall(ctx, enemy) : drawShadowMan(ctx, enemy);
    } else if (enemy.type === 'car') {
      drawCar(ctx, enemy.x, enemy.y, enemy.width, enemy.height, enemy.vx >= 0 ? 1 : -1);
    } else if (enemy.type === 'red_cat') {
      const hopping = !!enemy.isHopping;
      drawCatSprite(ctx, hopping ? redCatJumpImg : redCatSitImg, enemy.x, enemy.y, enemy.width, enemy.height, enemy.walkDir === 1, hopping);
    } else if (enemy.type === 'yellow_cat') {
      drawCatSprite(ctx, yellowCatImg, enemy.x, enemy.y, enemy.width, enemy.height, enemy.walkDir === 1, true);
    } else if (enemy.type === 'drill_cat') {
      const falling = !!(enemy.drillJumping && enemy.vy >= 0);
      const drillCatImg = falling ? drillCatFallImg : drillCatIdleImg;
      if (drillCatImg.complete && drillCatImg.naturalWidth > 0) {
        const spriteH = enemy.height * (falling ? 1.3 : 1.05);
        const spriteW = spriteH * drillCatImg.naturalWidth / drillCatImg.naturalHeight;
        ctx.drawImage(drillCatImg, enemy.x + (enemy.width - spriteW) / 2,
          enemy.y + enemy.height - spriteH, spriteW, spriteH);
      } else {
        ctx.fillStyle = '#a85532'; ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
      }
    } else if (enemy.type === 'robot_cat') {
      ctx.save();
      if (enemy.poweredByGreenBeam) {
        ctx.shadowColor = '#67e8f9';
        ctx.shadowBlur = 22;
      }
      drawCatSprite(ctx, robotCatImg, enemy.x, enemy.y, enemy.width, enemy.height, enemy.walkDir === 1, true);
      ctx.restore();

      // Olhos brilham durante a carga e com a energia recebida do gato verde.
      const t = enemy.poweredByGreenBeam ? 1 : (enemy.laserTimer || 0) / 110;
      ctx.globalAlpha = 0.4 + 0.6 * t;
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(enemy.x + enemy.width / 2 + (enemy.walkDir === 1 ? 8 : -8), enemy.y + enemy.height * 0.3, 3 + 3 * t, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (enemy.type === 'blue_cat') {
      drawCatSprite(ctx, blueCatImg, enemy.x, enemy.y, enemy.width, enemy.height, enemy.walkDir === 1, true);
    } else if (enemy.type === 'green_cat') {
      if (greenCatUfoImg.complete && greenCatUfoImg.naturalWidth > 0) {
        const spriteH = enemy.height * 1.25;
        const spriteW = spriteH * greenCatUfoImg.naturalWidth / greenCatUfoImg.naturalHeight;
        const spriteX = enemy.x + (enemy.width - spriteW) / 2;
        const spriteY = enemy.y + enemy.height - spriteH;
        ctx.drawImage(greenCatUfoImg, spriteX, spriteY, spriteW, spriteH);
        const cycle = enemy.laserTimer || 0;
        const firing = cycle < 300;
        const progress = firing ? 1 - cycle / 300 : (cycle - 300) / 180;
        const barW = Math.min(spriteW, enemy.width + 8);
        const barX = enemy.x + enemy.width / 2 - barW / 2;
        const barY = spriteY - 10;
        ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(barX, barY, barW, 5);
        ctx.fillStyle = firing ? '#facc15' : '#4ade80';
        ctx.fillRect(barX, barY, barW * progress, 5);
        ctx.strokeStyle = '#f0fdf4'; ctx.lineWidth = 1; ctx.strokeRect(barX, barY, barW, 5);
      } else {
        ctx.fillStyle = '#22c55e'; ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
      }
    } else if (enemy.type === 'white_cat') {
      const phase = enemy.rocketPhase || 'idle';
      if (phase !== 'tracking' && phase !== 'locked') {
        const img = phase === 'launching' ? whiteCatLaunchImg : phase === 'descending' ? whiteCatFallImg : whiteCatIdleImg;
        if (img.complete && img.naturalWidth > 0) {
          const scale = phase === 'idle' ? 1.45 : 2.15;
          const spriteH = enemy.height * scale;
          const spriteW = spriteH * img.naturalWidth / img.naturalHeight;
          ctx.drawImage(img, enemy.x + (enemy.width - spriteW) / 2, enemy.y + enemy.height - spriteH, spriteW, spriteH);
        } else {
          ctx.fillStyle = '#f8fafc'; ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
        }
      }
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
    if (
      state.paperParrot &&
      state.paperParrot.active &&
      !enemy.isDead &&
      state.paperParrot.targetEnemyIndex !== null &&
      state.enemies[state.paperParrot.targetEnemyIndex] === enemy
    ) {
      drawTargetReticle(ctx, enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, true);
    }
  });

  // O feixe vertical do gato verde fica atrás do laser horizontal do robô.
  const visibleLasers = [...(state.lasers || [])].sort((a, b) => Number(!!a.horizontal) - Number(!!b.horizontal));
  visibleLasers.forEach(l => {
    ctx.save();
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 10;
    if (l.beam && !l.horizontal) {
      ctx.fillStyle = '#86efac';
      ctx.fillRect(l.x - (l.width || 10) / 2, l.y, l.width || 10, l.height || 200);
      ctx.globalAlpha = 0.35; ctx.fillRect(l.x - (l.width || 10), l.y, (l.width || 10) * 2, l.height || 200);
    } else if (l.beam && l.horizontal) {
      ctx.fillStyle = '#a5f3fc';
      const h = l.height || 4;
      ctx.fillRect(l.x, l.y - h / 2, l.width || 18, h);
      ctx.globalAlpha = 0.35; ctx.fillRect(l.x, l.y - h, (l.width || 18), h * 2);
    } else {
      ctx.fillStyle = '#a5f3fc';
      ctx.fillRect(l.x - (l.vx > 0 ? 18 : 0), l.y - 2, 18, 4);
    }
    ctx.restore();
  });

  // Barra exclusiva do papagaio cinza: visível desde a entrada do chefe.
  const grayBossHud = state.enemies.find(e => !e.isDead && e.type === 'gray_chaser');
  if (grayBossHud && grayBossHud.grayChaserCameraX !== undefined && grayBossHud.grayChaserPhase !== 'gray_flip_spin') {
    const barW = 320, barH = 16;
    const bx = state.cameraX + (CANVAS_WIDTH - barW) / 2;
    const by = state.cameraY + 30;
    const hp = Math.max(0, Math.min(4, grayBossHud.hp ?? 4));
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.82)'; ctx.fillRect(bx - 5, by - 5, barW + 10, barH + 10);
    ctx.fillStyle = '#251018'; ctx.fillRect(bx, by, barW, barH);
    ctx.fillStyle = '#7f1d1d'; ctx.fillRect(bx, by, barW * hp / 4, barH);
    // Dois estágios, separados por uma única marca central.
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(bx + barW / 2 - 2, by - 2, 4, barH + 4);
    ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 2; ctx.strokeRect(bx, by, barW, barH);
    ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    ctx.fillText('CHEFE GATO CINZA', bx + barW / 2, by - 9);
    ctx.restore();
  }

  // Boss UFO with the alien cat inside
  if (state.boss && state.boss.active) {
    const b = state.boss;
    if (b.kind === 'cat_king') drawCatKingBoss(ctx, state, b);
    else if (b.kind === 'gray_parrot') {
      ctx.save();
      const tornado = b.grayMode === 'tornado_exit' || b.grayMode === 'tornado_hit';
      ctx.translate(b.x, b.y - 56);
      if (tornado) ctx.rotate((b.phaseTimer ?? 0) * 0.35);
      if (grayParrotImg.complete && grayParrotImg.naturalWidth) ctx.drawImage(grayParrotImg, -58, -66, 116, 120);
      else { ctx.fillStyle = '#9ca3af'; ctx.beginPath(); ctx.arc(0, 0, tornado ? 42 : 34, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      const bx = state.cameraX + CANVAS_WIDTH / 2 - 160, by = state.cameraY + 30, bwid = 320;
      ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(bx - 4, by - 4, bwid + 8, 22);
      ctx.fillStyle = '#4b5563'; ctx.fillRect(bx, by, bwid, 14);
      ctx.fillStyle = '#d1d5db'; ctx.fillRect(bx, by, bwid * Math.max(0, b.hp) / 9, 14);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.fillText('PAPAGAIO CINZA', bx + bwid / 2, by - 8);
    }
    else if (b.kind === 'orange_runner' || b.kind === 'pink_bird') {
      const isOrange = b.kind === 'orange_runner';
      const orangeRedForm = isOrange && b.orangeForm === 'red';
      const mainImg = isOrange ? (orangeRedForm ? redBossImg : orangeBossImg) : pinkSideImg;
      const drawSprite = (img: HTMLImageElement, x: number, y: number, w: number, h: number) => img.complete && img.naturalWidth ? ctx.drawImage(img, x - w / 2, y - h, w, h) : (ctx.fillStyle = orangeRedForm ? '#ef4444' : isOrange ? '#f97316' : '#ec4899', ctx.fillRect(x - w / 2, y - h, w, h));
      if (!isOrange) (b.copies ?? []).forEach(c => {
        ctx.save();
        if (c.vx > 0) { ctx.translate(c.x * 2, 0); ctx.scale(-1, 1); }
        drawSprite(pinkChickImg, c.x, c.y, 42, 38);
        ctx.restore();
      });
      const eggSize = 26;
      (b.eggs ?? []).forEach(o => { if (eggImg.complete && eggImg.naturalWidth) ctx.drawImage(eggImg, o.x - eggSize / 2, o.y - eggSize / 2, eggSize, eggSize); else { ctx.fillStyle = '#fff1f2'; ctx.beginPath(); ctx.ellipse(o.x, o.y, eggSize * 0.35, eggSize * 0.5, 0, 0, Math.PI * 2); ctx.fill(); } });
      (b.pinkSkyEggs ?? []).forEach(o => {
        const eggWidth = 72, eggHeight = 88;
        if (eggImg.complete && eggImg.naturalWidth) ctx.drawImage(eggImg, o.x - eggWidth / 2, o.y - eggHeight / 2, eggWidth, eggHeight);
        else { ctx.fillStyle = '#fff1f2'; ctx.beginPath(); ctx.ellipse(o.x, o.y, eggWidth * 0.38, eggHeight * 0.48, 0, 0, Math.PI * 2); ctx.fill(); }
      });
      (b.feathers ?? []).forEach(o => { ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(Math.atan2(o.vy, o.vx)); if (featherImg.complete && featherImg.naturalWidth) ctx.drawImage(featherImg, -16, -8, 32, 16); else { ctx.fillStyle = '#f9a8d4'; ctx.fillRect(-12, -3, 24, 6); } ctx.restore(); });
      ctx.save();
      // Os PNGs originais apontam para a esquerda: espelha somente ao olhar para a direita.
      const pinkFacing = b.pinkFacing ?? (b.vx >= 0 ? 1 : -1);
      if ((isOrange && b.vx > 0) || (!isOrange && pinkFacing > 0)) { ctx.translate(b.x * 2, 0); ctx.scale(-1, 1); }
      if (b.hitInvincible > 0 && Math.floor(b.hitInvincible / 4) % 2 === 0) ctx.globalAlpha = .4;
      const pinkScale = !isOrange ? (b.pinkTransformScale ?? (b.stage >= 3 ? 1.55 : 1)) : 1;
      drawSprite(mainImg, b.x, b.y + (isOrange ? 1.8 : 0), isOrange ? 76 : 118 * pinkScale, isOrange ? 63 : 72 * pinkScale);
      ctx.restore();
      if (!isOrange && b.pinkMode === 'transform_grow') {
        const progress = Math.max(0, Math.min(1, ((b.pinkTransformScale ?? 1) - 1) / 0.55));
        const pulse = 32 + progress * 48 + Math.sin((state.timeAccumulator + state.time) * 0.25) * 5;
        ctx.save();
        ctx.globalAlpha = 0.22 + progress * 0.35;
        ctx.strokeStyle = '#f9a8d4'; ctx.lineWidth = 3 + progress * 2;
        ctx.beginPath(); ctx.ellipse(b.x, b.y - 36 * pinkScale, pulse, pulse * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      if (!isOrange && (b.pinkBlastFrames ?? 0) > 0 && b.pinkBlastX !== undefined && b.pinkBlastY !== undefined) {
        const progress = 1 - (b.pinkBlastFrames ?? 0) / 20;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - progress);
        ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 8 - progress * 5;
        ctx.beginPath(); ctx.arc(b.pinkBlastX, b.pinkBlastY, 24 + progress * 72, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      if (isOrange && b.orangeTire) {
        ctx.save();
        ctx.translate(b.orangeTire.x, b.orangeTire.y);
        ctx.rotate(b.orangeTire.spin);
        if (orangeTireImg.complete && orangeTireImg.naturalWidth > 0) {
          ctx.drawImage(orangeTireImg, -29, -29, 58, 58);
        } else {
          ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      if (!state.orangeCutsceneActive) {
        const bx = state.cameraX + CANVAS_WIDTH / 2 - 160, by = state.cameraY + 30, bwid = 320;
        ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(bx - 4, by - 4, bwid + 8, 22); ctx.fillStyle = isOrange ? (orangeRedForm ? '#7f1d1d' : '#7c2d12') : '#831843'; ctx.fillRect(bx, by, bwid, 14); ctx.fillStyle = isOrange ? (orangeRedForm ? '#ef4444' : '#f97316') : '#f472b6'; ctx.fillRect(bx, by, bwid * Math.max(0, b.hp) / 9, 14); ctx.fillStyle = '#fff'; for (let i = 1; i < 3; i++) ctx.fillRect(bx + (bwid * i) / 3 - 1.5, by - 3, 3, 20); ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.fillText(isOrange ? (orangeRedForm ? 'GATO VERMELHO • INVENCÍVEL' : 'CORREDOR LARANJA') : b.stage >= 3 ? 'PÁSSARO ROSA • CHÃO INCLINADO' : b.stage >= 2 ? 'PÁSSARO ROSA • PENAS ROSAS' : 'PÁSSARO ROSA', bx + bwid / 2, by - 8);
        if (!isOrange) {
          const chicksDefeated = Math.min(3, b.pinkChicksDefeated ?? 0);
          const chickBarY = by + 20;
          ctx.fillStyle = 'rgba(0,0,0,.78)'; ctx.fillRect(bx - 4, chickBarY - 3, bwid + 8, 26);
          ctx.fillStyle = '#3b1026'; ctx.fillRect(bx, chickBarY, bwid, 8);
          ctx.fillStyle = '#f9a8d4'; ctx.fillRect(bx, chickBarY, bwid * chicksDefeated / 3, 8);
          ctx.fillStyle = '#fff'; ctx.font = 'bold 10px monospace'; ctx.fillText(`FILHOTES DERROTADOS ${chicksDefeated}/3`, bx + bwid / 2, chickBarY + 20);
        }
      }
    }
    else {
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
      const drawH = 44;
      const drawW = drawH * (frameW / frameH);
      ctx.save();
      ctx.translate(pet.x, 0);
      // The vase sheet is authored facing right, so flip only while moving left.
      if (pet.facing === -1) ctx.scale(-1, 1);
      // pet.y is the feet anchor; small overhang so the base sinks onto the brown ground line
      const petFootOverhang = drawH * (8 / 220) + 4;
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
    const radius = Math.max(8, Math.min(b.width, b.height) * 0.48);
    ctx.save();
    ctx.globalAlpha = b.captured ? 0.95 : 0.82;
    ctx.strokeStyle = b.captured ? '#fde047' : '#bae6fd';
    ctx.lineWidth = 2.5;
    ctx.fillStyle = 'rgba(0, 0, 0, 0)';
    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(cx - radius * 0.35, cy - radius * 0.38, Math.max(2, radius * 0.16), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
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
    if (state.paperParrot.restFrames > 0) {
      const progress = Math.max(0, Math.min(1, 1 - state.paperParrot.restFrames / 120));
      const barW = 44;
      const barH = 6;
      const bx = state.paperParrot.x - barW / 2;
      const by = state.paperParrot.y - 34;
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(bx, by, barW * progress, barH);
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 1, by - 1, barW + 2, barH + 2);
      ctx.restore();
    }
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

  // Panquecas (os arrays mantêm os IDs waffle para compatibilidade salva)
  state.waffleDrops.forEach(w => {
    if (w.collected) return;
    const sz = 26;
    const bob = w.grounded ? Math.sin(Date.now() / 200 + w.x) * 3 : 0;
    drawPancake(ctx, w.x, w.y + bob, sz, 0);
  });

  state.waffleShots.forEach(s => {
    if (!s.active) return;
    drawPancake(ctx, s.x, s.y, 26, (Date.now() / 60) * 0.3);
  });

function drawPancake(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, rotation: number) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rotation);
  ctx.fillStyle = '#d99a52'; ctx.strokeStyle = '#7c3f16'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, size * 0.48, size * 0.28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f4c27a';
  ctx.beginPath(); ctx.ellipse(0, -size * 0.12, size * 0.4, size * 0.22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8b4513';
  ctx.beginPath(); ctx.arc(-size * 0.16, -size * 0.08, 1.5, 0, Math.PI * 2); ctx.arc(size * 0.08, -size * 0.04, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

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
  drawShadowWallBossScene(ctx, state);
  drawAllyBird(ctx, state);
  drawPlayer(ctx, state);
  if ((state.bossShieldFrames ?? 0) > 0) {
    const player = state.player;
    const pulse = Math.sin((state.bossShieldFrames ?? 0) / 4) * 2;
    const radius = Math.max(player.width, player.height) * 0.62 + pulse;
    ctx.save();
    ctx.beginPath();
    ctx.arc(player.x + player.width / 2, player.y + player.height / 2, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  drawSpecialHeadBars(ctx, state);
  // Targets use the current camera, not the world height saved at fight start.
  state.enemies.forEach(enemy => {
    if (enemy.type !== 'gray_chaser' || enemy.isDead) return;
    const markers = (enemy as any).grayChaserBrickAiming as Array<{col:number; timer:number; launched?:boolean}> | undefined;
    const fixedY = camY + CANVAS_HEIGHT * 0.5;
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    markers?.forEach(marker => {
      const x = marker.col * TILE_SIZE + TILE_SIZE / 2;
      drawTargetReticle(ctx, x, fixedY, true, true);
      if (!marker.launched) {
        ctx.font = 'bold 14px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
        const count = String(Math.max(1, Math.ceil(marker.timer / 60)));
        ctx.strokeText(count, x, fixedY); ctx.fillStyle = '#fff'; ctx.fillText(count, x, fixedY);
      }
    });
    const phase = enemy.grayChaserPhase;
    if (['launch', 'tracking', 'locked', 'strike', 'fall', 'air_hunt'].includes(phase ?? '')) {
      const x = Number.isFinite(enemy.grayChaserAimX) ? enemy.grayChaserAimX! : state.player.x + state.player.width / 2;
      drawTargetReticle(ctx, x, fixedY, true, true);
    }
    ctx.restore();
  });

  // A mira do gato branco fica sobre o personagem, nunca escondida atrás dele.
  state.enemies.forEach(enemy => {
    if (enemy.type !== 'white_cat' || enemy.isDead) return;
    if (enemy.rocketPhase !== 'tracking' && enemy.rocketPhase !== 'locked') return;
    drawTargetReticle(ctx, enemy.rocketTargetX ?? enemy.x, enemy.rocketTargetY ?? enemy.y, enemy.rocketPhase === 'locked', true);
  });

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
    ctx.fillStyle = ft.text.includes('♥') ? '#ef4444' : '#FFF';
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

  if (state.shadowObserverFrames && state.shadowObserverFrames > 0 && !state.levelComplete && !state.gameOver) {
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 24px "Public Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ESTOU OBSERVANDO VOCÊ', ctx.canvas.width / 2, ctx.canvas.height / 2);
    ctx.restore();
  }

  if (state.orangeCutsceneActive && state.orangeCutscenePhase === 'dialogue' && !state.levelComplete && !state.gameOver) {
    const lines = state.boss?.kind === 'pink_bird'
      ? ['Então é verdade mesmo...', 'Um ser humano foi capaz de derrotar o fracote do Gato Laranja.', 'E está cada vez mais próximo do trono do rei.', 'Mas sua jornada acaba aqui.', 'Você conseguiu lidar bem com inimigos terrestres.', 'Vamos ver como você lida com um inimigo aéreo!']
      : ['Olha só, quem finalmente resolveu aparecer!', 'Fiquei sabendo que você andou passando por cima dos lacaios do rei.', 'Espera... Você não conhece o Rei Gato?', 'É ele quem está liderando esta invasão.', 'E foi ele quem me mandou aqui e ordenou que eu...', 'PASSASSE POR CIMA DE VOCÊ!'];
    const fullLine = lines[state.orangeDialogueStep ?? 0] ?? '';
    const dialogue = fullLine.slice(0, state.orangeDialogueChars ?? 0);
    ctx.save();
    const boxH = 118;
    const boxY = 18;
    ctx.fillStyle = 'rgba(5, 8, 15, .94)';
    ctx.fillRect(18, boxY, ctx.canvas.width - 36, boxH);
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, boxY, ctx.canvas.width - 36, boxH);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 17px "Public Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const words = dialogue.split(' ');
    let line = '';
    let lineY = boxY + 16;
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width > ctx.canvas.width - 64) {
        ctx.fillText(line, 34, lineY);
        line = word;
        lineY += 23;
      } else line = candidate;
    }
    if (line) ctx.fillText(line, 34, lineY);
    ctx.fillStyle = '#c4b5fd';
    ctx.font = 'bold 12px "Public Sans", sans-serif';
    ctx.textAlign = 'right';
    const ready = (state.orangeDialogueChars ?? 0) >= fullLine.length;
    ctx.fillText(ready ? 'TOQUE PARA CONTINUAR' : '…', ctx.canvas.width - 32, boxY + boxH - 17);
    ctx.restore();
  }

  if (state.shadowDialogueActive && !state.levelComplete && !state.gameOver) {
    const lines = [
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
    const fullLine = lines[state.shadowDialogueStep ?? 0] ?? '';
    const dialogue = fullLine.slice(0, state.shadowDialogueChars ?? fullLine.length);
    ctx.save();
    const boxH = 118;
    const boxY = 18;
    ctx.fillStyle = 'rgba(5, 8, 15, .94)';
    ctx.fillRect(18, boxY, ctx.canvas.width - 36, boxH);
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, boxY, ctx.canvas.width - 36, boxH);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 17px "Public Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const words = dialogue.split(' ');
    let line = '';
    let lineY = boxY + 16;
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width > ctx.canvas.width - 64) {
        ctx.fillText(line, 34, lineY);
        line = word;
        lineY += 23;
      } else line = candidate;
    }
    if (line) ctx.fillText(line, 34, lineY);
    ctx.fillStyle = '#c4b5fd';
    ctx.font = 'bold 12px "Public Sans", sans-serif';
    ctx.textAlign = 'right';
    const ready = (state.shadowDialogueChars ?? 0) >= fullLine.length;
    ctx.fillText(ready ? 'TOQUE PARA CONTINUAR' : '…', ctx.canvas.width - 32, boxY + boxH - 17);
    ctx.restore();
  }

  // Glitch persistente deixado pelo Homem Sombrio; os overlays finais permanecem legíveis.
  if (state.shadowGlitchActive && !state.levelComplete && !state.gameOver) {
    const t = Date.now();
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect((t / 7) % 17 - 17, 0, 2, ctx.canvas.height);
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(ctx.canvas.width - ((t / 9) % 19), 0, 2, ctx.canvas.height);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.16;
    for (let y = (t >> 4) % 6; y < ctx.canvas.height; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? '#67e8f9' : '#111827';
      ctx.fillRect(0, y, ctx.canvas.width, 1);
    }
    const bandY = 24 + ((t / 13) % Math.max(1, ctx.canvas.height - 48));
    const bandH = 2 + ((t >> 5) % 5);
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = (t >> 7) % 2 ? '#f472b6' : '#22d3ee';
    ctx.fillRect(0, bandY, ctx.canvas.width, bandH);
    ctx.restore();
  }

  // Overlays

  if (state.levelComplete) {
    drawOverlay(ctx, 'LEVEL 1-1 COMPLETE', `SCORE: ${state.score.toLocaleString()}`);
  }
  if (state.gameOver) {
    drawOverlay(ctx, 'CRITICAL COLLISION', 'PRESS ENTER TO RESTART');
  }
  ctx.restore();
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

function drawCatKingBoss(ctx: CanvasRenderingContext2D, state: GameState, b: Boss) {
  // Keep the feet fixed on b.y while grounded; bobbing here made the sprite
  // visibly float above the floor between attacks.
  const bob = b.vy === 0 ? 0 : Math.sin(b.phaseTimer / 8) * 2;
  const jumpTilt = b.stage === 3 ? Math.sin(b.phaseTimer / 5) * 0.06 : 0;
  // The final sheets contain eight equal 512x1024 cells per sheet. Drawing
  // the whole cell keeps every pose on one baseline while the visible cat
  // remains close to the normal character height.
  const cellW = 512, cellH = 1024;
  const drawW = 64, drawH = 128;
  const activeStaff = b.orbs.find(o => o.kind === 'staff');
  let sprite = catKingBattleSheetImg;
  let frame = 0;
  if (b.phase === 'defeated') frame = 7;
  else if ((b.paralyzeFrames ?? 0) > 0) frame = 5;
  else if (b.hitInvincible > 0) frame = 6;
  else if (b.vy < -1) frame = 1 + (Math.floor(b.phaseTimer / 5) % 2);
  else if (b.vy > 1) frame = 3;
  else if (b.stage >= 3 && b.phaseTimer % 24 > 12) frame = 2;
  if (activeStaff) {
    sprite = catKingStaffSheetImg;
    const flightAge = 150 - activeStaff.life;
    frame = activeStaff.returning
      ? 4 + (Math.floor(flightAge / 7) % 4)
      : 1 + (Math.floor(flightAge / 7) % 3);
  }
  ctx.save();
  if (b.hitInvincible > 0 && Math.floor(b.hitInvincible / 4) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.translate(b.x, b.y + bob);
  ctx.rotate(jumpTilt);
  ctx.shadowColor = b.stage >= 3 ? '#a855f7' : '#166534';
  ctx.shadowBlur = b.stage >= 3 ? 18 : 10;
  if (sprite.complete && sprite.naturalWidth > 0) {
    const sx = (frame % 4) * cellW;
    const sy = Math.floor(frame / 4) * cellH;
    ctx.drawImage(sprite, sx, sy, cellW, cellH, -drawW / 2, -drawH, drawW, drawH);
  } else if (catKingImg.complete && catKingImg.naturalWidth > 0) {
    ctx.drawImage(catKingImg, -drawW * 0.42, -drawH, drawW * 0.84, drawH);
  } else { ctx.fillStyle = '#166534'; ctx.fillRect(-drawW / 2, -drawH, drawW, drawH); }
  ctx.restore();

  b.orbs.forEach(o => {
    ctx.save();
    if (o.kind === 'staff') {
      // Use the actual matte staff frames from the pixel-art sheet: frame 3
      // for the outward flight and frame 4 for the return.
      if (catKingStaffSheetImg.complete && catKingStaffSheetImg.naturalWidth > 0) {
        ctx.translate(o.x, o.y);
        if (o.vx < 0) ctx.scale(-1, 1);
        const staffFrame = o.returning ? 4 : 3;
        ctx.drawImage(catKingStaffSheetImg, (staffFrame % 4) * 512, Math.floor(staffFrame / 4) * 1024, 512, 1024, -44, -40, 88, 80);
      } else {
        // Matte fallback while the sheet is loading; never use a glowing line.
        ctx.translate(o.x, o.y); ctx.rotate(o.spin);
        ctx.fillStyle = '#17131b'; ctx.fillRect(-31, -4, 62, 8);
        ctx.fillStyle = '#8b5a24'; ctx.fillRect(-29, -2, 58, 4);
        ctx.fillStyle = '#d39a32'; ctx.fillRect(-27, -1, 54, 2);
        ctx.fillStyle = '#17131b'; ctx.fillRect(27, -10, 8, 20);
        ctx.fillStyle = '#b87924'; ctx.fillRect(29, -8, 5, 16);
        ctx.fillStyle = '#4c1d57'; ctx.fillRect(31, -4, 6, 8);
        ctx.fillStyle = '#a855f7'; ctx.fillRect(32, -2, 4, 4);
      }
    } else if (o.kind === 'shockwave') {
      ctx.fillStyle = '#a855f7'; ctx.shadowColor = '#4ade80'; ctx.shadowBlur = 12;
      ctx.fillRect(o.x - 18, o.y - 5, 36, 10); ctx.fillRect(o.x - 10, o.y - 12, 20, 24);
    } else if (o.kind === 'paralysis') {
      ctx.fillStyle = '#d8b4fe'; ctx.shadowColor = '#a855f7'; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.arc(o.x, o.y, 14 + Math.sin(o.spin) * 3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7e22ce'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(o.x - 18, o.y); ctx.lineTo(o.x + 18, o.y); ctx.stroke();
    }
    ctx.restore();
  });

  const bx = state.cameraX + CANVAS_WIDTH / 2 - 160, by = state.cameraY + 30, bwid = 320;
  ctx.fillStyle = 'rgba(0,0,0,.78)'; ctx.fillRect(bx - 4, by - 4, bwid + 8, 22);
  ctx.fillStyle = '#24113b'; ctx.fillRect(bx, by, bwid, 14);
  ctx.fillStyle = b.stage >= 3 ? '#c084fc' : '#4ade80'; ctx.fillRect(bx, by, bwid * Math.max(0, b.hp) / 9, 14);
  ctx.fillStyle = '#fef08a';
  for (let i = 1; i < 3; i++) ctx.fillRect(bx + (bwid * i) / 3 - 1.5, by - 3, 3, 20);
  ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#dcfce7';
  ctx.fillText('GATO-REI SOMBRIO', bx + bwid / 2, by - 8);
  if (b.introTimer > 0) {
    ctx.font = 'bold 22px monospace'; ctx.fillStyle = '#d8b4fe';
    ctx.fillText('GATO-REI SOMBRIO!', state.cameraX + CANVAS_WIDTH / 2, state.cameraY + 80);
  }
}

export function drawTile(ctx: CanvasRenderingContext2D, type: string, x: number, y: number, spikeDirection?: 'up' | 'right' | 'down' | 'left', stompCount = 0) {
  switch (type) {
    case 'bird_egg': {
      if (eggNestSheetImg.complete && eggNestSheetImg.naturalWidth >= 300) {
        const frame = Math.max(0, Math.min(5, stompCount));
        const sx = (frame % 3) * 100, sy = Math.floor(frame / 3) * 100;
        // Mantém o desenho original, aumenta o ovo e apoia o ninho no chão.
        const eggSize = 58;
        // Desce um pouco mais o desenho sem alterar o piso do mapa.
        ctx.drawImage(eggNestSheetImg, sx, sy, 100, 100, x + (TILE_SIZE - eggSize) / 2, y + TILE_SIZE - eggSize + 13, eggSize, eggSize);
      } else {
        ctx.font = '32px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🪺', x + TILE_SIZE / 2, y + TILE_SIZE / 2 + 10);
      }
      break;
    }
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
        const rotation = spikeDirection === 'right' ? Math.PI / 2
          : spikeDirection === 'down' ? Math.PI
            : spikeDirection === 'left' ? -Math.PI / 2 : 0;
        ctx.save();
        ctx.translate(x + TILE_SIZE / 2, y + TILE_SIZE / 2);
        ctx.rotate(rotation);
        ctx.drawImage(spikesImg, -TILE_SIZE / 2, -TILE_SIZE / 2, TILE_SIZE, TILE_SIZE);
        ctx.restore();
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
    case 'cat_boss_trigger':
      ctx.fillStyle = '#052e16';
      ctx.fillRect(x + 6, y + 6, TILE_SIZE - 12, TILE_SIZE - 12);
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 7, y + 7, TILE_SIZE - 14, TILE_SIZE - 14);
      ctx.fillStyle = '#86efac';
      ctx.font = `${TILE_SIZE * 0.66}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('☠', x + TILE_SIZE / 2, y + TILE_SIZE / 2 + 1);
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

function drawSpecialHeadBars(ctx: CanvasRenderingContext2D, state: GameState) {
  const p = state.player;
  const isDavi = state.selectedCharacter === 'davi' && state.coffeeActive && p.power === 'bubble';
  const isCalebe = state.selectedCharacter === 'calendario' && state.coffeeActive && p.power === 'storm';
  if (!isDavi && !isCalebe) return;
  const max = 180;
  const remaining = isDavi ? Math.max(0, (state as any)._daviBubbleCd ?? 0) : Math.max(0, (state as any)._stormCd ?? 0);
  const progress = Math.max(0, Math.min(1, 1 - remaining / max));
  const w = 58, h = 6, x = p.x + p.width / 2 - w / 2, y = p.y - 4;
  ctx.save();
  ctx.fillStyle = '#111827'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = isDavi ? '#7dd3fc' : '#facc15'; ctx.fillRect(x, y, w * progress, h);
  ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1; ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
  ctx.restore();
}

function getPinkFloorTiltAngle(state: GameState): number {
  const boss = state.boss;
  if (!boss?.active || boss.kind !== 'pink_bird' || boss.stage < 3 || boss.phase === 'defeated') return 0;
  if (boss.pinkMode === 'weight_dive') return (boss.pinkSlamDirection ?? 1) * 0.08;
  return boss.pinkGroundTiltDirection === undefined ? 0 : boss.pinkGroundTiltDirection * 0.08;
}

function drawPlayer(ctx: CanvasRenderingContext2D, state: GameState) {
  const p = state.player;
  const angle = p.isGrounded ? getPinkFloorTiltAngle(state) : 0;
  if (angle === 0) {
    drawPlayerSprite(ctx, state);
    return;
  }
  // Rotate the character around its feet, not the arena's camera pivot. This
  // keeps the collision position fixed under the sprite while matching the
  // slope angle, instead of visually sliding the character sideways.
  const pivotX = p.x + p.width / 2;
  const pivotY = p.y + p.height;
  ctx.save();
  ctx.translate(pivotX, pivotY);
  ctx.rotate(angle);
  ctx.translate(-pivotX, -pivotY);
  drawPlayerSprite(ctx, state);
  ctx.restore();
}

function drawShadowWallBossScene(ctx: CanvasRenderingContext2D, state: GameState) {
  const scene = state.shadowWallBossScene;
  if (!scene) return;

  if (scene.phase === 'small_form') {
    if (!allyBirdLevelImg.complete || !allyBirdLevelImg.naturalWidth) return;
    const height = 38;
    const width = height * (allyBirdLevelImg.naturalWidth / allyBirdLevelImg.naturalHeight);
    const floorY = state.player.y + state.player.height;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(allyBirdLevelImg, scene.x, floorY - height, width, height);
    ctx.restore();
    return;
  }

  if (!scene.active || !shadowWallBossImg.complete || !shadowWallBossImg.naturalWidth) return;
  const height = CANVAS_HEIGHT * 0.78;
  const width = height * (shadowWallBossImg.naturalWidth / shadowWallBossImg.naturalHeight);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  ctx.translate(scene.x + width, scene.topY);
  ctx.scale(-1, 1);
  ctx.drawImage(shadowWallBossImg, 0, 0, width, height);
  ctx.restore();

  if (scene.phase === 'bird_attack' && allyBirdLevelImg.complete && allyBirdLevelImg.naturalWidth > 0) {
    const birdHeight = 48;
    const birdWidth = birdHeight * (allyBirdLevelImg.naturalWidth / allyBirdLevelImg.naturalHeight);
    ctx.drawImage(allyBirdLevelImg, scene.birdX - birdWidth / 2, scene.birdY - birdHeight / 2, birdWidth, birdHeight);
  }
  ctx.restore();
}

function drawAllyBird(ctx: CanvasRenderingContext2D, state: GameState) {
  const bird = state.allyBird;
  if (!bird || !allyBirdLevelImg.complete || allyBirdLevelImg.naturalWidth === 0) return;
  const drawH = 38;
  const drawW = drawH * (allyBirdLevelImg.naturalWidth / allyBirdLevelImg.naturalHeight);
  const bob = Math.sin(bird.hoverPhase) * 1.5;
  ctx.save();
  ctx.translate(bird.x, 0);
  if (bird.facing === 1) ctx.scale(-1, 1);
  ctx.drawImage(allyBirdLevelImg, -drawW / 2, bird.y - drawH / 2 + bob, drawW, drawH);
  ctx.restore();
}

function drawPlayerSprite(ctx: CanvasRenderingContext2D, state: GameState) {
  const p = state.player;

  // All normalized v2/v3 character sheets share a 220x220 cell with feet at y=212 (8px bottom margin)
  const UNIFIED_DRAW_H = 76;
  const LARISSA_DRAW_H = 86;
  const UNIFIED_FOOT_RATIO = 8 / 220;
  const FOOT_GROUND_OVERHANG = 4;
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

      const drawH = UNIFIED_DRAW_H;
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
    const deathH = isLarissa ? LARISSA_DRAW_H : UNIFIED_DRAW_H;
    if (state.selectedCharacter === 'sther') { deathSheet = stherSpriteImg; }
    if (state.selectedCharacter === 'pedro') { deathSheet = pedroSpriteImg; }
    else if (state.selectedCharacter === 'davisantos') { deathSheet = daviSantosSpriteImg; }
    else if (state.selectedCharacter === 'mariane') { deathSheet = marianeSpriteImg; }
    else if (NEW_SHEETS[state.selectedCharacter]) { deathSheet = NEW_SHEETS[state.selectedCharacter]; }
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
      const img = daviSantosTromboneImg;
      const drawH = UNIFIED_DRAW_H;
      const drawW = drawH * (img.naturalWidth / img.naturalHeight);
      const footOffset = drawH * UNIFIED_FOOT_RATIO + FOOT_GROUND_OVERHANG;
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
      const drawH = UNIFIED_DRAW_H;
      const drawW = drawH * (frameW / sheet.naturalHeight);
      const footOffset = drawH * UNIFIED_FOOT_RATIO + FOOT_GROUND_OVERHANG;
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
      const drawH = UNIFIED_DRAW_H;
      const drawW = drawH * (frameW / sheet.naturalHeight);
      const drawY = p.y + p.height - drawH + drawH * UNIFIED_FOOT_RATIO + FOOT_GROUND_OVERHANG;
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
      const drawH = state.coffeeActive && p.power === 'writer' ? 72 : UNIFIED_DRAW_H;
      const drawW = drawH * (frameW / newSheet.naturalHeight);
      const footOffset = drawH * UNIFIED_FOOT_RATIO + FOOT_GROUND_OVERHANG;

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
      const drawH = UNIFIED_DRAW_H;
      const drawW = drawH * (frameW / sheet.naturalHeight);
      const footOffset = drawH * UNIFIED_FOOT_RATIO + FOOT_GROUND_OVERHANG;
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

    const drawH = isLarissa ? LARISSA_DRAW_H : UNIFIED_DRAW_H;
    const drawW = drawH * (frameW / sprite.naturalHeight);
    const drawX = p.x + p.width / 2 - drawW / 2;
    const playerFootOffset = drawH * UNIFIED_FOOT_RATIO + FOOT_GROUND_OVERHANG;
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

    // The Larissa sheet is authored facing left, unlike the other sheets.
    const shouldFlip = isLarissa ? p.facing === 1 : p.facing === -1;
    if (shouldFlip) {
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

function drawTargetReticle(ctx: CanvasRenderingContext2D, cx: number, cy: number, isActive: boolean, emphatic = false) {
  const t = Date.now() / 200;
  const pulse = emphatic ? 0.88 + 0.12 * Math.sin(t * 2) : 0.7 + 0.3 * Math.sin(t * 2);
  const r = (emphatic ? (isActive ? 32 : 27) : (isActive ? 22 : 18)) * pulse;
  ctx.save();
  if (emphatic) {
    ctx.shadowColor = '#ff2020';
    ctx.shadowBlur = 12;
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.strokeStyle = isActive ? '#ff2020' : '#ff5252';
  ctx.lineWidth = emphatic ? 4 : isActive ? 2.5 : 1.5;
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  // Crosshair
  ctx.beginPath();
  ctx.moveTo(cx - r - 7, cy); ctx.lineTo(cx - r + 7, cy);
  ctx.moveTo(cx + r - 7, cy); ctx.lineTo(cx + r + 7, cy);
  ctx.moveTo(cx, cy - r - 7); ctx.lineTo(cx, cy - r + 7);
  ctx.moveTo(cx, cy + r - 7); ctx.lineTo(cx, cy + r + 7);
  ctx.stroke();
  if (emphatic) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(cx - 2, cy - 2, 4, 4);
  }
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
