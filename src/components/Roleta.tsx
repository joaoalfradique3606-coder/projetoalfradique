import { useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { addCoins, addSpins, CloudProfile } from '../game/cloudProfile';

interface Props {
  profile: CloudProfile;
  onProfileChange: (p: CloudProfile) => void;
  onBack: () => void;
}

// Weighted rewards: smaller wins are common, big ones rare.
const REWARDS: { coins: number; weight: number; color: string }[] = [
  { coins: 10,  weight: 30, color: '#22c55e' },
  { coins: 20,  weight: 22, color: '#3b82f6' },
  { coins: 30,  weight: 15, color: '#0ea5e9' },
  { coins: 40,  weight: 12, color: '#a855f7' },
  { coins: 50,  weight: 8,  color: '#ec4899' },
  { coins: 60,  weight: 6,  color: '#f97316' },
  { coins: 80,  weight: 4,  color: '#ef4444' },
  { coins: 100, weight: 3,  color: '#facc15' },
];

function pickReward() {
  const total = REWARDS.reduce((s, r) => s + r.weight, 0);
  let n = Math.random() * total;
  for (let i = 0; i < REWARDS.length; i++) {
    n -= REWARDS[i].weight;
    if (n <= 0) return i;
  }
  return 0;
}

export default function Roleta({ profile, onProfileChange, onBack }: Props) {
  const [rot, setRot] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [msg, setMsg] = useState('');
  // Only one spin is allowed per visit to the roulette.
  const [used, setUsed] = useState(false);

  const spin = async () => {
    if (spinning || used || profile.spins <= 0) return;
    setUsed(true);
    setSpinning(true); setMsg('');
    const idx = pickReward();
    const slice = 360 / REWARDS.length;
    const targetAngle = 360 * 6 + (360 - (idx * slice + slice / 2));
    setRot(r => r + targetAngle);

    // consume 1 spin immediately
    const afterSpin = await addSpins(profile, -1);
    setTimeout(async () => {
      const reward = REWARDS[idx].coins;
      const afterCoins = await addCoins(afterSpin, reward);
      onProfileChange(afterCoins);
      setMsg(`+${reward} 🪙`);
      setSpinning(false);
    }, 4200);
  };

  const slice = 360 / REWARDS.length;
  return (
    <div className="fixed inset-0 flex flex-col items-center bg-[#0a0a20] px-4 py-4 text-white"
      style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}>
      <div className="flex w-full items-center justify-between">
        <button onClick={onBack} className="inline-flex items-center gap-1 rounded border-2 border-sky-400 bg-[#0a1230] px-3 py-1 text-[10px]">
          <ArrowLeft className="h-3 w-3" /> VOLTAR
        </button>
        <div className="text-xs text-yellow-300">🎰 GIROS: {profile.spins}</div>
        <div className="text-xs text-yellow-300">🪙 {profile.coinBank.toLocaleString()}</div>
      </div>

      <h2 className="mt-2 text-lg text-fuchsia-300" style={{ letterSpacing: '0.1em' }}>ROLETA DA SORTE</h2>

      <div className="relative mt-4 flex-1 flex items-center justify-center">
        {/* pointer */}
        <div className="absolute -top-0 left-1/2 z-10 -translate-x-1/2 border-x-8 border-t-[18px] border-x-transparent border-t-yellow-400" />
        <button
          onClick={spin}
          disabled={spinning || used || profile.spins <= 0}
          className="relative aspect-square w-[min(70vh,90vw)] max-w-[440px] cursor-pointer disabled:cursor-not-allowed disabled:opacity-70"
          aria-label="Girar roleta"
        >
          <div
            className="absolute inset-0 overflow-hidden rounded-full border-8 border-yellow-500 shadow-[0_0_40px_rgba(250,204,21,0.7)]"
            style={{
              transform: `rotate(${rot}deg)`,
              transition: spinning ? 'transform 4s cubic-bezier(0.15,0.9,0.2,1)' : undefined,
              background: `conic-gradient(${REWARDS.map((r, i) => `${r.color} ${i*slice}deg ${(i+1)*slice}deg`).join(',')})`,
            }}
          >

            {REWARDS.map((r, i) => (
              <div key={i} className="absolute inset-0" style={{
                transform: `rotate(${i * slice + slice / 2}deg)`,
              }}>
                <div className="absolute left-1/2 top-4 -translate-x-1/2 text-lg font-black text-black"
                  style={{ WebkitTextStroke: '1px white' }}>
                  {r.coins}
                </div>
              </div>
            ))}
          </div>
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-yellow-500 bg-black" />
        </button>
      </div>

      <div className="my-3 text-center text-[10px] text-fuchsia-200">
        {spinning ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : used ? 'VOCÊ JÁ GIROU — 1 GIRO POR FASE' : profile.spins > 0 ? 'Toque na roleta para girar' : 'SEM GIROS'}
      </div>

      {profile.spins === 0 && !spinning && !used && (
        <p className="text-[10px] text-sky-300">Termine uma fase (pegue a ⭐) para ganhar um giro.</p>
      )}
      {msg && <div className="text-lg text-yellow-300">{msg}</div>}
    </div>
  );
}
