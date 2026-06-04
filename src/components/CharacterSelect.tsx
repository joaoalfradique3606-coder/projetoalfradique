import { useState } from 'react';
import { LogOut, ChevronLeft, ChevronRight, Users, Gift, Pencil, Coffee, Flame, Drama, Bird, Palette, Lock } from 'lucide-react';
import { CharacterId } from '../game/types';
import { UserProfile, purchaseHennry, purchaseAndrey, purchaseLarissa } from '../game/accounts';
import FunKitButton from './FunKitButton';
import { useIsMobile } from '../hooks/use-mobile';

import jpSprite from '../assets/player-sprite.png';
import henrySprite from '../assets/henry-sprite.png';
import andreySprite from '../assets/andrey-sprite.png';
import larissaSprite from '../assets/larissa-sprite.png';
import daviSprite from '../assets/davi-sprite.png';
import emilySprite from '../assets/emily-sprite.png';
import isabellaSprite from '../assets/isabella-sprite.png';

interface CharacterSelectProps {
  onSelect: (character: CharacterId) => void;
  currentProfile: UserProfile | null;
  onProfileChange: (profile: UserProfile | null) => void;
  onLogout: () => void;
  onMultiplayer?: () => void;
  onOpenEditor?: () => void;
}

type CardDef = {
  id: CharacterId;
  name: string;
  subtitle: string;
  sprite: string;
  icons: React.ReactNode[];
};

