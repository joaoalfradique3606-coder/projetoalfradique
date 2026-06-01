import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import playerSpriteUrl from '../assets/player-sprite.png';
import henrySpriteUrl from '../assets/henry-sprite.png';
import andreySpriteUrl from '../assets/andrey-sprite.png';
import larissaSpriteUrl from '../assets/larissa-sprite.png';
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

const characters = [
  { id: 'jp' as CharacterId, name: 'JP', sprite: playerSpriteUrl, description: 'Poder do Café', color: '#E84030', hasCoffee: true, hasActing: false, hasParrot: false, hasPhones: false },
  { id: 'henry' as CharacterId, name: 'HENNRY', sprite: henrySpriteUrl, description: 'Mestre da Atuação', color: '#6B8BA4', hasCoffee: false, hasActing: true, hasParrot: false, hasPhones: false },
  { id: 'andrey' as CharacterId, name: 'ANDREY', sprite: andreySpriteUrl, description: 'Papagaio de Tinta', color: '#D4202A', hasCoffee: false, hasActing: false, hasParrot: true, hasPhones: false },
  { id: 'larissa' as CharacterId, name: 'LARISSA', sprite: larissaSpriteUrl, description: 'Telefones Orbitais', color: '#22d3ee', hasCoffee: false, hasActing: false, hasParrot: false, hasPhones: true },
];

