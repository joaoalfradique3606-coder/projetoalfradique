import { useRef, useEffect, useCallback, useState } from 'react';
import { createInitialState, buildLevel } from '../game/level';
import { updateGame } from '../game/engine';
import { renderGame } from '../game/renderer';
import { createInputHandler } from '../game/input';
import { CANVAS_WIDTH, CANVAS_HEIGHT, TILE_SIZE } from '../game/constants';
import { GameState, CharacterId } from '../game/types';
import GameHUD from './GameHUD';
import RhythmMinigame from './RhythmMinigame';
import MobileControls from './MobileControls';
import { useIsMobile } from '../hooks/use-mobile';
import { markCompleted } from '../game/levels';
import { playTrack, stop as stopMusic, playVictoryJingle, getBossTrackForKind } from '../game/music';
import { getActiveLevelMap, getActiveLevelTime } from '../game/level';
import { getShadowManEncounterKey, hidePreviouslySeenShadowMan } from '../game/shadowManMemory';
import MusicToggle from './MusicToggle';
import { createAllyBird, updateAllyBird } from '../game/allyBird';
import { readHatchedBirdPreference, writeHatchedBirdPreference } from '../game/allyBirdPrefs';

interface GameCanvasProps {
  selectedCharacter: CharacterId;
  isAdmin?: boolean;
  unlimitedLivesEnabled?: boolean;
  allyBirdEnabled?: boolean;
  onBackToSelect: () => void;
  onGameEnd?: (tempCoins: number, gotStar: boolean, stats: { catKills: number; enemyKills: number; score: number; completedLevel: boolean; bossDefeated: boolean }) => void;
  currentProfileId?: string;
  activeLevelId?: string;
}

