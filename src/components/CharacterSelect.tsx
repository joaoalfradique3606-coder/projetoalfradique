import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import bgAsset from '../assets/character-select-bg.png.asset.json';
import { CharacterId } from '../game/types';
import { UserProfile, purchaseHennry, purchaseAndrey, purchaseLarissa } from '../game/accounts';
import FunKitButton from './FunKitButton';

interface CharacterSelectProps {
  onSelect: (character: CharacterId) => void;
  currentProfile: UserProfile | null;
  onProfileChange: (profile: UserProfile | null) => void;
  onLogout: () => void;
  onMultiplayer?: () => void;
  onOpenEditor?: () => void;
}

const CARD_ORDER: CharacterId[] = ['jp', 'henry', 'andrey', 'larissa'];

// "Em breve" — placeholder roster on page 1
const COMING_SOON = [
  { name: 'DAVI FIGUEREDO', accent: '#4a8aee' },
  { name: 'EMILY',          accent: '#e85d8a' },
  { name: 'ISABELLA',       accent: '#b87dff' },
];

const HOTSPOTS = {
  jp:        { left: 9.0,  top: 18.6, width: 17.3, height: 59.5 },
  henry:     { left: 27.5, top: 18.6, width: 16.7, height: 59.5 },
  andrey:    { left: 45.7, top: 18.6, width: 16.5, height: 59.5 },
  larissa:   { left: 63.7, top: 18.6, width: 17.1, height: 59.5 },
  sair:      { left: 87.5, top: 1.0,  width: 10.4, height: 12.0 },
  arrowL:    { left: 2.4,  top: 45.0, width: 4.5,  height: 9.5 },
  arrowR:    { left: 93.1, top: 45.0, width: 4.5,  height: 9.5 },
  multi:     { left: 12.3, top: 83.0, width: 17.5, height: 9.5 },
  jogar:     { left: 39.5, top: 81.0, width: 21.0, height: 13.0 },
  funkit:    { left: 67.0, top: 83.0, width: 14.7, height: 9.5 },
  editor:    { left: 83.4, top: 83.0, width: 13.5, height: 9.5 },
  topInfo:   { left: 1.5,  top: 1.0,  width: 26.0, height: 12.0 },
};

