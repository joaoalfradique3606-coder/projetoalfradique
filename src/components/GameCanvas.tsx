import { useRef, useEffect, useCallback, useState } from 'react';
import { createInitialState, buildLevel } from '../game/level';
import { updateGame } from '../game/engine';
import { renderGame } from '../game/renderer';
import { createInputHandler } from '../game/input';
import { CANVAS_WIDTH, CANVAS_HEIGHT, TILE_SIZE } from '../game/constants';
import { GameState, CharacterId } from '../game/types';
import GameHUD from './GameHUD';
import CharacterSelect from './CharacterSelect';
import MobileControls from './MobileControls';
import { useIsMobile } from '../hooks/use-mobile';

export default function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<GameState | null>(null);
  const inputRef = useRef(createInputHandler());
  const rafRef = useRef<number>(0);
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterId | null>(null);
  const [showMobileControls, setShowMobileControls] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const isMobile = useIsMobile();
  const [hudState, setHudState] = useState({
    score: 0, coins: 0, time: 400, lives: 3, attempts: 1,
    levelComplete: false, gameOver: false,
    coffeeActive: false, coffeeTimer: 0, coffeeCooldown: 0, coffeeTransforming: false,
  });

  // Detect touch device
  useEffect(() => {
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    setShowMobileControls(hasTouch || isMobile);
  }, [isMobile]);

  // Handle fullscreen
  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
        // Lock to landscape if possible
        try {
          await (screen.orientation as any)?.lock?.('landscape');
        } catch {}
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {}
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const resetLevel = useCallback(() => {
    const level = buildLevel();
    const s = stateRef.current;
    if (!s) return;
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
    if (!selectedCharacter) return;
    const state = createInitialState();
    state.selectedCharacter = selectedCharacter;
    stateRef.current = state;
  }, [selectedCharacter]);

  const handleCoffeeClick = useCallback(() => {
    inputRef.current.triggerCoffee();
  }, []);

  const handleTouchChange = useCallback((key: string, pressed: boolean) => {
    inputRef.current.setTouchKey(key, pressed);
  }, []);

  const handleCharacterSelect = useCallback((char: CharacterId) => {
    setSelectedCharacter(char);
    const state = createInitialState();
    state.selectedCharacter = char;
    stateRef.current = state;
  }, []);

  useEffect(() => {
    if (!selectedCharacter || !stateRef.current) return;

    const input = inputRef.current;
    input.attach();

    const handleRestart = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && stateRef.current?.gameOver) {
        restartGame();
      }
      if (e.key === 'Enter' && stateRef.current?.levelComplete) {
        restartGame();
      }
    };
    window.addEventListener('keydown', handleRestart);

    const gameLoop = () => {
      const state = stateRef.current;
      if (!state) return;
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
  }, [selectedCharacter, resetLevel, restartGame]);

  // Show character select if not chosen yet
  if (!selectedCharacter) {
    return <CharacterSelect onSelect={handleCharacterSelect} />;
  }

  const coffeeReady = !hudState.coffeeActive && hudState.coffeeCooldown <= 0 && !hudState.coffeeTransforming;
  const isHenry = selectedCharacter === 'henry';

  return (
    <div
      ref={containerRef}
      className="relative flex items-center justify-center bg-black"
      style={{
        minHeight: isFullscreen ? '100%' : '100vh',
        height: isFullscreen ? '100%' : '100vh',
        width: '100%',
        overflow: 'hidden',
      }}
    >
      <div className="relative" style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="block"
          style={{
            imageRendering: 'pixelated',
            maxWidth: '100%',
            maxHeight: '100%',
            width: isFullscreen || isMobile ? '100%' : undefined,
            height: isFullscreen || isMobile ? '100%' : undefined,
            objectFit: 'contain',
          }}
        />

        {/* HUD overlay */}
        <div className="absolute inset-0" style={{ pointerEvents: 'none' }}>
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
            showCoffee={true}
            selectedCharacter={selectedCharacter}
          />
        </div>

        {/* Mobile controls overlay */}
        {showMobileControls && (
          <MobileControls
            onTouchChange={handleTouchChange}
            onCoffeeClick={handleCoffeeClick}
            coffeeReady={coffeeReady}
            coffeeActive={hudState.coffeeActive}
            isHenry={isHenry}
          />
        )}

        {/* Fullscreen toggle button */}
        {showMobileControls && (
          <button
            onClick={toggleFullscreen}
            className="absolute top-2 right-2 w-10 h-10 rounded-lg bg-black/40 backdrop-blur-sm border border-white/20 flex items-center justify-center text-white text-lg z-50 pointer-events-auto"
          >
            {isFullscreen ? '⊠' : '⛶'}
          </button>
        )}

        {/* Game Over / Level Complete restart for mobile */}
        {showMobileControls && (hudState.gameOver || hudState.levelComplete) && (
          <button
            onClick={restartGame}
            className="absolute bottom-32 left-1/2 -translate-x-1/2 px-8 py-3 rounded-xl bg-yellow-500/80 backdrop-blur-sm border-2 border-yellow-400 text-black font-bold text-lg z-50 pointer-events-auto active:scale-95 transition-transform"
          >
            REINICIAR
          </button>
        )}
      </div>
    </div>
  );
}