const PAGE_1: CardDef[] = [
  { id: 'jp',      name: 'JP',      subtitle: 'Poder do Café',      sprite: jpSprite,      icons: [<Coffee key="c" className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5" />, <Flame key="f" className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5" />] },
  { id: 'henry',   name: 'HENRRY',  subtitle: 'Mestre da Atuação',  sprite: henrySprite,   icons: [<Drama key="d" className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5" />] },
  { id: 'andrey',  name: 'ANDREY',  subtitle: 'Papagaio de Tinta',  sprite: andreySprite,  icons: [<Bird key="b" className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5" />] },
  { id: 'larissa', name: 'LARISSA', subtitle: 'Mestra em Argila',   sprite: larissaSprite, icons: [<Palette key="p" className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5" />] },
];

const PAGE_2: (CardDef | null)[] = [
  { id: 'davi',     name: 'DAVI',     subtitle: 'Bolhas de Sab\u00e3o',  sprite: isabellaSprite, icons: [] },
  { id: 'emily',    name: 'EMILY',    subtitle: 'Cantora',               sprite: emilySprite,    icons: [] },
  { id: 'isabella', name: 'ISABELLA', subtitle: 'Ninja do Gelo',         sprite: daviSprite,     icons: [] },
  null,
];

export default function CharacterSelect({ onSelect, currentProfile, onProfileChange, onLogout, onMultiplayer, onOpenEditor }: CharacterSelectProps) {
  const [page, setPage] = useState<0 | 1>(0);
  const [selected, setSelected] = useState<CharacterId>('jp');
  const [msg, setMsg] = useState('');

  const isGuest = !currentProfile || currentProfile.id === 'guest';
  const lockedMap: Partial<Record<CharacterId, boolean>> = {
    henry:   isGuest || !currentProfile?.hennryUnlocked,
    andrey:  isGuest || !currentProfile?.andreyUnlocked,
    larissa: isGuest || !currentProfile?.larissaUnlocked,
  };
  const isLocked = (id: CharacterId) => !!lockedMap[id];

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 2200); };

  const tryBuy = (id: CharacterId) => {
    if (!currentProfile || isGuest) { flash('Faça login para desbloquear'); return; }
    const fn = id === 'andrey' ? purchaseAndrey : id === 'larissa' ? purchaseLarissa : purchaseHennry;
    const price = id === 'andrey' ? 150 : id === 'larissa' ? 200 : 100;
    const r = fn(currentProfile.id);
    onProfileChange(r.profile);
    flash(r.success ? '✓ Desbloqueado!' : `Moedas insuficientes (${price}🪙)`);
  };

  const handleCardClick = (c: CardDef) => {
    if (isLocked(c.id)) { tryBuy(c.id); return; }
    setSelected(c.id);
  };

  const handlePlay = () => {
    if (isLocked(selected)) return;
    onSelect(selected);
  };

  const cards = page === 0 ? PAGE_1 : PAGE_2;

  const SpriteThumb = ({ sprite }: { sprite: string }) => (
    // Show frame 0 of a horizontal 3-frame sheet
    <div
      className="absolute inset-0"
      style={{
        backgroundImage: `url(${sprite})`,
        backgroundRepeat: 'no-repeat',
        backgroundSize: '300% auto',
        backgroundPosition: 'left top',
        imageRendering: 'pixelated',
      }}
    />
  );

  const isMobile = useIsMobile();

  const ALL_CHARS: { id: CharacterId; name: string }[] = [
    { id: 'jp', name: 'JP' },
    { id: 'henry', name: 'Henrry' },
    { id: 'andrey', name: 'Andrey' },
    { id: 'larissa', name: 'Larissa' },
    { id: 'davi', name: 'Davi' },
    { id: 'emily', name: 'Emily' },
    { id: 'isabella', name: 'Isabella' },
  ];

  if (isMobile) {
    return (
      <div
        className="flex min-h-[100dvh] w-full flex-col bg-[#040a1f] px-4 py-3 text-white"
        style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}
      >
        <div className="flex items-center justify-between">
          <div className="rounded-full border-2 border-sky-400 bg-[#0a1230]/80 px-2 py-1 text-[9px] text-sky-300">
            {(currentProfile?.name || 'VISITANTE').toUpperCase()}
          </div>
          {currentProfile && !isGuest && (
            <div className="rounded-full bg-black/40 px-2 py-1 text-[9px] text-yellow-300">
              🪙 {currentProfile.coinBank.toLocaleString()}
            </div>
          )}
          <button
            onClick={onLogout}
            className="rounded border-2 border-sky-400 bg-[#0a1230]/80 px-2 py-1 text-[9px] text-sky-200"
          >
            SAIR
          </button>
        </div>

        <div className="mt-4 text-center text-yellow-300" style={{ fontFamily: "'Bangers', cursive", letterSpacing: '0.1em' }}>
          <div className="text-[11px] text-sky-300">SELEÇÃO DE</div>
          <div className="text-2xl">PERSONAGEM</div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {ALL_CHARS.map(c => {
            const locked = isLocked(c.id);
            const sel = selected === c.id;
            return (
              <button
                key={c.id}
                onClick={() => {
                  if (locked) { tryBuy(c.id); return; }
                  setSelected(c.id);
                }}
                className="rounded border-2 px-2 py-3 text-center text-[11px]"
                style={{
                  borderColor: sel ? '#fb923c' : '#475569',
                  background: sel ? 'linear-gradient(180deg,#fbbf24,#b45309)' : '#0a1230',
                  color: sel ? '#000' : (locked ? '#94a3b8' : '#fde68a'),
                  fontFamily: "'Bangers', cursive",
                  letterSpacing: '0.08em',
                }}
              >
                {locked && '🔒 '}{c.name.toUpperCase()}
              </button>
            );
          })}
        </div>

        <div className="mt-auto flex flex-col gap-2 pt-4">
          <button
            onClick={handlePlay}
            className="w-full rounded bg-gradient-to-b from-yellow-500 to-amber-700 py-3 text-lg text-white"
            style={{ fontFamily: "'Bangers', cursive", letterSpacing: '0.15em' }}
          >
            JOGAR
          </button>
          <div className="grid grid-cols-3 gap-2">
            {onMultiplayer && (
              <button
                onClick={onMultiplayer}
                className="rounded border-2 border-sky-400 bg-[#0a1230] py-2 text-[9px] text-sky-200"
              >
                MULTI
              </button>
            )}
            <button
              onClick={() => {
                const btn = document.querySelector('[data-funkit-button]') as HTMLButtonElement | null;
                btn?.click();
              }}
              className="rounded border-2 border-fuchsia-400 bg-purple-900/60 py-2 text-[9px] text-fuchsia-100"
            >
              FUN KIT
            </button>
            {onOpenEditor && (
              <button
                onClick={onOpenEditor}
                className="rounded border-2 border-sky-400 bg-[#0a1230] py-2 text-[9px] text-sky-200"
              >
                EDITOR
              </button>
            )}
          </div>
        </div>

        <div className="pointer-events-none fixed -left-[9999px] top-0 opacity-0">
          <FunKitButton />
        </div>
        {msg && (
          <div className="pointer-events-none fixed left-1/2 top-3 -translate-x-1/2 rounded border border-yellow-400 bg-black/85 px-3 py-1 text-[10px] text-yellow-300">
            {msg}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="min-h-screen w-full overflow-hidden bg-[#040a1f] text-white"
      style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}
    >
      <div
        className="relative min-h-screen w-full px-3 py-4 sm:px-6 sm:py-6"
        style={{ backgroundImage: 'radial-gradient(ellipse at top, #0a1a4a 0%, #04081f 60%, #02030a 100%)' }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="relative rounded-full border-2 border-sky-400 bg-[#0a1230]/80 px-3 py-1.5 shadow-[0_0_15px_rgba(56,189,248,0.6)]">
            <div className="flex items-center gap-2">
              <div className="text-[10px] tracking-widest text-sky-300 sm:text-xs">
                {(currentProfile?.name || 'VISITANTE').toUpperCase()}
              </div>
              {currentProfile && !isGuest && (
                <div className="flex items-center gap-1 rounded-full bg-black/40 px-1.5 py-0.5">
                  <span className="h-3 w-3 rounded-full bg-yellow-400 ring-2 ring-yellow-600" />
                  <span className="text-[9px] text-yellow-300 sm:text-[10px]">{currentProfile.coinBank.toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-col items-center leading-none">
            <span className="text-xs text-sky-300 sm:text-base" style={{ fontFamily: "'Bangers', cursive", letterSpacing: '0.15em' }}>
              SELEÇÃO DE
            </span>
            <span
              className="-mt-1 bg-gradient-to-b from-yellow-300 to-orange-500 bg-clip-text text-2xl text-transparent drop-shadow-[0_2px_0_rgba(0,0,0,0.8)] sm:text-4xl"
              style={{ fontFamily: "'Bangers', cursive", letterSpacing: '0.05em', WebkitTextStroke: '1px #000' }}
            >
              PERSONAGEM
            </span>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="rounded-md border-2 border-sky-400 bg-[#0a1230]/80 px-2.5 py-1 text-[10px] tracking-widest text-sky-200 shadow-[0_0_12px_rgba(56,189,248,0.5)] transition hover:bg-sky-900/60 sm:text-xs"
          >
            <span className="hidden items-center gap-1 sm:inline-flex">
              <LogOut className="h-3 w-3" /> SAIR
            </span>
            <span className="sm:hidden">X</span>
          </button>
        </div>

        {/* Carousel */}
        <div className="mt-4 flex items-center justify-center gap-1 sm:mt-8 sm:gap-3">
          <button
            type="button"
            aria-label="Anterior"
            onClick={() => setPage(p => (p === 0 ? 1 : 0))}
            className="shrink-0 text-sky-400 drop-shadow-[0_0_8px_rgba(56,189,248,0.8)] transition hover:scale-110 hover:text-sky-300"
          >
            <ChevronLeft className="h-8 w-8 sm:h-14 sm:w-14" strokeWidth={3} />
          </button>

          <div className="grid flex-1 grid-cols-4 gap-1.5 sm:gap-4">
            {cards.map((c, idx) => {
              if (!c) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="aspect-[3/4] rounded-md border-2 border-dashed border-sky-900/60 bg-[#0a1230]/30"
                  />
                );
              }
              const sel = selected === c.id;
              const locked = isLocked(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleCardClick(c)}
                  className={`group relative aspect-[3/4] rounded-md p-[2px] transition ${sel ? 'scale-[1.02]' : ''}`}
                  style={
                    sel
                      ? { background: 'linear-gradient(180deg, #fbbf24, #b45309)', boxShadow: '0 0 18px rgba(251,191,36,0.85), 0 0 4px rgba(251,191,36,0.6) inset' }
                      : { background: 'linear-gradient(180deg, #a16207, #422006)', boxShadow: '0 0 8px rgba(0,0,0,0.6)' }
                  }
                >
                  {sel && (
                    <div
                      className="pointer-events-none absolute -inset-1 rounded-lg"
                      style={{ border: '2px dashed #fb923c', boxShadow: '0 0 14px rgba(251,146,60,0.6)' }}
                    />
                  )}
                  <div
                    className="relative flex h-full w-full flex-col overflow-hidden rounded-[5px] bg-[#0b1024]"
                    style={{
                      backgroundImage:
                        'radial-gradient(circle at center, rgba(251,191,36,0.18) 0%, rgba(11,16,36,0.9) 70%), repeating-radial-gradient(circle at center, rgba(251,191,36,0.08) 0px, rgba(251,191,36,0.08) 1px, transparent 2px, transparent 4px)',
                    }}
                  >
                    <div className="relative flex-1 overflow-hidden">
                      <SpriteThumb sprite={c.sprite} />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#0b1024] to-transparent" />
                      {locked && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/65 backdrop-blur-sm">
                          <Lock className="h-6 w-6 text-yellow-300 sm:h-8 sm:w-8" />
                          <span className="text-[8px] text-yellow-300 sm:text-[10px]">
                            {c.id === 'andrey' ? '150' : c.id === 'larissa' ? '200' : '100'} 🪙
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="border-t border-yellow-700/60 bg-gradient-to-b from-[#0b1024] to-[#070a1c] px-1 py-1 text-center">
                      <div
                        className="truncate text-[8px] leading-none text-yellow-300 sm:text-sm"
                        style={{ fontFamily: "'Bangers', cursive", letterSpacing: '0.1em' }}
                      >
                        {c.name}
                      </div>
                      <div className="mt-0.5 hidden truncate text-[7px] uppercase tracking-wider text-amber-200/80 sm:block sm:text-[9px]">
                        {c.subtitle}
                      </div>
                      {c.icons.length > 0 && (
                        <div className="mt-1 flex justify-center gap-1">
                          {c.icons.map((ic, i) => (
                            <span key={i} className="flex h-4 w-4 items-center justify-center rounded-sm bg-black/50 text-amber-300 sm:h-6 sm:w-6">
                              {ic}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>


          <button
            type="button"
            aria-label="Próximo"
            onClick={() => setPage(p => (p === 0 ? 1 : 0))}
            className="shrink-0 text-sky-400 drop-shadow-[0_0_8px_rgba(56,189,248,0.8)] transition hover:scale-110 hover:text-sky-300"
          >
            <ChevronRight className="h-8 w-8 sm:h-14 sm:w-14" strokeWidth={3} />
          </button>
        </div>

        {/* Page dots */}
        <div className="mt-3 flex justify-center gap-1.5">
          {[0, 1].map(i => (
            <button
              key={i}
              type="button"
              aria-label={`Página ${i + 1}`}
              onClick={() => setPage(i as 0 | 1)}
              className={`h-2 rounded-full transition-all ${page === i ? 'w-6 bg-yellow-400' : 'w-2 bg-sky-900'}`}
            />
          ))}
        </div>

        {/* Bottom buttons */}
        <div className="mt-4 flex items-center justify-center gap-2 sm:mt-8 sm:gap-4">
          {onMultiplayer && (
            <button
              type="button"
              onClick={onMultiplayer}
              className="flex items-center gap-1.5 rounded-md border-2 border-sky-400 bg-[#0a1230]/80 px-2 py-2 text-[9px] tracking-widest text-sky-200 shadow-[0_0_10px_rgba(56,189,248,0.5)] transition hover:bg-sky-900/60 sm:px-4 sm:text-xs"
            >
              <Users className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">MULTIJOGADOR</span>
              <span className="sm:hidden">MULTI</span>
            </button>
          )}

          <button
            type="button"
            onClick={handlePlay}
            className="relative rounded-md p-[2px]"
            style={{ background: 'linear-gradient(180deg,#fbbf24,#b45309)', boxShadow: '0 0 20px rgba(251,191,36,0.7)' }}
          >
            <div className="rounded-[4px] bg-gradient-to-b from-yellow-500 to-amber-700 px-5 py-2 sm:px-10 sm:py-3">
              <div
                className="text-base text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.6)] sm:text-2xl"
                style={{ fontFamily: "'Bangers', cursive", letterSpacing: '0.15em', WebkitTextStroke: '1px #7c2d12' }}
              >
                JOGAR
              </div>
              <div className="text-center text-[7px] tracking-widest text-amber-100 sm:text-[9px]">VAMOS NESSA!</div>
            </div>
          </button>

          {/* Fun Kit (delegates click into the hidden FunKitButton) */}
          <button
            type="button"
            onClick={() => {
              const btn = document.querySelector('[data-funkit-button]') as HTMLButtonElement | null;
              btn?.click();
            }}
            className="flex items-center gap-1.5 rounded-md border-2 border-fuchsia-400 bg-gradient-to-b from-fuchsia-700/60 to-purple-900/70 px-2 py-2 text-[9px] tracking-widest text-fuchsia-100 shadow-[0_0_10px_rgba(217,70,239,0.6)] transition hover:brightness-110 sm:px-3 sm:text-xs"
          >
            <Gift className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">FUN KIT</span>
            <span className="sm:hidden">KIT</span>
          </button>

          {onOpenEditor && (
            <button
              type="button"
              onClick={onOpenEditor}
              className="flex items-center gap-1.5 rounded-md border-2 border-sky-400 bg-[#0a1230]/80 px-2 py-2 text-[9px] tracking-widest text-sky-200 shadow-[0_0_10px_rgba(56,189,248,0.5)] transition hover:bg-sky-900/60 sm:px-3 sm:text-xs"
            >
              <Pencil className="h-3 w-3 sm:h-4 sm:w-4" />
              EDITOR
            </button>
          )}
        </div>

        {/* Hidden FunKitButton (used to delegate click) */}
        <div className="pointer-events-none fixed -left-[9999px] top-0 opacity-0">
          <FunKitButton />
        </div>

        {/* Flash message */}
        {msg && (
          <div className="pointer-events-none fixed left-1/2 top-6 -translate-x-1/2 rounded-md border border-yellow-400 bg-black/85 px-3 py-1.5 text-xs font-bold text-yellow-300">
            {msg}
          </div>
        )}
      </div>
    </div>
  );
}