export default function CharacterSelect({ onSelect, currentProfile, onProfileChange, onLogout, onMultiplayer, onOpenEditor }: CharacterSelectProps) {
  const [selected, setSelected] = useState<CharacterId>('jp');
  const [page, setPage] = useState<0 | 1>(0); // 0 = main 4, 1 = "em breve" roster
  const [shopMsg, setShopMsg] = useState('');

  const isGuest = !currentProfile || currentProfile.id === 'guest';
  const hennryLocked = isGuest || (currentProfile ? !currentProfile.hennryUnlocked : true);
  const andreyLocked = isGuest || (currentProfile ? !currentProfile.andreyUnlocked : true);
  const larissaLocked = isGuest || (currentProfile ? !currentProfile.larissaUnlocked : true);

  const isCharLocked = (id: CharacterId) =>
    id === 'henry' ? hennryLocked : id === 'andrey' ? andreyLocked : id === 'larissa' ? larissaLocked : false;

  const flash = (msg: string) => { setShopMsg(msg); setTimeout(() => setShopMsg(''), 2500); };

  const tryBuy = (id: CharacterId) => {
    if (!currentProfile || isGuest) return;
    const fn = id === 'andrey' ? purchaseAndrey : id === 'larissa' ? purchaseLarissa : purchaseHennry;
    const price = id === 'andrey' ? 150 : id === 'larissa' ? 200 : 100;
    const r = fn(currentProfile.id);
    onProfileChange(r.profile);
    flash(r.success ? `✓ Desbloqueado!` : `Moedas insuficientes (${price}🪙)`);
  };

  const handleCardClick = (id: CharacterId) => {
    if (isCharLocked(id)) {
      if (isGuest) flash('Faça login para desbloquear');
      else tryBuy(id);
      return;
    }
    setSelected(id);
  };

  const handleStart = () => {
    if (page !== 0) return;
    if (isCharLocked(selected)) return;
    onSelect(selected);
  };

  const cycle = (delta: number) => {
    // Page 1 only when going right from end, or left from first
    if (page === 0 && delta > 0 && CARD_ORDER.indexOf(selected) === CARD_ORDER.length - 1) {
      setPage(1); return;
    }
    if (page === 1 && delta < 0) { setPage(0); return; }
    if (page === 1 && delta > 0) { setPage(0); setSelected(CARD_ORDER[0]); return; }

    const idx = CARD_ORDER.indexOf(selected);
    let next = (idx + delta + CARD_ORDER.length) % CARD_ORDER.length;
    for (let i = 0; i < CARD_ORDER.length; i++) {
      if (!isCharLocked(CARD_ORDER[next])) break;
      next = (next + delta + CARD_ORDER.length) % CARD_ORDER.length;
    }
    setSelected(CARD_ORDER[next]);
  };

  const ZoneButton = ({
    z, onClick, ariaLabel, disabled = false, hidden = false,
  }: { z: { left: number; top: number; width: number; height: number }; onClick: () => void; ariaLabel: string; disabled?: boolean; hidden?: boolean }) => (
    <button
      onClick={onClick}
      disabled={disabled || hidden}
      aria-label={ariaLabel}
      style={{
        position: 'absolute',
        left: `${z.left}%`, top: `${z.top}%`, width: `${z.width}%`, height: `${z.height}%`,
        background: 'transparent', border: 'none', cursor: disabled || hidden ? 'default' : 'pointer',
        pointerEvents: hidden ? 'none' : 'auto',
        outline: 'none',
      }}
      className="group"
    >
      {!disabled && !hidden && (
        <span
          aria-hidden
          className="block w-full h-full rounded-xl transition-all duration-200 group-hover:bg-white/5 group-active:bg-white/10"
        />
      )}
    </button>
  );

  // Rotating orange dashed border that "runs" around a card (the look from the user's reference)
  const OrangeRunningBorder = () => (
    <motion.div
      aria-hidden
      animate={{ backgroundPosition: ['0px 0px, 0px 0px, 0px 0px, 0px 0px', '24px 0px, 0px 24px, -24px 0px, 0px -24px'] }}
      transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
      style={{
        position: 'absolute', inset: -6, borderRadius: 16,
        background: `
          linear-gradient(90deg, #ff8a1e 50%, transparent 0) repeat-x,
          linear-gradient(90deg, #ff8a1e 50%, transparent 0) repeat-x,
          linear-gradient(0deg,  #ff8a1e 50%, transparent 0) repeat-y,
          linear-gradient(0deg,  #ff8a1e 50%, transparent 0) repeat-y
        `,
        backgroundSize: '24px 4px, 24px 4px, 4px 24px, 4px 24px',
        backgroundPosition: '0 0, 0 100%, 0 0, 100% 0',
        filter: 'drop-shadow(0 0 6px rgba(255, 138, 30, 0.7))',
        pointerEvents: 'none',
      }}
    />
  );

  return (
    <div
      style={{
        minHeight: '100dvh', width: '100%',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'radial-gradient(ellipse at center, #1a2040 0%, #0a0e1a 80%)',
        overflow: 'hidden', padding: 0,
      }}
    >
      <div
        style={{
          position: 'relative',
          // Fit the whole artwork inside the viewport (letterbox if needed)
          width: 'min(100vw, calc(100dvh * 1672 / 941))',
          height: 'min(100dvh, calc(100vw * 941 / 1672))',
          backgroundImage: `url(${bgAsset.url})`,
          backgroundSize: '100% 100%',
          backgroundRepeat: 'no-repeat',
          boxShadow: '0 0 60px rgba(255, 215, 0, 0.15), 0 0 120px rgba(74,138,238,0.15)',
          imageRendering: 'pixelated',
        }}
      >
        {/* Dynamic profile panel */}
        <div
          style={{
            position: 'absolute',
            left: `${HOTSPOTS.topInfo.left}%`, top: `${HOTSPOTS.topInfo.top}%`,
            width: `${HOTSPOTS.topInfo.width}%`, height: `${HOTSPOTS.topInfo.height}%`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6%',
            padding: '0 4%',
            background: 'linear-gradient(180deg, rgba(10,14,26,0.92), rgba(20,30,60,0.92))',
            border: '2px solid #4a8aee', borderRadius: 12,
            boxShadow: '0 0 14px rgba(74,138,238,0.45)',
            pointerEvents: 'none',
          }}
        >
          <span style={{ color: '#fff', fontWeight: 800, letterSpacing: 2, fontSize: 'clamp(10px, 1.4vw, 22px)', fontFamily: '"Public Sans", sans-serif' }}>
            {(currentProfile?.name || 'VISITANTE').toUpperCase()}
          </span>
          {currentProfile && currentProfile.id !== 'guest' && (
            <span style={{ color: '#FFD700', fontWeight: 800, fontSize: 'clamp(10px, 1.3vw, 20px)' }}>
              🪙 {currentProfile.coinBank.toLocaleString()}
            </span>
          )}
        </div>

        {/* PAGE 0: main roster */}
        {page === 0 && CARD_ORDER.map((id) => {
          const z = HOTSPOTS[id];
          const isSel = selected === id;
          const locked = isCharLocked(id);
          const price = id === 'andrey' ? 150 : id === 'larissa' ? 200 : 100;
          return (
            <div key={id} style={{ position: 'absolute', left: `${z.left}%`, top: `${z.top}%`, width: `${z.width}%`, height: `${z.height}%` }}>
              {isSel && <OrangeRunningBorder />}
              <button
                onClick={() => handleCardClick(id)}
                aria-label={`Selecionar ${id}`}
                style={{
                  position: 'absolute', inset: 0,
                  background: 'transparent', border: 'none', cursor: 'pointer',
                  padding: 0, outline: 'none',
                }}
                className="group"
              >
                <span aria-hidden className="block w-full h-full rounded-2xl transition-all duration-200 group-hover:bg-white/5" />
              </button>
              {locked && (
                <div
                  style={{
                    position: 'absolute', inset: 0,
                    background: 'rgba(0,0,0,0.65)', borderRadius: 14,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6,
                    pointerEvents: 'none', backdropFilter: 'blur(2px)',
                  }}
                >
                  <span style={{ fontSize: 'clamp(20px, 4vw, 56px)' }}>🔒</span>
                  <span style={{ color: '#FFD700', fontWeight: 800, fontSize: 'clamp(10px, 1.3vw, 18px)' }}>{price} 🪙</span>
                  <span style={{ color: '#aaa', fontWeight: 700, fontSize: 'clamp(8px, 1vw, 12px)' }}>
                    {isGuest ? 'Faça login' : 'Clique para comprar'}
                  </span>
                </div>
              )}
            </div>
          );
        })}

        {/* PAGE 1: coming-soon roster — overlays the card area with 3 placeholder cards */}
        {page === 1 && (
          <div
            style={{
              position: 'absolute',
              left: '6%', top: '16%', width: '88%', height: '64%',
              background: 'rgba(8, 12, 24, 0.78)',
              border: '2px solid #4a8aee', borderRadius: 14,
              backdropFilter: 'blur(3px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3%',
              padding: '2%',
            }}
          >
            {COMING_SOON.map((c) => (
              <div
                key={c.name}
                style={{
                  flex: 1, height: '100%',
                  background: 'linear-gradient(180deg, rgba(20,30,60,0.9), rgba(8,12,24,0.9))',
                  border: `2px solid ${c.accent}`, borderRadius: 12,
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  gap: 12, padding: 12,
                  boxShadow: `0 0 18px ${c.accent}55`,
                }}
              >
                <span style={{ fontSize: 'clamp(28px, 5vw, 64px)' }}>🔒</span>
                <span style={{
                  color: c.accent, fontWeight: 900, letterSpacing: 1,
                  fontSize: 'clamp(11px, 1.6vw, 22px)', textAlign: 'center',
                  fontFamily: '"Public Sans", sans-serif',
                }}>
                  {c.name}
                </span>
                <span style={{ color: '#aaa', fontWeight: 700, fontSize: 'clamp(9px, 1.1vw, 14px)' }}>EM BREVE</span>
              </div>
            ))}
          </div>
        )}

        <ZoneButton z={HOTSPOTS.arrowL} onClick={() => cycle(-1)} ariaLabel="Anterior" />
        <ZoneButton z={HOTSPOTS.arrowR} onClick={() => cycle(1)} ariaLabel="Próximo" />

        <ZoneButton z={HOTSPOTS.sair} onClick={onLogout} ariaLabel="Sair" />

        <ZoneButton z={HOTSPOTS.multi} onClick={() => onMultiplayer?.()} ariaLabel="Multijogador" hidden={!onMultiplayer} />

        {/* Subtle pulse on JOGAR */}
        {page === 0 && (
          <motion.div
            animate={{ scale: [1, 1.04, 1] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              position: 'absolute',
              left: `${HOTSPOTS.jogar.left}%`, top: `${HOTSPOTS.jogar.top}%`,
              width: `${HOTSPOTS.jogar.width}%`, height: `${HOTSPOTS.jogar.height}%`,
              pointerEvents: 'none',
              transformOrigin: 'center',
            }}
          >
            <div style={{ position: 'absolute', inset: '8%', borderRadius: 12, boxShadow: '0 0 28px rgba(255, 215, 0, 0.55)' }} />
          </motion.div>
        )}
        <ZoneButton z={HOTSPOTS.jogar} onClick={handleStart} ariaLabel="Jogar" disabled={page !== 0} />

        {/* Hidden FunKitButton slot (button itself receives the click via overlay) */}
        <div
          style={{
            position: 'absolute',
            left: `${HOTSPOTS.funkit.left}%`, top: `${HOTSPOTS.funkit.top}%`,
            width: `${HOTSPOTS.funkit.width}%`, height: `${HOTSPOTS.funkit.height}%`,
            opacity: 0, pointerEvents: 'auto',
          }}
        >
          <div style={{ width: '100%', height: '100%' }}>
            <FunKitButton />
          </div>
        </div>
        <ZoneButton
          z={HOTSPOTS.funkit}
          onClick={() => {
            const btn = document.querySelector('[data-funkit-button]') as HTMLButtonElement | null;
            btn?.click();
          }}
          ariaLabel="Fun Kit"
        />
        <ZoneButton z={HOTSPOTS.editor} onClick={() => onOpenEditor?.()} ariaLabel="Editor" hidden={!onOpenEditor} />

        <AnimatePresence>
          {shopMsg && (
            <motion.div
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              style={{
                position: 'absolute', left: '50%', top: '76%', transform: 'translateX(-50%)',
                background: 'rgba(0,0,0,0.85)', color: '#FFD700',
                padding: '6px 14px', borderRadius: 6, fontWeight: 700,
                fontSize: 'clamp(10px, 1.2vw, 16px)',
                border: '1px solid #FFD700', pointerEvents: 'none', zIndex: 10,
              }}
            >
              {shopMsg}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
