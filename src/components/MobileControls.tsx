import { useCallback } from 'react';
import type { CharacterId } from '@/game/types';

interface MobileControlsProps {
  onTouchChange: (key: string, pressed: boolean) => void;
  onCoffeeClick: () => void;
  coffeeReady: boolean;
  coffeeActive: boolean;
  selectedCharacter?: CharacterId;
  bossShieldActive?: boolean;
  bossShieldCharges?: number;
  showShoot?: boolean;
  hideControls?: boolean;
  hideAbility?: boolean;
}

const ABILITY_ICON: Record<string, string> = {
  jp: 'S', henry: 'S', andrey: 'S', larissa: 'S', davi: 'S', emily: 'S',
  isabella: 'S', sther: 'S', davisantos: 'S', mariane: 'S', pedro: 'S',
  joaomiguel: 'S', bernardo: 'S', jean: 'S', joaopaulo: 'S', wallace: 'S', calendario: 'S',
};

export default function MobileControls({ onTouchChange, onCoffeeClick, coffeeReady, coffeeActive, selectedCharacter = 'jp', bossShieldActive = false, bossShieldCharges = 0, showShoot = false, hideControls = false, hideAbility = false }: MobileControlsProps) {
  const handleTouch = useCallback((key: string, pressed: boolean) => (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onTouchChange(key, pressed);
  }, [onTouchChange]);

  const noCtx = (e: React.MouseEvent | React.SyntheticEvent) => { e.preventDefault(); };
  const noStyle: React.CSSProperties = {
    WebkitTouchCallout: 'none',
    WebkitUserSelect: 'none',
    userSelect: 'none',
    touchAction: 'none',
    WebkitTapHighlightColor: 'transparent',
  };

  const abilityIcon = bossShieldActive ? '🛡' : ABILITY_ICON[selectedCharacter] ?? 'S';
  const canUseAbility = bossShieldActive ? bossShieldCharges > 0 : coffeeReady;
  const abilityActive = !bossShieldActive && coffeeActive;

  if (hideControls) return null;

  return (
    <div
      className="absolute inset-0 pointer-events-none select-none"
      style={{ touchAction: 'none', WebkitTouchCallout: 'none', WebkitUserSelect: 'none', userSelect: 'none' }}
      onContextMenu={noCtx}
    >
      {/* Left side - D-Pad */}
      <div className="absolute left-4 bottom-4 flex gap-3 pointer-events-auto">
        <button
          className="w-[72px] h-[72px] rounded-2xl bg-black/40 backdrop-blur-sm border-2 border-white/20 flex items-center justify-center text-white text-3xl font-bold active:scale-90 active:bg-white/20 transition-transform"
          style={noStyle}
          onContextMenu={noCtx}
          onTouchStart={handleTouch('left', true)}
          onTouchEnd={handleTouch('left', false)}
          onTouchCancel={handleTouch('left', false)}
          onMouseDown={handleTouch('left', true)}
          onMouseUp={handleTouch('left', false)}
        >◀</button>
        <button
          className="w-[72px] h-[72px] rounded-2xl bg-black/40 backdrop-blur-sm border-2 border-white/20 flex items-center justify-center text-white text-3xl font-bold active:scale-90 active:bg-white/20 transition-transform"
          style={noStyle}
          onContextMenu={noCtx}
          onTouchStart={handleTouch('right', true)}
          onTouchEnd={handleTouch('right', false)}
          onTouchCancel={handleTouch('right', false)}
          onMouseDown={handleTouch('right', true)}
          onMouseUp={handleTouch('right', false)}
        >▶</button>
      </div>

      {/* Right side - Action buttons */}
      <div className="absolute right-4 bottom-4 flex gap-3 items-end pointer-events-auto">
        {/* Character-specific ability */}
        {!hideAbility && <button
          className={`relative w-[56px] h-[56px] rounded-2xl border-2 flex items-center justify-center text-2xl active:scale-90 transition-transform ${
            abilityActive
              ? 'bg-yellow-600/60 border-yellow-400'
              : canUseAbility
                ? 'bg-black/40 border-white/20'
                : 'bg-black/30 border-white/10 opacity-40'
          }`}
          style={{ ...noStyle, backdropFilter: 'blur(8px)' }}
          onContextMenu={noCtx}
          onTouchStart={(e) => { e.preventDefault(); e.stopPropagation(); onCoffeeClick(); }}
          onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); onCoffeeClick(); }}
          disabled={!canUseAbility}
        >
          {abilityIcon}
          {bossShieldActive && <span className="absolute -right-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full border border-cyan-200 bg-cyan-700 px-1 text-xs font-black text-white">{bossShieldCharges}</span>}
        </button>}

        {/* Shoot - only visible when JP has fire/coffee power */}
        {showShoot && (
          <button
            className="w-[56px] h-[56px] rounded-2xl bg-black/40 backdrop-blur-sm border-2 border-white/20 flex items-center justify-center text-2xl active:scale-90 active:bg-white/20 transition-transform"
            style={noStyle}
            onContextMenu={noCtx}
            onTouchStart={handleTouch('shoot', true)}
            onTouchEnd={handleTouch('shoot', false)}
            onTouchCancel={handleTouch('shoot', false)}
            onMouseDown={handleTouch('shoot', true)}
            onMouseUp={handleTouch('shoot', false)}
          >F</button>
        )}

        {/* Jump - larger */}
        <button
          className="w-[88px] h-[88px] rounded-full bg-red-600/50 backdrop-blur-sm border-2 border-red-400/40 flex items-center justify-center text-white text-3xl font-bold active:scale-90 active:bg-red-500/60 transition-transform"
          style={noStyle}
          onContextMenu={noCtx}
          onTouchStart={handleTouch('jump', true)}
          onTouchEnd={handleTouch('jump', false)}
          onTouchCancel={handleTouch('jump', false)}
          onMouseDown={handleTouch('jump', true)}
          onMouseUp={handleTouch('jump', false)}
        >▲</button>
      </div>
    </div>
  );
}