function useIsMobileLandscape() {
  const [is, setIs] = useState(false);
  useEffect(() => {
    const check = () => setIs(window.innerWidth < 900 && window.innerHeight < 500);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);
  return is;
}

export default function CharacterSelect({ onSelect, currentProfile, onProfileChange, onLogout, onMultiplayer, onOpenEditor }: CharacterSelectProps) {
  const [selected, setSelected] = useState<CharacterId>('jp');
  const [shopMsg, setShopMsg] = useState('');
  const isMobile = useIsMobileLandscape();

  const isGuest = !currentProfile || currentProfile.id === 'guest';
  const hennryLocked = isGuest || (currentProfile ? !currentProfile.hennryUnlocked : true);
  const andreyLocked = isGuest || (currentProfile ? !currentProfile.andreyUnlocked : true);

  const isCharLocked = (id: CharacterId) =>
    id === 'henry' ? hennryLocked : id === 'andrey' ? andreyLocked : false;

  const handleBuyHennry = () => {
    if (!currentProfile || isGuest) return;
    const result = purchaseHennry(currentProfile.id);
    onProfileChange(result.profile);
    setShopMsg(result.success ? 'Hennry desbloqueado! 🎉' : 'Moedas insuficientes!');
    setTimeout(() => setShopMsg(''), 3000);
  };

  const handleBuyAndrey = () => {
    if (!currentProfile || isGuest) return;
    const result = purchaseAndrey(currentProfile.id);
    onProfileChange(result.profile);
    setShopMsg(result.success ? 'Andrey desbloqueado! 🦜' : 'Moedas insuficientes! (150🪙)');
    setTimeout(() => setShopMsg(''), 3000);
  };

  const handleSelect = (char: CharacterId) => {
    if (isCharLocked(char)) return;
    setSelected(char);
  };

  const handleStart = () => {
    if (isCharLocked(selected)) return;
    onSelect(selected);
  };

  if (isMobile) {
    return <MobileCharacterSelect
      selected={selected}
      onSelect={handleSelect}
      onStart={handleStart}
      currentProfile={currentProfile}
      isGuest={isGuest}
      hennryLocked={hennryLocked}
      andreyLocked={andreyLocked}
      onBuyHennry={handleBuyHennry}
      onBuyAndrey={handleBuyAndrey}
      onLogout={onLogout}
      shopMsg={shopMsg}
      onMultiplayer={onMultiplayer}
      onOpenEditor={onOpenEditor}
    />;
  }

  // ===== DESKTOP VERSION (unchanged) =====
  return (
    <div
      className="flex items-center justify-center overflow-auto"
      style={{
        minHeight: '100vh', width: '100%',
        background: 'linear-gradient(180deg, #0a0e1a 0%, #1a2040 50%, #0a0e1a 100%)',
      }}
    >
      <div className="flex flex-col items-center gap-4 p-6 w-full" style={{ maxWidth: 700 }}>
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold" style={{ color: '#aab' }}>
              {currentProfile?.name || 'Visitante'}
            </span>
            {currentProfile && currentProfile.id !== 'guest' && (
              <span className="text-sm font-bold" style={{ color: '#FFD700' }}>
                🪙 {currentProfile.coinBank}
              </span>
            )}
          </div>
          <button
            onClick={onLogout}
            className="px-3 py-1 rounded text-xs font-bold transition-all"
            style={{ background: 'rgba(255,255,255,0.08)', color: '#888', border: '1px solid rgba(255,255,255,0.1)' }}
          >
            SAIR
          </button>
        </div>

        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="w-full text-center py-2 px-4 rounded-lg"
          style={{
            background: 'linear-gradient(90deg, #1a3a6a, #2a5aaa, #1a3a6a)',
            border: '2px solid #4a8aee',
            boxShadow: '0 0 15px rgba(74, 138, 238, 0.2)',
          }}
        >
          <h1
            className="text-xl font-bold tracking-widest"
            style={{ color: '#FFD700', textShadow: '0 0 8px rgba(255, 215, 0, 0.4), 1px 1px 0 #8B6914', fontFamily: '"Public Sans", sans-serif' }}
          >
            SELEÇÃO DE PERSONAGEM
          </h1>
        </motion.div>

        <div className="flex gap-4 justify-center w-full flex-wrap">
          {characters.map((char, i) => {
            const isSelected = selected === char.id;
            const isLocked = isCharLocked(char.id);
            const price = char.id === 'andrey' ? 150 : 100;
            const onBuy = char.id === 'andrey' ? handleBuyAndrey : handleBuyHennry;
            return (
              <motion.div
                key={char.id}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1 * i, type: 'spring', stiffness: 200 }}
                onClick={() => handleSelect(char.id)}
                className="cursor-pointer flex flex-col items-center gap-2 p-4 rounded-xl transition-all duration-200 relative flex-1"
                style={{
                  maxWidth: 180, opacity: isLocked ? 0.5 : 1,
                  background: isSelected ? `linear-gradient(180deg, ${char.color}22, ${char.color}44)` : 'rgba(255,255,255,0.05)',
                  border: isSelected ? `2px solid ${char.color}` : '2px solid rgba(255,255,255,0.1)',
                  boxShadow: isSelected ? `0 0 20px ${char.color}44` : 'none',
                  transform: isSelected ? 'scale(1.03)' : 'scale(1)',
                }}
              >
                {isLocked && (
                  <div className="absolute inset-0 rounded-xl flex flex-col items-center justify-center z-10" style={{ background: 'rgba(0,0,0,0.65)' }}>
                    <span className="text-2xl">🔒</span>
                    {!isGuest && (
                      <>
                        <span className="text-[10px] mt-1" style={{ color: '#FFD700' }}>{price} 🪙</span>
                        {currentProfile && currentProfile.coinBank >= price && (
                          <button
                            onClick={(e) => { e.stopPropagation(); onBuy(); }}
                            className="mt-1 px-2 py-0.5 rounded text-[10px] font-bold"
                            style={{ background: '#FFD700', color: '#1a1a2e' }}
                          >
                            COMPRAR
                          </button>
                        )}
                      </>
                    )}
                    {isGuest && <span className="text-[10px] mt-1" style={{ color: '#888' }}>Faça login</span>}
                  </div>
                )}

                <div className="flex items-center justify-center" style={{ width: 80, height: 90 }}>
                  <canvas
                    ref={(canvas) => {
                      if (!canvas) return;
                      const ctx = canvas.getContext('2d');
                      if (!ctx) return;
                      const img = new Image();
                      img.src = char.sprite;
                      const isAndrey = char.id === 'andrey';
                      img.onload = () => {
                        const frameW = img.naturalWidth / 3;
                        const frameH = img.naturalHeight;
                        canvas.width = 80; canvas.height = 90;
                        ctx.clearRect(0, 0, 80, 90);
                        ctx.imageSmoothingEnabled = false;
                        // Andrey sprite has lots of empty padding top/bottom; scale up so body fills box
                        const scale = isAndrey ? 1.42 : 1.0;
                        const fixedH = 80 * scale;
                        const dw = fixedH * (frameW / frameH);
                        const dx = (80 - dw) / 2;
                        const dy = 90 - fixedH + (isAndrey ? fixedH * 0.13 : 0);
                        ctx.drawImage(img, 0, 0, frameW, frameH, dx, dy, dw, fixedH);
                      };
                    }}
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>

                <span className="text-base font-bold tracking-wider" style={{ color: isSelected ? char.color : '#888', fontFamily: '"Public Sans", sans-serif' }}>
                  {char.name}
                </span>
                <span className="text-xs" style={{ color: isSelected ? '#ccc' : '#666' }}>{char.description}</span>
                <div className="flex gap-1 flex-wrap justify-center">
                  {char.hasCoffee && <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: '#8B451322', color: '#D2691E', border: '1px solid #8B451344' }}>☕ Café</span>}
                  {char.hasActing && <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: '#33333322', color: '#AAA', border: '1px solid #55555544' }}>🎭 Atuação</span>}
                  {char.hasParrot && <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: '#4a8aee22', color: '#88bbee', border: '1px solid #4a8aee44' }}>🦜 Papagaio</span>}
                  <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: '#FFD70022', color: '#FFD700', border: '1px solid #FFD70044' }}>🔥 Fogo</span>
                </div>
              </motion.div>
            );
          })}
        </div>

        {shopMsg && <span className="text-xs font-bold" style={{ color: '#FFD700' }}>{shopMsg}</span>}

        <div className="flex gap-4 items-center">
          <motion.button
            initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={handleStart}
            className="px-12 py-3 rounded-lg text-lg font-bold tracking-wider"
            style={{
              background: 'linear-gradient(180deg, #FFD700, #DAA520)', color: '#1a1a2e',
              border: '2px solid #FFD700',
              boxShadow: '0 0 15px rgba(255, 215, 0, 0.3)',
              fontFamily: '"Public Sans", sans-serif',
            }}
          >
            INICIAR JOGO
          </motion.button>

          {onMultiplayer && (
            <motion.button
              initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              onClick={onMultiplayer}
              className="px-8 py-3 rounded-lg text-lg font-bold tracking-wider"
              style={{
                background: 'linear-gradient(180deg, #4a8aee, #2a5aaa)', color: '#fff',
                border: '2px solid #4a8aee',
                boxShadow: '0 0 15px rgba(74, 138, 238, 0.3)',
                fontFamily: '"Public Sans", sans-serif',
              }}
            >
              MULTIPLAYER
            </motion.button>
          )}

          {onOpenEditor && (
            <motion.button
              initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              onClick={onOpenEditor}
              className="px-6 py-3 rounded-lg text-sm font-bold tracking-wider"
              style={{
                background: 'linear-gradient(180deg, #16a34a, #15803d)', color: '#fff',
                border: '2px solid #22c55e',
                fontFamily: '"Public Sans", sans-serif',
              }}
            >
              ✏️ EDITOR
            </motion.button>
          )}

          <FunKitButton />
        </div>

        <div className="flex gap-4 text-[10px]" style={{ color: '#555' }}>
          <span>← → Mover</span><span>Espaço Pular</span><span>Shift Atirar</span><span>S Habilidade</span>
        </div>
      </div>
    </div>
  );
}

