import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { isMuted, toggleMuted, onMuteChange } from '../game/music';

interface Props { className?: string }

export default function MusicToggle({ className = '' }: Props) {
  const [m, setM] = useState(isMuted());
  useEffect(() => onMuteChange(setM), []);
  return (
    <button
      onClick={toggleMuted}
      aria-label={m ? 'Ativar música' : 'Silenciar música'}
      title={m ? 'Ativar música' : 'Silenciar música'}
      className={`inline-flex items-center justify-center rounded-md border-2 border-sky-400 bg-[#0a1230]/80 p-2 text-sky-200 shadow-[0_0_10px_rgba(56,189,248,0.5)] hover:bg-sky-900/60 ${className}`}
    >
      {m ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
    </button>
  );
}
