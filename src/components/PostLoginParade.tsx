import { useEffect, useRef, useState } from 'react';
import { CITY_MAP_URL, WORLD_CHARACTERS } from '../game/worldMap';
import type { CharacterId } from '../game/types';
import { playTrack, stop as stopMusic } from '../game/music';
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
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const BLOCK_SIZE = 16;
const FIVE_BLOCKS = BLOCK_SIZE * 5;
const WALK_SPEED = 34;
const CHARACTER_HEIGHT = 76;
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
  const footOffset = CHARACTER_HEIGHT * (8 / 220) + 4;
  const drawY = baseline - CHARACTER_HEIGHT + footOffset;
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
export default function PostLoginParade({ onContinue }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const backgroundRef = useRef<HTMLImageElement | null>(null);
  const spritesRef = useRef<Partial<Record<CharacterId, HTMLImageElement>>>({});
  const installPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const [blackFade, setBlackFade] = useState(1);

  useEffect(() => {
    playTrack('title');
    const reveal = window.setTimeout(() => setBlackFade(0), 80);
    return () => {
      window.clearTimeout(reveal);
      stopMusic();
    };
  }, []);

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
      const sidePanelWidth = Math.min(420, Math.max(220, width * 0.22));
      ctx.fillStyle = '#000';
      ctx.fillRect(width - sidePanelWidth, 0, sidePanelWidth, groundY);

      // Flat stage: no platforms, enemies, obstacles or street markings.
      ctx.fillStyle = '#2f6f35';
      ctx.fillRect(0, groundY, width, height - groundY);
      ctx.fillStyle = '#245a2b';
      ctx.fillRect(0, groundY, width, 18);
      // Large floor blocks, matching the readable scale of the intro gameplay
      // instead of the tiny grid that made the arrival scene look noisy.
      const floorBlockW = 128;
      const floorBlockH = 84;
      ctx.fillStyle = 'rgba(8,45,20,0.24)';
      ctx.strokeStyle = 'rgba(5,35,18,0.42)';
      ctx.lineWidth = 2;
      for (let rowY = groundY + 18; rowY < height; rowY += floorBlockH) {
        for (let x = 0; x < width; x += floorBlockW) {
          ctx.fillRect(x, rowY, floorBlockW, floorBlockH);
          ctx.strokeRect(x + 1, rowY + 1, floorBlockW - 2, floorBlockH - 2);
        }
      }
      // Draw the ground guide before the characters, so it stays below their feet.
      ctx.fillStyle = 'rgba(5,35,58,0.68)';
      ctx.fillRect(0, groundY + 16, width, 2);

      // The phase is wider than the screen. Characters stay five blocks apart and loop forever.
      WORLD_CHARACTERS.forEach((id, index) => {
        let x = index * FIVE_BLOCKS + travel - width * 0.28;
        while (x < -FIVE_BLOCKS) x += trackWidth;
        while (x > width + FIVE_BLOCKS) x -= trackWidth;
        drawPhaseWalker(ctx, spritesRef.current[id], id, elapsed + index * 0.08, x, groundY + 8);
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
    <main className="fixed inset-0 overflow-hidden bg-sky-300 text-white select-none" aria-label="Fase de chegada à cidade">
      <canvas ref={canvasRef} className="absolute inset-0 block" />
      <div className="absolute right-0 top-0 z-10 flex h-[76%] w-[22vw] min-w-[220px] max-w-[420px] flex-col items-center gap-6 px-4 pt-[8%]">
        <h1
          className="flex flex-col text-center text-2xl font-black uppercase leading-[0.92] tracking-tight text-[#ffd21f] sm:text-4xl"
          style={{
            fontFamily: '"Press Start 2P", "Arial Black", sans-serif',
            textShadow: '4px 4px 0 #b45a08, 0 0 2px #fff2a0',
          }}
          aria-label="Jogo do João"
        >
          <span>JOGO DO</span>
          <span>JOÃO</span>
        </h1>
        <button
          type="button"
          onClick={onContinue}
          aria-label="Jogar"
          className="w-full border-2 border-green-300 bg-[#58bf52] px-3 py-3 text-center text-base font-black tracking-wide text-white shadow-[0_4px_0_#27752c] transition-transform active:translate-y-1 active:shadow-none sm:text-xl"
        >
          JOGAR
        </button>
        <button
          type="button"
          onClick={installApp}
          aria-label="Baixar jogo"
          className="w-full border-2 border-red-300 bg-[#ef4b4b] px-3 py-3 text-center text-base font-black tracking-wide text-white shadow-[0_4px_0_#9c2525] transition-transform active:translate-y-1 active:shadow-none sm:text-xl"
        >
          BAIXAR JOGO
        </button>
      </div>
      <div
        className="pointer-events-none absolute inset-0 z-20 bg-black transition-opacity duration-[1200ms] ease-out"
        style={{ opacity: blackFade }}
        aria-hidden="true"
      />
    </main>
  );
}
