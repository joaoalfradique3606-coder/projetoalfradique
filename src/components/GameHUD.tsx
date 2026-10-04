import { motion, AnimatePresence } from 'framer-motion';
import coffeeIconUrl from '../assets/coffee-button-icon.png';

const NEW_ICONS: Record<string, string> = {
  joaomiguel: '😴', bernardo: '📱', jean: '📚', joaopaulo: '🌀', wallace: '💨', violonista: '🎸', calendario: '⚡',
};
const NEW_LABELS: Record<string, string> = {
  joaomiguel: 'PIJAMA 😴 [S]', bernardo: 'TELEFONES 📱 [S]', jean: 'ALFABETO 📚 [S]',
  joaopaulo: 'TELEPORTE 🌀 [S]', wallace: 'VELOCIDADE 💨 [S]', violonista: 'TOCAR 🎸 [S]', calendario: 'TROVÃO ⚡ [S]',
};
import { CharacterId } from '../game/types';

interface GameHUDProps {
  score: number;
  coins: number;
  time: number;
  lives: number;
  attempts: number;
  coffeeActive: boolean;
  coffeeTimer: number;
  coffeeCooldown: number;
  coffeeTransforming: boolean;
  onCoffeeClick: () => void;
  showCoffee?: boolean;
  selectedCharacter?: CharacterId;
  tempCoins?: number;
  phoneCount?: number;
  parcela?: number;
  parcelaFills?: number;
  larissaShards?: number;
  ceramicPetTimer?: number;
  daviBreath?: number;
  stherWaffles?: number;
  pedroAmmo?: number;
}

