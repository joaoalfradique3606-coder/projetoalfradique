import { useEffect, useState } from 'react';
import { LogOut, ChevronLeft, ChevronRight, Users, Gift, Pencil, Coffee, Flame, Drama, Bird, Palette, Lock, Music, Snowflake, Sparkles, Star } from 'lucide-react';
import { CharacterId } from '../game/types';
import { UserProfile } from '../game/accounts';
import { buyCharacter, CloudProfile } from '../game/cloudProfile';
import FunKitButton from './FunKitButton';
import MusicToggle from './MusicToggle';
import { playTrack, stop as stopMusic } from '../game/music';
import { useIsMobile } from '../hooks/use-mobile';

import jpPortrait from '../assets/portraits/jp.png.asset.json';
import larissaPortrait from '../assets/portraits/larissa.png.asset.json';
import andreyPortrait from '../assets/portraits/andrey.png.asset.json';
import emilyPortrait from '../assets/portraits/emily.png.asset.json';
import isabellaPortrait from '../assets/portraits/isabella.png.asset.json';
import daviPortrait from '../assets/portraits/davi.png.asset.json';
import henryPortrait from '../assets/portraits/henry.png.asset.json';
import stherPortrait from '../assets/portraits/sther.png.asset.json';
import daviSantosPortrait from '../assets/portraits/davi-santos.png.asset.json';
import marianePortrait from '../assets/portraits/mariane.png.asset.json';
import pedroPortrait from '../assets/portraits/pedro.png.asset.json';
import joaoMiguelPortrait from '../assets/portraits/joao-miguel.png.asset.json';
import bernardoPortrait from '../assets/portraits/bernardo.png.asset.json';
import jeanPortrait from '../assets/portraits/jean.png.asset.json';
import joaoPauloPortrait from '../assets/portraits/joao-paulo.png.asset.json';
import calendarioPortrait from '../assets/sprites/calendario-valente.png.asset.json';
import wallacePortrait from '../assets/portraits/wallace.png.asset.json';
import violonistaPortrait from '../assets/portraits/theo.png.asset.json';

interface CharacterSelectProps {
  onSelect: (character: CharacterId) => void;
  currentProfile: UserProfile | null;
  onProfileChange: (profile: UserProfile | null) => void;
  onLogout: () => void;
  onMultiplayer?: () => void;
  onOpenEditor?: () => void;
  pickerMode?: boolean;
  onPick?: (character: CharacterId) => void;
  selectedCharacter?: CharacterId;
}

type CardDef = {
  id: CharacterId;
  name: string;
  subtitle: string;
  portrait: string;
  icons: React.ReactNode[];
  comingSoon?: boolean;
  releaseInfo?: string;
};

const ICON_CLS = "h-3 w-3 sm:h-3.5 sm:w-3.5";

const PAGE_1: CardDef[] = [
  { id: 'jp',      name: 'JP',      subtitle: 'Poder do Café',     portrait: jpPortrait.url,      icons: [<Coffee key="c" className={ICON_CLS} />, <Flame key="f" className={ICON_CLS} />] },
  { id: 'henry',   name: 'HENRRY',  subtitle: 'Mestre da Atuação', portrait: henryPortrait.url,   icons: [<Drama key="d" className={ICON_CLS} />] },
  { id: 'andrey',  name: 'ANDREY',  subtitle: 'Papagaio de Tinta', portrait: andreyPortrait.url,  icons: [<Bird key="b" className={ICON_CLS} />] },
  { id: 'larissa', name: 'LARISSA', subtitle: 'Mestra em Argila',  portrait: larissaPortrait.url, icons: [<Palette key="p" className={ICON_CLS} />] },
];

const PAGE_2: (CardDef | null)[] = [
  { id: 'davi',       name: 'DAVI',       subtitle: 'Bolhas de Sabão', portrait: daviPortrait.url,       icons: [<Sparkles key="s" className={ICON_CLS} />] },
  { id: 'emily',      name: 'EMILY',      subtitle: 'Cantora',         portrait: emilyPortrait.url,      icons: [<Music key="m" className={ICON_CLS} />] },
  { id: 'isabella',   name: 'ISABELLA',   subtitle: 'Ninja do Gelo',   portrait: isabellaPortrait.url,   icons: [<Snowflake key="n" className={ICON_CLS} />] },
  { id: 'sther',      name: 'STHER',      subtitle: 'Nova heroína',    portrait: stherPortrait.url,      icons: [<Star key="st" className={ICON_CLS} />] },
];

