import day from '../assets/audio/03_fase_flauta_tranquila.mp3.asset.json';
import sunset from '../assets/audio/04_fase_por_do_sol_bateria.mp3.asset.json';
import night from '../assets/audio/05_fase_noite_piano.mp3.asset.json';
import greenSky from '../assets/audio/07_ceu_verde_epico.mp3.asset.json';
import boss from '../assets/audio/08_batalha_chefao_tensa.mp3.asset.json';
import death from '../assets/audio/01_perde_fase.mp3.asset.json';
import victory from '../assets/audio/02_ganha_fase.mp3.asset.json';
import coin from '../assets/audio/03_pega_moeda.mp3.asset.json';
import jump from '../assets/audio/sfx_pulo_variacao_02_elastico.mp3.asset.json';
import spring from '../assets/audio/05_pulo_mola.mp3.asset.json';
import concrete from '../assets/audio/08_bate_bloco_concreto.mp3.asset.json';
import question from '../assets/audio/07_bate_bloco_interrogacao.mp3.asset.json';
import enemy from '../assets/audio/06_inimigo_derrotado.mp3.asset.json';

// As trilhas novas ficam em public/audio para serem atualizadas sem depender do catálogo antigo.
export const RECORDED_TRACKS = {
  title: '/audio/title-theme-energetic.mp3',
  menu: '/audio/menu-theme-energetic.mp3',
  world: '/audio/world-theme-energetic.mp3',
  level1: day.url, day: day.url, sunset: sunset.url,
  night: night.url, green_sky: greenSky.url, boss: boss.url,
} as const;

export const RECORDED_EFFECTS = {
  death: death.url, victory: victory.url, coin: coin.url,
  jump: jump.url, spring: spring.url, concrete: concrete.url,
  question: question.url, enemy: enemy.url,
} as const;
