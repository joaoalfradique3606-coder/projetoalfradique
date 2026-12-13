import { useEffect, useRef } from 'react';
import { CANVAS_HEIGHT, TILE_SIZE } from '../game/constants';
import { drawTile } from '../game/renderer';
import { CITY_MAP_URL, WORLD_CHARACTERS } from '../game/worldMap';
import type { CharacterId } from '../game/types';
import introLogo from '../assets/intro-logo.png.asset.json';
import joao from '../assets/sprites/joao-v3.png.asset.json';
import henry from '../assets/sprites/hennry-base-v3.png.asset.json';
import andrey from '../assets/sprites/andrey-base-v3.png.asset.json';
import larissa from '../assets/sprites/larissa-v2.png.asset.json';
import davi from '../assets/sprites/davi-v2.png.asset.json';
import emily from '../assets/sprites/emily-v2.png.asset.json';
import isabella from '../assets/sprites/isabella-v3.png.asset.json';
import sther from '../assets/sprites/sther-v2.png.asset.json';
import daviSantos from '../assets/sprites/davi-santos-v2.png.asset.json';
import pedro from '../assets/sprites/pedro-v2.png.asset.json';
import joaoMiguel from '../assets/sprites/joao-miguel-v2.png.asset.json';
import bernardo from '../assets/sprites/bernardo-v3.png.asset.json';
import jean from '../assets/sprites/jean-v3.png.asset.json';
import joaoPaulo from '../assets/sprites/joaopaulo-v2.png.asset.json';
import wallace from '../assets/sprites/wallace-v3.png.asset.json';
import calendario from '../assets/sprites/calebe-v2.png.asset.json';
import theo from '../assets/sprites/theo-v2.png.asset.json';
import mariane from '../assets/sprites/mariane-v2.png.asset.json';

interface Props {
  onContinue: () => void;
  onMultiplayer: () => void;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const BLOCK_SIZE = 16;
const FIVE_BLOCKS = BLOCK_SIZE * 5;
const WALK_SPEED = 44;
const CHARACTER_HEIGHT = 76;
const WALK_FRAME_BOTTOM = new WeakMap<HTMLImageElement, number>();
const PHASE_SPRITE_URLS: Partial<Record<CharacterId, string>> = {
  jp: joao.url, henry: henry.url, andrey: andrey.url, larissa: larissa.url,
  isabella: isabella.url, emily: emily.url, jean: jean.url, bernardo: bernardo.url,
  wallace: wallace.url, joaopaulo: joaoPaulo.url, davi: davi.url, davisantos: daviSantos.url,
  sther: sther.url, pedro: pedro.url, calendario: calendario.url, violonista: theo.url,
  joaomiguel: joaoMiguel.url, mariane: mariane.url,
};

function drawPhaseWalker(ctx: CanvasRenderingContext2D, image: HTMLImageElement | undefined,
  id: CharacterId, clock: number, x: number, baseline: number) {
  if (!image?.complete || image.naturalWidth === 0) return;
  const frameW = image.naturalWidth / 3;
  // Keep the running pose fixed; only the character's position is animated.
  const frame = 1;
  const drawW = CHARACTER_HEIGHT * (frameW / image.naturalHeight);
  let footBottom = WALK_FRAME_BOTTOM.get(image);
  if (footBottom === undefined) {
    const sample = document.createElement('canvas');
    sample.width = frameW;
    sample.height = image.naturalHeight;
    const sampleCtx = sample.getContext('2d', { willReadFrequently: true });
    if (!sampleCtx) return;
    sampleCtx.drawImage(image, frame * frameW, 0, frameW, image.naturalHeight, 0, 0, frameW, image.naturalHeight);
    const pixels = sampleCtx.getImageData(0, 0, sample.width, sample.height).data;
    footBottom = image.naturalHeight;
    outer: for (let y = sample.height - 1; y >= 0; y--) {
      for (let column = 0; column < sample.width; column++) {
        if (pixels[(y * sample.width + column) * 4 + 3] > 16) {
          footBottom = y + 1;
          break outer;
        }
      }
    }
    WALK_FRAME_BOTTOM.set(image, footBottom);
  }
  const drawY = baseline - footBottom * (CHARACTER_HEIGHT / image.naturalHeight);
  // Walk to the opposite side. The phase sheets face right, except Larissa's
  // sheet, which is authored facing left, so only the other characters flip.
  const flip = false;
  ctx.save();
  if (flip) {
    ctx.translate(x, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(image, frame * frameW, 0, frameW, image.naturalHeight, -drawW / 2, drawY, drawW, CHARACTER_HEIGHT);
  } else {
    ctx.drawImage(image, frame * frameW, 0, frameW, image.naturalHeight, x - drawW / 2, drawY, drawW, CHARACTER_HEIGHT);
  }
  ctx.restore();
}

/**
 * A short, non-interactive flat stage shown immediately after authentication.
 * Every city character is present in one parade lane and keeps the same five-block spacing.
 */
export default function PostLoginParade({ onContinue, onMultiplayer }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const backgroundRef = useRef<HTMLImageElement | null>(null);
  const spritesRef = useRef<Partial<Record<CharacterId, HTMLImageElement>>>({});
  const installPromptRef = useRef<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onInstallAvailable = (event: Event) => {
      event.preventDefault();
      installPromptRef.current = event as BeforeInstallPromptEvent;
    };
    window.addEventListener('beforeinstallprompt', onInstallAvailable);
    return () => window.removeEventListener('beforeinstallprompt', onInstallAvailable);
  }, []);

