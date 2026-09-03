import { useCallback, useEffect, useRef, useState } from 'react';
import { isMuted, getMusicVolume, isSfxMuted, getSfxVolume, onMusicVolumeChange, onMuteChange } from '../game/music';
import introTheme from '../assets/audio/intro-theme.mp3.asset.json';
import img1 from '../assets/intro/intro1.png.asset.json';
import img2 from '../assets/intro/intro2.jpg.asset.json';
import img3 from '../assets/intro/intro3.jpg.asset.json';
import img4 from '../assets/intro/intro4.png.asset.json';
import img5 from '../assets/intro/intro5.png.asset.json';
import img6 from '../assets/intro/intro6.png.asset.json';
import img7 from '../assets/intro/intro7.png.asset.json';

const SLIDES: { url: string; text: string }[] = [
  { url: img1.url, text: 'Há muitos anos, os gatos eram os melhores amigos dos humanos.' },
  { url: img2.url, text: 'Até que um dia os cachorros apareceram e roubaram toda a atenção que os humanos davam aos gatos.' },
  { url: img3.url, text: 'Até que um dia os gatos se voltaram contra a humanidade que os havia trocado pelos cachorros.' },
  { url: img4.url, text: 'Então, uma guerra mundial aconteceu entre humanos e felinos.' },
  { url: img5.url, text: 'A solução que os humanos encontraram para vencer foi mandar todos os gatos para o espaço.' },
  { url: img6.url, text: 'Enquanto os gatos vagavam pelo espaço perdidos, a humanidade, junto com os cachorros, evoluiu e viveu em paz.' },
  { url: img7.url, text: 'Em paz... por enquanto.' },
];

const CHAR_MS = 70;

/** Retro storybook intro cutscene (typewriter text + blips + soft background music). */
export default function IntroCutscene({ onDone }: { onDone: () => void }) {
  const [idx, setIdx] = useState(0);
  const [shown, setShown] = useState(0);
  const [ready, setReady] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const acRef = useRef<AudioContext | null>(null);

  const slide = SLIDES[idx];
  const full = slide.text;
  const done = shown >= full.length;

  // Background music — quiet, looping
  useEffect(() => {
    const a = new Audio(introTheme.url);
    a.loop = true;
    audioRef.current = a;
    const apply = () => { a.volume = isMuted() ? 0 : Math.max(0, Math.min(1, getMusicVolume() * 0.45)); };
    apply();
    a.play().catch(() => {
      const resume = () => { a.play().catch(() => {}); document.removeEventListener('pointerdown', resume); };
      document.addEventListener('pointerdown', resume);
    });
    const offA = onMuteChange(apply);
    const offB = onMusicVolumeChange(apply);
    return () => { offA(); offB(); try { a.pause(); } catch {} };
  }, []);

  const blip = useCallback(() => {
    if (isSfxMuted()) return;
    try {
      if (!acRef.current) acRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      const ac = acRef.current!;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'square';
      o.frequency.value = 520 + Math.random() * 90;
      g.gain.value = getSfxVolume() * 0.05;
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.06);
      o.connect(g); g.connect(ac.destination);
      o.start(); o.stop(ac.currentTime + 0.07);
    } catch {}
  }, []);

  // Preload the slide image before anything shows, so nothing pops in mid-text
  useEffect(() => {
    setReady(false);
    setShown(0);
    let alive = true;
    const im = new Image();
    im.onload = () => { if (alive) setReady(true); };
    im.onerror = () => { if (alive) setReady(true); };
    im.src = slide.url;
    return () => { alive = false; };
  }, [slide.url]);

  // Typewriter
  useEffect(() => {
    if (!ready) return;
    setShown(0);
    let i = 0;
    const id = window.setInterval(() => {
      i++;
      setShown(i);
      if (full[i - 1] && full[i - 1] !== ' ') blip();
      if (i >= full.length) window.clearInterval(id);
    }, CHAR_MS);
    return () => window.clearInterval(id);
  }, [idx, full, blip, ready]);

  const advance = () => {
    if (!ready) return;
    if (!done) { setShown(full.length); return; }
    if (idx < SLIDES.length - 1) setIdx(i => i + 1); else onDone();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onDone(); else advance(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div
      onPointerDown={advance}
      className="fixed inset-0 z-[500] flex flex-col items-center justify-center gap-4 bg-black px-4 py-4"
      style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}
    >
      <img
        key={slide.url}
        src={slide.url}
        alt=""
        className="max-h-[50vh] w-auto max-w-[78vw] object-contain transition-opacity duration-500"
        style={{ imageRendering: 'pixelated', opacity: ready ? 1 : 0 }}
      />
      <p className="mx-auto min-h-[5em] w-full max-w-3xl text-left text-[10px] leading-6 text-[#f4e3b2] sm:text-sm sm:leading-8">
        {full.slice(0, shown)}
        <span className="opacity-70">{done ? ' ▼' : '_'}</span>
      </p>
      <button
        onClick={(e) => { e.stopPropagation(); onDone(); }}
        className="absolute right-3 top-3 rounded border-2 border-[#f4e3b2]/60 px-2 py-1 text-[8px] text-[#f4e3b2]/80"
      >
        PULAR
      </button>
      <div className="absolute bottom-2 flex gap-1">
        {SLIDES.map((_, i) => (
          <span key={i} className="h-1.5 w-4" style={{ background: i <= idx ? '#f4e3b2' : '#4a4230' }} />
        ))}
      </div>
    </div>
  );
}
