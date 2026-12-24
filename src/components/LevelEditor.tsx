import { useState, useEffect, useRef } from 'react';
import { LevelData, listLevels, createLevel, updateLevel, deleteLevel } from '../game/levels';
import { CITY_MAP_URL, MAP_W, MAP_H } from '../game/worldMap';
import { saveTaxiStop } from '../game/cityTransit';
import AIEnemyCreator from './AIEnemyCreator';
import { listAIEnemies, AIEnemyDef } from '../game/aiEnemies';
import type { TimeOfDay } from '../game/types';
import { Button } from './ui/button';
import shadowManSpriteUrl from '../assets/enemies/shadow-man.png';

type Tool = string;

interface Props { onBack: () => void; }



const TOOLS: { id: Tool; label: string; emoji: string; color: string }[] = [
  { id: '.', label: 'Apagar', emoji: '⬜', color: '#374151' },
  { id: 'G', label: 'Grama (Marrom)', emoji: '🟫', color: '#8B6530' },
  { id: 'B', label: 'Pedra/Tijolo', emoji: '🧱', color: '#B85C3A' },
  { id: '?', label: 'Bloco ?', emoji: '❓', color: '#D4A020' },
  { id: 'c', label: 'Moeda', emoji: '🪙', color: '#FFD700' },
  { id: 'M', label: 'Mola', emoji: '🪀', color: '#3b82f6' },
  { id: 'X', label: 'Espinhos', emoji: '🔺', color: '#6b7280' },
  { id: 'g', label: 'Gato (Inimigo)', emoji: '🐱', color: '#a855f7' },
  { id: 'V', label: 'Carro (Empurra)', emoji: '🚗', color: '#dc2626' },
  { id: 'R', label: 'Gato Vermelho (Pula)', emoji: '🔴', color: '#b91c1c' },
  { id: 'Y', label: 'Gato Amarelo (Voa)', emoji: '🟡', color: '#ca8a04' },
  { id: 'Z', label: 'Gato Robô (Laser)', emoji: '🤖', color: '#4c1d95' },
  { id: 'U', label: 'Gato Azul (Empurra)', emoji: '🔵', color: '#2563eb' },
  { id: 'D', label: 'Gato Verde (Disco/Laser)', emoji: '🟢', color: '#16a34a' },
  { id: 'W', label: 'Gato Branco (Foguete)', emoji: '⚪', color: '#e5e7eb' },
  { id: 'Q', label: 'Gato Perfurador (Impacto)', emoji: '🟤', color: '#92400e' },
  { id: 'N', label: 'Homem Sombrio (Fumaça)', emoji: '👤', color: '#111827' },
  { id: 'O', label: 'Homem Sombrio 2 (Observador)', emoji: '👁️', color: '#4c1d95' },
  { id: 'J', label: 'Homem Sombrio 3 (Queda)', emoji: '⬇️', color: '#7f1d1d' },
  { id: '&', label: 'Chefe cinza (15 pulos e mira)', emoji: '⬜', color: '#6b7280' },
  { id: '@', label: 'Marcação do Observador', emoji: '⚠️', color: '#b91c1c' },
  { id: 'K', label: 'Chefe (Caveira)', emoji: '💀', color: '#111827' },
  { id: 'L', label: 'Gato-Rei (Caveirinha Verde)', emoji: '☠️', color: '#22c55e' },
  { id: '%', label: 'Gato Laranja (gatilho da cena e da luta)', emoji: '🟠', color: '#f97316' },
  { id: 'h', label: 'Gatilho invisível (Chefe Muralha)', emoji: '🌪️', color: '#312e81' },
  { id: 'E', label: 'Chefe Pássaro (Caveira Rosa)', emoji: '💀', color: '#db2777' },
  { id: 'I', label: 'Papagaio Tornado (Chefe)', emoji: '🌪️', color: '#111827' },
  { id: 'H', label: 'Ninho com ovo (filhote após 6 pisadas)', emoji: '🪺', color: '#a16207' },
  { id: '*', label: 'Estrela (Fim)', emoji: '⭐', color: '#fbbf24' },
  { id: 'S', label: 'Início Jogador', emoji: '🚩', color: '#22c55e' },
];

