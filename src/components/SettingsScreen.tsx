import { useEffect, useState } from 'react';
import { ArrowLeft, Volume2, VolumeX, Maximize2, Minimize2, Pencil, Package } from 'lucide-react';
import { isMuted, toggleMuted, onMuteChange } from '../game/music';
import FunKitButton from './FunKitButton';
import { CloudProfile } from '../game/cloudProfile';

interface Props {
  profile: CloudProfile;
  onBack: () => void;
  onOpenEditor?: () => void;
}

export default function SettingsScreen({ profile, onBack, onOpenEditor }: Props) {
  const [m, setM] = useState(isMuted());
  const [fs, setFs] = useState(!!document.fullscreenElement);

  useEffect(() => onMuteChange(setM), []);
  useEffect(() => {
    const h = () => setFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', h);
    return () => document.removeEventListener('fullscreenchange', h);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (e) { console.warn(e); }
  };

  const Row = ({ icon, label, value, onClick }: { icon: JSX.Element; label: string; value: string; onClick: () => void }) => (
    <button onClick={onClick}
      className="flex items-center justify-between rounded-lg border-2 border-sky-500/50 bg-[#0a1230]/80 px-4 py-3 text-left hover:bg-[#132050]">
      <span className="flex items-center gap-3 text-xs text-sky-200">{icon}{label}</span>
      <span className="text-xs text-yellow-300">{value}</span>
    </button>
  );

  return (
    <div className="fixed inset-0 flex flex-col bg-[#040a1f] text-white"
      style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}>
      <div className="flex items-center justify-between border-b-2 border-sky-500/40 bg-[#0a1230]/80 px-3 py-2">
        <button onClick={onBack} className="inline-flex items-center gap-1 rounded border-2 border-sky-400 bg-[#0a1230] px-2 py-1 text-[9px]">
          <ArrowLeft className="h-3 w-3" /> MENU
        </button>
        <span className="text-sm text-orange-300">CONFIGURAÇÕES</span>
        <span className="w-16" />
      </div>

      <div className="mx-auto mt-4 flex w-full max-w-md flex-col gap-3 px-4">
        <Row
          icon={m ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          label="MÚSICA" value={m ? 'OFF' : 'ON'} onClick={toggleMuted}
        />
        <Row
          icon={fs ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          label="TELA CHEIA" value={fs ? 'ATIVA' : 'DESATIVADA'} onClick={toggleFullscreen}
        />
        <div className="flex items-center justify-between rounded-lg border-2 border-fuchsia-500/50 bg-[#180a30]/80 px-4 py-3">
          <span className="flex items-center gap-3 text-xs text-fuchsia-200"><Package className="h-4 w-4" />FUN KIT</span>
          <FunKitButton />
        </div>
        {profile.isAdmin && onOpenEditor && (
          <button onClick={onOpenEditor}
            className="flex items-center justify-between rounded-lg border-2 border-yellow-500/60 bg-[#301a00]/80 px-4 py-3 text-left hover:bg-[#402000]">
            <span className="flex items-center gap-3 text-xs text-yellow-200"><Pencil className="h-4 w-4" />CRIAR FASES</span>
            <span className="text-[9px] text-yellow-300">ADMIN</span>
          </button>
        )}
      </div>
    </div>
  );
}
