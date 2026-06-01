import { useState } from 'react';

// Import every sprite/asset so Vite bundles them
import alienCat from '../assets/alien-cat.png';
import andreyDrawing from '../assets/andrey-drawing-sprite.png';
import andrey from '../assets/andrey-sprite.png';
import car from '../assets/car-enemy.png';
import cityBg from '../assets/city-background.png';
import coffeeIcon from '../assets/coffee-button-icon.png';
import coffeePower from '../assets/coffee-powerup.png';
import coffeeRitual from '../assets/coffee-ritual-sprite.png';
import enemyCatBack from '../assets/enemy-cat-back.png';
import enemyCat from '../assets/enemy-cat.png';
import henryActing from '../assets/henry-acting-sprite.png';
import henry from '../assets/henry-sprite.png';
import larissa from '../assets/larissa-sprite.png';
import paperParrot from '../assets/paper-parrot.png';
import phoneWeapon from '../assets/phone-weapon.png';
import playerCoffee from '../assets/player-coffee-sprite.png';
import player from '../assets/player-sprite.png';
import smoke from '../assets/smoke-puff.png';
import spikes from '../assets/spikes.png';
import spring from '../assets/spring.png';
import ufo from '../assets/ufo-boss.png';

const ASSETS: { name: string; url: string }[] = [
  { name: 'jp.png', url: player },
  { name: 'jp-coffee.png', url: playerCoffee },
  { name: 'hennry.png', url: henry },
  { name: 'hennry-acting.png', url: henryActing },
  { name: 'andrey.png', url: andrey },
  { name: 'andrey-drawing.png', url: andreyDrawing },
  { name: 'larissa.png', url: larissa },
  { name: 'enemy-cat.png', url: enemyCat },
  { name: 'enemy-cat-back.png', url: enemyCatBack },
  { name: 'alien-cat.png', url: alienCat },
  { name: 'ufo-boss.png', url: ufo },
  { name: 'car-enemy.png', url: car },
  { name: 'spikes.png', url: spikes },
  { name: 'spring.png', url: spring },
  { name: 'paper-parrot.png', url: paperParrot },
  { name: 'phone-weapon.png', url: phoneWeapon },
  { name: 'coffee-powerup.png', url: coffeePower },
  { name: 'coffee-icon.png', url: coffeeIcon },
  { name: 'coffee-ritual.png', url: coffeeRitual },
  { name: 'smoke-puff.png', url: smoke },
  { name: 'city-background.png', url: cityBg },
];

// Upscale factor for HD export (pixel-perfect nearest neighbor)
const SCALE = 8;

async function upscalePng(url: string, scale: number): Promise<Blob> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = url;
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('load fail ' + url));
  });
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth * scale;
  canvas.height = img.naturalHeight * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return await new Promise<Blob>((resolve) =>
    canvas.toBlob((b) => resolve(b!), 'image/png')
  );
}

function downloadBlob(blob: Blob, filename: string) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Minimal ZIP (store, no compression) builder — no external deps
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildZip(files: { name: string; data: Uint8Array }[]): Blob {
  const enc = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;
  for (const f of files) {
    const nameBytes = enc.encode(f.name);
    const crc = crc32(f.data);
    const size = f.data.length;

    // Local file header
    const lh = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true); // store
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    lh.set(nameBytes, 30);

    localParts.push(lh, f.data);

    // Central directory entry
    const ch = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    ch.set(nameBytes, 46);
    centralParts.push(ch);

    offset += lh.length + f.data.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const centralOffset = offset;

  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, centralOffset, true);
  ev.setUint16(20, 0, true);

  const parts: BlobPart[] = [];
  for (const p of localParts) parts.push(p.buffer.slice(p.byteOffset, p.byteOffset + p.byteLength) as ArrayBuffer);
  for (const p of centralParts) parts.push(p.buffer.slice(p.byteOffset, p.byteOffset + p.byteLength) as ArrayBuffer);
  parts.push(end.buffer.slice(0) as ArrayBuffer);
  return new Blob(parts, { type: 'application/zip' });
}

export default function FunKitButton() {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleClick = async () => {
    if (busy) return;
    setBusy(true);
    setProgress(0);
    try {
      const files: { name: string; data: Uint8Array }[] = [];
      for (let i = 0; i < ASSETS.length; i++) {
        const a = ASSETS[i];
        const blob = await upscalePng(a.url, SCALE);
        const buf = new Uint8Array(await blob.arrayBuffer());
        files.push({ name: `fun-kit-hd/${a.name}`, data: buf });
        setProgress(Math.round(((i + 1) / ASSETS.length) * 100));
      }
      const zip = buildZip(files);
      downloadBlob(zip, 'fun-kit-hd.zip');
    } catch (e) {
      console.error(e);
      alert('Erro ao gerar fun kit');
    } finally {
      setBusy(false);
      setProgress(0);
    }
  };

  return (
    <button
      data-funkit-button
      onClick={handleClick}
      disabled={busy}
      title="Baixar todos os sprites do jogo em alta resolução"
      style={{
        padding: '6px 12px',
        borderRadius: 6,
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: 1,
        background: busy
          ? 'linear-gradient(180deg, #6b7280, #4b5563)'
          : 'linear-gradient(180deg, #a855f7, #6d28d9)',
        color: '#fff',
        border: '2px solid #c084fc',
        boxShadow: '0 0 10px rgba(168, 85, 247, 0.4)',
        fontFamily: '"Public Sans", sans-serif',
        cursor: busy ? 'wait' : 'pointer',
      }}
    >
      {busy ? `🎁 ${progress}%` : '🎁 FUN KIT HD'}
    </button>
  );
}
