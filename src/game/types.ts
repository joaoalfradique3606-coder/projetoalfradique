export type PowerState = 'small' | 'guitar' | 'big' | 'fire' | 'coffee' | 'acting' | 'parrot' | 'phones' | 'bubble' | 'ninja' | 'singer' | 'jester' | 'bazooka' | 'pajama' | 'phonecall' | 'writer' | 'teleport' | 'speedster' | 'storm';

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  facing: 1 | -1;
  isGrounded: boolean;
  isJumping: boolean;
  jumpHoldFrames: number;
  power: PowerState;
  invincibleFrames: number;
  isDead: boolean;
  deathAnimFrame: number;
}

export interface AllyBirdState {
  x: number;
  y: number;
  facing: 1 | -1;
  hoverPhase: number;
}

export interface ShadowWallBossScene {
  active: boolean;
  phase: 'rising' | 'approaching' | 'bird_attack' | 'flash' | 'small_form';
  timer: number;
  x: number;
  topY: number;
  hits: number;
  birdX: number;
  birdY: number;
  playerY: number;
  flashFrames: number;
}

export type TileType = 
  | 'empty' | 'ground' | 'brick' | 'question' 
  | 'question_used' | 'pipe_tl' | 'pipe_tr' | 'pipe_bl' | 'pipe_br'
  | 'flag_pole' | 'flag_top' | 'star' | 'invisible'
  | 'spring' | 'spikes' | 'boss_trigger' | 'cat_boss_trigger'
  | 'orange_boss_trigger' | 'pink_boss_trigger' | 'parrot_tornado_boss_trigger' | 'bird_egg' | 'shadow_wall_trigger';

export interface Tile {
  type: TileType;
  content?: 'coin' | 'mushroom' | 'fireflower' | 'star' | 'coffee';
  broken?: boolean;
  spikeDirection?: 'up' | 'right' | 'down' | 'left';
  stompCount?: number;
  pressed?: boolean;
}

export type EnemyType = 'goomba' | 'koopa' | 'car' | 'alien_cat' | 'ai' | 'red_cat' | 'yellow_cat' | 'robot_cat' | 'blue_cat' | 'green_cat' | 'white_cat' | 'drill_cat' | 'shadow_man' | 'shadow_man_v2' | 'shadow_man_v3' | 'gray_chaser';

export interface Laser {
  x: number; y: number; vx: number; vy: number; active: boolean; life: number;
  beam?: boolean;
  horizontal?: boolean;
  solid?: boolean;
  pushOnly?: boolean;
  pushDir?: 1 | -1;
  width?: number;
  height?: number;
}

export type TimeOfDay = 'day' | 'sunset' | 'night' | 'green_sky';

export interface AIEnemySpec {
  name: string;
  visualDescription: string;
  behaviors: ('walk' | 'jump' | 'shoot' | 'fly' | 'static')[];
  speed: number;
  width: number;
  height: number;
  killOnStomp: boolean;
  jumpIntervalFrames?: number;
  shootIntervalFrames?: number;
  projectileColor?: string;
}

export interface Enemy {
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  isDead: boolean;
  deathTimer: number;
  isShell?: boolean;
  shellMoving?: boolean;
  walkDir?: 1 | -1;
  frozenFrames?: number;
  savedVx?: number;
  aiId?: string;
  aiSpec?: AIEnemySpec;
  aiSpriteUrl?: string;
  aiTimer?: number;
  aiShootTimer?: number;
  hopTimer?: number;      // red cat sit/jump cycle
  isHopping?: boolean;
  flyPhase?: number;      // yellow cat bobbing
  laserTimer?: number;    // robot cat laser cooldown
  rocketPhase?: 'idle' | 'launching' | 'tracking' | 'locked' | 'descending';
  rocketTimer?: number;
  rocketTargetX?: number;
  rocketTargetY?: number;
  drillTimer?: number;
  drillJumping?: boolean;
  drillImpactFrames?: number;
  blueHitFrames?: number;
  shadowTimer?: number;
  shadowTriggerX?: number;
  shadowTargetY?: number;
  shadowActivated?: boolean;
  shadowFallFrames?: number;
  shadowLanded?: boolean;
  poweredByGreenBeam?: boolean;
  greenBeamInfiniteRobotLaser?: boolean;
  grayChaserJumps?: number;
  grayChaserPhase?: 'chase' | 'launch' | 'tracking' | 'locked' | 'fall' | 'strike' | 'air_hunt' | 'gray_flip_spin' | 'brick_exit' | 'brick_rain' | 'gray_rise';
  grayChaserPatrolCenterX?: number;
  grayChaserHits?: number;
  grayChaserTimer?: number;
  grayChaserAimX?: number;
  grayChaserAimY?: number;
  grayChaserAimControlX?: number;
  grayChaserDiveTargetY?: number;
  grayChaserRiseDelay?: number;
  grayChaserHoldX?: number;
  grayChaserHoldY?: number;
  grayChaserLaunchTimer?: number;
  grayChaserGrounded?: boolean;
  grayChaserCameraX?: number;
  grayChaserCameraY?: number;
  grayChaserBrickBatch?: number;
  grayChaserTornadoForm?: boolean;
  grayChaserFinishBirdFrames?: number;
  grayChaserFinishBirdStartX?: number;
  grayChaserFinishBirdX?: number;
  grayChaserFinishBirdY?: number;
  grayChaserFinishBirdImpactDone?: boolean;
  coinAwarded?: boolean;  // exactly one coin per defeated destructible enemy
}

