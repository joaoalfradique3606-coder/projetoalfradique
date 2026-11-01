import jp from '@/assets/world/characters/jp.png.asset.json';
import henry from '@/assets/world/characters/henry.png.asset.json';
import andrey from '@/assets/world/characters/andrey.png.asset.json';
import larissa from '@/assets/world/characters/larissa.png.asset.json';
import isabella from '@/assets/world/characters/isabella.png.asset.json';
import emily from '@/assets/world/characters/emily.png.asset.json';
import jean from '@/assets/world/characters/jean.png.asset.json';
import bernardo from '@/assets/world/characters/bernardo.png.asset.json';
import wallace from '@/assets/world/characters/wallace.png.asset.json';
import joaopaulo from '@/assets/world/characters/joaopaulo.png.asset.json';
import davi from '@/assets/world/characters/davi.png.asset.json';
import davisantos from '@/assets/world/characters/davisantos.png.asset.json';
import sther from '@/assets/world/characters/sther.png.asset.json';
import pedro from '@/assets/world/characters/pedro.png.asset.json';
import calendario from '@/assets/world/characters/calendario.png.asset.json';
import violonista from '@/assets/world/characters/violonista.png.asset.json';
import joaomiguel from '@/assets/world/characters/joaomiguel.png.asset.json';
import mariane from '@/assets/world/characters/mariane.png.asset.json';
import type { CharacterId } from './types';
import type { Dir } from './worldMap';
export const WORLD_CHARACTERS: CharacterId[] = ["jp", "henry", "andrey", "larissa", "isabella", "emily", "jean", "bernardo", "wallace", "joaopaulo", "davi", "davisantos", "sther", "pedro", "calendario", "violonista", "joaomiguel", "mariane"];
export const WORLD_SPRITE_URLS: Partial<Record<CharacterId, string>> = {
  jp: jp.url,
  henry: henry.url,
  andrey: andrey.url,
  larissa: larissa.url,
  isabella: isabella.url,
  emily: emily.url,
  jean: jean.url,
  bernardo: bernardo.url,
  wallace: wallace.url,
  joaopaulo: joaopaulo.url,
  davi: davi.url,
  davisantos: davisantos.url,
  sther: sther.url,
  pedro: pedro.url,
  calendario: calendario.url,
  violonista: violonista.url,
  joaomiguel: joaomiguel.url,
  mariane: mariane.url,
};
interface Frame { sx: number; sy: number; sw: number; sh: number }
const FRAMES: Partial<Record<CharacterId, Frame[]>> = {"andrey": [{"sx": 48, "sy": 20, "sw": 159, "sh": 292}, {"sx": 304, "sy": 20, "sw": 160, "sh": 292}, {"sx": 557, "sy": 20, "sw": 166, "sh": 292}, {"sx": 813, "sy": 20, "sw": 166, "sh": 292}, {"sx": 1072, "sy": 20, "sw": 159, "sh": 292}], "bernardo": [{"sx": 57, "sy": 20, "sw": 141, "sh": 292}, {"sx": 309, "sy": 20, "sw": 149, "sh": 292}, {"sx": 562, "sy": 20, "sw": 155, "sh": 292}, {"sx": 811, "sy": 20, "sw": 170, "sh": 292}, {"sx": 1083, "sy": 20, "sw": 138, "sh": 292}], "calendario": [{"sx": 63, "sy": 20, "sw": 129, "sh": 292}, {"sx": 318, "sy": 20, "sw": 132, "sh": 292}, {"sx": 559, "sy": 20, "sw": 161, "sh": 292}, {"sx": 816, "sy": 20, "sw": 160, "sh": 292}, {"sx": 1066, "sy": 20, "sw": 171, "sh": 292}], "davi": [{"sx": 52, "sy": 20, "sw": 152, "sh": 292}, {"sx": 308, "sy": 20, "sw": 151, "sh": 292}, {"sx": 562, "sy": 20, "sw": 155, "sh": 292}, {"sx": 817, "sy": 20, "sw": 158, "sh": 292}, {"sx": 1076, "sy": 20, "sw": 151, "sh": 292}], "davisantos": [{"sx": 61, "sy": 20, "sw": 133, "sh": 292}, {"sx": 317, "sy": 20, "sw": 134, "sh": 292}, {"sx": 565, "sy": 20, "sw": 149, "sh": 292}, {"sx": 820, "sy": 20, "sw": 152, "sh": 292}, {"sx": 1086, "sy": 20, "sw": 132, "sh": 292}], "emily": [{"sx": 58, "sy": 20, "sw": 139, "sh": 292}, {"sx": 316, "sy": 20, "sw": 135, "sh": 292}, {"sx": 562, "sy": 20, "sw": 155, "sh": 292}, {"sx": 818, "sy": 20, "sw": 155, "sh": 292}, {"sx": 1084, "sy": 20, "sw": 136, "sh": 292}], "henry": [{"sx": 48, "sy": 20, "sw": 159, "sh": 292}, {"sx": 303, "sy": 20, "sw": 161, "sh": 292}, {"sx": 559, "sy": 20, "sw": 160, "sh": 292}, {"sx": 814, "sy": 20, "sw": 164, "sh": 292}, {"sx": 1075, "sy": 20, "sw": 154, "sh": 292}], "isabella": [{"sx": 54, "sy": 20, "sw": 147, "sh": 292}, {"sx": 310, "sy": 20, "sw": 148, "sh": 292}, {"sx": 560, "sy": 21, "sw": 160, "sh": 291}, {"sx": 819, "sy": 20, "sw": 154, "sh": 292}, {"sx": 1079, "sy": 20, "sw": 145, "sh": 292}], "jean": [{"sx": 54, "sy": 20, "sw": 147, "sh": 292}, {"sx": 309, "sy": 20, "sw": 149, "sh": 292}, {"sx": 559, "sy": 20, "sw": 162, "sh": 292}, {"sx": 819, "sy": 20, "sw": 154, "sh": 292}, {"sx": 1078, "sy": 20, "sw": 148, "sh": 292}], "joaomiguel": [{"sx": 59, "sy": 20, "sw": 137, "sh": 292}, {"sx": 316, "sy": 20, "sw": 135, "sh": 292}, {"sx": 565, "sy": 20, "sw": 149, "sh": 292}, {"sx": 816, "sy": 20, "sw": 159, "sh": 292}, {"sx": 1086, "sy": 20, "sw": 132, "sh": 292}], "joaopaulo": [{"sx": 57, "sy": 20, "sw": 141, "sh": 292}, {"sx": 309, "sy": 20, "sw": 149, "sh": 292}, {"sx": 562, "sy": 20, "sw": 155, "sh": 292}, {"sx": 811, "sy": 20, "sw": 170, "sh": 292}, {"sx": 1083, "sy": 20, "sw": 138, "sh": 292}], "jp": [{"sx": 77, "sy": 53, "sw": 119, "sh": 214}, {"sx": 328, "sy": 54, "sw": 120, "sh": 213}, {"sx": 578, "sy": 51, "sw": 116, "sh": 216}, {"sx": 836, "sy": 67, "sw": 111, "sh": 197}, {"sx": 1088, "sy": 50, "sw": 123, "sh": 219}], "larissa": [{"sx": 43, "sy": 20, "sw": 170, "sh": 292}, {"sx": 301, "sy": 20, "sw": 165, "sh": 292}, {"sx": 558, "sy": 20, "sw": 163, "sh": 292}, {"sx": 811, "sy": 20, "sw": 170, "sh": 291}, {"sx": 1065, "sy": 20, "sw": 173, "sh": 292}], "mariane": [{"sx": 50, "sy": 20, "sw": 156, "sh": 292}, {"sx": 302, "sy": 20, "sw": 163, "sh": 292}, {"sx": 558, "sy": 20, "sw": 163, "sh": 292}, {"sx": 812, "sy": 20, "sw": 167, "sh": 292}, {"sx": 1072, "sy": 20, "sw": 159, "sh": 292}], "pedro": [{"sx": 59, "sy": 20, "sw": 137, "sh": 292}, {"sx": 316, "sy": 20, "sw": 136, "sh": 292}, {"sx": 559, "sy": 20, "sw": 162, "sh": 292}, {"sx": 816, "sy": 20, "sw": 160, "sh": 292}, {"sx": 1087, "sy": 20, "sw": 129, "sh": 292}], "sther": [{"sx": 51, "sy": 20, "sw": 153, "sh": 292}, {"sx": 305, "sy": 20, "sw": 157, "sh": 292}, {"sx": 555, "sy": 20, "sw": 169, "sh": 292}, {"sx": 811, "sy": 20, "sw": 169, "sh": 292}, {"sx": 1079, "sy": 20, "sw": 145, "sh": 292}], "violonista": [{"sx": 61, "sy": 20, "sw": 133, "sh": 292}, {"sx": 317, "sy": 20, "sw": 133, "sh": 292}, {"sx": 564, "sy": 20, "sw": 152, "sh": 292}, {"sx": 817, "sy": 20, "sw": 157, "sh": 292}, {"sx": 1085, "sy": 21, "sw": 133, "sh": 291}], "wallace": [{"sx": 56, "sy": 20, "sw": 144, "sh": 292}, {"sx": 315, "sy": 20, "sw": 137, "sh": 292}, {"sx": 558, "sy": 20, "sw": 163, "sh": 292}, {"sx": 814, "sy": 20, "sw": 164, "sh": 292}, {"sx": 1083, "sy": 20, "sw": 137, "sh": 292}]};
export function worldSpriteFrame(id: CharacterId, dir: Dir, moving: boolean, clock: number) {
  const sideLeft = id === 'jp' ? 3 : 2;
  const sideRight = id === 'jp' ? 2 : 3;
  const index = dir === 'up' ? 4 : dir === 'left' ? sideLeft : dir === 'right' ? sideRight
    : moving && Math.floor(clock / 0.18) % 2 === 1 ? 1 : 0;
  return FRAMES[id]?.[index];
}
export function drawWorldCharacter(ctx: CanvasRenderingContext2D, image: HTMLImageElement | undefined,
  id: CharacterId, dir: Dir, moving: boolean, clock: number, x: number, y: number, height: number) {
  const frame = worldSpriteFrame(id, dir, moving, clock);
  if (!frame || !image?.complete || image.naturalWidth === 0) return;
  const width = frame.sw / frame.sh * height;
  const bob = moving ? Math.abs(Math.sin(clock * 14)) * 1.2 : 0;
  ctx.drawImage(image, frame.sx, frame.sy, frame.sw, frame.sh, x - width / 2, y - height - bob, width, height);
}