const DEFAULT_W = 60;
const DEFAULT_H = 20;

function emptyMap(w: number, h: number): string[] {
  return Array.from({ length: h }, () => '.'.repeat(w));
}

function setCell(map: string[], r: number, c: number, ch: string): string[] {
  if (r < 0 || r >= map.length) return map;
  const row = map[r];
  if (c < 0 || c >= row.length) return map;
  const newRow = row.substring(0, c) + ch + row.substring(c + 1);
  const next = [...map];
  next[r] = newRow;
  return next;
}

const SPIKE_CHARS = new Set(['X', '>', 'x', '<']);
const SPIKE_ARROWS: Record<string, string> = { X: '↑', '>': '→', x: '↓', '<': '←' };

function isRobotChar(ch: string | undefined): boolean {
  return ch === 'Z' || ch === 'z';
}

function isGreenCatChar(ch: string | undefined): boolean {
  return ch === 'D' || ch === 'd';
}

function directionArrow(ch: string): string | undefined {
  if (isSpikeChar(ch)) return SPIKE_ARROWS[ch];
  if (ch === 'Z') return '←';
  if (ch === 'z') return '→';
  if (isGreenCatChar(ch)) return '↓';
  return undefined;
}

function isSpikeChar(ch: string | undefined): boolean {
  return !!ch && SPIKE_CHARS.has(ch);
}

function nextSpikeChar(ch: string): string {
  const order = ['X', '>', 'x', '<'];
  return order[(order.indexOf(ch) + 1) % order.length];
}

// Ensure 'S' and '*' are unique
function placeUnique(map: string[], r: number, c: number, ch: string): string[] {
  let next = map.map(row => row.split('').map(x => (x === ch ? '.' : x)).join(''));
  return setCell(next, r, c, ch);
}

