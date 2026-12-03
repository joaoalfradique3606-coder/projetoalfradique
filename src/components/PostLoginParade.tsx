import { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { CITY_MAP_URL, WORLD_CHARACTERS } from '../game/worldMap';
import { WORLD_SPRITE_URLS, drawWorldCharacter } from '../game/worldSprites';
import type { CharacterId } from '../game/types';

interface Props {
  onContinue: () => void;
}

const BLOCK_SIZE = 16;
const FIVE_BLOCKS = BLOCK_SIZE * 5;
const WALK_SPEED = 28;
const CHARACTER_HEIGHT = 76;

/**
 * A short, non-interactive flat stage shown immediately after authentication.
 * Every city character is present in one parade lane and keeps the same five-block spacing.
 */
export default function PostLoginParade({ onContinue }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const backgroundRef = useRef<HTMLImageElement | null>(null);
  const spritesRef = useRef<Partial<Record<CharacterId, HTMLImageElement>>>({});

  useEffect(() => {
    const background = new Image();
    background.src = CITY_MAP_URL;
    backgroundRef.current = background;

    for (const id of WORLD_CHARACTERS) {
      const url = WORLD_SPRITE_URLS[id];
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

      // Flat stage: no platforms, enemies or obstacles.
      ctx.fillStyle = '#65b84f';
      ctx.fillRect(0, groundY, width, height - groundY);
      ctx.fillStyle = '#338038';
      ctx.fillRect(0, groundY, width, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      for (let x = -40; x < width + 40; x += 32) ctx.fillRect(x, groundY + 22, 16, 3);

      // The phase is wider than the screen. Characters stay five blocks apart and loop forever.
      WORLD_CHARACTERS.forEach((id, index) => {
        let x = index * FIVE_BLOCKS - travel + width * 0.72;
        while (x < -FIVE_BLOCKS) x += trackWidth;
        while (x > width + FIVE_BLOCKS) x -= trackWidth;
        drawWorldCharacter(ctx, spritesRef.current[id], id, 'right', true, elapsed + index * 0.08, x, groundY + 4, CHARACTER_HEIGHT);
      });

      ctx.fillStyle = 'rgba(5,35,58,0.68)';
      ctx.fillRect(0, groundY - 2, width, 2);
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
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center gap-2 px-4 pt-5 text-center">
        <h1 className="text-xl font-black tracking-[0.18em] text-white drop-shadow-[2px_2px_0_#20506a] sm:text-3xl">UM NOVO DIA NA CIDADE</h1>
        <p className="rounded-full bg-black/35 px-4 py-2 text-[10px] font-bold tracking-wide text-white sm:text-xs">
          Todos estão chegando — cinco blocos de distância entre cada personagem
        </p>
      </div>
      <button
        type="button"
        onClick={onContinue}
        className="absolute bottom-5 right-5 z-10 inline-flex items-center gap-2 rounded-xl border-2 border-yellow-200 bg-yellow-400 px-4 py-3 text-xs font-black text-slate-900 shadow-[0_4px_0_#9a6b05] transition-transform active:translate-y-1 active:shadow-none sm:bottom-8 sm:right-8 sm:px-6 sm:text-sm"
      >
        CONTINUAR <ArrowRight size={18} strokeWidth={3} />
      </button>
    </main>
  );
}
