import { useState } from 'react';
import { motion } from 'framer-motion';
import playerSpriteUrl from '../assets/player-sprite.png';
import henrySpriteUrl from '../assets/henry-sprite.png';
import { CharacterId } from '../game/types';
import { UserProfile, purchaseHennry } from '../game/accounts';

interface CharacterSelectProps {
  onSelect: (character: CharacterId) => void;
  currentProfile: UserProfile | null;
  onProfileChange: (profile: UserProfile | null) => void;
  onLogout: () => void;
}

const characters = [
  { id: 'jp' as CharacterId, name: 'JP', sprite: playerSpriteUrl, description: 'Poder do Café', color: '#E84030', hasCoffee: true },
  { id: 'henry' as CharacterId, name: 'HENNRY', sprite: henrySpriteUrl, description: 'Mestre da Atuação', color: '#6B8BA4', hasActing: true },
];

export default function CharacterSelect({ onSelect, currentProfile, onProfileChange, onLogout }: CharacterSelectProps) {
  const [selected, setSelected] = useState<CharacterId>('jp');
  const [shopMsg, setShopMsg] = useState('');

  const isGuest = !currentProfile || currentProfile.id === 'guest';
  // Hennry is locked for paying accounts that haven't bought him, AND for guests
  const hennryLocked = isGuest || (currentProfile ? !currentProfile.hennryUnlocked : true);

  const handleBuyHennry = () => {
    if (!currentProfile || isGuest) return;
    const result = purchaseHennry(currentProfile.id);
    onProfileChange(result.profile);
    setShopMsg(result.success ? 'Hennry desbloqueado! 🎉' : 'Moedas insuficientes!');
    setTimeout(() => setShopMsg(''), 3000);
  };

  const handleSelect = (char: CharacterId) => {
    if (char === 'henry' && hennryLocked) return;
    setSelected(char);
  };

  const handleStart = () => {
    if (selected === 'henry' && hennryLocked) return;
    onSelect(selected);
  };

  return (
    <div
      className="flex items-center justify-center overflow-auto"
      style={{
        minHeight: '100vh', width: '100%',
        background: 'linear-gradient(180deg, #0a0e1a 0%, #1a2040 50%, #0a0e1a 100%)',
      }}
    >
      {/* Compact layout for mobile landscape */}
      <div className="flex flex-col items-center gap-2 sm:gap-4 p-3 sm:p-6 w-full" style={{ maxWidth: 700 }}>
        {/* Top bar: user info + logout */}
        <div className="w-full flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs sm:text-sm font-bold" style={{ color: '#aab' }}>
              {currentProfile?.name || 'Visitante'}
            </span>
            {currentProfile && currentProfile.id !== 'guest' && (
              <span className="text-xs sm:text-sm font-bold" style={{ color: '#FFD700' }}>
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

        {/* Title - smaller on mobile */}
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
            className="text-base sm:text-xl font-bold tracking-widest"
            style={{ color: '#FFD700', textShadow: '0 0 8px rgba(255, 215, 0, 0.4), 1px 1px 0 #8B6914', fontFamily: '"Public Sans", sans-serif' }}
          >
            SELEÇÃO DE PERSONAGEM
          </h1>
        </motion.div>

        {/* Character cards - compact */}
        <div className="flex gap-3 sm:gap-6 justify-center w-full">
          {characters.map((char, i) => {
            const isSelected = selected === char.id;
            const isLocked = char.id === 'henry' && hennryLocked;
            return (
              <motion.div
                key={char.id}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1 * i, type: 'spring', stiffness: 200 }}
                onClick={() => handleSelect(char.id)}
                className="cursor-pointer flex flex-col items-center gap-1 sm:gap-2 p-2 sm:p-4 rounded-xl transition-all duration-200 relative flex-1"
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
                        <span className="text-[10px] mt-1" style={{ color: '#FFD700' }}>100 🪙</span>
                        {currentProfile && currentProfile.coinBank >= 100 && (
                          <button
                            onClick={(e) => { e.stopPropagation(); handleBuyHennry(); }}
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

                {/* Character sprite - smaller on mobile */}
                <div className="flex items-center justify-center" style={{ width: 80, height: 90 }}>
                  <canvas
                    ref={(canvas) => {
                      if (!canvas) return;
                      const ctx = canvas.getContext('2d');
                      if (!ctx) return;
                      const img = new Image();
                      img.src = char.sprite;
                      img.onload = () => {
                        const frameW = img.naturalWidth / 3;
                        const frameH = img.naturalHeight;
                        canvas.width = 80; canvas.height = 90;
                        ctx.clearRect(0, 0, 80, 90);
                        ctx.imageSmoothingEnabled = false;
                        const fixedH = 80;
                        const dw = fixedH * (frameW / frameH);
                        const dx = (80 - dw) / 2;
                        const dy = 90 - fixedH;
                        ctx.drawImage(img, 0, 0, frameW, frameH, dx, dy, dw, fixedH);
                      };
                    }}
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>

                <span className="text-sm sm:text-base font-bold tracking-wider" style={{ color: isSelected ? char.color : '#888', fontFamily: '"Public Sans", sans-serif' }}>
                  {char.name}
                </span>
                <span className="text-[10px] sm:text-xs" style={{ color: isSelected ? '#ccc' : '#666' }}>{char.description}</span>
                <div className="flex gap-1 flex-wrap justify-center">
                  {char.hasCoffee && <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: '#8B451322', color: '#D2691E', border: '1px solid #8B451344' }}>☕ Café</span>}
                  {char.hasActing && <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: '#33333322', color: '#AAA', border: '1px solid #55555544' }}>🎭 Atuação</span>}
                  <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: '#FFD70022', color: '#FFD700', border: '1px solid #FFD70044' }}>🔥 Fogo</span>
                </div>
              </motion.div>
            );
          })}
        </div>

        {shopMsg && <span className="text-xs font-bold" style={{ color: '#FFD700' }}>{shopMsg}</span>}

        {/* Start button */}
        <motion.button
          initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
          onClick={handleStart}
          className="px-8 sm:px-12 py-2 sm:py-3 rounded-lg text-sm sm:text-lg font-bold tracking-wider"
          style={{
            background: 'linear-gradient(180deg, #FFD700, #DAA520)', color: '#1a1a2e',
            border: '2px solid #FFD700',
            boxShadow: '0 0 15px rgba(255, 215, 0, 0.3)',
            fontFamily: '"Public Sans", sans-serif',
          }}
        >
          INICIAR JOGO
        </motion.button>

        {/* Controls hint - hidden on very small screens */}
        <div className="hidden sm:flex gap-4 text-[10px]" style={{ color: '#555' }}>
          <span>← → Mover</span><span>Espaço Pular</span><span>Shift Atirar</span><span>S Habilidade</span>
        </div>
      </div>
    </div>
  );
}
