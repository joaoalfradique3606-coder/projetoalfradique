import { useCallback } from 'react';

interface MobileControlsProps {
  onTouchChange: (key: string, pressed: boolean) => void;
  onCoffeeClick: () => void;
  coffeeReady: boolean;
  coffeeActive: boolean;
}

export default function MobileControls({ onTouchChange, onCoffeeClick, coffeeReady, coffeeActive }: MobileControlsProps) {
  const handleTouch = useCallback((key: string, pressed: boolean) => (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    onTouchChange(key, pressed);
  }, [onTouchChange]);

  const btnBase = "select-none touch-none active:scale-95 transition-transform flex items-center justify-center rounded-xl font-bold text-white border-2 border-white/30";
  const btnBg = "bg-black/50 backdrop-blur-sm";

  return (
    <div className="absolute inset-x-0 bottom-0 pb-4 px-4 pointer-events-auto select-none" style={{ touchAction: 'none' }}>
      <div className="flex items-end justify-between">
        {/* D-Pad Left/Right */}
        <div className="flex gap-2">
          <button
            className={`${btnBase} ${btnBg} w-16 h-16 text-2xl`}
            onTouchStart={handleTouch('left', true)}
            onTouchEnd={handleTouch('left', false)}
            onMouseDown={handleTouch('left', true)}
            onMouseUp={handleTouch('left', false)}
          >
            ◀
          </button>
          <button
            className={`${btnBase} ${btnBg} w-16 h-16 text-2xl`}
            onTouchStart={handleTouch('right', true)}
            onTouchEnd={handleTouch('right', false)}
            onMouseDown={handleTouch('right', true)}
            onMouseUp={handleTouch('right', false)}
          >
            ▶
          </button>
        </div>

        {/* Action buttons */}
        <div className="flex gap-2 items-end">
          {/* Coffee */}
          <button
            className={`${btnBase} w-14 h-14 text-xs ${coffeeActive ? 'bg-orange-600/70 border-yellow-400' : coffeeReady ? 'bg-amber-900/60' : 'bg-gray-800/50 opacity-50'}`}
            onTouchStart={(e) => { e.preventDefault(); onCoffeeClick(); }}
            onMouseDown={(e) => { e.preventDefault(); onCoffeeClick(); }}
            disabled={!coffeeReady}
          >
            ☕
          </button>
          {/* Shoot */}
          <button
            className={`${btnBase} ${btnBg} w-14 h-14 text-xs`}
            onTouchStart={handleTouch('shoot', true)}
            onTouchEnd={handleTouch('shoot', false)}
            onMouseDown={handleTouch('shoot', true)}
            onMouseUp={handleTouch('shoot', false)}
          >
            🔥
          </button>
          {/* Jump */}
          <button
            className={`${btnBase} bg-red-600/60 w-20 h-20 text-lg`}
            onTouchStart={handleTouch('jump', true)}
            onTouchEnd={handleTouch('jump', false)}
            onMouseDown={handleTouch('jump', true)}
            onMouseUp={handleTouch('jump', false)}
          >
            ▲
          </button>
        </div>
      </div>
    </div>
  );
}