// ===== MOBILE VERSION =====
function MobileCharacterSelect({
  selected, onSelect, onStart, currentProfile, isGuest, hennryLocked, andreyLocked, onBuyHennry, onBuyAndrey, onLogout, shopMsg, onMultiplayer, onOpenEditor,
}: {
  selected: CharacterId;
  onSelect: (c: CharacterId) => void;
  onStart: () => void;
  currentProfile: UserProfile | null;
  isGuest: boolean;
  hennryLocked: boolean;
  andreyLocked: boolean;
  onBuyHennry: () => void;
  onBuyAndrey: () => void;
  onLogout: () => void;
  shopMsg: string;
  onMultiplayer?: () => void;
  onOpenEditor?: () => void;
}) {
  return (
    <div
      style={{
        width: '100vw', height: '100vh', overflow: 'hidden',
        background: 'linear-gradient(180deg, #0a0e1a 0%, #1a2040 50%, #0a0e1a 100%)',
        display: 'flex', flexDirection: 'column',
      }}
    >
      {/* Top bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ color: '#aab', fontSize: 10, fontWeight: 700 }}>{currentProfile?.name || 'Visitante'}</span>
          {currentProfile && currentProfile.id !== 'guest' && (
            <span style={{ color: '#FFD700', fontSize: 10, fontWeight: 700 }}>🪙 {currentProfile.coinBank}</span>
          )}
        </div>
        <button
          onClick={onLogout}
          style={{ background: 'rgba(255,255,255,0.08)', color: '#888', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 4, padding: '2px 8px', fontSize: 9, fontWeight: 700 }}
        >
          SAIR
        </button>
      </div>

      {/* Title */}
      <div style={{
        textAlign: 'center', padding: '3px 10px', margin: '0 10px',
        background: 'linear-gradient(90deg, #1a3a6a, #2a5aaa, #1a3a6a)',
        border: '1px solid #4a8aee', borderRadius: 6,
      }}>
        <span style={{ color: '#FFD700', fontSize: 11, fontWeight: 700, letterSpacing: 2, fontFamily: '"Public Sans", sans-serif', textShadow: '0 0 6px rgba(255,215,0,0.4)' }}>
          SELEÇÃO DE PERSONAGEM
        </span>
      </div>

      {/* Main content: characters + start button in a row */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '2px 8px', minHeight: 0 }}>
        {/* Character cards */}
        {characters.map((char) => {
          const isSelected = selected === char.id;
          const isLocked = (char.id === 'henry' && hennryLocked) || (char.id === 'andrey' && andreyLocked);
          const price = char.id === 'andrey' ? 150 : 100;
          const onBuy = char.id === 'andrey' ? onBuyAndrey : onBuyHennry;
          return (
            <div
              key={char.id}
              onClick={() => onSelect(char.id)}
              style={{
                position: 'relative',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
                padding: '4px 6px', borderRadius: 8,
                width: 92, opacity: isLocked ? 0.5 : 1,
                background: isSelected ? `linear-gradient(180deg, ${char.color}22, ${char.color}44)` : 'rgba(255,255,255,0.05)',
                border: isSelected ? `2px solid ${char.color}` : '2px solid rgba(255,255,255,0.1)',
                boxShadow: isSelected ? `0 0 12px ${char.color}44` : 'none',
                cursor: 'pointer', transition: 'all 0.2s',
              }}
            >
              {isLocked && (
                <div style={{
                  position: 'absolute', inset: 0, borderRadius: 8, display: 'flex', flexDirection: 'column',
                  alignItems: 'center', justifyContent: 'center', zIndex: 10, background: 'rgba(0,0,0,0.65)',
                }}>
                  <span style={{ fontSize: 16 }}>🔒</span>
                  {!isGuest && (
                    <>
                      <span style={{ fontSize: 8, color: '#FFD700', marginTop: 2 }}>{price} 🪙</span>
                      {currentProfile && currentProfile.coinBank >= price && (
                        <button
                          onClick={(e) => { e.stopPropagation(); onBuy(); }}
                          style={{ marginTop: 2, padding: '1px 6px', borderRadius: 3, fontSize: 8, fontWeight: 700, background: '#FFD700', color: '#1a1a2e', border: 'none' }}
                        >
                          COMPRAR
                        </button>
                      )}
                    </>
                  )}
                  {isGuest && <span style={{ fontSize: 8, color: '#888', marginTop: 2 }}>Faça login</span>}
                </div>
              )}

              {/* Sprite */}
              <canvas
                width={48}
                height={54}
                ref={(canvas) => {
                  if (!canvas) return;
                  const ctx = canvas.getContext('2d');
                  if (!ctx) return;
                  const img = new Image();
                  img.src = char.sprite;
                  const isAndrey = char.id === 'andrey';
                  img.onload = () => {
                    const frameW = img.naturalWidth / 3;
                    const frameH = img.naturalHeight;
                    ctx.clearRect(0, 0, 48, 54);
                    ctx.imageSmoothingEnabled = false;
                    const scale = isAndrey ? 1.42 : 1.0;
                    const fixedH = 48 * scale;
                    const dw = fixedH * (frameW / frameH);
                    const dx = (48 - dw) / 2;
                    const dy = 54 - fixedH + (isAndrey ? fixedH * 0.13 : 0);
                    ctx.drawImage(img, 0, 0, frameW, frameH, dx, dy, dw, fixedH);
                  };
                }}
                style={{ imageRendering: 'pixelated' }}
              />

              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1, color: isSelected ? char.color : '#888', fontFamily: '"Public Sans", sans-serif' }}>
                {char.name}
              </span>
              <span style={{ fontSize: 7, color: isSelected ? '#ccc' : '#666' }}>{char.description}</span>
              <div style={{ display: 'flex', gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
                {char.hasCoffee && <span style={{ fontSize: 7, padding: '1px 3px', borderRadius: 3, background: '#8B451322', color: '#D2691E', border: '1px solid #8B451344' }}>☕</span>}
                {char.hasActing && <span style={{ fontSize: 7, padding: '1px 3px', borderRadius: 3, background: '#33333322', color: '#AAA', border: '1px solid #55555544' }}>🎭</span>}
                {char.hasParrot && <span style={{ fontSize: 7, padding: '1px 3px', borderRadius: 3, background: '#4a8aee22', color: '#88bbee', border: '1px solid #4a8aee44' }}>🦜</span>}
                <span style={{ fontSize: 7, padding: '1px 3px', borderRadius: 3, background: '#FFD70022', color: '#FFD700', border: '1px solid #FFD70044' }}>🔥</span>
              </div>
            </div>
          );
        })}

        {/* Buttons column */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          {shopMsg && <span style={{ fontSize: 8, fontWeight: 700, color: '#FFD700' }}>{shopMsg}</span>}
          <button
            onClick={onStart}
            style={{
              padding: '6px 16px', borderRadius: 6, fontSize: 11, fontWeight: 700, letterSpacing: 2,
              background: 'linear-gradient(180deg, #FFD700, #DAA520)', color: '#1a1a2e',
              border: '2px solid #FFD700', boxShadow: '0 0 10px rgba(255,215,0,0.3)',
              fontFamily: '"Public Sans", sans-serif', cursor: 'pointer',
            }}
          >
            JOGAR
          </button>
          {onMultiplayer && (
            <button
              onClick={onMultiplayer}
              style={{
                padding: '4px 10px', borderRadius: 6, fontSize: 9, fontWeight: 700, letterSpacing: 1,
                background: 'linear-gradient(180deg, #4a8aee, #2a5aaa)', color: '#fff',
                border: '1px solid #4a8aee', cursor: 'pointer',
                fontFamily: '"Public Sans", sans-serif',
              }}
            >
              MULTI
            </button>
          )}
          <FunKitButton />
          {onOpenEditor && (
            <button
              onClick={onOpenEditor}
              style={{
                padding: '4px 10px', borderRadius: 6, fontSize: 9, fontWeight: 700, letterSpacing: 1,
                background: 'linear-gradient(180deg, #16a34a, #15803d)', color: '#fff',
                border: '1px solid #22c55e', cursor: 'pointer',
                fontFamily: '"Public Sans", sans-serif',
              }}
            >
              ✏️ EDITOR
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