export interface Coin {
  x: number;
  y: number;
  collected: boolean;
}

export interface Fireball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  bounces: number;
  active: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface PowerUp {
  type: 'mushroom' | 'fireflower' | 'coffee';
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
  emerging: boolean;
  emergeY: number;
}

export interface FloatingText {
  text: string;
  x: number;
  y: number;
  vy: number;
  life: number;
}

export type CharacterId = 'jp' | 'henry' | 'andrey' | 'larissa' | 'davi' | 'emily' | 'isabella' | 'sther' | 'davisantos' | 'mariane' | 'pedro' | 'joaomiguel' | 'bernardo' | 'jean' | 'joaopaulo' | 'wallace' | 'violonista' | 'calendario';

export interface PaperParrot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetEnemyIndex: number | null;
  active: boolean;
  hoverPhase: number;
  facing: 1 | -1;
  returning: boolean;
  restFrames: number;
}

export interface PhoneOrbit {
  count: number;
  angle: number;
  parcela: number;
  parcelaFills: number;
}

export interface CeramicShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  grounded: boolean;
  life: number;
  collected: boolean;
}

export interface CeramicPet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  timer: number;
  shootCooldown: number;
  walkPhase: number;
  isGrounded: boolean;
  shotsFired: number;     // every 3rd shot is a guaranteed hit
}

export interface Seed {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  active: boolean;
  aimed?: boolean;
  targetIndex?: number;
}

export interface Flower {
  x: number;
  y: number;
  phase: number;          // 0=bud opening, increments
  bloomed: boolean;
  released: boolean;
}


export type BossPhase = 'idle' | 'spawning_cats' | 'enraged_dive' | 'recover' | 'defeated';

export type BossKind = 'alien' | 'gray_parrot' | 'cat_king' | 'orange_runner' | 'pink_bird' | 'parrot_tornado';
export type GrayParrotMode = 'normal' | 'map_rotating' | 'tornado_exit' | 'tornado_hit';

// Alien kitten thrown by the boss. Stomp it and it flies straight up.
export interface BossCat {
  x: number; y: number; vx: number; vy: number;
  width: number; height: number;
  mode: 'falling' | 'walking' | 'rising';
  life: number;
}

// Boss projectiles: green fireball rain or heavy bowling orbs.
export interface BossOrb {
  x: number; y: number; vx: number; vy: number;
  kind: 'fire' | 'ball' | 'staff' | 'shockwave' | 'paralysis' | 'egg' | 'feather';
  life: number; spin: number;
  returning?: boolean;
  targetX?: number;
  giant?: boolean;
}

export interface OrangeTire {
  x: number; y: number; vx: number; vy: number;
  spin: number; life: number;
  hitPlayer?: boolean;
}

