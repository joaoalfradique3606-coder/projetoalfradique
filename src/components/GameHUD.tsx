import { motion, AnimatePresence } from 'framer-motion';
import coffeeIconUrl from '../assets/coffee-button-icon.png';
import { getSpecialBarFill } from '../game/combatRules';

const NEW_ICONS: Record<string, string> = {
  joaomiguel: 'ð´', bernardo: 'ð±', jean: 'ð', joaopaulo: 'ð', wallace: 'ð¨', violonista: 'ð¸', calendario: 'â¡',
};
const NEW_LABELS: Record<string, string> = {
  joaomiguel: 'PIJAMA ð´ [S]', bernardo: 'TELEFONES ð± [S]', jean: 'ALFABETO ð [S]',
  joaopaulo: 'TELEPORTE ð [S]', wallace: 'VELOCIDADE ð¨ [S]', violonista: 'TOCAR ð¸ [S]', calendario: 'TROVÃO â¡ [S]',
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
  const abilityLabel = isHenry ? 'ATUAÃÃO [S]'
    : isAndrey ? 'PAPAGAIO [S]'
    : isLarissa ? 'POTE ðº [S]'
    : isDavi ? 'BOLHAS [S]'
    : isEmily ? 'CANTAR [S]'
    : isIsabella ? 'NINJA â [S]'
    : isDaviSantos ? 'TROMBONE ðº [S]'
    : isSther ? 'PANQUECA ð¥ [S]'
    : isMariane ? 'BUFÃO ð [S]'
    : isPedro ? 'BAZUCA ð [S]'
    : NEW_LABELS[selectedCharacter] ?? 'CAFÃ [S]';
  const newIcon = NEW_ICONS[selectedCharacter];
  const abilityMaxTimer = ({ henry: 600, andrey: 1200, larissa: 1200, isabella: 900, emily: 900, jean: 600, davi: 900, calendario: 1080, joaomiguel: 900, mariane: 900, wallace: 600, davisantos: 420 } as Record<string, number>)[selectedCharacter] ?? 900;
  const cooldownMaxTimer = ({ emily: 1200, bernardo: 900, wallace: 900, joaopaulo: 1200, pedro: 1500, calendario: 1500 } as Record<string, number>)[selectedCharacter] ?? 1800;
  const specialFill = isLarissa
    ? (coffeeActive ? Math.max(0, Math.min(1, ceramicPetTimer / abilityMaxTimer)) : Math.min(1, larissaShards / 3))
    : isDaviSantos
      ? Math.max(0, Math.min(1, daviBreath / 5))
      : isSther
        ? Math.max(0, Math.min(1, stherWaffles / 3))
        : isPedro
          ? (pedroAmmo > 0 ? Math.max(0, Math.min(1, pedroAmmo / 3)) : getSpecialBarFill(false, 0, coffeeCooldown, abilityMaxTimer, cooldownMaxTimer))
          : getSpecialBarFill(coffeeActive, coffeeTimer, coffeeCooldown, abilityMaxTimer, cooldownMaxTimer);
  const barSegments = 10;
  const filledSegments = Math.round(specialFill * barSegments);
  const barFillColor = coffeeActive
    ? (isIsabella ? '#38bdf8' : '#f97316')
    : coffeeReady
      ? '#facc15'
      : '#22d3ee';
  const barHighlightColor = coffeeActive
    ? (isIsabella ? '#bae6fd' : '#fed7aa')
    : coffeeReady
      ? '#fef08a'
      : '#a5f3fc';


  return (
    <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4 pointer-events-none select-none">
      {/* Hearts + coins */}
      <div className="flex flex-col gap-1">
        <div className="flex gap-1 text-3xl leading-none" aria-label={`${lives} vidas`}>
          {[0, 1, 2].map(i => (
            <span key={i} style={{ filter: i < lives ? 'none' : 'grayscale(100%) brightness(0.5)' }}>â¤ï¸</span>
          ))}
        </div>
        <span className="hud-value">ðª Ã{tempCoins.toString().padStart(2, '0')}</span>
      </div>

      {/* Coffee Button - only for JP */}
      {showCoffee && (
      <div className="flex flex-col gap-1 items-center pointer-events-auto">
        <span className="hud-label">{abilityLabel}</span>
        <button
          onClick={onCoffeeClick}
          disabled={!coffeeReady}
          className="relative w-20 h-20 rounded-xl border-2 transition-all duration-200 overflow-hidden"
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
            <span className="text-4xl block text-center mt-2" style={{ filter: coffeeReady || coffeeActive ? 'none' : 'grayscale(100%)' }}>{newIcon}</span>
          ) : isHenry ? (
            <span className="text-4xl block text-center mt-2" style={{ filter: coffeeReady || coffeeActive ? 'none' : 'grayscale(100%)' }}>ð­</span>
          ) : isAndrey ? (
            <span className="text-4xl block text-center mt-2" style={{ filter: coffeeReady || coffeeActive ? 'none' : 'grayscale(100%)' }}>ð¦</span>
          ) : isLarissa ? (
            <span className="text-4xl block text-center mt-2" style={{ filter: coffeeReady || coffeeActive ? 'none' : 'grayscale(100%)' }}>ðº</span>
          ) : isDavi ? (
            <span className="text-4xl block text-center mt-2" style={{ filter: coffeeReady || coffeeActive ? 'none' : 'grayscale(100%)' }}>ð«§</span>
          ) : isEmily ? (
            <span className="text-4xl block text-center mt-2" style={{ filter: coffeeReady || coffeeActive ? 'none' : 'grayscale(100%)' }}>ð¤</span>
          ) : isIsabella ? (
            <span className="text-4xl block text-center mt-2" style={{ filter: coffeeReady || coffeeActive ? 'none' : 'grayscale(100%)' }}>âï¸</span>
          ) : isDaviSantos ? (
            <span className="text-4xl block text-center mt-2" style={{ filter: coffeeReady ? 'none' : 'grayscale(100%)' }}>ðº</span>
          ) : isSther ? (
            <span className="text-4xl block text-center mt-2" style={{ filter: coffeeReady ? 'none' : 'grayscale(100%)' }}>ð¥</span>
          ) : isMariane ? (
            <span className="text-4xl block text-center mt-2" style={{ filter: coffeeReady || coffeeActive ? 'none' : 'grayscale(100%)' }}>ð</span>
          ) : (
            <img
              src={coffeeIconUrl}
              alt="Coffee Power"
              className="w-14 h-14 mx-auto mt-1"
              style={{
                imageRendering: 'pixelated',
                filter: coffeeReady || coffeeActive ? 'none' : 'grayscale(100%)',
              }}
            />
          )}
          {/* Active timer ring */}
          {coffeeActive && (
            <div className={`absolute inset-0 rounded-lg border-2 animate-pulse ${isIsabella ? 'border-sky-400' : 'border-yellow-400'}`} />
          )}
        </button>
        {/* Pixel-art special charge / drain bar */}
        <div
          role="progressbar"
          aria-label="Barra do especial"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(specialFill * 100)}
          className="flex items-stretch gap-[2px] p-[3px] mt-1"
          style={{
            width: 96,
            height: 16,
            background: '#16121c',
            border: '2px solid #000',
            boxShadow: coffeeReady
              ? '2px 2px 0 #000, 0 0 8px rgba(250, 204, 21, 0.7), inset 0 0 0 1px #4b5563'
              : '2px 2px 0 #000, inset 0 0 0 1px #374151',
            imageRendering: 'pixelated',
          }}
        >
          {Array.from({ length: barSegments }).map((_, idx) => {
            const lit = idx < filledSegments;
            return (
              <div
                key={idx}
                className="flex-1 h-full"
                style={{
                  background: lit ? barFillColor : '#272330',
                  boxShadow: lit ? `inset 0 2px 0 ${barHighlightColor}` : 'inset 0 2px 0 #1f1b28',
                }}
              />
            );
          })}
        </div>
      </div>
      )}


    </div>
  );
}