const PAGE_3: (CardDef | null)[] = [
  { id: 'davisantos', name: 'DAVI SANTOS', subtitle: 'Craque',       portrait: daviSantosPortrait.url, icons: [<Star key="ds" className={ICON_CLS} />] },
  { id: 'mariane',    name: 'MARIANE',     subtitle: 'Nova heroína', portrait: marianePortrait.url,    icons: [<Star key="mr" className={ICON_CLS} />] },
  { id: 'pedro',      name: 'PEDRO',       subtitle: 'Bazuca Teleguiada', portrait: pedroPortrait.url, icons: [<Star key="pd" className={ICON_CLS} />] },
  { id: 'joaomiguel' as CharacterId, name: 'JOÃO MIGUEL', subtitle: 'Novo herói', portrait: joaoMiguelPortrait.url, icons: [<Star key="jm" className={ICON_CLS} />] },
];

const PAGE_4: (CardDef | null)[] = [
  { id: 'bernardo' as CharacterId,   name: 'BERNARDO',    subtitle: 'Novo herói', portrait: bernardoPortrait.url,   icons: [<Star key="bn" className={ICON_CLS} />] },
  { id: 'jean' as CharacterId,       name: 'JEAN',        subtitle: 'Novo herói', portrait: jeanPortrait.url,       icons: [<Star key="jn" className={ICON_CLS} />] },
  { id: 'joaopaulo' as CharacterId,  name: 'JOÃO PAULO',  subtitle: 'Novo herói', portrait: joaoPauloPortrait.url,  icons: [<Star key="jp2" className={ICON_CLS} />] },
  { id: 'wallace' as CharacterId,    name: 'WALLACE',     subtitle: 'Novo herói', portrait: wallacePortrait.url,    icons: [<Star key="wl" className={ICON_CLS} />] },
];

const PAGE_5: (CardDef | null)[] = [
  { id: 'violonista' as CharacterId, name: 'THÉO', subtitle: 'Herói do Violão', portrait: violonistaPortrait.url, icons: [<Music key="vl" className={ICON_CLS} />] },
  { id: 'calendario' as CharacterId, name: 'CALENDÁRIO VALENTE', subtitle: 'Guitarra do Trovão', portrait: calendarioPortrait.url, icons: [<Music key="cv" className={ICON_CLS} />] },
  null, null,
];

const PAGES = [PAGE_1, PAGE_2, PAGE_3, PAGE_4, PAGE_5];

