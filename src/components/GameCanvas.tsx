import { useRef, useEffect, useCallback, useState } from 'react';
import { createInitialState, buildLevel } from '../game/level';
import { updateGame } from '../game/engine';
import { renderGame } from '../game/renderer';
import { createInputHandler } from '../game/input';
import { CANVAS_WIDTH, CANVAS_HEIGHT, TILE_SIZE } from '../game/constants';
import { GameState } from '../game/types';
import GameHUD from './GameHUD';

export default function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<GameState>(createInitialState());
  const inputRef = useRef(createInputHandler());
  const rafRef = useRef<number>(0);
  const [hudState, setHudState] = useState({
    score: 0, coins: 0, time: 400, lives: 3, attempts: 1,
    levelComplete: false, gameOver: false,
    coffeeActive: false, coffeeTimer: 0, coffeeCooldown: 0, coffeeTransforming: false,
  });

  const resetLevel = useCallback(() => {
    const level = buildLevel();
    const s = stateRef.current;
    s.player = {
      x: level.playerStart.x,
      y: level.playerStart.y,
      vx: 0, vy: 0,
      width: TILE_SIZE - 16,
      height: TILE_SIZE - 4,
      facing: 1,
      isGrounded: false, isJumping: false,
      jumpHoldFrames: 0,
      power: 'small',
      invincibleFrames: 0,
      isDead: false,
      deathAnimFrame: 0,
    };
    s.tiles = level.tiles;
    s.enemies = level.enemies;
    s.coins = level.coins;
    s.fireballs = [];
    s.particles = [];
    s.powerUps = [];
    s.floatingTexts = [];
    s.cameraX = 0;
    s.time = 400;
    s.timeAccumulator = 0;
    s.needsReset = false;
    s.coffeeActive = false;
    s.coffeeTimer = 0;
    s.coffeeCooldown = 0;
    s.coffeeTransforming = false;
    s.coffeeTransformFrame = 0;
    s.coffeeTransformPhase = 0;
    s.attempts++;
  }, []);

  const restartGame = useCallback(() => {
    stateRef.current = createInitialState();
  }, []);

  const handleCoffeeClick = useCallback(() => {
    inputRef.current.triggerCoffee();
  }, []);

  useEffect(() => {
    const input = inputRef.current;
    input.attach();

    const handleRestart = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && stateRef.current.gameOver) {
        restartGame();
      }
      if (e.key === 'Enter' && stateRef.current.levelComplete) {
        restartGame();
      }
    };
    window.addEventListener('keydown', handleRestart);

    const gameLoop = () => {
      const state = stateRef.current;
      const inp = input.getInput();

      if (state.needsReset) {
        resetLevel();
      }

      updateGame(state, inp);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderGame(ctx, state);
        }
      }

      setHudState({
        score: state.score,
        coins: state.coinCount,
        time: state.time,
        lives: state.lives,
        attempts: state.attempts,
        levelComplete: state.levelComplete,
        gameOver: state.gameOver,
        coffeeActive: state.coffeeActive,
        coffeeTimer: state.coffeeTimer,
        coffeeCooldown: state.coffeeCooldown,
        coffeeTransforming: state.coffeeTransforming,
      });

      rafRef.current = requestAnimationFrame(gameLoop);
    };

    rafRef.current = requestAnimationFrame(gameLoop);

    return () => {
      input.detach();
      window.removeEventListener('keydown', handleRestart);
      cancelAnimationFrame(rafRef.current);
    };
  }, [resetLevel, restartGame]);

  return (
    <div className="relative flex items-center justify-center min-h-screen bg-background">
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="block rounded-sm shadow-[0_20px_40px_-10px_rgba(0,0,0,0.5)]"
          style={{ imageRendering: 'pixelated' }}
        />
        <GameHUD
          score={hudState.score}
          coins={hudState.coins}
          time={hudState.time}
          lives={hudState.lives}
          attempts={hudState.attempts}
          coffeeActive={hudState.coffeeActive}
          coffeeTimer={hudState.coffeeTimer}
          coffeeCooldown={hudState.coffeeCooldown}
          coffeeTransforming={hudState.coffeeTransforming}
          onCoffeeClick={handleCoffeeClick}
        />
      </div>
    </div>
  );
}
