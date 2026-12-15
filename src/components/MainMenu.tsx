import { Users, Settings, LogOut, Crown, Play } from 'lucide-react';
import { CloudProfile } from '../game/cloudProfile';
import shadowManSpriteUrl from '../assets/enemies/shadow-man.png';

interface Props {
  profile: CloudProfile;
  onSelectCharacter: () => void;
  onStory: () => void;
  onSettings: () => void;
  onSecretMissions: () => void;
  onContinue: () => void;
  onLogout: () => void;
}

type Tile = { id: string; label: string; color: string; icon: JSX.Element; onClick: () => void };

export default function MainMenu({ profile, onSelectCharacter, onStory, onSettings, onSecretMissions, onContinue, onLogout }: Props) {
  const tiles: Tile[] = [
    { id: 'continue', label: 'CONTINUAR', color: '#eab308', icon: <Play className="h-16 w-16" />, onClick: onContinue },
    { id: 'chars', label: 'PERSONAGENS', color: '#2563eb', icon: <Users className="h-16 w-16" />, onClick: onSelectCharacter },
    { id: 'settings', label: 'CONFIGURAÇÕES', color: '#7c3aed', icon: <Settings className="h-16 w-16" />, onClick: onSettings },
    { id: 'secret-missions', label: 'MISSÕES\nSECRETAS', color: '#16a34a', icon: (
      <span className="relative h-16 w-16 overflow-hidden rounded-full border-2 border-green-200/70 bg-[#071b11] shadow-[0_0_18px_rgba(187,247,208,0.35)]">
        <img src={shadowManSpriteUrl} alt="Rosto encapuzado do Homem Sombrio" className="absolute left-1/2 top-[-6px] h-auto w-[104px] max-w-none -translate-x-1/2" style={{ filter: 'brightness(.68) contrast(1.35)' }} />
      </span>
    ), onClick: onSecretMissions },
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

      {/* Cartões altos, como no menu original */}
      <div className="grid flex-1 grid-cols-2 items-center justify-items-center gap-3 p-3 sm:grid-cols-4">
        {tiles.map(t => (
          <button
            key={t.id}
            onClick={t.onClick}
            className="group relative flex h-[36vh] w-full max-w-[260px] flex-col items-center justify-center gap-3 rounded-md border-4 border-black/60 text-white shadow-[inset_0_-8px_0_rgba(0,0,0,0.35),inset_0_8px_0_rgba(255,255,255,0.18)] transition active:translate-y-1 sm:h-[72vh]"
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