export interface Boss {
  kind?: BossKind;
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;            // 6 (2 hits per stage)
  stage: 1 | 2 | 3;
  phase: BossPhase;
  phaseTimer: number;
  attackTimer: number;
  catsSpawned: number;
  catsKilled: number;
  diveTargetX: number;
  hitInvincible: number;
  arenaLeftPx: number;   // walls preventing player from leaving
  arenaRightPx: number;
  introTimer: number;    // shows "BOSS BATTLE" message
  cats: BossCat[];
  orbs: BossOrb[];
  dogTimer: number;      // > 0 while the rescued dog cries for help
  defeatTimer: number;
  paralyzeFrames?: number;
  copies?: BossCopy[];
  eggs?: BossOrb[];
  feathers?: BossOrb[];
  attackCount?: number;
  vulnerableFrames?: number;
  currentDirection?: 1 | -1;
  currentStrength?: number;
  orangeManeuver?: 'straight' | 'reverse' | 'jump' | 'dash';
  orangeManeuverDone?: boolean;
  orangeJumping?: boolean;
  orangeFirstRun?: boolean;
  orangeNextManeuverNormal?: boolean;
  orangeForm?: 'orange' | 'red';
  orangeRedPassesRemaining?: number;
  orangePassArmed?: boolean;
  orangeOrangePassesRemaining?: number;
  orangeTirePending?: boolean;
  orangeTire?: OrangeTire;
  pinkMode?: 'flying' | 'pre_dive' | 'dive_lock' | 'dive' | 'stunned' | 'transform_rise' | 'transform_grow' | 'weight_windup' | 'weight_dive' | 'weight_recover' | 'central_windup' | 'central_dive' | 'central_tremor' | 'sky_rise' | 'sky_egg_aim' | 'sky_egg_fall' | 'final_bird_windup' | 'final_bird_dive' | 'feather_rise' | 'feather_rain' | 'feather_descend';
  pinkTransformScale?: number;
  pinkModeTimer?: number;
  pinkFacing?: 1 | -1;
  pinkEggsLaid?: number;
  pinkChicksDefeated?: number;
  pinkEggReleaseY?: number;
  pinkFeatherTimer?: number;
  pinkFeatherRainFrames?: number;
  pinkFeatherSpawnTimer?: number;
  pinkFeatherReturnOffset?: number;
  pinkSlamDirection?: 1 | -1;
  pinkSlamSequence?: 0 | 1 | 2 | 3;
  pinkSlamCyclePending?: boolean;
  pinkStompGraceFrames?: number;
  pinkGroundTiltDirection?: 1 | -1;
  pinkTremorJumpTimer?: number;
  pinkSkyEggs?: BossOrb[];
  pinkSkyEggsDropped?: number;
  pinkSkyEggCooldown?: number;
  pinkFinalDiveDone?: boolean;
  pinkBlastX?: number;
  pinkBlastY?: number;
  pinkBlastFrames?: number;
  parrotTornadoMode?: 'parrot' | 'tornado';
  parrotTornadoTimer?: number;
  parrotJumpTimer?: number;
  parrotSequencePhase?: 'jumps' | 'launch' | 'tracking' | 'slam' | 'aim' | 'fall' | 'runner';
  parrotJumpCount?: number;
  parrotAimX?: number;
  parrotAimY?: number;
  parrotCountdown?: number;
  parrotRunnerDirection?: 1 | -1;
  parrotSequenceStarted?: boolean;
  grayMode?: GrayParrotMode;
  grayRotationFrames?: number;
  grayMapRotation?: number;
  grayTornadoFrames?: number;
}

export interface BossCopy {
  x: number; y: number; vx: number; vy: number;
  width: number; height: number; life: number; isOriginal?: boolean; flyPhase?: number;
}

