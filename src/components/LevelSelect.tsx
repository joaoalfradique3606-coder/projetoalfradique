import { useEffect, useState } from 'react';
import { LevelData, listLevels, listProgress } from '../game/levels';
import { UserProfile } from '../game/accounts';

interface Props {
  currentProfile: UserProfile;
  onSelect: (level: LevelData) => void;
  onBack: () => void;
}

export default function LevelSelect({ currentProfile, onSelect, onBack }: Props) {
  const [levels, setLevels] = useState<LevelData[]>([]);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [lvls, prog] = await Promise.all([
          listLevels(),
          listProgress(currentProfile.id),
        ]);
        setLevels(lvls);
        setCompleted(prog);
      } catch (e: any) { setErr(e.message); }
      setLoading(false);
    })();
  }, [currentProfile.id]);

  // O level do chefe fica na posição definida pelo editor, mas não consome
  // um número de fase comum nem altera a sequência de desbloqueio.
  const byWorldOrder = [...levels].sort((a, b) => {
    const slotA = (a as any).world_slot ?? a.order_index;
    const slotB = (b as any).world_slot ?? b.order_index;
    return slotA - slotB;
  });
  const isBoss = (level: LevelData) => level.isBossLevel === true || /o corredor/i.test(level.name);
  const regularLevels = byWorldOrder.filter(level => !isBoss(level));
  const bossLevels = byWorldOrder.filter(isBoss);
  const orderedLevels = [...regularLevels.slice(0, 2), ...bossLevels, ...regularLevels.slice(2)];

  const isUnlocked = (level: LevelData): boolean => {
    if ((currentProfile as any).isAdmin === true) return true;
    const index = orderedLevels.indexOf(level);
    const previousLevel = orderedLevels[index - 1];
    if (!previousLevel) return true;
    return completed.has(previousLevel.id);
  };

  return (
    <div style={{ minHeight: '100vh', width: '100%', background: 'linear-gradient(180deg, #0a0e1a, #1a2040)', color: '#fff', padding: 16, fontFamily: '"Public Sans", sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <button onClick={onBack} style={{ padding: '6px 12px', borderRadius: 6, background: '#374151', color: '#fff', border: 'none', fontWeight: 700, fontSize: 12 }}>← Voltar</button>
        <h1 style={{ fontSize: 18, fontWeight: 800, color: '#FFD700', letterSpacing: 2 }}>SELECIONAR FASE</h1>
        <div style={{ width: 80 }} />
      </div>

      {loading && <p style={{ textAlign: 'center', color: '#9ca3af' }}>Carregando...</p>}
      {err && <p style={{ textAlign: 'center', color: '#ef4444' }}>{err}</p>}
      {!loading && levels.length === 0 && (
        <div style={{ textAlign: 'center', color: '#9ca3af', marginTop: 40 }}>
          <p style={{ fontSize: 14 }}>Nenhuma fase criada ainda.</p>
          {currentProfile.id === 'joao' && <p style={{ fontSize: 12, marginTop: 8 }}>Use o "Editor de Fases" para criar.</p>}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12, maxWidth: 700, margin: '0 auto' }}>
        {orderedLevels.map((lvl, idx) => {
          const unlocked = isUnlocked(lvl);
          const done = completed.has(lvl.id);
          return (
            <button
              key={lvl.id}
              onClick={() => unlocked && onSelect(lvl)}
              disabled={!unlocked}
              style={{
                padding: 14, borderRadius: 10,
                background: (lvl.isBossLevel || /o corredor/i.test(lvl.name)) ? 'linear-gradient(180deg, #991b1b, #450a0a)' : done ? 'linear-gradient(180deg, #16a34a, #15803d)' : unlocked ? 'linear-gradient(180deg, #2563eb, #1d4ed8)' : '#1f2937',
                border: unlocked ? '2px solid #FFD700' : '2px solid transparent',
                color: '#fff', cursor: unlocked ? 'pointer' : 'not-allowed', opacity: unlocked ? 1 : 0.5,
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
              }}
            >
              <span style={{ fontSize: 22 }}>{(lvl.isBossLevel || /o corredor/i.test(lvl.name)) ? '☠️' : done ? '⭐' : unlocked ? '▶️' : '🔒'}</span>
              <span style={{ fontSize: 11, color: (lvl.isBossLevel || /o corredor/i.test(lvl.name)) ? '#ff6b6b' : '#FFD700', fontWeight: 700 }}>{(lvl.isBossLevel || /o corredor/i.test(lvl.name)) ? '☠ LEVEL DO CHEFE' : `FASE ${orderedLevels.slice(0, idx + 1).filter(item => !(item.isBossLevel || /o corredor/i.test(item.name))).length}`}</span>
              <span style={{ fontSize: 10, opacity: 0.85 }}>{lvl.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