  const installApp = async () => {
    const prompt = installPromptRef.current;
    if (!prompt) {
      window.alert('Para instalar, abra o menu do navegador e escolha “Adicionar à tela inicial” ou “Instalar aplicativo”.');
      return;
    }
    await prompt.prompt();
    await prompt.userChoice;
    installPromptRef.current = null;
  };

  useEffect(() => {
    const background = new Image();
    background.src = CITY_MAP_URL;
    backgroundRef.current = background;

    for (const id of WORLD_CHARACTERS) {
      const url = PHASE_SPRITE_URLS[id];
      if (!url) continue;
      const image = new Image();
      image.src = url;
      spritesRef.current[id] = image;
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const panelColor = getComputedStyle(document.documentElement).getPropertyValue('--intro-panel').trim();

    let animationFrame = 0;
    const startedAt = performance.now();
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (now: number) => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const elapsed = (now - startedAt) / 1000;
      const groundY = Math.floor(height * 0.76);
      const trackWidth = WORLD_CHARACTERS.length * FIVE_BLOCKS;
      const travel = (elapsed * WALK_SPEED) % trackWidth;

      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = false;

      // Clear blue daylight sky, then softly reuse the game's city artwork as the backdrop.
      const sky = ctx.createLinearGradient(0, 0, 0, groundY);
      sky.addColorStop(0, '#58c9f4');
      sky.addColorStop(0.58, '#b7edff');
      sky.addColorStop(1, '#f8d98c');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, groundY);

      const bg = backgroundRef.current;
      if (bg?.complete && bg.naturalWidth > 0) {
        ctx.save();
        ctx.globalAlpha = 0.44;
        const scale = Math.max(width / bg.naturalWidth, groundY / bg.naturalHeight);
        const bw = bg.naturalWidth * scale;
        const bh = bg.naturalHeight * scale;
        ctx.drawImage(bg, (width - bw) / 2, groundY - bh, bw, bh);
        ctx.restore();
      }

      // Simple bright skyline keeps the stage readable even while the city image loads.
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      ctx.beginPath();
      ctx.arc(width * 0.82, height * 0.16, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(35,113,151,0.28)';
      for (let x = -30; x < width + 90; x += 86) {
        const buildingHeight = 42 + ((x / 86) % 4) * 18;
        ctx.fillRect(x, groundY - buildingHeight, 64, buildingHeight);
        ctx.fillStyle = 'rgba(255,235,145,0.55)';
        for (let wy = groundY - buildingHeight + 12; wy < groundY - 8; wy += 18) {
          ctx.fillRect(x + 12, wy, 8, 5);
          ctx.fillRect(x + 34, wy, 8, 5);
        }
        ctx.fillStyle = 'rgba(35,113,151,0.28)';
      }

      // Faixa lateral preta no lado oposto ao exemplo: ela fica na camada de
      // fundo, portanto o chão e os personagens continuam passando por cima.
      const sidePanelWidth = width * (347 / 1920);
      ctx.fillStyle = `hsl(${panelColor})`;
      ctx.fillRect(width - width * (169 / 1920) - sidePanelWidth, 0, sidePanelWidth, height);

      // Same square tiles and vertical scale as the platformer, above the panel.
      const stageScale = height / CANVAS_HEIGHT;
      ctx.save();
      ctx.translate(0, groundY);
      ctx.scale(stageScale, stageScale);
      for (let rowY = 0; rowY < (height - groundY) / stageScale; rowY += TILE_SIZE) {
        for (let x = 0; x < width / stageScale; x += TILE_SIZE) {
          drawTile(ctx, 'ground', x, rowY);
        }
      }
      ctx.restore();

      // The phase is wider than the screen. Characters stay five blocks apart and loop forever.
      WORLD_CHARACTERS.forEach((id, index) => {
        let x = index * FIVE_BLOCKS + travel - width * 0.28;
        while (x < -FIVE_BLOCKS) x += trackWidth;
        while (x > width + FIVE_BLOCKS) x -= trackWidth;
        drawPhaseWalker(ctx, spritesRef.current[id], id, elapsed + index * 0.08, x, groundY);
      });
      animationFrame = requestAnimationFrame(draw);
    };

    animationFrame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <main className="fixed inset-0 overflow-hidden bg-background text-foreground select-none" aria-label="Fase de chegada à cidade">
      <canvas ref={canvasRef} className="absolute inset-0 block" />
      <div className="intro-actions">
        <h1 className="intro-title">
          <img src={introLogo.url} alt="Jogo do João" className="intro-logo" draggable={false} />
        </h1>
        <button
          type="button"
          onClick={onContinue}
          aria-label="Jogar"
          className="intro-action intro-play"
        >
          JOGAR
        </button>
        <button
          type="button"
          onClick={installApp}
          aria-label="Baixar jogo"
          className="intro-action intro-download"
        >
          BAIXAR JOGO
        </button>
        <button
          type="button"
          onClick={onMultiplayer}
          aria-label="Multiplayer"
          className="intro-action intro-multiplayer"
        >
          MULTIPLAYER
        </button>
      </div>
    </main>
  );
}
