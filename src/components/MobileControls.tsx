import { useCallback } from 'react';

interface MobileControlsProps {
  onTouchChange: (key: string, pressed: boolean) => void;
  onCoffeeClick: () => void;
  coffeeReady: boolean;
  coffeeActive: boolean;
  isHenry?: boolean;
  isAndrey?: boolean;
  showShoot?: boolean;
}

export default function MobileControls({ onTouchChange, onCoffeeClick, coffeeReady, coffeeActive, isHenry, isAndrey, showShoot = false }: MobileControlsProps) {
  const handleTouch = useCallback((key: string, pressed: boolean) => (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onTouchChange(key, pressed);
  }, [onTouchChange]);

  return (
    <div className="absolute inset-0 pointer-events-auto select-none" style={{ touchAction: 'none' }}>
      {/* Left side - D-Pad */}
      <div className="absolute left-4 bottom-4 flex gap-3">
        <button
          className="w-[72px] h-[72px] rounded-2xl bg-black/40 backdrop-blur-sm border-2 border-white/20 flex items-center justify-center text-white text-3xl font-bold active:scale-90 active:bg-white/20 transition-transform"
          onTouchStart={handleTouch('left', true)}
          onTouchEnd={handleTouch('left', false)}
          onTouchCancel={handleTouch('left', false)}
          onMouseDown={handleTouch('left', true)}
          onMouseUp={handleTouch('left', false)}
        >◀</button>
        <button
          className="w-[72px] h-[72px] rounded-2xl bg-black/40 backdrop-blur-sm border-2 border-white/20 flex items-center justify-center text-white text-3xl font-bold active:scale-90 active:bg-white/20 transition-transform"
          onTouchStart={handleTouch('right', true)}
          onTouchEnd={handleTouch('right', false)}
          onTouchCancel={handleTouch('right', false)}
          onMouseDown={handleTouch('right', true)}
          onMouseUp={handleTouch('right', false)}
        >▶</button>
      </div>

      {/* Right side - Action buttons */}
      <div className="absolute right-4 bottom-4 flex gap-3 items-end">
        {/* Ability (Coffee/Acting) */}
        <button
          className={`w-[56px] h-[56px] rounded-2xl border-2 flex items-center justify-center text-2xl active:scale-90 transition-transform ${
            coffeeActive
              ? 'bg-yellow-600/60 border-yellow-400'
              : coffeeReady
                ? 'bg-black/40 border-white/20'
                : 'bg-black/30 border-white/10 opacity-40'
          }`}
          onTouchStart={(e) => { e.preventDefault(); e.stopPropagation(); onCoffeeClick(); }}
          onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); onCoffeeClick(); }}
          disabled={!coffeeReady}
          style={{ backdropFilter: 'blur(8px)' }}
        >
          {isHenry ? '🎭' : isAndrey ? '🦜' : '☕'}
        </button>

        {/* Shoot - only visible when JP has fire/coffee power */}
        {showShoot && (
          <button
            className="w-[56px] h-[56px] rounded-2xl bg-black/40 backdrop-blur-sm border-2 border-white/20 flex items-center justify-center text-2xl active:scale-90 active:bg-white/20 transition-transform"
            onTouchStart={handleTouch('shoot', true)}
            onTouchEnd={handleTouch('shoot', false)}
            onTouchCancel={handleTouch('shoot', false)}
            onMouseDown={handleTouch('shoot', true)}
            onMouseUp={handleTouch('shoot', false)}
          >🔥</button>
        )}

        {/* Jump - larger */}
        <button
          className="w-[88px] h-[88px] rounded-full bg-red-600/50 backdrop-blur-sm border-2 border-red-400/40 flex items-center justify-center text-white text-3xl font-bold active:scale-90 active:bg-red-500/60 transition-transform"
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