export default function GameHUD({ score, coins, time, lives, attempts, coffeeActive, coffeeTimer, coffeeCooldown, coffeeTransforming, onCoffeeClick, showCoffee = true, selectedCharacter = 'jp', tempCoins = 0, phoneCount = 0, parcela = 0, parcelaFills = 0, larissaShards = 0, ceramicPetTimer = 0, daviBreath = 0, stherWaffles = 0, pedroAmmo = 0 }: GameHUDProps) {
  const timeWarning = time <= 30;
  const isHenry = selectedCharacter === 'henry';
  const isAndrey = selectedCharacter === 'andrey';
  const isLarissa = selectedCharacter === 'larissa';
  const isDavi = selectedCharacter === 'davi';
  const isEmily = selectedCharacter === 'emily';
  const isIsabella = selectedCharacter === 'isabella';
  const isDaviSantos = selectedCharacter === 'davisantos';
  const isSther = selectedCharacter === 'sther';
  const isMariane = selectedCharacter === 'mariane';
  const isPedro = selectedCharacter === 'pedro';
  const larissaReady = isLarissa && larissaShards >= 3 && !coffeeActive && !coffeeTransforming;
  const daviSantosReady = isDaviSantos && daviBreath > 0;
  const stherReady = isSther && stherWaffles > 0;
  const pedroReady = isPedro && pedroAmmo <= 0 && coffeeCooldown <= 0;
  const coffeeReady = isPedro ? pedroReady
    : isLarissa ? larissaReady
    : isDaviSantos ? daviSantosReady
    : isSther ? stherReady
    : (!coffeeActive && coffeeCooldown <= 0 && !coffeeTransforming);
  const abilityLabel = isHenry ? 'ATUAÇÃO [S]'
    : isAndrey ? 'PAPAGAIO [S]'
    : isLarissa ? 'POTE 🏺 [S]'
    : isDavi ? 'BOLHAS [S]'
    : isEmily ? 'CANTAR [S]'
    : isIsabella ? 'NINJA ❄ [S]'
    : isDaviSantos ? 'TROMBONE 🎺 [S]'
    : isSther ? 'WAFFLE 🧇 [S]'
    : isMariane ? 'BUFÃO 🃏 [S]'
    : isPedro ? 'BAZUCA 🚀 [S]'
    : NEW_LABELS[selectedCharacter] ?? 'CAFÉ [S]';
  const newIcon = NEW_ICONS[selectedCharacter];
  const abilityMaxTimer = isLarissa ? 1800 : 900;
  const coffeeCooldownPercent = coffeeCooldown > 0 ? coffeeCooldown / 1800 : 0;
  const coffeeTimerPercent = coffeeActive ? coffeeTimer / abilityMaxTimer : 0;


  return (
    <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4 pointer-events-none select-none">
      {/* Score */}
      <div className="flex flex-col gap-0.5">
        <span className="hud-label">SCORE</span>
        <span className="hud-value">{score.toLocaleString().padStart(6, '0')}</span>
      </div>

      {/* Coins */}
      <div className="flex flex-col gap-0.5 items-center">
        <span className="hud-label">COINS</span>
        <AnimatePresence mode="popLayout">
          <motion.span
            key={coins}
            className="hud-value"
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 10, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          >
            ×{coins.toString().padStart(2, '0')}
          </motion.span>
        </AnimatePresence>
      </div>

      {/* Coffee Button - only for JP */}
      {showCoffee && (
      <div className="flex flex-col gap-1 items-center pointer-events-auto">
        <span className="hud-label">{abilityLabel}</span>
        <button
          onClick={onCoffeeClick}
          disabled={!coffeeReady}
          className="relative w-14 h-14 rounded-lg border-2 transition-all duration-200 overflow-hidden"
          style={{
            borderColor: coffeeActive
              ? (isHenry ? '#888' : isAndrey ? '#5BA8FF' : isIsabella ? '#5BB4FF' : '#FFD700')
              : coffeeReady
                ? (isHenry ? '#333' : isAndrey ? '#2a4a8a' : isIsabella ? '#2a4a8a' : '#8B4513')
                : '#555',
            background: coffeeActive
              ? (isHenry ? 'linear-gradient(135deg, #222, #444)' : isAndrey ? 'linear-gradient(135deg, #1e3a8a, #3b82f6)' : isIsabella ? 'linear-gradient(135deg, #1e3a8a, #5BB4FF)' : 'linear-gradient(135deg, #8B4513, #D2691E)')
              : coffeeReady
                ? (isHenry ? 'linear-gradient(135deg, #1a1a1a, #333)' : isAndrey ? 'linear-gradient(135deg, #0f1f4a, #1e3a8a)' : isIsabella ? 'linear-gradient(135deg, #0f1f4a, #1e3a8a)' : 'linear-gradient(135deg, #3a2010, #5a3520)')
                : '#2a2a2a',
            boxShadow: coffeeActive
              ? (isHenry ? '0 0 15px rgba(200, 200, 200, 0.4)' : isAndrey ? '0 0 15px rgba(91, 168, 255, 0.6), inset 0 0 10px rgba(91, 168, 255, 0.3)' : isIsabella ? '0 0 15px rgba(91, 180, 255, 0.7), inset 0 0 10px rgba(91, 180, 255, 0.35)' : '0 0 15px rgba(255, 215, 0, 0.6), inset 0 0 10px rgba(255, 215, 0, 0.3)')
              : coffeeReady
                ? (isHenry ? '0 0 8px rgba(100, 100, 100, 0.4)' : isAndrey ? '0 0 8px rgba(91, 168, 255, 0.4)' : isIsabella ? '0 0 8px rgba(91, 180, 255, 0.4)' : '0 0 8px rgba(139, 69, 19, 0.4)')
                : 'none',
            cursor: coffeeReady ? 'pointer' : 'not-allowed',
            opacity: coffeeReady || coffeeActive ? 1 : 0.6,
          }}
        >
          {newIcon ? (
            <span className="text-2xl block text-center mt-1" style={{ filter: coffeeReady || coffeeActive ? 'none' : 'grayscale(100%)' }}>{newIcon}</span>
          ) : isHenry ? (
            <span className="text-2xl block text-center mt-1" style={{ filter: coffeeReady || coffeeActive ? 'none' : 'grayscale(100%)' }}>🎭</span>
          ) : isAndrey ? (
            <span className="text-2xl block text-center mt-1" style={{ filter: coffeeReady || coffeeActive ? 'none' : 'grayscale(100%)' }}>🦜</span>
          ) : isLarissa ? (
            <span className="text-2xl block text-center mt-1" style={{ filter: coffeeReady || coffeeActive ? 'none' : 'grayscale(100%)' }}>🏺</span>
          ) : isDavi ? (
            <span className="text-2xl block text-center mt-1" style={{ filter: coffeeReady || coffeeActive ? 'none' : 'grayscale(100%)' }}>🫧</span>
          ) : isEmily ? (
            <span className="text-2xl block text-center mt-1" style={{ filter: coffeeReady || coffeeActive ? 'none' : 'grayscale(100%)' }}>🎤</span>
          ) : isIsabella ? (
            <span className="text-2xl block text-center mt-1" style={{ filter: coffeeReady || coffeeActive ? 'none' : 'grayscale(100%)' }}>❄️</span>
          ) : isDaviSantos ? (
            <span className="text-2xl block text-center mt-1" style={{ filter: coffeeReady ? 'none' : 'grayscale(100%)' }}>🎺</span>
          ) : isSther ? (
            <span className="text-2xl block text-center mt-1" style={{ filter: coffeeReady ? 'none' : 'grayscale(100%)' }}>🧇</span>
          ) : isMariane ? (
            <span className="text-2xl block text-center mt-1" style={{ filter: coffeeReady || coffeeActive ? 'none' : 'grayscale(100%)' }}>🃏</span>
          ) : (
            <img
              src={coffeeIconUrl}
              alt="Coffee Power"
              className="w-10 h-10 mx-auto mt-0.5"
              style={{
                imageRendering: 'pixelated',
                filter: coffeeReady || coffeeActive ? 'none' : 'grayscale(100%)',
              }}
            />
          )}
          {/* Cooldown overlay */}
          {coffeeCooldown > 0 && (
            <div
              className="absolute bottom-0 left-0 right-0 bg-black/60"
              style={{ height: `${coffeeCooldownPercent * 100}%` }}
            />
          )}
          {/* Active timer ring */}
          {coffeeActive && (
            <div className={`absolute inset-0 rounded-lg border-2 animate-pulse ${isIsabella ? 'border-sky-400' : 'border-yellow-400'}`} />
          )}
        </button>
        {coffeeActive && (
          <span className="text-xs font-bold" style={{ color: isIsabella ? '#5BB4FF' : '#FFD700' }}>
            {Math.ceil(coffeeTimer / 60)}s
          </span>
        )}
        {coffeeCooldown > 0 && (
          <span className="text-xs font-bold" style={{ color: '#888' }}>
            {Math.ceil(coffeeCooldown / 60)}s
          </span>
        )}
        {/* Larissa: Fragmentos counter (always visible) */}
        {isLarissa && (
          <div className="flex flex-col items-center gap-0.5 mt-1" style={{ width: 90 }}>
            <span className="text-[9px] font-bold tracking-wider" style={{ color: '#d4b896' }}>
              CACOS {Math.min(larissaShards, 3)}/3
            </span>
            <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: '#3a2a1a', border: '1px solid #a37b4f' }}>
              <div
                className="h-full transition-all"
                style={{ width: `${Math.min(1, larissaShards / 3) * 100}%`, background: 'linear-gradient(90deg, #a37b4f, #d4b896)' }}
              />
            </div>
            {larissaShards > 3 && (
              <span className="text-[9px] font-bold" style={{ color: '#d4b896' }}>+{larissaShards - 3} extra</span>
            )}
            {coffeeActive && (
              <span className="text-[9px] font-bold" style={{ color: '#f5e6d3' }}>
                🏺 PET {Math.ceil(ceramicPetTimer / 60)}s
              </span>
            )}
          </div>
        )}
        {isDaviSantos && (
          <div className="flex flex-col items-center gap-0.5 mt-1" style={{ width: 90 }}>
            <span className="text-[9px] font-bold tracking-wider" style={{ color: '#c4b5fd' }}>FÔLEGO {daviBreath}/5</span>
            <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: '#1e1b4b', border: '1px solid #7c3aed' }}>
              <div className="h-full transition-all" style={{ width: `${(daviBreath / 5) * 100}%`, background: 'linear-gradient(90deg, #7c3aed, #c4b5fd)' }} />
            </div>
          </div>
        )}
        {isPedro && (
          <div className="flex flex-col items-center gap-0.5 mt-1" style={{ width: 90 }}>
            <span className="text-[9px] font-bold tracking-wider" style={{ color: '#fca5a5' }}>MUNIÇÃO {pedroAmmo}/3</span>
            <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: '#3a1a1a', border: '1px solid #ef4444' }}>
              <div className="h-full transition-all" style={{ width: `${(pedroAmmo / 3) * 100}%`, background: 'linear-gradient(90deg, #dc2626, #fca5a5)' }} />
            </div>
          </div>
        )}
        {isSther && (
          <div className="flex flex-col items-center gap-0.5 mt-1" style={{ width: 90 }}>
            <span className="text-[9px] font-bold tracking-wider" style={{ color: '#fbbf24' }}>WAFFLES {stherWaffles}/3</span>
            <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: '#3a2a1a', border: '1px solid #f59e0b' }}>
              <div className="h-full transition-all" style={{ width: `${(stherWaffles / 3) * 100}%`, background: 'linear-gradient(90deg, #f59e0b, #fbbf24)' }} />
            </div>
          </div>
        )}
      </div>
      )}


      {/* Timer */}
      <div className="flex flex-col gap-0.5 items-center">
        <span className="hud-label">TIME</span>
        <motion.span
          className="hud-value"
          animate={timeWarning ? {
            color: ['hsl(15, 80%, 50%)', 'hsl(15, 80%, 70%)', 'hsl(15, 80%, 50%)'],
          } : {}}
          transition={timeWarning ? { duration: 1, repeat: Infinity } : {}}
        >
          {time}
        </motion.span>
      </div>

      {/* Lives / Attempts */}
      <div className="flex flex-col gap-0.5 items-end">
        <span className="hud-label">ATTEMPTS</span>
        <span className="hud-value">{attempts.toString().padStart(2, '0')}</span>
        <span className="hud-label mt-1">LIVES</span>
        <span className="hud-value">{lives.toString().padStart(2, '0')}</span>
      </div>
    </div>
  );
}