export interface GameState {
  player: Player;
  isAdmin?: boolean;
  shadowManEncounterKey?: string;
  unlimitedLives?: boolean;
  allyBird?: AllyBirdState | null;
  birdHatched?: boolean;
  allyBirdHeartTimer?: number;
  allyBirdChirpTimer?: number;
  allyBirdBirthEffectFrames?: number;
  birdEggPressedKey?: string;
  birdEggCameraLocked?: boolean;
  birdEggCameraCentering?: boolean;
  birdEggCameraHoldY?: number;
  selectedCharacter: CharacterId;
  tiles: Tile[][];
  enemies: Enemy[];
  coins: Coin[];
  fireballs: Fireball[];
  particles: Particle[];
  powerUps: PowerUp[];
  floatingTexts: FloatingText[];
  cameraX: number;
  cameraY: number;
  score: number;
  coinCount: number;
  lives: number;
  time: number;
  timeAccumulator: number;
  levelComplete: boolean;
  gameOver: boolean;
  paused: boolean;
  levelWidth: number;
  levelHeight: number;
  attempts: number;
  needsReset?: boolean;
  coffeeActive: boolean;
  coffeeTimer: number;
  coffeeCooldown: number;
  coffeeTransforming: boolean;
  coffeeTransformFrame: number;
  coffeeTransformPhase: number;
  tempCoins: number;
  paperParrot: PaperParrot | null;
  phoneOrbit: PhoneOrbit | null;
  boss: Boss | null;
  bossShieldCharges?: number;
  bossShieldFrames?: number;
  // Larissa's ceramic system
  larissaShards: number;       // collected shards counter
  ceramicShards: CeramicShard[];
  ceramicPet: CeramicPet | null;
  seeds: Seed[];
  flowers: Flower[];
  // New character abilities
  iceShots: IceShot[];          // Isabella
  soapBubbles: SoapBubble[];    // Davi
  // Davi Santos
  daviBreath: number;           // 0-5, filled by picking up music notes
  musicDrops: MusicDrop[];
  soundRings: SoundRing[];
  tromboneAnimFrame: number;    // 0 = idle, >0 = playing (counts down)
  tromboneChargedBreath: number; // breath used for the current sound ring
  // Sther
  pomPet: PomPet | null;
  waffleDrops: WaffleDrop[];
  waffleShots: WaffleShot[];
  stherWaffles: number;         // 0-3 waffles carried
  stherLastAirborne: boolean;   // edge detect for jump-to-drop waffle
  // Mariane
  marianeAirJumpUsed: boolean;
  // Pedro
  pedroAmmo: number;          // bazooka ammo (0-3)
  theoNotes: number;          // Téo: musical-note shots earned in the rhythm minigame
  starShots: StarShot[];
  // New roster abilities
  phoneDrones: PhoneDrone[];        // Bernardo
  alphabetLetters: AlphabetLetter[];// Jean
  teleportsLeft: number;            // João Paulo
  pendingTeleport: { x: number; y: number } | null;  // true after double-jump used mid-air
  teleportFrozen: boolean;          // João Paulo: world frozen waiting for a tap
  lasers: Laser[];                  // robot cat eye lasers
  damageFlashFrames: number;        // one-second red damage overlay
  cameraShakeFrames?: number;       // short impact shake from heavy enemies
  shadowGlitchActive?: boolean;     // visual glitch after the shadow enemy vanishes
  shadowObserverFrames?: number;    // blackout/message countdown for Shadow Man v2
  shadowDialogueActive?: boolean;   // conversation after Shadow Man v3 lands
  shadowDialogueStep?: number;
  shadowDialogueChars?: number;
  shadowCutsceneActive?: boolean;
  shadowCutscenePhase?: 'freeze' | 'falling' | 'landed_wait' | 'dialogue' | 'post_dialogue' | 'vanishing' | 'finished';
  shadowCutsceneFrames?: number;
  orangeCutsceneActive?: boolean;
  orangeCutscenePhase?: 'camera_pan' | 'entering' | 'falling' | 'standoff' | 'dialogue';
  orangeCutsceneFrames?: number;
  orangeDialogueStep?: number;
  orangeDialogueChars?: number;
  orangePlayerLockFrames?: number;
  shadowWallBossScene?: ShadowWallBossScene;

}

export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  run: boolean;
  shoot: boolean;
  shootPressed: boolean;
  jumpPressed: boolean;
  coffeePressed: boolean;
}
export interface IceShot {
  x: number; y: number; vx: number; vy: number;
  active: boolean; life: number;
}

export interface SoapBubble {
  x: number; y: number; vx: number; vy: number;
  active: boolean; life: number;
  captured: boolean;          // bubble has eaten an enemy and stopped
  width: number; height: number;
}

// Davi Santos: music notes dropped by killed alien cats
export interface MusicDrop {
  x: number; y: number; vx: number; vy: number;
  life: number; grounded: boolean; collected: boolean;
}
// Davi Santos: expanding sound-wave from trombone
export interface SoundRing {
  x: number; y: number; radius: number; maxRadius: number;
  life: number; maxLife: number; hitIds: number[];
}
// Sther pet drops (waffle plate)
export interface WaffleDrop {
  x: number; y: number; vx: number; vy: number;
  life: number; grounded: boolean; collected: boolean;
}
// Sther waffle projectile (thrown)
export interface WaffleShot {
  x: number; y: number; vx: number; vy: number;
  active: boolean; life: number;
}
// Sther follower pet (Pompompurin) — immortal
export interface PomPet {
  x: number; y: number; vx: number; vy: number;
  facing: 1 | -1; walkPhase: number; isGrounded: boolean;
}

// Pedro: homing star projectile
export interface StarShot {
  x: number; y: number; vx: number; vy: number;
  active: boolean; life: number; spin: number;
  targetIndex: number | null;
  note?: boolean;          // Téo's musical note (explodes on hit)
}


// Bernardo: homing phone that self-destructs with the enemy
export interface PhoneDrone {
  x: number; y: number; vx: number; vy: number;
  active: boolean; life: number; spin: number;
  targetIndex: number | null;
  slot?: number;

}

// Jean: alphabet rain letter
export interface AlphabetLetter {
  x: number; y: number; vy: number; vx: number;
  ch: string; rot: number; spin: number; active: boolean;
}
