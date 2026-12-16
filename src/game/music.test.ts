import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RECORDED_EFFECTS, RECORDED_TRACKS } from './audioCatalog';

class TestAudio extends EventTarget {
  static instances: TestAudio[] = [];
  volume = 1;
  loop = false;
  preload = '';
  paused = true;
  currentTime = 0;
  play = vi.fn(async () => { this.paused = false; });
  pause = vi.fn(() => { this.paused = true; });
  constructor(public src: string) { super(); TestAudio.instances.push(this); }
}

describe('uploaded game audio', () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
    TestAudio.instances = [];
    vi.stubGlobal('Audio', TestAudio);
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it.each([
    ['day', '03_fase_flauta_tranquila.mp3'],
    ['sunset', '04_fase_por_do_sol_bateria.mp3'],
    ['night', '05_fase_noite_piano.mp3'],
    ['green_sky', '07_ceu_verde_epico.mp3'],
    ['boss', '08_batalha_chefao_tensa.mp3'],
    ['boss_orange', 'boss-orange-day-epic.mp3'],
    ['boss_pink', 'boss-pink-sunset-epic.mp3'],
  ] as const)('loops the correct recording for %s', async (track, filename) => {
    const music = await import('./music');
    music.playTrack(track);
    const audio = TestAudio.instances[0];
    expect(audio.src).toBe(RECORDED_TRACKS[track]);
    expect(audio.src.endsWith('/' + filename)).toBe(true);
    expect(audio.loop).toBe(true);
    expect(audio.play).toHaveBeenCalledOnce();
    music.playTrack(track);
    expect(TestAudio.instances).toHaveLength(1);
    music.stop();
    expect(audio.pause).toHaveBeenCalledOnce();
  });

  it.each([
    ['playJumpSfx', 'jump', 'sfx_pulo_variacao_02_elastico.mp3'],
    ['playSpringSfx', 'spring', '05_pulo_mola.mp3'],
    ['playCoinSfx', 'coin', '03_pega_moeda.mp3'],
    ['playDeathSfx', 'death', '01_perde_fase.mp3'],
    ['playVictoryJingle', 'victory', '02_ganha_fase.mp3'],
    ['playAlienKillSfx', 'enemy', '06_inimigo_derrotado.mp3'],
  ] as const)('%s plays the matching effect once', async (fn, effect, filename) => {
    const music = await import('./music');
    music[fn]();
    const audio = TestAudio.instances[0];
    expect(audio.src).toBe(RECORDED_EFFECTS[effect]);
    expect(audio.src.endsWith('/' + filename)).toBe(true);
    expect(audio.loop).toBe(false);
    expect(audio.play).toHaveBeenCalledOnce();
  });

  it('plays the elastic jump sound quieter than standard effects', async () => {
    const music = await import('./music');
    music.setSfxVolume(0.8);
    music.playCoinSfx();
    music.playJumpSfx();
    expect(TestAudio.instances[0].volume).toBeCloseTo(0.8);
    expect(TestAudio.instances[1].volume).toBeCloseTo(0.44);
  });

  it('distinguishes question blocks from concrete', async () => {
    const music = await import('./music');
    music.playBlockHitSfx(true);
    music.playBlockHitSfx(false);
    expect(TestAudio.instances.map(audio => audio.src)).toEqual([
      RECORDED_EFFECTS.question, RECORDED_EFFECTS.concrete,
    ]);
  });

  it('keeps music and effect volume controls independent, including active effects', async () => {
    const music = await import('./music');
    music.setMusicVolume(0.2);
    music.setSfxVolume(0.7);
    music.playTrack('day');
    music.playCoinSfx();
    expect(TestAudio.instances[0].volume).toBe(0.2);
    expect(TestAudio.instances[1].volume).toBe(0.7);
    music.setMuted(true);
    expect(TestAudio.instances[0].volume).toBe(0);
    expect(TestAudio.instances[1].volume).toBe(0.7);
    music.setSfxMuted(true);
    expect(TestAudio.instances[1].volume).toBe(0);
    music.playJumpSfx();
    expect(TestAudio.instances).toHaveLength(2);
    music.stop();
  });

  it('stops the level music when the boss track begins', async () => {
    const music = await import('./music');
    music.playTrack('green_sky');
    music.playTrack('boss');
    expect(TestAudio.instances[0].paused).toBe(true);
    expect(TestAudio.instances[1].src).toBe(RECORDED_TRACKS.boss);
    music.stop();
  });

  it.each([
    ['orange_runner', 'boss_orange'],
    ['pink_bird', 'boss_pink'],
    ['alien', 'boss'],
    ['cat_king', 'boss'],
  ] as const)('selects the right boss music for %s', async (kind, expectedTrack) => {
    const music = await import('./music');
    expect(music.getBossTrackForKind(kind)).toBe(expectedTrack);
  });

  it('crossfades by stopping the previous theme when the active boss changes', async () => {
    const music = await import('./music');
    music.playTrack('boss_orange');
    const orangeTheme = TestAudio.instances[0];
    music.playTrack('boss_pink');
    expect(orangeTheme.paused).toBe(true);
    expect(TestAudio.instances[1].src).toBe(RECORDED_TRACKS.boss_pink);
    expect(TestAudio.instances[1].loop).toBe(true);
    music.stop();
  });
});
