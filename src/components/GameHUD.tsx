import { motion, AnimatePresence } from 'framer-motion';
import { getSpecialBarFill } from '../game/combatRules';

const NEW_LABELS: Record<string, string> = {
  joaomiguel: 'PIJAMA [S]', bernardo: 'TELEFONES [S]', jean: 'ALFABETO [S]',
  joaopaulo: 'TELEPORTE [S]', wallace: 'VELOCIDADE [S]', violonista: 'TOCAR [S]', calendario: 'TROVAO [S]',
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
  const abilityLabel = isHenry ? 'ATUACAO [S]'
    : isAndrey ? 'PAPAGAIO [S]'
    : isLarissa ? 'POTE [S]'
    : isDavi ? 'BOLHAS [S]'
    : isEmily ? 'CANTAR [S]'
    : isIsabella ? 'NINJA [S]'
    : isDaviSantos ? 'TROMBONE [S]'
    : isSther ? 'PANQUECA [S]'
    : isMariane ? 'BUFAO [S]'
    : isPedro ? 'BAZUCA [S]'
    : NEW_LABELS[selectedCharacter] ?? 'CAFE [S]';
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
        <div className="flex gap-2 rounded-lg bg-black/45 px-2 py-1 text-3xl leading-none shadow-[0_2px_0_rgba(0,0,0,0.8),0_0_10px_rgba(239,68,68,0.35)]" aria-label={`${lives} vidas`}>
          {[0, 1, 2].map(i => (
            <span key={i} aria-hidden="true" style={{
              display: 'inline-block', width: 24, height: 21, position: 'relative',
              transform: 'rotate(-45deg) scale(0.86)',
              background: i < lives ? '#ef4444' : '#374151',
              borderRadius: '4px 0 4px 4px',
              boxShadow: i < lives ? '1px 1px 0 #991b1b' : '1px 1px 0 #111827',
            }}>
              <i style={{ position: 'absolute', width: 19, height: 19, top: -9, left: 0, borderRadius: '50%', background: 'inherit' }} />
              <i style={{ position: 'absolute', width: 19, height: 19, top: 0, left: 9, borderRadius: '50%', background: 'inherit' }} />
            </span>
          ))}
        </div>
        <span className="hud-value rounded-md bg-black/55 px-2 py-1 text-yellow-300 shadow-[0_2px_0_rgba(0,0,0,0.8)]" aria-label={`${tempCoins} moedas`}>🪙 x{tempCoins.toString().padStart(2, '0')}</span>
      </div>

      {/* Coffee Button - only for JP */}
      {showCoffee && (
      <div className="flex flex-col gap-1 items-center pointer-events-auto">
        <button
          onClick={onCoffeeClick}
          disabled={!coffeeReady}
          className="relative flex w-56 flex-col items-center gap-1 rounded-xl border-0 bg-transparent p-0 transition-all duration-200"
          style={{
            cursor: coffeeReady ? 'pointer' : 'not-allowed',
            opacity: coffeeReady || coffeeActive ? 1 : 0.6,
          }}
        >
          <span className="hud-label text-center text-lg font-black tracking-wide" style={{ color: coffeeActive ? '#fde047' : '#fff' }}>{abilityLabel}</span>
          <div
            role="progressbar"
            aria-label="Barra do especial"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(specialFill * 100)}
            className="flex items-stretch gap-[3px] p-[4px]"
            style={{
              width: 216,
              height: 24,
              background: '#16121c',
              border: '2px solid #000',
              boxShadow: coffeeReady ? '2px 2px 0 #000, 0 0 8px rgba(250, 204, 21, 0.7)' : '2px 2px 0 #000',
              imageRendering: 'pixelated',
            }}
          >
            {Array.from({ length: barSegments }).map((_, idx) => {
              const lit = idx < filledSegments;
              return <div key={idx} className="flex-1 h-full" style={{ background: lit ? barFillColor : '#272330', boxShadow: lit ? `inset 0 2px 0 ${barHighlightColor}` : 'inset 0 2px 0 #1f1b28' }} />;
            })}
          </div>
        </button>
      </div>
      )}


    </div>
  );
}