export default function CharacterSelect({ onSelect, currentProfile, onProfileChange, onLogout, onMultiplayer, onOpenEditor, pickerMode, onPick, selectedCharacter }: CharacterSelectProps) {
  const [page, setPage] = useState<number>(0);
  const [selected, setSelected] = useState<CharacterId>(selectedCharacter || 'jp');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    playTrack('menu');
    // Keep menu music playing across menu views — don't stop on unmount.
  }, []);

  const isGuest = !currentProfile || currentProfile.id === 'guest';
  const PRICES: Partial<Record<CharacterId, number>> = {
    henry: 100, andrey: 150, larissa: 200,
    davi: 250, emily: 300, isabella: 350,
    sther: 400, davisantos: 450, mariane: 500,
    pedro: 550, joaomiguel: 600, bernardo: 650,
    jean: 700, joaopaulo: 750, wallace: 800, violonista: 850, calendario: 900,
  };
  const lockedMap: Partial<Record<CharacterId, boolean>> = {
    henry:      isGuest || !currentProfile?.hennryUnlocked,
    andrey:     isGuest || !currentProfile?.andreyUnlocked,
    larissa:    isGuest || !currentProfile?.larissaUnlocked,
    davi:       isGuest || !(currentProfile as any)?.daviUnlocked,
    emily:      isGuest || !(currentProfile as any)?.emilyUnlocked,
    isabella:   isGuest || !(currentProfile as any)?.isabellaUnlocked,
    sther:      isGuest || !(currentProfile as any)?.stherUnlocked,
    davisantos: isGuest || !(currentProfile as any)?.davisantosUnlocked,
    mariane:    isGuest || !(currentProfile as any)?.marianeUnlocked,
    pedro:      isGuest || !(currentProfile as any)?.pedroUnlocked,
    joaomiguel: isGuest || !(currentProfile as any)?.joaomiguelUnlocked,
    bernardo:   isGuest || !(currentProfile as any)?.bernardoUnlocked,
    jean:       isGuest || !(currentProfile as any)?.jeanUnlocked,
    joaopaulo:  isGuest || !(currentProfile as any)?.joaopauloUnlocked,
    wallace:    isGuest || !(currentProfile as any)?.wallaceUnlocked,
    calendario: isGuest || !(currentProfile as any)?.calendarioUnlocked,
    violonista: isGuest || !(currentProfile as any)?.violonistaUnlocked,
  };

  const isLocked = (id: CharacterId) => !!lockedMap[id];

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 2200); };

  const tryBuy = async (id: CharacterId) => {
    if (!currentProfile || isGuest) { flash('Faça login para desbloquear'); return; }
    const price = PRICES[id] ?? 100;
    const r = await buyCharacter(currentProfile as CloudProfile, id as any, price);
    onProfileChange(r.profile as any);
    flash(r.success ? '✓ Desbloqueado!' : `Moedas insuficientes (${price}🪙)`);
  };

  const handleCardClick = (c: CardDef) => {
    if (c.comingSoon) {
      const when = c.releaseInfo === 'SET' ? 'setembro' : c.releaseInfo === 'AGO' ? 'agosto' : 'em breve';
      flash(`${c.name} — lançamento em ${when}`);
      return;
    }
    if (isLocked(c.id)) { tryBuy(c.id); return; }
    setSelected(c.id);
    if (pickerMode) onPick?.(c.id);
  };

  const handlePlay = () => {
    if (isLocked(selected)) return;
    onSelect(selected);
  };

  const cards = PAGES[page];
  const isMobile = useIsMobile();

  const Portrait = ({ card }: { card: CardDef }) => (
    <img
      src={card.portrait}
      alt={card.name}
      className="absolute inset-0 h-full w-full object-contain p-1"
      style={{
        imageRendering: 'pixelated',
        objectPosition: 'center bottom',
        // Davi's source portrait has extra padding — scale it up so it matches the others.
        transform: (card.id === 'davi' || card.id === 'violonista') ? 'scale(1.35)' : undefined,
        transformOrigin: 'center bottom',
      }}
    />
  );


  // ============== MOBILE / LANDSCAPE-COMPACT ==============
  if (isMobile) {
    return (
      <div
        className="fixed inset-0 flex flex-col bg-[#040a1f] text-white overflow-hidden"
        style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2 px-2 pt-2">
          <div className="flex items-center gap-1 rounded-full border-2 border-sky-400 bg-[#0a1230]/80 px-2 py-1">
            <span className="text-[8px] text-sky-300">{(currentProfile?.name || 'VISITANTE').toUpperCase()}</span>
            {currentProfile && !isGuest && (
              <span className="ml-1 text-[8px] text-yellow-300">🪙{currentProfile.coinBank.toLocaleString()}</span>
            )}
          </div>
          <div className="flex-1 text-center leading-none" style={{ fontFamily: "'Bangers', cursive", letterSpacing: '0.08em' }}>
            <div className="text-[8px] text-sky-300">SELEÇÃO DE</div>
            <div className="text-base text-yellow-300">PERSONAGEM</div>
          </div>
          <div className="flex items-center gap-1">
            <MusicToggle className="!p-1" />
            <button onClick={onLogout} className="rounded border-2 border-sky-400 bg-[#0a1230]/80 px-2 py-1 text-[8px] text-sky-200">
              SAIR
            </button>
          </div>
        </div>

        {/* Carousel — 4 per page, uses flex-1 with min-h-0 so it never pushes buttons off-screen */}
        <div className="mt-1 flex min-h-0 flex-1 items-stretch gap-1 px-1">
          <button
            aria-label="Anterior"
            onClick={() => setPage(p => (p + 1) % PAGES.length)}
            className="shrink-0 flex items-center text-sky-400"
          >
            <ChevronLeft className="h-8 w-8" strokeWidth={3} />
          </button>

          <div className="grid flex-1 grid-cols-4 gap-1.5 min-h-0">
            {cards.slice(0, 4).map((c, idx) => {
              if (!c) return <div key={`e-${idx}`} className="rounded border-2 border-dashed border-sky-900/60" />;
              const sel = selected === c.id;
              const locked = isLocked(c.id);
              return (
                <button
                  key={c.id}
                  onClick={() => handleCardClick(c)}
                  className="relative rounded-md p-[2px] min-h-0"
                  style={
                    sel
                      ? { background: 'linear-gradient(180deg,#fbbf24,#b45309)', boxShadow: '0 0 10px rgba(251,191,36,0.7)' }
                      : { background: 'linear-gradient(180deg,#a16207,#422006)' }
                  }
                >
                  <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[4px] bg-gradient-to-b from-[#1a2555] to-[#0b1024]">
                    <div className="relative flex-1 overflow-hidden min-h-0">
                      <Portrait card={c} />
                      {c.comingSoon ? (
                        <div className="absolute inset-x-0 bottom-0 bg-black/75 px-0.5 py-0.5 text-center">
                          <div className="text-[6px] text-cyan-300">EM BREVE</div>
                          <div className="text-[7px] text-yellow-300">{c.releaseInfo}</div>
                        </div>
                      ) : locked && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-black/70">
                          <Lock className="h-4 w-4 text-yellow-300" />
                          <span className="text-[7px] text-yellow-300">
                            {PRICES[c.id] ?? 100}🪙
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="shrink-0 border-t border-yellow-700/60 bg-[#070a1c] px-1 py-0.5 text-center">
                      <div className="truncate text-[8px] text-yellow-300" style={{ fontFamily: "'Bangers', cursive", letterSpacing: '0.06em' }}>
                        {c.name}
                      </div>
                      <div className="truncate text-[6px] uppercase text-amber-200/80">{c.subtitle}</div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            aria-label="Próximo"
            onClick={() => setPage(p => (p + 1) % PAGES.length)}
            className="shrink-0 flex items-center text-sky-400"
          >
            <ChevronRight className="h-8 w-8" strokeWidth={3} />
          </button>
        </div>

        {/* Dots */}
        <div className="mt-1 flex justify-center gap-1.5">
          {PAGES.map((_, i) => i).map(i => (
            <button
              key={i}
              onClick={() => setPage(i)}
              className={`h-1 rounded-full ${page === i ? 'w-4 bg-yellow-400' : 'w-1 bg-sky-900'}`}
            />
          ))}
        </div>

        {/* Bottom buttons — hidden in pickerMode */}
        {!pickerMode && (
        <div className="shrink-0 grid grid-cols-4 gap-1.5 px-2 pb-2 pt-1.5">
          {onMultiplayer && (
            <button onClick={onMultiplayer} className="rounded border-2 border-sky-400 bg-[#0a1230] py-1.5 text-[8px] text-sky-200">
              MULTI
            </button>
          )}
          <button
            onClick={handlePlay}
            className="rounded bg-gradient-to-b from-yellow-500 to-amber-700 py-1.5 text-[10px] text-white shadow-[0_0_10px_rgba(251,191,36,0.6)]"
            style={{ fontFamily: "'Bangers', cursive", letterSpacing: '0.15em' }}
          >
            JOGAR
          </button>
          <button
            onClick={() => (document.querySelector('[data-funkit-button]') as HTMLButtonElement | null)?.click()}
            className="rounded border-2 border-fuchsia-400 bg-purple-900/60 py-1.5 text-[8px] text-fuchsia-100"
          >
            FUN KIT
          </button>
          {onOpenEditor ? (
            <button onClick={onOpenEditor} className="rounded border-2 border-sky-400 bg-[#0a1230] py-1.5 text-[8px] text-sky-200">
              EDITOR
            </button>
          ) : <div />}
        </div>
        )}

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

  // ============== DESKTOP ==============
  return (
    <div
      className="min-h-screen w-full overflow-hidden bg-[#040a1f] text-white"
      style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}
    >
      <div
        className="relative flex min-h-screen w-full flex-col px-3 py-4 sm:px-6 sm:py-6"
        style={{ backgroundImage: 'radial-gradient(ellipse at top, #0a1a4a 0%, #04081f 60%, #02030a 100%)' }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="rounded-full border-2 border-sky-400 bg-[#0a1230]/80 px-3 py-1.5 shadow-[0_0_15px_rgba(56,189,248,0.6)]">
            <div className="flex items-center gap-2">
              <div className="text-xs tracking-widest text-sky-300">
                {(currentProfile?.name || 'VISITANTE').toUpperCase()}
              </div>
              {currentProfile && !isGuest && (
                <div className="flex items-center gap-1 rounded-full bg-black/40 px-1.5 py-0.5">
                  <span className="h-3 w-3 rounded-full bg-yellow-400 ring-2 ring-yellow-600" />
                  <span className="text-[10px] text-yellow-300">{currentProfile.coinBank.toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-col items-center leading-none">
            <span className="text-base text-sky-300" style={{ fontFamily: "'Bangers', cursive", letterSpacing: '0.15em' }}>
              SELEÇÃO DE
            </span>
            <span
              className="-mt-1 bg-gradient-to-b from-yellow-300 to-orange-500 bg-clip-text text-4xl text-transparent drop-shadow-[0_2px_0_rgba(0,0,0,0.8)]"
              style={{ fontFamily: "'Bangers', cursive", letterSpacing: '0.05em', WebkitTextStroke: '1px #000' }}
            >
              PERSONAGEM
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MusicToggle />
            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1 rounded-md border-2 border-sky-400 bg-[#0a1230]/80 px-3 py-1.5 text-xs tracking-widest text-sky-200 shadow-[0_0_12px_rgba(56,189,248,0.5)] hover:bg-sky-900/60"
            >
              <LogOut className="h-3 w-3" /> SAIR
            </button>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            aria-label="Anterior"
            onClick={() => setPage(p => (p + 1) % PAGES.length)}
            className="shrink-0 text-sky-400 drop-shadow-[0_0_8px_rgba(56,189,248,0.8)] hover:scale-110"
          >
            <ChevronLeft className="h-14 w-14" strokeWidth={3} />
          </button>

          <div className="grid flex-1 grid-cols-4 gap-4">
            {cards.map((c, idx) => {
              if (!c) {
                return <div key={`empty-${idx}`} className="aspect-[3/4] rounded-md border-2 border-dashed border-sky-900/60 bg-[#0a1230]/30" />;
              }
              const sel = selected === c.id;
              const locked = isLocked(c.id);
              return (
                <button
                  key={c.id}
                  onClick={() => handleCardClick(c)}
                  className={`group relative aspect-[3/4] rounded-md p-[2px] transition ${sel ? 'scale-[1.02]' : ''}`}
                  style={
                    sel
                      ? { background: 'linear-gradient(180deg, #fbbf24, #b45309)', boxShadow: '0 0 18px rgba(251,191,36,0.85)' }
                      : { background: 'linear-gradient(180deg, #a16207, #422006)' }
                  }
                >
                  {sel && (
                    <div className="pointer-events-none absolute -inset-1 rounded-lg" style={{ border: '2px dashed #fb923c', boxShadow: '0 0 14px rgba(251,146,60,0.6)' }} />
                  )}
                  <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[5px] bg-gradient-to-b from-[#1a2555] to-[#0b1024]">
                    <div className="relative flex-1 overflow-hidden">
                      <Portrait card={c} />
                      {c.comingSoon ? (
                        <div className="absolute inset-x-0 bottom-0 bg-black/75 py-1 text-center">
                          <div className="text-[10px] text-cyan-300">EM BREVE</div>
                          <div className="text-[11px] text-yellow-300">LANÇAMENTO {c.releaseInfo}</div>
                        </div>
                      ) : locked && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/65 backdrop-blur-sm">
                          <Lock className="h-8 w-8 text-yellow-300" />
                          <span className="text-[10px] text-yellow-300">
                            {PRICES[c.id] ?? 100} 🪙
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="border-t border-yellow-700/60 bg-gradient-to-b from-[#0b1024] to-[#070a1c] px-1 py-1 text-center">
                      <div className="truncate text-sm text-yellow-300" style={{ fontFamily: "'Bangers', cursive", letterSpacing: '0.1em' }}>
                        {c.name}
                      </div>
                      <div className="mt-0.5 truncate text-[9px] uppercase tracking-wider text-amber-200/80">{c.subtitle}</div>
                      {c.icons.length > 0 && (
                        <div className="mt-1 flex justify-center gap-1">
                          {c.icons.map((ic, i) => (
                            <span key={i} className="flex h-5 w-5 items-center justify-center rounded-sm bg-black/50 text-amber-300">{ic}</span>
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
            aria-label="Próximo"
            onClick={() => setPage(p => (p + 1) % PAGES.length)}
            className="shrink-0 text-sky-400 drop-shadow-[0_0_8px_rgba(56,189,248,0.8)] hover:scale-110"
          >
            <ChevronRight className="h-14 w-14" strokeWidth={3} />
          </button>
        </div>

        <div className="mt-3 flex justify-center gap-1.5">
          {PAGES.map((_, i) => i).map(i => (
            <button
              key={i}
              onClick={() => setPage(i)}
              className={`h-2 rounded-full transition-all ${page === i ? 'w-6 bg-yellow-400' : 'w-2 bg-sky-900'}`}
            />
          ))}
        </div>

        {!pickerMode && (
        <div className="mt-6 flex items-center justify-center gap-4">

          {onMultiplayer && (
            <button
              onClick={onMultiplayer}
              className="flex items-center gap-1.5 rounded-md border-2 border-sky-400 bg-[#0a1230]/80 px-4 py-2 text-xs tracking-widest text-sky-200 shadow-[0_0_10px_rgba(56,189,248,0.5)] hover:bg-sky-900/60"
            >
              <Users className="h-4 w-4" /> MULTIJOGADOR
            </button>
          )}

          <button
            onClick={handlePlay}
            className="relative rounded-md p-[2px]"
            style={{ background: 'linear-gradient(180deg,#fbbf24,#b45309)', boxShadow: '0 0 20px rgba(251,191,36,0.7)' }}
          >
            <div className="rounded-[4px] bg-gradient-to-b from-yellow-500 to-amber-700 px-10 py-3">
              <div className="text-2xl text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.6)]" style={{ fontFamily: "'Bangers', cursive", letterSpacing: '0.15em', WebkitTextStroke: '1px #7c2d12' }}>
                JOGAR
              </div>
              <div className="text-center text-[9px] tracking-widest text-amber-100">VAMOS NESSA!</div>
            </div>
          </button>

          <button
            onClick={() => (document.querySelector('[data-funkit-button]') as HTMLButtonElement | null)?.click()}
            className="flex items-center gap-1.5 rounded-md border-2 border-fuchsia-400 bg-gradient-to-b from-fuchsia-700/60 to-purple-900/70 px-3 py-2 text-xs tracking-widest text-fuchsia-100 shadow-[0_0_10px_rgba(217,70,239,0.6)] hover:brightness-110"
          >
            <Gift className="h-4 w-4" /> FUN KIT
          </button>

          {onOpenEditor && (
            <button
              onClick={onOpenEditor}
              className="flex items-center gap-1.5 rounded-md border-2 border-sky-400 bg-[#0a1230]/80 px-3 py-2 text-xs tracking-widest text-sky-200 shadow-[0_0_10px_rgba(56,189,248,0.5)] hover:bg-sky-900/60"
            >
              <Pencil className="h-4 w-4" /> EDITOR
            </button>
          )}
        </div>
        )}

        <div className="pointer-events-none fixed -left-[9999px] top-0 opacity-0">
          <FunKitButton />
        </div>

        {msg && (
          <div className="pointer-events-none fixed left-1/2 top-6 -translate-x-1/2 rounded-md border border-yellow-400 bg-black/85 px-3 py-1.5 text-xs font-bold text-yellow-300">
            {msg}
          </div>
        )}
      </div>
    </div>
  );
}
