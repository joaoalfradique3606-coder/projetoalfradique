import { ArrowLeft } from 'lucide-react';
import chapter1 from '../assets/world/chapter1.jpg.asset.json';

interface Props {
  onBack: () => void;
  onSelectChapter: () => void;
}

export default function StoryMode({ onBack, onSelectChapter }: Props) {
  return (
    <div className="fixed inset-0 flex flex-col bg-[#040a1f] text-white"
      style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}>
      <div className="flex items-center justify-between border-b-2 border-sky-500/40 bg-[#0a1230]/80 px-3 py-2">
        <button onClick={onBack} className="inline-flex items-center gap-1 rounded border-2 border-sky-400 bg-[#0a1230] px-2 py-1 text-[9px]">
          <ArrowLeft className="h-3 w-3" /> MENU
        </button>
        <span className="text-sm text-green-300">MODO HISTÓRIA</span>
        <span className="w-16" />
      </div>

      <div className="flex flex-1 items-center justify-center p-4">
        <button
          onClick={onSelectChapter}
          className="group flex w-full max-w-3xl items-center gap-4 rounded-lg border-4 border-yellow-500/80 bg-[#0a1230] p-3 text-left shadow-[0_0_24px_rgba(250,204,21,0.25)] transition active:translate-y-1"
        >
          <img
            src={chapter1.url}
            alt="Capítulo 1: A Invasão"
            className="h-28 w-28 flex-none rounded border-2 border-black/60 object-cover sm:h-40 sm:w-40"
            style={{ imageRendering: 'pixelated' }}
          />
          <span className="flex flex-col gap-2">
            <span className="text-xs text-yellow-300 sm:text-lg">CAPÍTULO 1</span>
            <span className="text-[10px] leading-4 text-sky-200 sm:text-sm">A INVASÃO</span>
          </span>
        </button>
      </div>
    </div>
  );
}
