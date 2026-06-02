import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import jpPortrait from '../assets/portrait-jp.png.asset.json';
import henryPortrait from '../assets/portrait-henry.png.asset.json';
import andreyPortrait from '../assets/portrait-andrey.png.asset.json';
import larissaPortrait from '../assets/portrait-larissa.png.asset.json';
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

type CharInfo = {
  id: CharacterId;
  name: string;
  subtitle: string;
  power: string;
  portrait: string;
  price: number;
};

const CHARS: CharInfo[] = [
  { id: 'jp',      name: 'JP',      subtitle: 'Poder do Café',     power: '☕ 🔥', portrait: jpPortrait.url,      price: 0 },
  { id: 'henry',   name: 'HENRRY',  subtitle: 'Mestre da Atuação', power: '🎭',    portrait: henryPortrait.url,   price: 100 },
  { id: 'andrey',  name: 'ANDREY',  subtitle: 'Papagaio de Tinta', power: '🦜',    portrait: andreyPortrait.url,  price: 150 },
  { id: 'larissa', name: 'LARISSA', subtitle: 'Mestra em Argila',  power: '🏺',    portrait: larissaPortrait.url, price: 200 },
];

export default function CharacterSelect({
  onSelect, currentProfile, onProfileChange, onLogout, onMultiplayer, onOpenEditor,
}: CharacterSelectProps) {
  const [selected, setSelected] = useState<CharacterId>('jp');
  const [shopMsg, setShopMsg] = useState('');

  const isGuest = !currentProfile || currentProfile.id === 'guest';
  const isLocked = (id: CharacterId) => {
    if (id === 'jp') return false;
    if (isGuest) return true;
    if (id === 'henry') return !currentProfile!.hennryUnlocked;
    if (id === 'andrey') return !currentProfile!.andreyUnlocked;
    if (id === 'larissa') return !currentProfile!.larissaUnlocked;
    return false;
  };

  const flash = (msg: string) => { setShopMsg(msg); setTimeout(() => setShopMsg(''), 2500); };

  const tryBuy = (info: CharInfo) => {
    if (!currentProfile || isGuest) { flash('Faça login para desbloquear'); return; }
    const fn = info.id === 'andrey' ? purchaseAndrey : info.id === 'larissa' ? purchaseLarissa : purchaseHennry;
    const r = fn(currentProfile.id);
    onProfileChange(r.profile);
    flash(r.success ? `✓ ${info.name} desbloqueado!` : `Moedas insuficientes (${info.price}🪙)`);
  };

  const handleCardClick = (info: CharInfo) => {
    if (isLocked(info.id)) { tryBuy(info); return; }
    setSelected(info.id);
  };

  const handleStart = () => {
    if (isLocked(selected)) return;
    onSelect(selected);
  };

  return (
    <div
      style={{
        minHeight: '100vh', width: '100%',
        background:
          'radial-gradient(ellipse at top, #1b2654 0%, #0a0e1a 60%, #05070d 100%)',
        color: '#fff', display: 'flex', flexDirection: 'column',
        padding: 'clamp(8px, 2vw, 20px)', gap: 'clamp(8px, 1.5vw, 16px)',
        fontFamily: '"Public Sans", system-ui, sans-serif',
        position: 'relative', overflow: 'hidden',
      }}
    >
      {/* Decorative golden glow */}
      <motion.div
        aria-hidden
        animate={{ opacity: [0.25, 0.5, 0.25] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          position: 'absolute', inset: '-10%',
          background: 'radial-gradient(ellipse at 50% 0%, rgba(255,215,0,0.18), transparent 60%)',
          pointerEvents: 'none',
        }}
      />

      {/* Top bar */}
      <header style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        gap: 12, flexWrap: 'wrap', position: 'relative', zIndex: 2,
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12, padding: '8px 16px',
          background: 'linear-gradient(180deg, rgba(20,30,60,0.95), rgba(10,14,26,0.95))',
          border: '2px solid #4a8aee', borderRadius: 10,
          boxShadow: '0 0 14px rgba(74,138,238,0.4)',
        }}>
          <span style={{ fontWeight: 800, letterSpacing: 1.5, fontSize: 'clamp(12px, 1.6vw, 18px)' }}>
            {(currentProfile?.name || 'VISITANTE').toUpperCase()}
          </span>
          {currentProfile && currentProfile.id !== 'guest' && (
            <span style={{ color: '#FFD700', fontWeight: 800, fontSize: 'clamp(12px, 1.5vw, 18px)' }}>
              🪙 {currentProfile.coinBank.toLocaleString()}
            </span>
          )}
        </div>

        <h1 style={{
          margin: 0, fontSize: 'clamp(18px, 3vw, 32px)', fontWeight: 900,
          letterSpacing: 2, color: '#FFD700',
          textShadow: '0 0 12px rgba(255,215,0,0.5), 0 2px 0 #5a3a00',
        }}>
          ESCOLHA SEU PERSONAGEM
        </h1>

        <button
          onClick={onLogout}
          style={{
            padding: '8px 18px', borderRadius: 10,
            background: 'linear-gradient(180deg, #b03030, #6a1818)',
            color: '#fff', fontWeight: 800, letterSpacing: 1.5,
            border: '2px solid #ff7070', cursor: 'pointer',
            boxShadow: '0 0 12px rgba(255,80,80,0.45)',
            fontSize: 'clamp(12px, 1.4vw, 16px)',
          }}
        >
          SAIR
        </button>
      </header>

      {/* Character grid */}
      <div style={{
        flex: 1, display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: 'clamp(8px, 1.5vw, 16px)',
        alignContent: 'center', position: 'relative', zIndex: 2,
        maxWidth: 1280, width: '100%', margin: '0 auto',
      }}>
        {CHARS.map((c) => {
          const isSel = selected === c.id;
          const locked = isLocked(c.id);
          return (
            <motion.button
              key={c.id}
              onClick={() => handleCardClick(c)}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.97 }}
              animate={isSel ? { boxShadow: '0 0 0 3px #FFD700, 0 0 28px rgba(255,215,0,0.6)' } : { boxShadow: '0 0 0 2px rgba(255,215,0,0.25)' }}
              transition={{ duration: 0.25 }}
              style={{
                position: 'relative',
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                padding: 'clamp(8px, 1.2vw, 14px)',
                gap: 6, cursor: 'pointer',
                background: isSel
                  ? 'linear-gradient(180deg, rgba(60,40,10,0.95), rgba(20,15,5,0.95))'
                  : 'linear-gradient(180deg, rgba(20,28,55,0.95), rgba(10,14,26,0.95))',
                borderRadius: 14, border: 'none', color: '#fff',
                aspectRatio: '3 / 5', minHeight: 220,
              }}
            >
              {/* Portrait */}
              <div style={{
                flex: 1, width: '100%', minHeight: 0,
                display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
                background: 'radial-gradient(ellipse at center, rgba(255,215,0,0.15), transparent 70%)',
                borderRadius: 10, overflow: 'hidden',
              }}>
                <img
                  src={c.portrait}
                  alt={c.name}
                  style={{
                    maxHeight: '100%', maxWidth: '100%',
                    objectFit: 'contain', filter: locked ? 'grayscale(1) brightness(0.5)' : 'none',
                    imageRendering: 'pixelated',
                  }}
                />
              </div>
              <div style={{ fontWeight: 900, fontSize: 'clamp(14px, 1.8vw, 22px)', color: '#FFD700', letterSpacing: 1.5 }}>
                {c.name}
              </div>
              <div style={{ fontSize: 'clamp(9px, 1.1vw, 13px)', color: '#cfd4e0', textAlign: 'center' }}>
                {c.subtitle}
              </div>
              <div style={{
                fontSize: 'clamp(12px, 1.6vw, 18px)', padding: '2px 10px',
                background: 'rgba(0,0,0,0.4)', borderRadius: 6,
                border: '1px solid rgba(255,215,0,0.4)',
              }}>{c.power}</div>

              {locked && (
                <div style={{
                  position: 'absolute', inset: 0,
                  background: 'rgba(0,0,0,0.7)', borderRadius: 14,
                  display: 'flex', flexDirection: 'column',
                  alignItems: 'center', justifyContent: 'center', gap: 4,
                  backdropFilter: 'blur(2px)',
                }}>
                  <span style={{ fontSize: 'clamp(28px, 5vw, 48px)' }}>🔒</span>
                  <span style={{ color: '#FFD700', fontWeight: 800, fontSize: 'clamp(12px, 1.4vw, 18px)' }}>
                    {c.price} 🪙
                  </span>
                  <span style={{ color: '#aaa', fontSize: 'clamp(9px, 1vw, 12px)' }}>
                    {isGuest ? 'Faça login' : 'Clique para comprar'}
                  </span>
                </div>
              )}
            </motion.button>
          );
        })}
      </div>

      {/* Bottom action bar */}
      <footer style={{
        display: 'flex', flexWrap: 'wrap', gap: 'clamp(6px, 1vw, 12px)',
        alignItems: 'center', justifyContent: 'center', position: 'relative', zIndex: 2,
      }}>
        {onMultiplayer && (
          <ActionButton onClick={onMultiplayer} variant="blue">👥 MULTIJOGADOR</ActionButton>
        )}

        <motion.button
          onClick={handleStart}
          disabled={isLocked(selected)}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          animate={{ boxShadow: ['0 0 16px rgba(255,215,0,0.4)', '0 0 32px rgba(255,215,0,0.75)', '0 0 16px rgba(255,215,0,0.4)'] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            padding: 'clamp(10px, 1.6vw, 16px) clamp(28px, 4vw, 56px)',
            borderRadius: 12,
            background: 'linear-gradient(180deg, #FFE066, #C9A227 60%, #8A6A10)',
            color: '#1a0e00', fontWeight: 900, letterSpacing: 3,
            fontSize: 'clamp(18px, 2.4vw, 28px)',
            border: '3px solid #FFD700',
            cursor: isLocked(selected) ? 'not-allowed' : 'pointer',
            opacity: isLocked(selected) ? 0.5 : 1,
            textShadow: '0 1px 0 rgba(255,255,255,0.4)',
          }}
        >
          ▶ JOGAR
        </motion.button>

        <div style={{ display: 'inline-flex' }}>
          <FunKitButton />
        </div>

        {onOpenEditor && (
          <ActionButton onClick={onOpenEditor} variant="purple">✏️ EDITOR</ActionButton>
        )}
      </footer>

      <AnimatePresence>
        {shopMsg && (
          <motion.div
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            style={{
              position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)',
              background: 'rgba(0,0,0,0.9)', color: '#FFD700',
              padding: '10px 22px', borderRadius: 8, fontWeight: 800,
              border: '2px solid #FFD700', zIndex: 50,
              fontSize: 'clamp(12px, 1.4vw, 16px)',
            }}
          >
            {shopMsg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ActionButton({
  onClick, children, variant,
}: { onClick: () => void; children: React.ReactNode; variant: 'blue' | 'purple' }) {
  const palette = variant === 'blue'
    ? { bg: 'linear-gradient(180deg, #3a72d0, #1d4a9c)', border: '#7fb1ff', glow: 'rgba(74,138,238,0.5)' }
    : { bg: 'linear-gradient(180deg, #8b4ad6, #5a2596)', border: '#c594ff', glow: 'rgba(170,90,230,0.5)' };
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.96 }}
      style={{
        padding: 'clamp(8px, 1.2vw, 12px) clamp(14px, 2vw, 22px)',
        borderRadius: 10, background: palette.bg, color: '#fff',
        fontWeight: 800, letterSpacing: 1.2, border: `2px solid ${palette.border}`,
        cursor: 'pointer', boxShadow: `0 0 12px ${palette.glow}`,
        fontSize: 'clamp(12px, 1.4vw, 16px)',
      }}
    >
      {children}
    </motion.button>
  );
}
