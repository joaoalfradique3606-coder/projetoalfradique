import { useEffect, useState } from 'react';
import { LogOut, ChevronLeft, ChevronRight, Users, Gift, Pencil, Coffee, Flame, Drama, Bird, Palette, Lock, Music, Snowflake, Sparkles, Star } from 'lucide-react';
import { CharacterId } from '../game/types';
import { UserProfile } from '../game/accounts';
import { buyCharacter, CloudProfile } from '../game/cloudProfile';
import FunKitButton from './FunKitButton';
import MusicToggle from './MusicToggle';
import { playTrack, stop as stopMusic } from '../game/music';
import { Button } from './ui/button';
import { WORLD_CHARACTERS } from '../game/worldSprites';

import jpPortrait from '../assets/select-icons/jp.png.asset.json';
import larissaPortrait from '../assets/select-icons/larissa.png.asset.json';
import andreyPortrait from '../assets/select-icons/andrey.png.asset.json';
import emilyPortrait from '../assets/select-icons/emily.png.asset.json';
import isabellaPortrait from '../assets/select-icons/isabella.png.asset.json';
import daviPortrait from '../assets/select-icons/davi.png.asset.json';
import henryPortrait from '../assets/select-icons/henry.png.asset.json';
import stherPortrait from '../assets/select-icons/sther.png.asset.json';
import daviSantosPortrait from '../assets/select-icons/davisantos.png.asset.json';
import marianePortrait from '../assets/select-icons/mariane.png.asset.json';
import pedroPortrait from '../assets/select-icons/pedro.png.asset.json';
import joaoMiguelPortrait from '../assets/select-icons/joaomiguel.png.asset.json';
import bernardoPortrait from '../assets/select-icons/bernardo.png.asset.json';
import jeanPortrait from '../assets/select-icons/jean.png.asset.json';
import joaoPauloPortrait from '../assets/select-icons/joaopaulo.png.asset.json';
import calendarioPortrait from '../assets/select-icons/calendario.png.asset.json';
import wallacePortrait from '../assets/select-icons/wallace.png.asset.json';
import violonistaPortrait from '../assets/select-icons/violonista.png.asset.json';
import shadowManSpriteUrl from '../assets/enemies/shadow-man.png';

interface CharacterSelectProps {
  onSelect: (character: CharacterId) => void;
  currentProfile: UserProfile | null;
  onProfileChange: (profile: UserProfile | null) => void;
  onLogout: () => void;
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
  { id: 'jp',      name: 'JOÃO',      subtitle: 'Poder do Café',     portrait: jpPortrait.url,      icons: [<Coffee key="c" className={ICON_CLS} />, <Flame key="f" className={ICON_CLS} />] },
  { id: 'henry',   name: 'HENNRY',  subtitle: 'Mestre da Atuação', portrait: henryPortrait.url,   icons: [<Drama key="d" className={ICON_CLS} />] },
  { id: 'andrey',  name: 'ANDREY',  subtitle: 'Papagaio de Tinta', portrait: andreyPortrait.url,  icons: [<Bird key="b" className={ICON_CLS} />] },
  { id: 'larissa', name: 'LARISSA', subtitle: 'Mestra em Argila',  portrait: larissaPortrait.url, icons: [<Palette key="p" className={ICON_CLS} />] },
];

const PAGE_2: (CardDef | null)[] = [
  { id: 'davi',       name: 'DAVI',       subtitle: 'Bolhas de Sabão', portrait: daviPortrait.url,       icons: [<Sparkles key="s" className={ICON_CLS} />] },
  { id: 'emily',      name: 'EMILY',      subtitle: 'Cantora',         portrait: emilyPortrait.url,      icons: [<Music key="m" className={ICON_CLS} />] },
  { id: 'isabella',   name: 'IVAN',   subtitle: 'Ninja do Gelo',   portrait: isabellaPortrait.url,   icons: [<Snowflake key="n" className={ICON_CLS} />] },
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
  { id: 'calendario' as CharacterId, name: 'CALEBE', subtitle: 'Guitarra do Trovão', portrait: calendarioPortrait.url, icons: [<Music key="cv" className={ICON_CLS} />] },
  null, null,
];

const ALL_CARDS = [...PAGE_1, ...PAGE_2, ...PAGE_3, ...PAGE_4, ...PAGE_5].filter((card): card is CardDef => card !== null);
const ORDERED_CARDS = WORLD_CHARACTERS.flatMap(id => ALL_CARDS.filter(card => card.id === id));

