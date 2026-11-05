import { useState } from 'react';
import { CharacterId } from '../game/types';
import { CloudProfile, saveSeenCharacters } from '../game/cloudProfile';
import { CHIBI_ORDER, CHAR_LABELS, getSeenChars, addSeenChar } from '../game/worldMap';
import { playCoinSfx } from '../game/music';

const ICONS = import.meta.glob('../assets/select-icons/*.png.asset.json', { eager: true }) as Record<string, { default: { url: string } }>;
const iconFor = (id: string) => ICONS[`../assets/select-icons/${id}.png.asset.json`]?.default.url;

interface Props {
  profile: CloudProfile;
  onDone: () => void;
}

export default function RewardScreen({ profile, onDone }: Props) {
  const [prize, setPrize] = useState<CharacterId | null | undefined>(undefined);

  const redeem = () => {
    const seen = Array.from(new Set([...getSeenChars(), ...(profile.seenCharacters || [])])) as CharacterId[];
    const pool = CHIBI_ORDER.filter(id => {
      if (id === 'jp' || seen.includes(id)) return false;
      const k = (id === 'henry' ? 'hennry' : id) + 'Unlocked';
      return !(profile as any)[k];
    });
    const p = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    if (p) { addSeenChar(p); saveSeenCharacters(profile, [...seen, p]).catch(() => {}); }
    playCoinSfx();
    setPrize(p);
  };

  const font = { fontFamily: "'Press Start 2P', system-ui, sans-serif" };

  if (prize === undefined) return (
    <div className="fixed inset-0 flex flex-col items-center justify-center gap-6 bg-[#040a1f] px-6 text-center text-white select-none" style={font}>
      <h2 className="text-sm text-yellow-300 sm:text-xl">VOCÊ VENCEU!</h2>
      <button onClick={redeem} className="rounded-xl border-4 border-yellow-400 bg-[#2a1a0a] px-6 py-4 text-xs text-yellow-200 animate-pulse">RESGATAR RECOMPENSA</button>
    </div>
  );

  return (
    <div onClick={onDone} className="fixed inset-0 flex cursor-pointer flex-col items-center justify-center gap-3 bg-[#040a1f] px-6 text-center text-white select-none" style={font}>
      {prize ? (
        <>
          <h2 className="text-xs text-yellow-300 sm:text-lg">VOCÊ LIBERTOU UM HERÓI!</h2>
          <img src={iconFor(prize)} alt={CHAR_LABELS[prize]} className="h-40 w-40 object-contain animate-bounce" />
          <p className="text-sm text-sky-200">{CHAR_LABELS[prize]}</p>
          <p className="text-[9px] leading-relaxed text-sky-300">Ele está andando pela cidade!<br />Esbarre nele e compre por 100 moedas.</p>
        </>
      ) : (
        <h2 className="text-xs text-yellow-300">Todos os heróis já foram libertados!</h2>
      )}
      <p className="mt-4 text-[8px] text-fuchsia-200 animate-pulse">Toque na tela para voltar à cidade</p>
    </div>
  );
}
