import { motion, AnimatePresence } from 'framer-motion';

interface GameHUDProps {
  score: number;
  coins: number;
  time: number;
  lives: number;
  attempts: number;
}

export default function GameHUD({ score, coins, time, lives, attempts }: GameHUDProps) {
  const timeWarning = time <= 30;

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
