import { useEffect } from 'react';
import titleBg from '../assets/title-bg.png.asset.json';

interface Props { onStart: () => void }

export default function TitleScreen({ onStart }: Props) {
  useEffect(() => {
    const go = () => onStart();
    window.addEventListener('keydown', go, { once: true });
    window.addEventListener('pointerdown', go, { once: true });
    return () => {
      window.removeEventListener('keydown', go);
      window.removeEventListener('pointerdown', go);
    };
  }, [onStart]);

  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-end pb-16 cursor-pointer select-none"
      style={{
        backgroundImage: `url(${titleBg.url})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        imageRendering: 'pixelated',
      }}
    >
      <div
        className="animate-pulse rounded border-2 border-yellow-400/60 bg-black/60 px-6 py-3 text-center text-white shadow-[0_0_20px_rgba(251,191,36,0.7)]"
        style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif", letterSpacing: '0.08em' }}
      >
        <span className="text-yellow-300 text-xs sm:text-sm">▸ TOQUE A TELA PARA COMEÇAR ◂</span>
      </div>
    </div>
  );
}
