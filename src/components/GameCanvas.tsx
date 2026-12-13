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
import { supabase } from '@/integrations/supabase/client';
import { PlayerSyncData, RoomData, updateGameState } from '../game/multiplayer';
import { applyCoopWorldAction, type CoopGameContext } from '../game/cooperative';
import { markCompleted } from '../game/levels';
import { playTrack, stop as stopMusic, playVictoryJingle } from '../game/music';
import { getActiveLevelTime } from '../game/level';
import MusicToggle from './MusicToggle';

interface GameCanvasProps {
  selectedCharacter: CharacterId;
  onBackToSelect: () => void;
  onGameEnd?: (tempCoins: number, gotStar: boolean) => void;
  multiplayerRoom?: any;
  isPlayer1?: boolean;
  currentProfileId?: string;
  activeLevelId?: string;
  coop?: CoopGameContext;
}

function assignCoopEnemyIds(state: GameState) {
  state.enemies.forEach((enemy, index) => { enemy.coopId ??= `enemy-${index}`; });
}

export default function GameCanvas({ selectedCharacter, onBackToSelect, onGameEnd, multiplayerRoom, isPlayer1, currentProfileId, activeLevelId, coop }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<GameState | null>(null);
  const inputRef = useRef(createInputHandler());
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const accumRef = useRef<number>(0);
  const [showMobileControls, setShowMobileControls] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const isMobile = useIsMobile();
  const remotePlayerRef = useRef<PlayerSyncData | null>(null);
  const coopRef = useRef(coop); coopRef.current = coop;
  const coopPlayerId = coop?.playerId;
  const coopWorldCommits = coop?.worldCommits;
  const coopLivesRef = useRef(coop?.sharedLives ?? 3); coopLivesRef.current = coop?.sharedLives ?? 3;
  const worldCommitsRef = useRef(coop?.worldCommits ?? []); worldCommitsRef.current = coop?.worldCommits ?? [];
  const appliedWorldCommitIdsRef = useRef(new Set<string>());
  const syncIntervalRef = useRef<number>(0);
  const [hudState, setHudState] = useState({
    score: 0, coins: 0, time: 400, lives: 3, attempts: 1,
    levelComplete: false, gameOver: false, paused: false,
    coffeeActive: false, coffeeTimer: 0, coffeeCooldown: 900, coffeeTransforming: false,
    tempCoins: 0, playerPower: 'small' as string, damageFlashFrames: 0,
    phoneCount: 0, parcela: 0, parcelaFills: 0,
    larissaShards: 0, ceramicPetTimer: 0,
    daviBreath: 0, stherWaffles: 0, pedroAmmo: 0, teleportFrozen: false,
  });


  // Init game state
  useEffect(() => {
    const state = createInitialState();
    state.selectedCharacter = selectedCharacter;
    if (coopRef.current) {
      assignCoopEnemyIds(state);
      state.coopBlockChanges = [];
    }
    stateRef.current = state;
  }, [selectedCharacter]);

  useEffect(() => {
    const state = stateRef.current;
    if (!state || !coopPlayerId || !coopWorldCommits) return;
    assignCoopEnemyIds(state);
    state.coopBlockChanges ??= [];
    for (const commit of coopWorldCommits) {
      if (commit.levelId !== activeLevelId || commit.runId !== coopRef.current?.runId || appliedWorldCommitIdsRef.current.has(commit.id)) continue;
      applyCoopWorldAction(state, commit.action);
      appliedWorldCommitIdsRef.current.add(commit.id);
    }
  }, [activeLevelId, coop?.runId, coopPlayerId, coopWorldCommits]);

  useEffect(() => {
    const state = stateRef.current;
    const currentCoop = coopRef.current;
    if (!state || !currentCoop) return;
    state.lives = currentCoop.sharedLives;
    if (currentCoop.sharedLives <= 0 && !state.player.isDead && !state.levelComplete) {
      state.player.isDead = true;
      state.player.deathAnimFrame = 0;
      state.player.invincibleFrames = 0;
      state.player.vy = -10;
    }
  }, [coop?.playerId, coop?.sharedLives]);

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

  const bossMusicRef = useRef(false);
  const resetLevel = useCallback(() => {
    const level = buildLevel();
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
    const currentCoop = coopRef.current;
    if (currentCoop) {
      assignCoopEnemyIds(s);
      s.coopBlockChanges = [];
      appliedWorldCommitIdsRef.current.clear();
      for (const commit of worldCommitsRef.current) {
        if (commit.levelId === activeLevelId && commit.runId === currentCoop.runId) applyCoopWorldAction(s, commit.action);
      }
    }
    s.coins = level.coins; s.fireballs = []; s.particles = [];
    s.powerUps = []; s.floatingTexts = []; s.lasers = [];
    s.ceramicShards = []; s.ceramicPet = null; s.seeds = []; s.flowers = [];
    s.soapBubbles = []; s.musicDrops = []; s.soundRings = []; s.waffleDrops = [];
    s.waffleShots = []; s.pomPet = null; s.starShots = []; s.theoNotes = 0;
    s.larissaShards = 0; s.stherWaffles = 0; s.daviBreath = 0;
    s.tromboneChargedBreath = 0; s.tromboneAnimFrame = 0; s.pedroAmmo = 0;
    s.cameraX = 0; s.cameraY = 0; s.time = 400; s.timeAccumulator = 0;
    s.cameraShakeFrames = 0;
    s.needsReset = false;
    s.paused = false;
    s.coffeeActive = false; s.coffeeTimer = 0; s.coffeeCooldown = 900;
    s.coffeeTransforming = false; s.coffeeTransformFrame = 0; s.coffeeTransformPhase = 0;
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
  }, [activeLevelId]);

  const restartGame = useCallback(() => {
    const state = createInitialState();
    state.selectedCharacter = selectedCharacter;
    if (coopRef.current) {
      assignCoopEnemyIds(state);
      state.coopBlockChanges = [];
      appliedWorldCommitIdsRef.current.clear();
      for (const commit of worldCommitsRef.current) {
        if (commit.levelId === activeLevelId && commit.runId === coopRef.current?.runId) applyCoopWorldAction(state, commit.action);
      }
    }
    stateRef.current = state;
    setHudState(prev => ({ ...prev, paused: false }));
    lastTimeRef.current = 0;
    accumRef.current = 0;
  }, [activeLevelId, selectedCharacter]);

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
    if (isTheo) { openRhythm(); return; }
    inputRef.current.triggerCoffee();
  }, [isTheo, openRhythm]);

  useEffect(() => {
    if (!isTheo) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 's' || e.key === 'S') openRhythm(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isTheo, openRhythm]);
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
  }, [hudState.teleportFrozen]);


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
      onGameEnd?.(s.tempCoins, !!s.levelComplete);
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
      } else if (e.key === 'Enter' && stateRef.current?.gameOver && !coopRef.current) {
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
        const currentCoop = coopRef.current;
        const livingEnemyIdsBefore = currentCoop
          ? new Set(state.enemies.filter(enemy => !enemy.isDead && enemy.coopId).map(enemy => enemy.coopId!))
          : null;
        if (currentCoop) {
          state.lives = coopLivesRef.current;
          state.coopBlockChanges = [];
        }
        const livesBeforeStep = state.lives;
        updateGame(state, inp);
        if (currentCoop && livingEnemyIdsBefore) {
          const livingEnemyIdsAfter = new Set(state.enemies.filter(enemy => !enemy.isDead && enemy.coopId).map(enemy => enemy.coopId!));
          for (const enemyId of livingEnemyIdsBefore) {
            if (!livingEnemyIdsAfter.has(enemyId)) currentCoop.onWorldAction(activeLevelId ?? '', { type: 'enemy-defeated', enemyId });
          }
          for (const change of state.coopBlockChanges ?? []) {
            currentCoop.onWorldAction(activeLevelId ?? '', { type: 'block-updated', ...change });
          }
          state.coopBlockChanges = [];
        }
        if (currentCoop && state.lives !== livesBeforeStep) {
          const delta = Math.max(-3, Math.min(3, state.lives - livesBeforeStep));
          if (delta !== 0) currentCoop.onLifeLoss(delta, `${currentCoop.playerId}:${state.attempts}:${Math.random().toString(36).slice(2)}`);
          state.lives = coopLivesRef.current;
          if (state.lives > 0) state.gameOver = false;
        }
        if (currentCoop && state.lives !== coopLivesRef.current) state.lives = coopLivesRef.current;
        const bossOn = !!(state.boss && state.boss.active && state.boss.phase !== 'defeated');
        if (bossOn !== bossMusicRef.current) { bossMusicRef.current = bossOn; playTrack(bossOn ? 'boss' : getActiveLevelTime()); }
        accumRef.current -= FIXED_DT;
      }

      // Render
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const remoteChar = multiplayerRoom
            ? (isPlayer1 ? multiplayerRoom.player2_character : multiplayerRoom.player1_character)
            : undefined;
          const coopAvatars = coopRef.current?.participants
            .filter(player => player.playerId !== coopRef.current?.playerId && player.gameState)
            .map(player => ({ state: player.gameState!, character: player.character ?? 'jp', name: player.name })) ?? [];
          renderGame(ctx, state, remotePlayerRef.current, remoteChar || undefined, coopAvatars);
        }
      }

      setHudState({
        score: state.score, coins: state.coinCount,
        time: state.time, lives: coopRef.current?.sharedLives ?? state.lives, attempts: state.attempts,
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

  // Multiplayer sync: broadcast position & subscribe to remote player
  useEffect(() => {
    if (!multiplayerRoom) return;
    const roomId = multiplayerRoom.id;
    const playerKey = isPlayer1 ? 'p1' : 'p2';
    const remoteKey = isPlayer1 ? 'p2' : 'p1';

    // Broadcast local player state every 100ms
    syncIntervalRef.current = window.setInterval(() => {
      const s = stateRef.current;
      if (!s) return;
      const syncData: PlayerSyncData = {
        x: s.player.x, y: s.player.y,
        vx: s.player.vx, vy: s.player.vy,
        facing: s.player.facing, isGrounded: s.player.isGrounded,
        frameIdx: !s.player.isGrounded ? 2 : Math.abs(s.player.vx) > 0.5 ? 1 : 0,
        isDead: s.player.isDead, power: s.player.power,
        coffeeActive: s.coffeeActive,
      };
      updateGameState(roomId, { [playerKey]: syncData });
    }, 100);

    // Subscribe to room updates for remote player
    const channel = supabase
      .channel(`game-sync-${roomId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'game_rooms', filter: `id=eq.${roomId}` },
        (payload) => {
          const gs = (payload.new as any).game_state;
          if (gs && gs[remoteKey]) {
            remotePlayerRef.current = gs[remoteKey];
          }
        }
      )
      .subscribe();

    return () => {
      clearInterval(syncIntervalRef.current);
      supabase.removeChannel(channel);
    };
  }, [multiplayerRoom, isPlayer1]);

  useEffect(() => {
    if (!coopRef.current) return;
    const interval = window.setInterval(() => {
      const state = stateRef.current;
      const current = coopRef.current;
      if (!state || !current) return;
      const syncData: PlayerSyncData = {
        x: state.player.x, y: state.player.y,
        vx: state.player.vx, vy: state.player.vy,
        facing: state.player.facing, isGrounded: state.player.isGrounded,
        frameIdx: !state.player.isGrounded ? 2 : Math.abs(state.player.vx) > 0.5 ? 1 : 0,
        isDead: state.player.isDead, power: state.player.power,
        coffeeActive: state.coffeeActive,
      };
      current.onState(syncData);
    }, 90);
    return () => window.clearInterval(interval);
  }, [coop?.playerId]);

  const coffeeReady = !hudState.coffeeActive && hudState.coffeeCooldown <= 0 && !hudState.coffeeTransforming;
  const isHenry = selectedCharacter === 'henry';
  const isAndrey = selectedCharacter === 'andrey';
  // Show shoot button only when JP has fire/coffee power active
  const showShootButton = !isHenry && !isAndrey && (hudState.coffeeActive || hudState.playerPower === 'fire' || hudState.playerPower === 'bazooka');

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
          <GameHUD
            score={hudState.score} coins={hudState.coins} time={hudState.time}
            lives={hudState.lives} attempts={hudState.attempts}
            coffeeActive={hudState.coffeeActive} coffeeTimer={hudState.coffeeTimer}
            coffeeCooldown={hudState.coffeeCooldown} coffeeTransforming={hudState.coffeeTransforming}
            onCoffeeClick={handleCoffeeClick} showCoffee={true}
            selectedCharacter={selectedCharacter} tempCoins={hudState.tempCoins}
            phoneCount={hudState.phoneCount} parcela={hudState.parcela} parcelaFills={hudState.parcelaFills}
            larissaShards={hudState.larissaShards} ceramicPetTimer={hudState.ceramicPetTimer}
            daviBreath={hudState.daviBreath} stherWaffles={hudState.stherWaffles} pedroAmmo={hudState.pedroAmmo}
            paused={hudState.paused} onPause={hudState.gameOver || hudState.levelComplete || rhythmOpen ? undefined : togglePause}
          />

        </div>

        {rhythmOpen && <RhythmMinigame onFinish={finishRhythm} />}

        {/* Mobile controls overlay */}
        {showMobileControls && !rhythmOpen && (
          <MobileControls
            onTouchChange={handleTouchChange}
            onCoffeeClick={handleCoffeeClick}
            coffeeReady={coffeeReady}
            coffeeActive={hudState.coffeeActive}
            selectedCharacter={selectedCharacter}
            showShoot={showShootButton}
            hideControls={hudState.teleportFrozen}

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
            {hudState.gameOver && !coop && <button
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
      </div>
    </div>
  );
}
