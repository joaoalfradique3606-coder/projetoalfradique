import { useEffect, useState } from 'react';
import { ArrowLeft, Volume2, VolumeX, Maximize2, Minimize2, Pencil, Package, Music, Zap, Map, Film, Bird, Heart } from 'lucide-react';
import {
  isMuted, toggleMuted, onMuteChange,
  isSfxMuted, toggleSfxMuted, onSfxMuteChange,
  getMusicVolume, setMusicVolume, onMusicVolumeChange,
  getSfxVolume, setSfxVolume, onSfxVolumeChange,
} from '../game/music';
import FunKitButton from './FunKitButton';
import { CloudProfile } from '../game/cloudProfile';
import { Switch } from './ui/switch';

interface Props {
  profile: CloudProfile;
  onBack: () => void;
  onOpenEditor?: () => void;
  onOpenClassicLevels?: () => void;
  onWatchIntro?: () => void;
  allyBirdEnabled?: boolean;
  onAllyBirdChange?: (enabled: boolean) => void;
  unlimitedLivesEnabled?: boolean;
  onUnlimitedLivesChange?: (enabled: boolean) => void;
}

export default function SettingsScreen({ profile, onBack, onOpenEditor, onOpenClassicLevels, onWatchIntro, allyBirdEnabled = false, onAllyBirdChange, unlimitedLivesEnabled = false, onUnlimitedLivesChange }: Props) {
  const [m, setM] = useState(isMuted());
  const [sm, setSm] = useState(isSfxMuted());
  const [mv, setMv] = useState(getMusicVolume());
  const [sv, setSv] = useState(getSfxVolume());
  const [fs, setFs] = useState(!!document.fullscreenElement);

  useEffect(() => onMuteChange(setM), []);
  useEffect(() => onSfxMuteChange(setSm), []);
  useEffect(() => onMusicVolumeChange(setMv), []);
  useEffect(() => onSfxVolumeChange(setSv), []);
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

  return (
    <div className="fixed inset-0 flex flex-col bg-[#040a1f] text-white"
      style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}>
      <div className="flex items-center justify-between border-b-2 border-sky-500/40 bg-[#0a1230]/80 px-3 py-2">
        <button onClick={onBack} className="inline-flex items-center gap-1 rounded border-2 border-sky-400 bg-[#0a1230] px-2 py-1 text-[9px]">
          <ArrowLeft className="h-3 w-3" /> MENU
        </button>
        <span className="text-sm text-orange-300">CONFIGURAÇÕES</span>
        <div className="flex items-center gap-2">
          {onOpenClassicLevels && (
            <button onClick={onOpenClassicLevels}
              className="inline-flex items-center gap-1 rounded border-2 border-yellow-400 bg-[#301a00] px-2 py-1 text-[9px] text-yellow-200">
              <Map className="h-3 w-3" /> FASES
            </button>
          )}
          {profile.isAdmin && onOpenEditor && (
            <button onClick={onOpenEditor}
              className="inline-flex items-center gap-1 rounded border-2 border-yellow-400 bg-[#301a00] px-2 py-1 text-[9px] text-yellow-200">
              <Pencil className="h-3 w-3" /> CRIAR
            </button>
          )}
        </div>

      </div>

      <div className="mx-auto mt-4 flex w-full max-w-md flex-col gap-3 px-4">
        {onWatchIntro && (
          <button onClick={onWatchIntro}
            className="flex items-center justify-between rounded-lg border-2 border-yellow-500/50 bg-[#1a1400]/80 px-4 py-3 text-left hover:bg-[#2a2000]">
            <span className="flex items-center gap-3 text-xs text-yellow-200"><Film className="h-4 w-4" />VER INTRODUÇÃO</span>
            <span className="text-[9px] text-yellow-300">HISTÓRIA</span>
          </button>
        )}

        {profile.isAdmin && onAllyBirdChange && (
          <div className="rounded-lg border-2 border-emerald-500/50 bg-[#061d19]/90 px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-xs text-emerald-200">
                <Bird className="h-4 w-4" /> ALIADO PÁSSARO
              </span>
              <Switch
                checked={allyBirdEnabled}
                onCheckedChange={enabled => { if (profile.isAdmin) onAllyBirdChange(enabled); }}
                aria-label="Ativar pássaro aliado"
              />
            </div>
            <p className="mt-2 text-[8px] leading-4 text-emerald-100/80">
              Segue o jogador nas fases e no mundo aberto. Não ataca nem interfere no jogo.
            </p>
          </div>
        )}

        {profile.isAdmin && onUnlimitedLivesChange && (
          <div className="rounded-lg border-2 border-rose-500/50 bg-[#240b16]/90 px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-xs text-rose-200">
                <Heart className="h-4 w-4" /> VIDAS ILIMITADAS (ADMIN)
              </span>
              <Switch
                checked={unlimitedLivesEnabled}
                onCheckedChange={enabled => { if (profile.isAdmin) onUnlimitedLivesChange(enabled); }}
                aria-label="Ativar vidas ilimitadas para administrador"
              />
            </div>
            <p className="mt-2 text-[8px] leading-4 text-rose-100/80">
              Só afeta o perfil admin. Desative aqui para jogar com vidas normais.
            </p>
          </div>
        )}

        {/* Music */}
        <div className="rounded-lg border-2 border-sky-500/50 bg-[#0a1230]/80 px-4 py-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs text-sky-200">
              <Music className="h-4 w-4" /> MÚSICA
            </span>
            <button onClick={toggleMuted} className="inline-flex items-center gap-1 rounded border border-sky-400 px-2 py-1 text-[9px] text-yellow-300">
              {m ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />} {m ? 'OFF' : 'ON'}
            </button>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-[8px] text-sky-300 w-6">0</span>
            <input
              type="range" min={0} max={100} value={Math.round(mv * 100)}
              onChange={e => setMusicVolume(parseInt(e.target.value, 10) / 100)}
              className="flex-1 accent-yellow-400"
              disabled={m}
            />
            <span className="text-[8px] text-yellow-300 w-8 text-right">{Math.round(mv * 100)}</span>
          </div>
        </div>

        {/* SFX */}
        <div className="rounded-lg border-2 border-fuchsia-500/50 bg-[#180a30]/80 px-4 py-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs text-fuchsia-200">
              <Zap className="h-4 w-4" /> EFEITOS
            </span>
            <button onClick={toggleSfxMuted} className="inline-flex items-center gap-1 rounded border border-fuchsia-400 px-2 py-1 text-[9px] text-yellow-300">
              {sm ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />} {sm ? 'OFF' : 'ON'}
            </button>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-[8px] text-fuchsia-300 w-6">0</span>
            <input
              type="range" min={0} max={100} value={Math.round(sv * 100)}
              onChange={e => setSfxVolume(parseInt(e.target.value, 10) / 100)}
              className="flex-1 accent-fuchsia-400"
              disabled={sm}
            />
            <span className="text-[8px] text-yellow-300 w-8 text-right">{Math.round(sv * 100)}</span>
          </div>
        </div>

        <button onClick={toggleFullscreen}
          className="flex items-center justify-between rounded-lg border-2 border-sky-500/50 bg-[#0a1230]/80 px-4 py-3 text-left hover:bg-[#132050]">
          <span className="flex items-center gap-3 text-xs text-sky-200">
            {fs ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />} TELA CHEIA
          </span>
          <span className="text-xs text-yellow-300">{fs ? 'ATIVA' : 'DESATIVADA'}</span>
        </button>

        <div className="flex items-center justify-between rounded-lg border-2 border-fuchsia-500/50 bg-[#180a30]/80 px-4 py-3">
          <span className="flex items-center gap-3 text-xs text-fuchsia-200"><Package className="h-4 w-4" />FUN KIT</span>
          <FunKitButton />
        </div>
      </div>
    </div>
  );
}
