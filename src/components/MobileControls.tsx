import { useCallback } from 'react';
import type { CharacterId } from '@/game/types';

interface MobileControlsProps {
  onTouchChange: (key: string, pressed: boolean) => void;
  onCoffeeClick: () => void;
  coffeeReady: boolean;
  coffeeActive: boolean;
  selectedCharacter?: CharacterId;
  showShoot?: boolean;
  hideControls?: boolean;
}

const ABILITY_ICON: Record<string, string> = {
  jp: 'â',
  henry: 'ð­',
  andrey: 'ð¦',
  larissa: 'ðº',
  davi: 'ð«§',
  emily: 'ð¤',
  isabella: 'ð¥·',
  sther: 'ð¥',
  davisantos: 'ðº',
  mariane: 'ð',
  pedro: 'ð',
  joaomiguel: 'ð´',
  bernardo: 'ð±',
  jean: 'ð',
  joaopaulo: 'ð',
  wallace: 'ð¨',
  calendario: 'â¡',
};

export default function MobileControls({ onTouchChange, onCoffeeClick, coffeeReady, coffeeActive, selectedCharacter = 'jp', showShoot = false, hideControls = false }: MobileControlsProps) {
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

  const abilityIcon = ABILITY_ICON[selectedCharacter] ?? 'â¨';

  if (hideControls) return null;

  return (
    <div
      className="absolute inset-0 pointer-events-auto select-none"
      style={{ touchAction: 'none', WebkitTouchCallout: 'none', WebkitUserSelect: 'none', userSelect: 'none' }}
      onContextMenu={noCtx}
    >
      {/* Left side - D-Pad */}
      <div className="absolute left-4 bottom-4 flex gap-3">
        <button
          className="w-[72px] h-[72px] rounded-2xl bg-black/40 backdrop-blur-sm border-2 border-white/20 flex items-center justify-center text-white text-3xl font-bold active:scale-90 active:bg-white/20 transition-transform"
          style={noStyle}
          onContextMenu={noCtx}
          onTouchStart={handleTouch('left', true)}
          onTouchEnd={handleTouch('left', false)}
          onTouchCancel={handleTouch('left', false)}
          onMouseDown={handleTouch('left', true)}
          onMouseUp={handleTouch('left', false)}
        >â</button>
        <button
          className="w-[72px] h-[72px] rounded-2xl bg-black/40 backdrop-blur-sm border-2 border-white/20 flex items-center justify-center text-white text-3xl font-bold active:scale-90 active:bg-white/20 transition-transform"
          style={noStyle}
          onContextMenu={noCtx}
          onTouchStart={handleTouch('right', true)}
          onTouchEnd={handleTouch('right', false)}
          onTouchCancel={handleTouch('right', false)}
          onMouseDown={handleTouch('right', true)}
          onMouseUp={handleTouch('right', false)}
        >â¶</button>
      </div>

      {/* Right side - Action buttons */}
      <div className="absolute right-4 bottom-4 flex gap-3 items-end">
        {/* Character-specific ability */}
        <button
          className={`w-[56px] h-[56px] rounded-2xl border-2 flex items-center justify-center text-2xl active:scale-90 transition-transform ${
            coffeeActive
              ? 'bg-yellow-600/60 border-yellow-400'
              : coffeeReady
                ? 'bg-black/40 border-white/20'
                : 'bg-black/30 border-white/10 opacity-40'
          }`}
          style={{ ...noStyle, backdropFilter: 'blur(8px)' }}
          onContextMenu={noCtx}
          onTouchStart={(e) => { e.preventDefault(); e.stopPropagation(); onCoffeeClick(); }}
          onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); onCoffeeClick(); }}
          disabled={!coffeeReady}
        >
          {abilityIcon}
        </button>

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
          >ð¥</button>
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
        >â²</button>
      </div>
    </div>
  );
}
