import { useState } from 'react';
import { motion } from 'framer-motion';
import playerSpriteUrl from '../assets/player-sprite.png';
import henrySpriteUrl from '../assets/henry-sprite.png';
import { CharacterId } from '../game/types';
import { UserProfile, purchaseHennry } from '../game/accounts';
import UserMenu from './UserMenu';

interface CharacterSelectProps {
  onSelect: (character: CharacterId) => void;
  currentProfile: UserProfile | null;
  onProfileChange: (profile: UserProfile | null) => void;
}

const characters = [
  { id: 'jp' as CharacterId, name: 'JP', sprite: playerSpriteUrl, description: 'Poder do Café', color: '#E84030', hasCoffee: true },
  { id: 'henry' as CharacterId, name: 'HENNRY', sprite: henrySpriteUrl, description: 'Mestre da Atuação', color: '#6B8BA4', hasActing: true },
];

export default function CharacterSelect({ onSelect, currentProfile, onProfileChange }: CharacterSelectProps) {
  const [selected, setSelected] = useState<CharacterId>('jp');
  const [shopMsg, setShopMsg] = useState('');

  const hennryLocked = currentProfile ? !currentProfile.hennryUnlocked && currentProfile.id !== 'guest' : false;
  const isGuest = !currentProfile || currentProfile.id === 'guest';

  const handleBuyHennry = () => {
    if (!currentProfile || currentProfile.id === 'guest') return;
    const result = purchaseHennry(currentProfile.id);
    onProfileChange(result.profile);
    if (result.success) {
      setShopMsg('Hennry desbloqueado! 🎉');
      setTimeout(() => setShopMsg(''), 3000);
    } else {
      setShopMsg('Moedas insuficientes!');
      setTimeout(() => setShopMsg(''), 3000);
    }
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
    <div className="flex items-center justify-center min-h-screen" style={{ background: 'linear-gradient(180deg, #0a0e1a 0%, #1a2040 50%, #0a0e1a 100%)' }}>
      <div className="flex flex-col items-center gap-6 p-8" style={{ maxWidth: 700 }}>
        {/* User menu at top */}
        <div className="w-full flex justify-center">
          <UserMenu
            onLogin={(p) => onProfileChange(p)}
            currentProfile={currentProfile}
            onLogout={() => onProfileChange(null)}
          />
        </div>

        {/* Coin bank display */}
        {currentProfile && currentProfile.id !== 'guest' && (
          <div className="flex items-center gap-2 px-4 py-1 rounded-lg" style={{ background: 'rgba(255,215,0,0.1)', border: '1px solid rgba(255,215,0,0.3)' }}>
            <span style={{ color: '#FFD700', fontSize: 18 }}>🪙</span>
            <span className="font-bold" style={{ color: '#FFD700' }}>{currentProfile.coinBank} moedas</span>
          </div>
        )}

        {/* Title */}
        <motion.div
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          className="w-full text-center py-3 px-8 rounded-lg"
          style={{
            background: 'linear-gradient(90deg, #1a3a6a, #2a5aaa, #1a3a6a)',
            border: '3px solid #4a8aee',
            boxShadow: '0 0 20px rgba(74, 138, 238, 0.3)',
          }}
        >
          <h1 className="text-2xl font-bold tracking-widest" style={{ color: '#FFD700', textShadow: '0 0 10px rgba(255, 215, 0, 0.5), 2px 2px 0 #8B6914', fontFamily: '"Public Sans", sans-serif' }}>
            SELEÇÃO DE PERSONAGEM
          </h1>
        </motion.div>

        {/* Character cards */}
        <div className="flex gap-6 justify-center">
          {characters.map((char, i) => {
            const isSelected = selected === char.id;
            const isLocked = char.id === 'henry' && hennryLocked;
            return (
              <motion.div
                key={char.id}
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.15 * i, type: 'spring', stiffness: 200 }}
                onClick={() => handleSelect(char.id)}
                className="cursor-pointer flex flex-col items-center gap-3 p-4 rounded-xl transition-all duration-200 relative"
                style={{
                  width: 200, opacity: isLocked ? 0.5 : 1,
                  background: isSelected ? `linear-gradient(180deg, ${char.color}22, ${char.color}44)` : 'rgba(255,255,255,0.05)',
                  border: isSelected ? `3px solid ${char.color}` : '3px solid rgba(255,255,255,0.1)',
                  boxShadow: isSelected ? `0 0 25px ${char.color}55, inset 0 0 15px ${char.color}22` : 'none',
                  transform: isSelected ? 'scale(1.05)' : 'scale(1)',
                }}
              >
                {isLocked && (
                  <div className="absolute inset-0 rounded-xl flex flex-col items-center justify-center z-10" style={{ background: 'rgba(0,0,0,0.6)' }}>
                    <span className="text-3xl">🔒</span>
                    <span className="text-xs mt-1" style={{ color: '#FFD700' }}>100 🪙</span>
                    {currentProfile && currentProfile.coinBank >= 100 && (
                      <button
                        onClick={(e) => { e.stopPropagation(); handleBuyHennry(); }}
                        className="mt-2 px-3 py-1 rounded text-xs font-bold"
                        style={{ background: '#FFD700', color: '#1a1a2e' }}
                      >
                        COMPRAR
                      </button>
                    )}
                  </div>
                )}
                <div className="flex items-center justify-center" style={{ width: 120, height: 140 }}>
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
                        canvas.width = 120; canvas.height = 140;
                        ctx.clearRect(0, 0, 120, 140);
                        ctx.imageSmoothingEnabled = false;
                        const fixedH = 120;
                        const dw = fixedH * (frameW / frameH);
                        const dx = (120 - dw) / 2;
                        const dy = 140 - fixedH;
                        ctx.drawImage(img, 0, 0, frameW, frameH, dx, dy, dw, fixedH);
                      };
                    }}
                    style={{ imageRendering: 'pixelated' }}
                  />
                </div>
                <span className="text-lg font-bold tracking-wider" style={{ color: isSelected ? char.color : '#888', textShadow: isSelected ? `0 0 8px ${char.color}88` : 'none', fontFamily: '"Public Sans", sans-serif' }}>
                  {char.name}
                </span>
                <span className="text-xs tracking-wide" style={{ color: isSelected ? '#ccc' : '#666' }}>{char.description}</span>
                <div className="flex gap-1">
                  {char.hasCoffee && <span className="text-xs px-2 py-0.5 rounded" style={{ background: '#8B451322', color: '#D2691E', border: '1px solid #8B451344' }}>☕ Café</span>}
                  {char.hasActing && <span className="text-xs px-2 py-0.5 rounded" style={{ background: '#33333322', color: '#AAAAAA', border: '1px solid #55555544' }}>🎭 Atuação</span>}
                  <span className="text-xs px-2 py-0.5 rounded" style={{ background: '#FFD70022', color: '#FFD700', border: '1px solid #FFD70044' }}>🔥 Fogo</span>
                </div>
              </motion.div>
            );
          })}
        </div>

        {shopMsg && <span className="text-sm font-bold" style={{ color: '#FFD700' }}>{shopMsg}</span>}

        <motion.button
          initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
          onClick={handleStart}
          className="px-12 py-3 rounded-lg text-lg font-bold tracking-wider"
          style={{
            background: 'linear-gradient(180deg, #FFD700, #DAA520)', color: '#1a1a2e',
            border: '3px solid #FFD700',
            boxShadow: '0 0 20px rgba(255, 215, 0, 0.3), inset 0 1px 0 rgba(255,255,255,0.3)',
            fontFamily: '"Public Sans", sans-serif', textShadow: '0 1px 0 rgba(255,255,255,0.3)',
          }}
        >
          INICIAR JOGO
        </motion.button>

        <div className="flex gap-6 text-xs" style={{ color: '#555' }}>
          <span>← → Mover</span><span>Espaço Pular</span><span>Shift Atirar</span><span>S Habilidade</span>
        </div>
      </div>
    </div>
  );
}
