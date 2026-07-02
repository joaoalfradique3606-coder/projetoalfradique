import { Users, Map, Dice5, Settings as SettingsIcon, LogOut, Crown } from 'lucide-react';
import { CloudProfile } from '../game/cloudProfile';

interface Props {
  profile: CloudProfile;
  onSelectCharacter: () => void;
  onLevels: () => void;
  onRoleta: () => void;
  onSettings: () => void;
  onLogout: () => void;
}

type Tile = { id: string; label: string; color: string; icon: JSX.Element; onClick: () => void };

export default function MainMenu({ profile, onSelectCharacter, onLevels, onRoleta, onSettings, onLogout }: Props) {
  const tiles: Tile[] = [
    { id: 'chars', label: 'SELEÇÃO DE\nPERSONAGENS', color: '#3b82f6', icon: <Users className="h-16 w-16" />, onClick: onSelectCharacter },
    { id: 'levels', label: 'FASES', color: '#22c55e', icon: <Map className="h-16 w-16" />, onClick: onLevels },
    { id: 'roleta', label: 'ROLETA', color: '#a855f7', icon: <Dice5 className="h-16 w-16" />, onClick: onRoleta },
    { id: 'settings', label: 'CONFIGURAÇÕES', color: '#f97316', icon: <SettingsIcon className="h-16 w-16" />, onClick: onSettings },
  ];

  return (
    <div className="fixed inset-0 flex flex-col bg-[#040a1f] text-white"
      style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}>
      {/* Top bar */}
      <div className="flex items-center justify-between gap-2 border-b-2 border-sky-500/40 bg-[#0a1230]/80 px-3 py-2">
        <div className="flex items-center gap-2 rounded-full border-2 border-sky-400 bg-[#0a1230] px-3 py-1">
          {profile.isAdmin && <Crown className="h-3 w-3 text-yellow-300" />}
          <span className="text-[10px] text-sky-300">{profile.name.toUpperCase()}</span>
          <span className="text-[10px] text-yellow-300">🪙{profile.coinBank.toLocaleString()}</span>
          <span className="text-[10px] text-fuchsia-300">🎰{profile.spins}</span>
        </div>
        <button onClick={onLogout}
          className="inline-flex items-center gap-1 rounded border-2 border-sky-400 bg-[#0a1230] px-2 py-1 text-[9px] text-sky-200">
          <LogOut className="h-3 w-3" /> SAIR
        </button>
      </div>

      {/* Grid — 4 giant tiles */}
      <div className="grid flex-1 grid-cols-2 gap-2 p-2 md:grid-cols-4">
        {tiles.map(t => (
          <button
            key={t.id}
            onClick={t.onClick}
            className="group relative flex flex-col items-center justify-center gap-3 rounded-md border-4 border-black/60 text-white shadow-[inset_0_-8px_0_rgba(0,0,0,0.35),inset_0_8px_0_rgba(255,255,255,0.18)] transition active:translate-y-1"
            style={{ background: t.color }}
          >
            <span className="opacity-90">{t.icon}</span>
            <span
              className="whitespace-pre-line px-2 text-center text-sm sm:text-lg md:text-xl"
              style={{ WebkitTextStroke: '1px rgba(0,0,0,0.6)', textShadow: '0 2px 0 rgba(0,0,0,0.4)' }}
            >
              {t.label}
            </span>
            {/* Pixel corner marks */}
            {[[0,0],[0,1],[1,0],[1,1]].map(([x,y],i) => (
              <span key={i} className="absolute h-2 w-2 bg-black/70"
                style={{ [x ? 'right' : 'left']: 2, [y ? 'bottom' : 'top']: 2 } as any} />
            ))}
          </button>
        ))}
      </div>
    </div>
  );
}