export default function LevelEditor({ onBack }: Props) {
  const [levels, setLevels] = useState<LevelData[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('Nova Fase');
  const [map, setMap] = useState<string[]>(emptyMap(DEFAULT_W, DEFAULT_H));
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('day');
  const [worldSlot, setWorldSlot] = useState<number | null>(null);
  const [isBossLevel, setIsBossLevel] = useState(false);
  const [worldPos, setWorldPos] = useState<{ x: number; y: number } | null>(null);
  const [roulettePos, setRoulettePos] = useState<{ x: number; y: number } | null>(null);
  const [taxiMode, setTaxiMode] = useState(false);
  const [rouletteMode, setRouletteMode] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [tool, setTool] = useState<Tool>('G');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [paintMode, setPaintMode] = useState(false);
  const [panMode, setPanMode] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const panStartRef = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const lastPaintRef = useRef<{ r: number; c: number } | null>(null);
  const [baseCellSize, setBaseCellSize] = useState(20);
  const [zoom, setZoom] = useState(1);
  const [showAI, setShowAI] = useState(false);
  const [aiEnemies, setAiEnemies] = useState<AIEnemyDef[]>([]);
  useEffect(() => { setAiEnemies(listAIEnemies()); }, [showAI]);


  useEffect(() => { refresh(); }, []);
  useEffect(() => {
    try {
      const raw = localStorage.getItem('jp-roulette-pos');
      if (raw) setRoulettePos(JSON.parse(raw));
    } catch { /* storage unavailable */ }
  }, []);
  useEffect(() => {
    const calc = () => {
      const w = containerRef.current?.clientWidth || 600;
      setBaseCellSize(Math.max(12, Math.min(28, Math.floor((w - 20) / map[0].length))));
    };
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, [map]);

  async function refresh() {
    try {
      const data = await listLevels();
      setLevels(data);
    } catch (e: any) {
      setMsg('Erro: ' + e.message);
    }
  }

  function newLevel() {
    setEditingId(null);
    setName(`Fase ${levels.length + 1}`);
    setMap(emptyMap(DEFAULT_W, DEFAULT_H));
    setTimeOfDay('day');
    setWorldSlot(null);
    setIsBossLevel(false);
    setWorldPos(null);
  }

  function loadLevel(lvl: LevelData) {
    setEditingId(lvl.id);
    setName(lvl.name);
    setMap(lvl.map_data);
    setTimeOfDay((lvl.time_of_day as any) || 'day');
    setWorldSlot((lvl as any).world_slot ?? null);
    setIsBossLevel(lvl.isBossLevel === true || /o corredor/i.test(lvl.name));
    const wx = (lvl as any).world_x, wy = (lvl as any).world_y;
    setWorldPos(wx != null && wy != null ? { x: Number(wx), y: Number(wy) } : null);
  }

  async function exportLevelData() {
    try {
      const localRaw = localStorage.getItem('jp-friends-custom-levels-v1');
      let localLevels: unknown = [];
      try { localLevels = localRaw ? JSON.parse(localRaw) : []; } catch { localLevels = { unreadableRaw: localRaw }; }
      const visibleLevels = await listLevels();
      const backup = { exportedAt: new Date().toISOString(), source: 'level-editor-export', localStorageKey: 'jp-friends-custom-levels-v1', localLevels, visibleLevels };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'backup-fases-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setMsg('Backup das fases exportado! Envie o arquivo aqui.');
    } catch (e: any) { setMsg('Não foi possível exportar: ' + (e?.message || 'erro desconhecido')); }
  }
  async function save() {
    if (!map.some(r => r.includes('S'))) { setMsg('Coloque o início do jogador (🚩)'); return; }
    if (!map.some(r => r.includes('*'))) { setMsg('Coloque a estrela final (⭐)'); return; }
    setSaving(true); setMsg(editingId ? 'Atualizando fase…' : 'Salvando fase…');
    try {
      const payload = {
        name, width: map[0].length, height: map.length, map_data: map, time_of_day: timeOfDay, world_slot: worldSlot,
        world_x: worldPos ? Math.round(worldPos.x) : null, world_y: worldPos ? Math.round(worldPos.y) : null,
        isBossLevel,
        order_index: editingId ? (levels.find(l => l.id === editingId)?.order_index ?? levels.length) : levels.length,
      };
      let savedLocally = false;
      if (editingId) {
        const updated = await updateLevel(editingId, payload);
        savedLocally = updated.localOnly === true;
      }
      else {
        const created = await createLevel(payload);
        setEditingId(created.id);
        savedLocally = created.id.startsWith('local-');
      }
      setMsg(savedLocally ? 'Salvo neste dispositivo ✓ (servidor demorou)' : 'Salvo na nuvem! ✓');
      void refresh();
    } catch (e: any) { setMsg('Erro: ' + e.message); }
    setSaving(false);
  }

  async function remove() {
    if (!editingId) return;
    if (!confirm('Apagar esta fase?')) return;
    await deleteLevel(editingId);
    setEditingId(null);
    newLevel();
    refresh();
  }

  function paint(r: number, c: number) {
    if (tool === 'S' || tool === '*') setMap(m => placeUnique(m, r, c, tool));
    else if (tool === 'J') setMap(m => {
      let next = setCell(m, r, c, 'J');
      if (c >= 10) next = setCell(next, r, c - 10, '@');
      return next;
    });
    else setMap(m => setCell(m, r, c, tool));
  }

  function rotateSpikeGroup(r: number, c: number) {
    if (!isSpikeChar(map[r]?.[c])) return;
    const found = new Set<string>();
    const queue: Array<[number, number]> = [[r, c]];
    while (queue.length) {
      const [cr, cc] = queue.shift()!;
      const key = `${cr}:${cc}`;
      if (found.has(key) || !isSpikeChar(map[cr]?.[cc])) continue;
      found.add(key);
      queue.push([cr - 1, cc], [cr + 1, cc], [cr, cc - 1], [cr, cc + 1]);
    }
    const rotated = nextSpikeChar(map[r][c]);
    setMap(current => {
      const next = [...current];
      found.forEach(key => {
        const [rr, cc] = key.split(':').map(Number);
        next[rr] = next[rr].substring(0, cc) + rotated + next[rr].substring(cc + 1);
      });
      return next;
    });
  }

  function resize(dw: number, dh: number) {
    const newW = Math.max(20, Math.min(200, map[0].length + dw));
    const newH = Math.max(10, Math.min(40, map.length + dh));
    const next: string[] = [];
    for (let r = 0; r < newH; r++) {
      const old = map[r] || '.'.repeat(newW);
      next.push((old + '.'.repeat(Math.max(0, newW - old.length))).substring(0, newW));
    }
    setMap(next);
  }

  const cellSize = Math.max(8, Math.round(baseCellSize * zoom));

  function startPainting(r: number, c: number, e?: React.PointerEvent) {
    e?.preventDefault();
    if (panMode) {
      const container = containerRef.current;
      if (container && e) {
        container.setPointerCapture(e.pointerId);
        panStartRef.current = { x: e.clientX, y: e.clientY, left: container.scrollLeft, top: container.scrollTop };
      }
      return;
    }
    if (tool !== '.' && isSpikeChar(map[r]?.[c])) {
      rotateSpikeGroup(r, c);
      return;
    }
    if (tool !== '.' && isRobotChar(map[r]?.[c])) {
      setMap(m => setCell(m, r, c, m[r][c] === 'Z' ? 'z' : 'Z'));
      return;
    }
    if (tool !== '.' && isGreenCatChar(map[r]?.[c])) {
      setMap(m => setCell(m, r, c, m[r][c] === 'D' ? 'd' : 'D'));
      return;
    }
    setPaintMode(true);
    lastPaintRef.current = { r, c };
    paint(r, c);
  }

  function paintFromPointer(e: React.PointerEvent<HTMLDivElement>) {
    if (panMode) {
      const start = panStartRef.current;
      const container = containerRef.current;
      if (start && container) {
        container.scrollLeft = start.left - (e.clientX - start.x);
        container.scrollTop = start.top - (e.clientY - start.y);
      }
      return;
    }
    if (!paintMode) return;
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const c = Math.floor((e.clientX - rect.left + container.scrollLeft - 6) / cellSize);
    const r = Math.floor((e.clientY - rect.top + container.scrollTop - 6) / cellSize);
    if (r < 0 || r >= map.length || c < 0 || c >= map[0].length) return;
    if (lastPaintRef.current?.r === r && lastPaintRef.current?.c === c) return;
    lastPaintRef.current = { r, c };
    paint(r, c);
  }

  function finishPointer(e?: React.PointerEvent<HTMLDivElement>) {
    setPaintMode(false);
    lastPaintRef.current = null;
    panStartRef.current = null;
    if (e && containerRef.current?.hasPointerCapture(e.pointerId)) containerRef.current.releasePointerCapture(e.pointerId);
  }

  useEffect(() => {
    const release = () => {
      setPaintMode(false);
      lastPaintRef.current = null;
      panStartRef.current = null;
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('blur', release);
    return () => {
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('blur', release);
    };
  }, []);

  return (
    <div style={{ height: '100dvh', minHeight: '100vh', width: '100%', maxWidth: '100vw', boxSizing: 'border-box', overflowX: 'hidden', overflowY: 'auto', overscrollBehaviorY: 'auto', WebkitOverflowScrolling: 'touch', background: 'linear-gradient(180deg, #0a0e1a, #1a2040)', color: '#fff', padding: '12px 8px 80px', fontFamily: '"Public Sans", sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <button onClick={onBack} style={btn('#374151')}>← Voltar</button>
        <h1 style={{ fontSize: 18, fontWeight: 800, color: '#FFD700' }}>EDITOR DE FASES</h1>
        <div style={{ width: 80 }} />
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
        <button onClick={newLevel} style={btn('#2563eb')}>+ Nova</button>
        {levels.map((l, i) => (
          <button key={l.id} onClick={() => loadLevel(l)} style={btn(editingId === l.id ? '#FFD700' : '#1f2937', editingId === l.id ? '#000' : '#fff')}>
            {l.isBossLevel || /o corredor/i.test(l.name) ? '☠ CHEFE' : `#${levels.slice(0, i + 1).filter(item => !(item.isBossLevel || /o corredor/i.test(item.name))).length}`} {l.name}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8, flexWrap: 'wrap' }}>
        <input value={name} onChange={(e) => setName(e.target.value)} style={{ padding: '6px 10px', borderRadius: 6, background: '#1f2937', color: '#fff', border: '1px solid #374151' }} />
        <button onClick={() => setIsBossLevel(value => !value)} style={btn(isBossLevel ? '#991b1b' : '#374151')}>{isBossLevel ? '☠ LEVEL DO CHEFE (ATIVO)' : '☠ Marcar como level do chefe'}</button>
        <button onClick={save} disabled={saving} style={btn(saving ? '#a16207' : '#16a34a')}>{saving ? '⏳ Salvando…' : '💾 Salvar'}</button>
        {editingId && <button onClick={remove} style={btn('#dc2626')}>🗑 Apagar</button>}
        <button onClick={() => setShowAI(true)} style={btn('#9333ea')}>🤖 IA Inimigos</button>
        <button onClick={exportLevelData} style={btn('#0369a1')}>📦 Exportar backup</button>
        <button onClick={() => resize(-10, 0)} style={btn('#374151')}>← W</button>
        <button onClick={() => resize(10, 0)} style={btn('#374151')}>W →</button>
        <button onClick={() => resize(0, -2)} style={btn('#374151')}>↑ H</button>
        <button onClick={() => resize(0, 2)} style={btn('#374151')}>H ↓</button>
        <span style={{ fontSize: 11, color: '#9ca3af' }}>{map[0].length}×{map.length}</span>
        <div className="flex flex-wrap items-center gap-1">
          <span style={{ fontSize: 11, color: '#9ca3af' }}>Horário:</span>
          {([['day', '☀️ Dia'], ['sunset', '🌅 Pôr do sol'], ['night', '🌙 Noite'], ['green_sky', '🌌 Céu verde']] as const).map(([id, lbl]) => (
            <Button key={id} size="sm" variant="outline" onClick={() => setTimeOfDay(id)} aria-pressed={timeOfDay === id}
              className={`level-time level-time-${id} ${timeOfDay === id ? 'is-active' : ''}`}>{lbl}</Button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <span style={{ fontSize: 11, color: '#9ca3af' }}>Ponto no mundo:</span>
          <button onClick={() => setWorldSlot(null)} style={{
            padding: '6px 10px', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontWeight: 700,
            border: worldSlot === null ? '2px solid #FFD700' : '2px solid transparent', background: '#374151', color: '#fff',
          }}>Auto</button>
          <input type="number" min={1} value={worldSlot ?? ''} placeholder="Nº" aria-label="Número da fase no mundo"
            onChange={e => setWorldSlot(e.target.value ? Math.max(1, parseInt(e.target.value)) : null)}
            style={{ width: 56, padding: '5px 6px', borderRadius: 6, fontSize: 12 }} />
          <button onClick={() => setShowMapPicker(true)} style={btn('#0ea5e9')}>🗺 Escolher no mapa</button>
          {worldPos && (
            <span style={{ fontSize: 11, color: '#22c55e' }}>
              ({Math.round(worldPos.x)}, {Math.round(worldPos.y)})
              <button onClick={() => setWorldPos(null)} style={{ ...btn('#dc2626'), marginLeft: 6 }}>x</button>
            </span>
          )}
        </div>
        {msg && <span style={{ fontSize: 12, color: '#FFD700' }}>{msg}</span>}
      </div>

      {/* Palette */}
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', overflow: 'visible', marginBottom: 10, padding: 6, background: 'rgba(0,0,0,0.3)', borderRadius: 8, maxWidth: '100%' }}>

        {TOOLS.map(t => (
          <button key={t.id} onClick={() => setTool(t.id)} title={t.label} style={{
            padding: '5px 7px', borderRadius: 6, border: tool === t.id ? '2px solid #FFD700' : '2px solid transparent',
            background: t.color, color: '#fff', fontSize: 11, fontWeight: 700, cursor: 'pointer',
          }}>
            {t.id === 'N' || t.id === 'O' ? <img src={shadowManSpriteUrl} alt="" style={{ width: 22, height: 30, objectFit: 'contain', imageRendering: 'pixelated', verticalAlign: 'middle', filter: t.id === 'O' ? 'hue-rotate(245deg) saturate(2)' : undefined }} /> : t.emoji} <span style={{ fontSize: 9 }}>{t.id === 'N' ? 'N Sombrio' : t.id === 'O' ? 'O Observador' : t.id === 'A' ? 'A Laranja' : t.id === 'E' ? 'E Rosa' : t.label.split(' ')[0]}</span>
          </button>
        ))}
        {aiEnemies.map(e => (
          <button key={e.id} onClick={() => setTool(e.char)} title={e.spec.name} style={{
            padding: '4px 8px', borderRadius: 6, border: tool === e.char ? '2px solid #FFD700' : '2px solid #9333ea',
            background: '#1f2937', color: '#fff', fontSize: 11, fontWeight: 700, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 4,
          }}>
            <img src={e.spriteUrl} style={{ width: 20, height: 20, imageRendering: 'pixelated' }} alt="" />
            [{e.char}] {e.spec.name}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap', marginBottom: 8, padding: '6px 8px', borderRadius: 8, background: 'rgba(15,23,42,0.9)' }}>
        <span style={{ fontSize: 12, color: '#cbd5e1' }}>Zoom: {Math.round(zoom * 100)}%</span>
        <div style={{ display: 'flex', gap: 5 }}>
          <button onClick={(e) => { e.stopPropagation(); setPaintMode(false); setPanMode(false); lastPaintRef.current = null; panStartRef.current = null; }} style={btn(!panMode ? '#16a34a' : '#475569')}>✎ Pintar</button>
          <button onClick={(e) => { e.stopPropagation(); setPaintMode(false); setPanMode(true); lastPaintRef.current = null; panStartRef.current = null; }} style={btn(panMode ? '#0ea5e9' : '#475569')}>✋ Navegar</button>
          <button onClick={() => setZoom(z => Math.max(0.5, Number((z - 0.25).toFixed(2))))} style={btn('#475569')}>−</button>
          <button onClick={() => setZoom(1)} style={btn('#475569')}>100%</button>
          <button onClick={() => setZoom(z => Math.min(2.5, Number((z + 0.25).toFixed(2))))} style={btn('#475569')}>+</button>
          <button onClick={() => containerRef.current?.scrollTo({ left: 0, top: 0, behavior: 'smooth' })} style={btn('#0ea5e9')}>⌂ Início</button>
        </div>
        <span style={{ fontSize: 10, color: '#94a3b8' }}>{panMode ? 'Arraste o mapa para qualquer direção' : 'Segure e arraste para pintar blocos'}</span>
      </div>

      {showAI && <AIEnemyCreator onClose={() => setShowAI(false)} />}


      {showMapPicker && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 60, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 12, gap: 8 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
            <span style={{ fontSize: 12, color: '#ffe9a8' }}>Toque no mapa para colocar a FASE {worldSlot ?? '?'}</span>
            <input type="number" min={1} value={worldSlot ?? ''} placeholder="Nº" aria-label="Número da fase"
              onChange={e => setWorldSlot(e.target.value ? Math.max(1, parseInt(e.target.value)) : null)}
              style={{ width: 56, padding: '5px 6px', borderRadius: 6, fontSize: 12 }} />
            <button onClick={() => { setTaxiMode(m => !m); setRouletteMode(false); }} style={btn(taxiMode ? '#ca8a04' : '#854d0e')}>🚕 {taxiMode ? 'Toque p/ táxi' : 'Posicionar táxi'}</button>
            <button onClick={() => { setRouletteMode(m => !m); setTaxiMode(false); }} style={btn(rouletteMode ? '#a855f7' : '#6b21a8')}>❓ {rouletteMode ? 'Toque p/ roleta' : 'Posicionar roleta'}</button>
            <button onClick={() => setShowMapPicker(false)} style={btn('#16a34a')}>OK</button>
          </div>
          <div style={{ position: 'relative', maxWidth: '95vw', maxHeight: '80vh' }}>
            <img src={CITY_MAP_URL} alt="Mapa da cidade" onClick={(e) => {
              const r = (e.target as HTMLImageElement).getBoundingClientRect();
              const x = ((e.clientX - r.left) / r.width) * MAP_W;
              const y = ((e.clientY - r.top) / r.height) * MAP_H;
              if (taxiMode) {
                saveTaxiStop({ x, y }).then(() => { setMsg('Táxi posicionado ✓'); setTaxiMode(false); }).catch((err: any) => setMsg(err.message));
                return;
              }
              if (rouletteMode) {
                const point = { x, y };
                setRoulettePos(point);
                try { localStorage.setItem('jp-roulette-pos', JSON.stringify(point)); } catch {}
                setRouletteMode(false);
                setMsg('Roleta posicionada ✓');
                return;
              }
              setWorldPos({ x, y });
              if (worldSlot === null) setWorldSlot(levels.length + 1);
            }} style={{ display: 'block', maxWidth: '95vw', maxHeight: '80vh', cursor: 'crosshair', borderRadius: 8 }} />
            {worldPos && (
              <div style={{
                position: 'absolute', left: `${(worldPos.x / MAP_W) * 100}%`, top: `${(worldPos.y / MAP_H) * 100}%`,
                transform: 'translate(-50%,-50%)', width: 26, height: 26, borderRadius: '50%',
                background: '#e0392b', border: '3px solid #fff', color: '#fff', fontSize: 12, fontWeight: 800,
                display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none',
              }}>{worldSlot ?? 1}</div>
            )}
            {roulettePos && (
              <div style={{
                position: 'absolute', left: `${(roulettePos.x / MAP_W) * 100}%`, top: `${(roulettePos.y / MAP_H) * 100}%`,
                transform: 'translate(-50%,-50%)', width: 30, height: 30, borderRadius: 8,
                background: '#8b2be2', border: '3px solid #f0abfc', color: '#fff', fontSize: 17, fontWeight: 900,
                display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none',
              }}>?</div>
            )}
          </div>
        </div>
      )}

      {/* Grid */}
      <div ref={containerRef} style={{ overflow: 'auto', width: '100%', maxWidth: '100%', height: 'min(58vh, 520px)', overscrollBehavior: 'contain', background: 'linear-gradient(180deg, #1e293b, #334155)', padding: 6, borderRadius: 8, touchAction: 'none', WebkitUserSelect: 'none', userSelect: 'none', cursor: panMode ? 'grab' : 'crosshair' }}
        onPointerMove={paintFromPointer}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        onPointerLeave={() => { /* o pointer capture mantém pintura/apagamento durante o arrasto */ }}
      >
        <div style={{ display: 'inline-block', minWidth: map[0].length * cellSize }}>
          {map.map((row, r) => (
            <div key={r} style={{ display: 'flex', height: cellSize }}>
              {row.split('').map((ch, c) => {
                const t = TOOLS.find(x => x.id === ch) || (isSpikeChar(ch) ? TOOLS.find(x => x.id === 'X') : isRobotChar(ch) ? TOOLS.find(x => x.id === 'Z') : ch === 'd' ? TOOLS.find(x => x.id === 'D') : undefined);
                const ai = aiEnemies.find(e => e.char === ch);
                const arrow = directionArrow(ch);
                const markedGreenCat = ch === 'd';
                const shadowMan = ch === 'N' || ch === 'J';
                return (
                  <div key={c}
                    onPointerDown={(e) => startPainting(r, c, e)}
                    onPointerEnter={(e) => { if (paintMode && !panMode) { e.preventDefault(); paint(r, c); lastPaintRef.current = { r, c }; } }}
                    style={{
                      width: cellSize, height: cellSize,
                      border: '1px solid rgba(255,255,255,0.06)',
                      position: 'relative',
                      overflow: 'visible',
                      zIndex: shadowMan ? 2 : undefined,
                      background: t ? t.color : (ai ? '#1f2937' : 'transparent'),
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: Math.max(8, cellSize - 8), cursor: 'crosshair', userSelect: 'none',
                    }}>
                    {shadowMan ? <img src={shadowManSpriteUrl} alt={ch === 'J' ? 'Homem Sombrio versão 3' : 'Homem Sombrio'} style={{ position: 'absolute', left: '50%', bottom: 0, transform: 'translateX(-50%)', width: cellSize * 1.0875, height: cellSize * 1.45, objectFit: 'contain', imageRendering: 'pixelated', pointerEvents: 'none', filter: ch === 'J' ? 'hue-rotate(320deg) saturate(1.8)' : undefined }} />
                      : ai ? <img src={ai.spriteUrl} style={{ width: '90%', height: '90%', imageRendering: 'pixelated', objectFit: 'contain' }} alt="" />
                      : (ch !== '.' && ch !== 'G' ? (isSpikeChar(ch) ? '🔺' : t?.emoji) : '')}
                    {arrow && <span aria-label={`Virado para ${arrow}`} style={{ position: 'absolute', top: 0, right: 0, minWidth: Math.max(10, Math.round(cellSize * 0.48)), height: Math.max(10, Math.round(cellSize * 0.48)), display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 1px', borderRadius: 3, background: 'rgba(15,23,42,0.9)', color: '#fff', fontSize: Math.max(9, Math.min(14, Math.round(cellSize * 0.55))), lineHeight: 1, fontWeight: 900, textShadow: '0 1px 2px #000', pointerEvents: 'none' }}>{arrow}</span>}
                    {markedGreenCat && <span title="Feixe verde especial: altera somente o laser do gato robô" aria-label="Gato verde especial marcado com caveira" style={{ position: 'absolute', top: 0, left: 0, minWidth: Math.max(10, Math.round(cellSize * 0.48)), height: Math.max(10, Math.round(cellSize * 0.48)), display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 3, background: 'rgba(15,23,42,0.9)', fontSize: Math.max(8, Math.min(12, Math.round(cellSize * 0.45))), lineHeight: 1, pointerEvents: 'none' }}>💀</span>}
                  </div>
                );
              })}

            </div>
          ))}
        </div>
      </div>

      <p style={{ fontSize: 11, color: '#9ca3af', marginTop: 8 }}>
        Pise no ninho 🪺 seis vezes para chocar o filhote; toque em espinhos ou no gato robô para girar; toque no gato verde para alternar a caveira. O feixe do gato verde continua para baixo; marcado com 💀, só o laser do robô atingido ganha alcance até parede ou espinho. Se quiser apagar, selecione ⬜. Use 🚩 para o início e ⭐ para o fim.
      </p>
    </div>
  );
}

function btn(bg: string, color = '#fff'): React.CSSProperties {
  return { padding: '6px 12px', borderRadius: 6, background: bg, color, border: 'none', fontSize: 12, fontWeight: 700, cursor: 'pointer' };
}
