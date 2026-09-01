import { Gift } from 'lucide-react';

interface Props {
  onClaim: () => void;
}

export default function RewardScreen({ onClaim }: Props) {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center gap-6 bg-[#040a1f] px-6 text-center text-white"
      style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}>
      <span className="animate-bounce text-5xl">🏆</span>
      <h2 className="text-lg text-yellow-300 sm:text-2xl">VOCÊ GANHOU!</h2>
      <p className="text-[10px] leading-4 text-sky-300">Fase concluída — gire a roleta e leve suas moedas.</p>
      <button
        onClick={onClaim}
        className="inline-flex items-center gap-2 rounded-xl border-4 border-fuchsia-400 bg-[#2a0a3a] px-6 py-4 text-xs tracking-widest text-fuchsia-200 shadow-[0_0_24px_rgba(232,121,249,0.4)] active:translate-y-1 sm:text-base"
      >
        <Gift className="h-5 w-5" /> RESGATAR RECOMPENSA
      </button>
    </div>
  );
}