export default function GameCanvas({ selectedCharacter, isAdmin = false, unlimitedLivesEnabled = false, allyBirdEnabled = false, onBackToSelect, onGameEnd, currentProfileId, activeLevelId }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<GameState | null>(null);
  const inputRef = useRef(createInputHandler());
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const accumRef = useRef<number>(0);
  const secretRunRef = useRef({ jumps: 0, abilities: 0, airborneSeconds: 0, wasAirborne: false });
  const [showMobileControls, setShowMobileControls] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const isMobile = useIsMobile();
  const [hudState, setHudState] = useState({
    score: 0, coins: 0, time: 400, lives: 3, attempts: 1,
    levelComplete: false, gameOver: false, paused: false,
    coffeeActive: false, coffeeTimer: 0, coffeeCooldown: 900, coffeeTransforming: false,
    tempCoins: 0, playerPower: 'small' as string, damageFlashFrames: 0,
    phoneCount: 0, parcela: 0, parcelaFills: 0,
    larissaShards: 0, ceramicPetTimer: 0, bossActive: false, bossShieldCharges: 0,
    daviBreath: 0, stherWaffles: 0, pedroAmmo: 0, teleportFrozen: false, shadowCutsceneActive: false,
    orangeCutsceneActive: false, orangeCutscenePhase: undefined as string | undefined, grayChaserSpin: false,
    shadowWallSceneActive: false, shadowWallFlashFrames: 0,
  });
  const shadowManEncounterKey = getShadowManEncounterKey(currentProfileId, activeLevelId, getActiveLevelMap());


  // Init game state
  useEffect(() => {
    const state = createInitialState();
    state.selectedCharacter = selectedCharacter;
    state.isAdmin = isAdmin;
    state.shadowManEncounterKey = shadowManEncounterKey;
    hidePreviouslySeenShadowMan(state, shadowManEncounterKey, isAdmin);
    state.unlimitedLives = isAdmin && unlimitedLivesEnabled;
    const hasHatchedBird = readHatchedBirdPreference(currentProfileId);
    state.birdHatched = hasHatchedBird;
    state.allyBird = allyBirdEnabled ? createAllyBird(state.player) : null;
    stateRef.current = state;
    secretRunRef.current = { jumps: 0, abilities: 0, airborneSeconds: 0, wasAirborne: false };
  }, [selectedCharacter, allyBirdEnabled, isAdmin, unlimitedLivesEnabled, currentProfileId, shadowManEncounterKey]);

  // Background music
  useEffect(() => {
    playTrack(getActiveLevelTime());
    return () => { stopMusic(); };
  }, []);

  // Enter fullscreen automatically when the game starts (needs a gesture on mobile)
  useEffect(() => {
    let done = false;
    const enter = async () => {
      if (done) return;
      const el = containerRef.current;
      if (!el || document.fullscreenElement) { done = true; return; }
      try {
        await el.requestFullscreen();
        try { await (screen.orientation as any)?.lock?.('landscape'); } catch {}
        done = true;
        setIsFullscreen(true);
      } catch {}
    };
    enter();
    const onGesture = () => { enter(); };
    document.addEventListener('pointerdown', onGesture);
    document.addEventListener('keydown', onGesture);
    return () => {
      document.removeEventListener('pointerdown', onGesture);
      document.removeEventListener('keydown', onGesture);
    };
  }, []);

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
        try { await (screen.orientation as any)?.lock?.('landscape'); } catch {}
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

  const bossMusicRef = useRef<string | null>(null);
  const resetLevel = useCallback(() => {
    const level = buildLevel();
    hidePreviouslySeenShadowMan(level, shadowManEncounterKey, isAdmin);
    const s = stateRef.current;
    if (!s) return;
    s.player = {
      x: level.playerStart.x, y: level.playerStart.y,
      vx: 0, vy: 0, width: TILE_SIZE - 16, height: TILE_SIZE - 4,
      facing: 1, isGrounded: false, isJumping: false,
      jumpHoldFrames: 0, power: 'small', invincibleFrames: 0,
      isDead: false, deathAnimFrame: 0,
    };
    s.tiles = level.tiles; s.enemies = level.enemies;
    s.coins = level.coins; s.fireballs = []; s.particles = [];
    s.powerUps = []; s.floatingTexts = []; s.lasers = [];
    s.ceramicShards = []; s.ceramicPet = null; s.seeds = []; s.flowers = [];
    s.soapBubbles = []; s.musicDrops = []; s.soundRings = []; s.waffleDrops = [];
    s.waffleShots = []; s.pomPet = null; s.starShots = []; s.theoNotes = 0;
    s.larissaShards = 0; s.stherWaffles = 0; s.daviBreath = 0;
    s.tromboneChargedBreath = 0; s.tromboneAnimFrame = 0; s.pedroAmmo = 0;
    s.cameraX = 0; s.cameraY = 0; s.time = 400; s.timeAccumulator = 0;
    s.cameraShakeFrames = 0;
    s.shadowGlitchActive = false;
    s.shadowObserverFrames = 0;
    s.shadowDialogueActive = false;
    s.shadowDialogueStep = 0;
    s.shadowDialogueChars = 0;
    s.shadowCutsceneActive = false;
    s.shadowCutscenePhase = undefined;
    s.shadowCutsceneFrames = 0;
    s.needsReset = false;
    s.paused = false;
    s.coffeeActive = false; s.coffeeTimer = 0; s.coffeeCooldown = 900;
    s.coffeeTransforming = false; s.coffeeTransformFrame = 0; s.coffeeTransformPhase = 0;
    s.bossShieldFrames = 0;
    s.attempts++;
    // Mid-fight death: the skull stays gone and the boss keeps its damage; respawn inside the arena.
    const b = s.boss;
    if (b && b.active && b.phase !== 'defeated') {
      for (const row of s.tiles) for (let c = 0; c < row.length; c++) if (row[c].type === 'boss_trigger') row[c] = { type: 'empty' } as any;
      b.cats = []; b.orbs = []; b.introTimer = 60;
      const col = Math.floor((b.arenaLeftPx + 80) / TILE_SIZE);
      let r = 0;
      while (r < s.tiles.length && !['ground', 'brick', 'question', 'question_used', 'pipe_tl', 'pipe_tr', 'pipe_bl', 'pipe_br'].includes(s.tiles[r][col]?.type)) r++;
      s.player.x = col * TILE_SIZE + 4;
      s.player.y = (r < s.tiles.length ? r : s.tiles.length - 3) * TILE_SIZE - s.player.height - 2;
      s.cameraX = b.arenaLeftPx;
    }
  }, [shadowManEncounterKey, isAdmin]);

  const restartGame = useCallback(() => {
    const state = createInitialState();
    state.selectedCharacter = selectedCharacter;
    state.isAdmin = isAdmin;
    state.shadowManEncounterKey = shadowManEncounterKey;
    hidePreviouslySeenShadowMan(state, shadowManEncounterKey, isAdmin);
    state.unlimitedLives = isAdmin && unlimitedLivesEnabled;
    const hasHatchedBird = readHatchedBirdPreference(currentProfileId);
    state.birdHatched = hasHatchedBird;
    state.allyBird = allyBirdEnabled ? createAllyBird(state.player) : null;
    stateRef.current = state;
    setHudState(prev => ({ ...prev, paused: false }));
    lastTimeRef.current = 0;
    accumRef.current = 0;
  }, [selectedCharacter, allyBirdEnabled, isAdmin, unlimitedLivesEnabled, currentProfileId, shadowManEncounterKey]);

  const [rhythmOpen, setRhythmOpen] = useState(false);
  const isTheo = selectedCharacter === 'violonista';

  const openRhythm = useCallback(() => {
    const st = stateRef.current;
    if (!st || st.coffeeActive || st.coffeeCooldown > 0 || st.gameOver || st.levelComplete) return;
    st.paused = true;
    inputRef.current.clearTouchKeys?.();
    setRhythmOpen(true);
  }, []);

  const finishRhythm = useCallback((hitCount: number) => {
    setRhythmOpen(false);
    const st = stateRef.current;
    if (!st) return;
    st.paused = false;
    if (hitCount > 0) {
      st.coffeeActive = true;
      // Theo fica com os ataques disponíveis por 20 segundos.
      st.coffeeTimer = 20 * 60;
      st.player.power = 'guitar';
      st.theoNotes = Math.floor(hitCount / 2);
    } else {
      st.coffeeCooldown = 300;
    }
  }, []);

  const handleCoffeeClick = useCallback(() => {
    const st = stateRef.current;
    const bossShieldOn = !!(st?.boss?.active && st.boss.phase !== 'defeated');
    if (bossShieldOn) {
      if ((st?.bossShieldCharges ?? 0) <= 0) return;
      secretRunRef.current.abilities += 1;
      inputRef.current.triggerCoffee();
      return;
    }
    secretRunRef.current.abilities += 1;
    if (isTheo) { openRhythm(); return; }
    inputRef.current.triggerCoffee();
  }, [isTheo, openRhythm]);

  useEffect(() => {
    if (!isTheo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 's' && e.key !== 'S') return;
      const st = stateRef.current;
      if (st?.boss?.active && st.boss.phase !== 'defeated') handleCoffeeClick();
      else openRhythm();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isTheo, openRhythm, handleCoffeeClick]);
  const handleTouchChange = useCallback((key: string, pressed: boolean) => { inputRef.current.setTouchKey(key, pressed); }, []);

  const togglePause = useCallback(() => {
    const st = stateRef.current;
    if (!st || rhythmOpen || st.gameOver || st.levelComplete) return;
    st.paused = !st.paused;
    inputRef.current.clearTouchKeys?.();
    setHudState(prev => ({ ...prev, paused: st.paused }));
  }, [rhythmOpen]);

  // João Paulo: when the world freezes (or unfreezes) the D-pad unmounts, so any
  // held touch key would stay stuck and make him walk by himself. Clear them.
  useEffect(() => {
    inputRef.current.clearTouchKeys?.();
  }, [hudState.teleportFrozen, hudState.shadowCutsceneActive, hudState.shadowWallSceneActive]);


  // Victory fanfare when the level is finished
  const victoryPlayed = useRef(false);
  useEffect(() => {
    if (hudState.levelComplete && !victoryPlayed.current) {
      victoryPlayed.current = true;
      stopMusic();
      playVictoryJingle();
    }
    if (!hudState.levelComplete) victoryPlayed.current = false;
  }, [hudState.levelComplete]);

  const handleBack = useCallback(() => {
    const s = stateRef.current;
    if (s && (s.levelComplete || s.gameOver)) {
      const catKills = s.enemies.filter(enemy => enemy.isDead && enemy.type.includes('cat')).length;
      const enemyKills = s.enemies.filter(enemy => enemy.isDead && !enemy.type.startsWith('shadow_')).length;
      onGameEnd?.(s.tempCoins, !!s.levelComplete, {
        catKills,
        enemyKills,
        score: s.score,
        completedLevel: !!s.levelComplete,
        bossDefeated: !!s.boss && s.boss.phase === 'defeated',
        jumps: secretRunRef.current.jumps,
        abilities: secretRunRef.current.abilities,
        airborneSeconds: Math.floor(secretRunRef.current.airborneSeconds),
      });
    }
    if (s?.levelComplete && currentProfileId && activeLevelId) {
      markCompleted(currentProfileId, activeLevelId).catch(() => {});
    }
    onBackToSelect();
  }, [onBackToSelect, onGameEnd, currentProfileId, activeLevelId]);
  // Fixed timestep game loop (60fps physics)
  const FIXED_DT = 1000 / 60;

  useEffect(() => {
    if (!stateRef.current) return;
    const input = inputRef.current;
    input.attach();

    const handleRestart = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && stateRef.current?.levelComplete) {
        handleBack();
      } else if (e.key === 'Enter' && stateRef.current?.gameOver) {
        restartGame();
      }
      if (e.key === 'Escape') handleBack();
    };
    window.addEventListener('keydown', handleRestart);

    const gameLoop = (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      const elapsed = Math.min(timestamp - lastTimeRef.current, 100); // cap at 100ms
      lastTimeRef.current = timestamp;
      accumRef.current += elapsed;

      const state = stateRef.current;
      if (!state) { rafRef.current = requestAnimationFrame(gameLoop); return; }

      // Step physics at fixed 60fps intervals
      while (accumRef.current >= FIXED_DT) {
        if (state.needsReset) resetLevel();
        const inp = input.getInput();
        const orangeCutsceneWasActive = !!state.orangeCutsceneActive;
        updateGame(state, inp);
        // Discard any held direction/button when the orange boss dialogue ends.
        // Movement stays blocked until the player physically releases the control.
        if (orangeCutsceneWasActive && !state.orangeCutsceneActive) {
          input.suppressMovementUntilRelease();
        }
        if (state.allyBird) state.allyBird = updateAllyBird(state.allyBird, state.player);
        if (state.birdHatched) writeHatchedBirdPreference(currentProfileId, true);
        const airborne = !state.player.isGrounded;
        if (airborne && !secretRunRef.current.wasAirborne && state.player.vy < 0) secretRunRef.current.jumps += 1;
        if (airborne) secretRunRef.current.airborneSeconds += 1 / 60;
        secretRunRef.current.wasAirborne = airborne;
        const orangeIntro = !!(state.orangeCutsceneActive && state.boss?.kind === 'orange_runner');
        const activeBoss = state.boss && state.boss.active && state.boss.phase !== 'defeated' && !orangeIntro ? state.boss : null;
        const bossTrack = activeBoss ? getBossTrackForKind(activeBoss.kind) : null;
        if (bossTrack !== bossMusicRef.current) {
          const wasBossTrackPlaying = bossMusicRef.current !== null;
          bossMusicRef.current = bossTrack;
          if (bossTrack) playTrack(bossTrack);
          else if (wasBossTrackPlaying) playTrack(getActiveLevelTime());
        }
        accumRef.current -= FIXED_DT;
      }

      // Render
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderGame(ctx, state);
        }
      }

      setHudState({
        score: state.score, coins: state.coinCount,
        time: state.time, lives: state.lives, attempts: state.attempts,
        levelComplete: state.levelComplete, gameOver: state.gameOver, paused: state.paused,
        coffeeActive: state.coffeeActive, coffeeTimer: state.coffeeTimer,
        coffeeCooldown: state.coffeeCooldown, coffeeTransforming: state.coffeeTransforming,
        tempCoins: state.tempCoins, playerPower: state.player.power,
        damageFlashFrames: state.damageFlashFrames,
        phoneCount: state.phoneOrbit?.count ?? 0,
        parcela: state.phoneOrbit?.parcela ?? 0,
        parcelaFills: state.phoneOrbit?.parcelaFills ?? 0,
        larissaShards: state.larissaShards,
        ceramicPetTimer: state.ceramicPet?.timer ?? 0,
        daviBreath: state.daviBreath,
        stherWaffles: state.stherWaffles,
        pedroAmmo: state.pedroAmmo,
        teleportFrozen: state.teleportFrozen,
        shadowCutsceneActive: !!state.shadowCutsceneActive,
        orangeCutsceneActive: !!state.orangeCutsceneActive,
        orangeCutscenePhase: state.orangeCutscenePhase,
        grayChaserSpin: state.enemies.some(e => e.type === 'gray_chaser' && !e.isDead && e.grayChaserPhase === 'gray_flip_spin'),
        shadowWallSceneActive: !!state.shadowWallBossScene?.active,
        shadowWallFlashFrames: state.shadowWallBossScene?.flashFrames ?? 0,
        bossActive: !!(state.boss?.active && state.boss.phase !== 'defeated'),
        bossShieldCharges: state.bossShieldCharges ?? 0,

      });


      rafRef.current = requestAnimationFrame(gameLoop);
    };

    const completionWatcher = setInterval(() => {
      const s = stateRef.current;
      if (s?.levelComplete && currentProfileId && activeLevelId) {
        markCompleted(currentProfileId, activeLevelId).catch(() => {});
        clearInterval(completionWatcher);
      }
    }, 500);

    rafRef.current = requestAnimationFrame(gameLoop);
    return () => {
      input.detach();
      window.removeEventListener('keydown', handleRestart);
      cancelAnimationFrame(rafRef.current);
      clearInterval(completionWatcher);
    };
  }, [selectedCharacter, resetLevel, restartGame, handleBack, currentProfileId, activeLevelId]);

  const coffeeReady = !hudState.coffeeActive && hudState.coffeeCooldown <= 0 && !hudState.coffeeTransforming;
  const mobileAbilityReady = hudState.bossActive ? hudState.bossShieldCharges > 0 : coffeeReady;
  const isHenry = selectedCharacter === 'henry';
  const isAndrey = selectedCharacter === 'andrey';
  // Show shoot button only when JP has fire/coffee power active
  const showShootButton = !hudState.bossActive && !isHenry && !isAndrey && (hudState.coffeeActive || hudState.playerPower === 'fire' || hudState.playerPower === 'bazooka');
  const orangeDialogueScene = hudState.orangeCutsceneActive;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 flex items-center justify-center overflow-hidden bg-background"
    >
      <div className="relative" style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onPointerDown={(ev) => {
            const st = stateRef.current;
            if (st?.shadowWallBossScene?.active) return;
            if (st?.shadowCutsceneActive) {
              inputRef.current.triggerJump();
              return;
            }
            if (st?.orangeCutsceneActive && st.orangeCutscenePhase === 'dialogue') {
              inputRef.current.triggerJump();
              return;
            }
            if (st?.orangeCutsceneActive) return;
            if (!st || !st.coffeeActive || st.player.power !== 'teleport' || st.teleportsLeft <= 0) return;
            const rect = (ev.target as HTMLCanvasElement).getBoundingClientRect();
            const sx = (ev.clientX - rect.left) / rect.width * CANVAS_WIDTH;
            const sy = (ev.clientY - rect.top) / rect.height * CANVAS_HEIGHT;
            st.pendingTeleport = { x: st.cameraX + sx, y: st.cameraY + sy };
            inputRef.current.clearTouchKeys?.();

          }}
          className="block"
          style={{
            imageRendering: 'pixelated',
            maxWidth: '100%', maxHeight: '100%',
            width: '100%',
            height: '100%',
            objectFit: showMobileControls ? 'contain' : 'fill',
          }}
        />

        {hudState.damageFlashFrames > 0 && (
          <div
            className="absolute inset-0 z-30"
            style={{
              pointerEvents: 'none',
              backgroundColor: `rgba(239, 68, 68, ${Math.min(0.42, hudState.damageFlashFrames / 60 * 0.42)})`,
            }}
            aria-hidden="true"
          />
        )}

        {/* HUD overlay */}
        <div className="absolute inset-0" style={{ pointerEvents: 'none' }}>
          {!hudState.shadowCutsceneActive && !orangeDialogueScene && !hudState.grayChaserSpin && !hudState.shadowWallSceneActive && <GameHUD
            score={hudState.score} coins={hudState.coins} time={hudState.time}
            lives={hudState.lives} attempts={hudState.attempts}
            coffeeActive={hudState.coffeeActive} coffeeTimer={hudState.coffeeTimer}
            coffeeCooldown={hudState.coffeeCooldown} coffeeTransforming={hudState.coffeeTransforming}
            onCoffeeClick={handleCoffeeClick} showCoffee={!hudState.bossActive}
            selectedCharacter={selectedCharacter} tempCoins={hudState.tempCoins}
            phoneCount={hudState.phoneCount} parcela={hudState.parcela} parcelaFills={hudState.parcelaFills}
            larissaShards={hudState.larissaShards} ceramicPetTimer={hudState.ceramicPetTimer}
            daviBreath={hudState.daviBreath} stherWaffles={hudState.stherWaffles} pedroAmmo={hudState.pedroAmmo}
            paused={hudState.paused} onPause={hudState.gameOver || hudState.levelComplete || rhythmOpen ? undefined : togglePause}
          />}

        </div>

        {rhythmOpen && <RhythmMinigame onFinish={finishRhythm} />}

        {/* Mobile controls overlay */}
        {showMobileControls && !rhythmOpen && !hudState.shadowCutsceneActive && !orangeDialogueScene && !hudState.grayChaserSpin && !hudState.shadowWallSceneActive && (
          <MobileControls
            onTouchChange={handleTouchChange}
            onCoffeeClick={handleCoffeeClick}
            coffeeReady={mobileAbilityReady}
            coffeeActive={hudState.coffeeActive}
            selectedCharacter={selectedCharacter}
            bossShieldActive={hudState.bossActive}
            bossShieldCharges={hudState.bossShieldCharges}
            showShoot={showShootButton}
            hideControls={hudState.teleportFrozen || hudState.shadowCutsceneActive || orangeDialogueScene || hudState.grayChaserSpin || hudState.shadowWallSceneActive}

          />
        )}


        {hudState.paused && !rhythmOpen && !hudState.gameOver && !hudState.levelComplete && (
          <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-auto">
            <div className="rounded-2xl px-8 py-5 text-center" style={{ background: 'rgba(0,0,0,0.72)', color: '#fff', border: '2px solid rgba(255,255,255,0.35)', boxShadow: '0 8px 30px rgba(0,0,0,0.35)' }}>
              <div className="text-2xl font-black tracking-widest">PAUSADO</div>
              <div className="mt-1 text-xs opacity-80">Toque em CONTINUAR para retomar</div>
              <button onClick={togglePause} className="mt-4 rounded-xl border-2 border-green-300 bg-green-600/80 px-6 py-2 text-sm font-bold text-white hover:brightness-125">
                ▶ CONTINUAR
              </button>
              <button onClick={handleBack} className="mt-4 rounded-xl border-2 border-sky-300 bg-sky-600/80 px-6 py-2 text-sm font-bold text-white hover:brightness-125">
                ← VOLTAR
              </button>
            </div>
          </div>
        )}

        {/* Final da fase: disponível em PC e mobile, sem retorno automático. */}
        {(hudState.gameOver || hudState.levelComplete) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 z-40 pointer-events-auto">
            <div className="rounded-xl bg-black/70 px-6 py-3 text-center text-xl font-black text-white">
              {hudState.levelComplete ? 'FASE CONCLUÍDA!' : 'FIM DE JOGO'}
            </div>
            {hudState.gameOver && <button
              onClick={restartGame}
              className="px-8 py-3 rounded-xl bg-yellow-500/80 backdrop-blur-sm border-2 border-yellow-400 text-black font-bold text-lg active:scale-95 transition-transform"
            >REINICIAR</button>}
            <button
              onClick={handleBack}
              className="px-6 py-2 rounded-xl backdrop-blur-sm border-2 font-bold text-sm active:scale-95 transition-transform"
              style={{ background: 'rgba(74,138,238,0.6)', borderColor: 'rgba(74,138,238,0.8)', color: '#fff' }}
            >
              ← VOLTAR
            </button>
          </div>
        )}

        {hudState.shadowWallFlashFrames > 0 && (
          <div
            className="absolute inset-0"
            style={{ zIndex: 10000, pointerEvents: 'auto', backgroundColor: 'rgba(255,255,255,0.98)' }}
            aria-hidden="true"
          />
        )}
      </div>
    </div>
  );
}
