import { useMemo, useState } from 'react';
import { CharacterId } from '../game/types';
import { CloudProfile } from '../game/cloudProfile';
import { CHIBI_ORDER, CHIBI_URL, CHAR_LABELS, chibiFrame, getSeenChars, addSeenChar } from '../game/worldMap';
import ufoImg from '../assets/boss-ufo-cat.png.asset.json';
import { playCoinSfx } from '../game/music';

interface Props {
  profile: CloudProfile;
  onDone: () => void;
}

const TAPS = 10;

export default function RewardScreen({ profile, onDone }: Props) {
  const [left, setLeft] = useState(TAPS);
  const [shake, setShake] = useState(0);
  const prize = useMemo<CharacterId | null>(() => {
    const seen = getSeenChars();
    const pool = CHIBI_ORDER.filter(id => {
      if (id === 'jp' || seen.includes(id)) return false;
      const k = (id === 'henry' ? 'hennry' : id) + 'Unlocked';
      return !(profile as any)[k];
    });
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  }, [profile]);

  const tap = () => {
    if (left <= 0) return;
    const n = left - 1;
    setLeft(n); setShake(s => s + 1);
    if (n === 0) { playCoinSfx(); if (prize) addSeenChar(prize); }
  };

  const f = prize ? chibiFrame(prize) : null;
  const font = { fontFamily: "'Press Start 2P', system-ui, sans-serif" };

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center gap-4 bg-[#040a1f] px-6 text-center text-white select-none" style={font}>
      {left > 0 ? (
        <>
          <h2 className="text-sm text-yellow-300 sm:text-xl">VOCÊ GANHOU!</h2>
          <p className="text-[10px] text-sky-300">Toque no disco voador para quebrá-lo!</p>
          <button onPointerDown={tap} aria-label="Quebrar disco voador"
            key={shake}
            className="relative h-36 w-52 animate-[ufoShake_0.25s] sm:h-44 sm:w-64"
            style={{ backgroundImage: `url(${ufoImg.url})`, backgroundSize: 'contain', backgroundRepeat: 'no-repeat', backgroundPosition: 'center', filter: `brightness(${0.6 + left / 25})` }}>
            <span className="absolute inset-0 flex items-center justify-center text-3xl opacity-80">{left < TAPS ? '✨' : ''}</span>
          </button>
          <div className="h-3 w-48 overflow-hidden rounded border-2 border-fuchsia-400">
            <div className="h-full bg-fuchsia-400 transition-all" style={{ width: `${(left / TAPS) * 100}%` }} />
          </div>
          <p className="text-xs text-fuchsia-200">{left}/{TAPS}</p>
        </>
      ) : (
        <>
          <span className="animate-bounce text-4xl">💥⭐🎉</span>
          {prize && f ? (
            <>
              <h2 className="text-xs text-yellow-300 sm:text-lg">NOVO HERÓI VISTO NA CIDADE!</h2>
              <div style={{ width: f.sw, height: f.sh, backgroundImage: `url(${CHIBI_URL})`, backgroundPosition: `-${f.sx}px -${f.sy}px`, transform: 'scale(1.1)' }} />
              <p className="text-sm text-sky-200">{CHAR_LABELS[prize]}</p>
              <p className="text-[9px] text-sky-300">Encontre-o na cidade e compre por 100 moedas.</p>
            </>
          ) : (
            <h2 className="text-xs text-yellow-300">Todos os heróis já foram encontrados!</h2>
          )}
          <button onClick={onDone} className="rounded-xl border-4 border-yellow-400 bg-[#2a1a0a] px-6 py-3 text-xs text-yellow-200">CONTINUAR</button>
        </>
      )}
      <style>{`@keyframes ufoShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px) rotate(-4deg)}75%{transform:translateX(8px) rotate(4deg)}}`}</style>
    </div>
  );
}