export default function CharacterSelect({ onSelect, currentProfile, onProfileChange, onLogout, onOpenEditor, pickerMode, onPick, selectedCharacter }: CharacterSelectProps) {
  const [page, setPage] = useState<number>(0);
  const [selected, setSelected] = useState<CharacterId>(selectedCharacter || 'jp');
  const [msg, setMsg] = useState('');
  const [shadowScene, setShadowScene] = useState<'visible' | 'blackout' | 'glitch'>('visible');

  useEffect(() => {
    playTrack('menu');
    // Keep menu music playing across menu views — don't stop on unmount.
  }, []);

  // Second Shadow Man variant: two figures watch the character creator for 0.5s,
  // then force a five-second blackout before returning with the menu glitched.
  useEffect(() => {
    const blackoutTimer = window.setTimeout(() => {
      setShadowScene('blackout');
      stopMusic();
    }, 500);
    const returnTimer = window.setTimeout(() => setShadowScene('glitch'), 5500);
    return () => {
      window.clearTimeout(blackoutTimer);
      window.clearTimeout(returnTimer);
    };
  }, []);

  const isGuest = !currentProfile || currentProfile.id === 'guest';
  const PRICES: Partial<Record<CharacterId, number>> = {};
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

  // Purchases happen only in the city.
  void buyCharacter;
  const _unusedTryBuy = async (id: CharacterId) => {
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
    if (isLocked(c.id)) { flash('Encontre este personagem andando pela cidade para comprá-lo'); return; }
    setSelected(c.id);
    if (pickerMode) onPick?.(c.id);
  };

  const handlePlay = () => {
    if (isLocked(selected)) return;
    onSelect(selected);
  };

  return (
    <div className="character-selection">
      <header className="selection-header">
        <div className="selection-account">
          <Users aria-hidden="true" />
          <span>{(currentProfile?.name || 'CONVIDADO').toUpperCase()}</span>
          {!isGuest && <span className="selection-coins">{currentProfile?.coinBank.toLocaleString()} 🪙</span>}
        </div>
        <h1 className="selection-title"><span>SELEÇÃO DE</span>PERSONAGEM</h1>
        <div className="selection-actions">
          <MusicToggle className="selection-sound" />
          <Button variant="ghost" onClick={onLogout} className="selection-exit"><LogOut /> SAIR</Button>
        </div>
      </header>
      <main className="selection-carousel">
        <Button variant="ghost" size="icon" aria-label="Anterior" className="selection-arrow" onClick={() => setPage(p => (p + 1) % 2)}><ChevronLeft /></Button>
        <div className="selection-roster-window">
          <div className={`selection-roster ${page === 1 ? 'selection-roster-end' : ''}`}>
            {ORDERED_CARDS.map(c => {
              const locked = isLocked(c.id);
              return (
                <Button key={c.id} variant="ghost" aria-label={locked ? 'Bloqueado' : c.name} aria-pressed={selected === c.id}
                  onClick={() => handleCardClick(c)} className={`selection-card ${selected === c.id ? 'is-selected' : ''} ${locked ? 'is-locked' : ''}`}>
                  <div className="selection-portrait"><img src={c.portrait} alt={c.name} />
                    {locked && <span className="selection-lock"><Lock /></span>}
                  </div>
                  <div className="selection-card-caption"><strong>{locked ? '???' : c.name}</strong><span>{locked ? '' : c.subtitle}</span></div>
                </Button>
              );
            })}
          </div>
        </div>
        <Button variant="ghost" size="icon" aria-label="Próximo" className="selection-arrow" onClick={() => setPage(p => (p + 1) % 2)}><ChevronRight /></Button>
      </main>
      <div className="selection-pages">
        {[0, 1].map(i => <Button key={i} variant="ghost" aria-label={`Página ${i + 1}`} aria-pressed={page === i} className={`selection-dot ${page === i ? 'is-active' : ''}`} onClick={() => setPage(i)} />)}
      </div>
      {!pickerMode && <footer className="selection-footer">
        <Button onClick={handlePlay} className="selection-play">JOGAR</Button>
        <FunKitButton />
        {onOpenEditor && <Button variant="outline" onClick={onOpenEditor}><Pencil /> EDITOR</Button>}
      </footer>}
      {msg && <div role="status" className="selection-message">{msg}</div>}
      {shadowScene === 'visible' && <div className="shadow-character-watchers" aria-hidden="true">
        <img src={shadowManSpriteUrl} alt="" className="shadow-character-watcher shadow-character-watcher-left" />
        <img src={shadowManSpriteUrl} alt="" className="shadow-character-watcher shadow-character-watcher-right" />
      </div>}
      {shadowScene === 'blackout' && <div className="shadow-character-blackout" role="alert">
        <span>ESTOU OBSERVANDO VOCÊ</span>
      </div>}
      {shadowScene === 'glitch' && <div className="shadow-character-glitch" aria-hidden="true">
        <img src={shadowManSpriteUrl} alt="" className="shadow-character-glitch-man shadow-character-glitch-man-left" />
        <img src={shadowManSpriteUrl} alt="" className="shadow-character-glitch-man shadow-character-glitch-man-right" />
        <i /><i /><i /><i /><i />
      </div>}
    </div>
  );
}
