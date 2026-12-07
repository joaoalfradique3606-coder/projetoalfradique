import { useEffect, useState } from 'react';
import { LevelData, listLevels, listProgress } from '../game/levels';
import { UserProfile } from '../game/accounts';

interface Props {
  currentProfile: UserProfile;
  onSelect: (level: LevelData) => void;
  onBack: () => void;
  onLogout?: () => void;
  onWatchIntro?: () => void;
}

export default function LevelSelect({ currentProfile, onSelect, onBack, onLogout, onWatchIntro }: Props) {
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

  const isUnlocked = (idx: number): boolean => {
    // O ADMIN pode testar qualquer fase sem alterar o progresso salvo.
    if ((currentProfile as any).isAdmin === true) return true;
    if (idx === 0) return true;
    const prev = levels[idx - 1];
    return prev ? completed.has(prev.id) : false;
  };

  return (
    <div style={{ minHeight: '100vh', width: '100%', background: 'linear-gradient(180deg, #0a0e1a, #1a2040)', color: '#fff', padding: 16, fontFamily: '"Public Sans", sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        {onLogout ? <button onClick={onLogout} style={{ padding: '6px 12px', borderRadius: 6, background: '#7f1d1d', color: '#fff', border: 'none', fontWeight: 700, fontSize: 11 }}>SAIR DA CONTA</button> : <button onClick={onBack} style={{ padding: '6px 12px', borderRadius: 6, background: '#374151', color: '#fff', border: 'none', fontWeight: 700, fontSize: 12 }}>← Voltar</button>}
        <h1 style={{ fontSize: 18, fontWeight: 800, color: '#FFD700', letterSpacing: 2 }}>SELECIONAR FASE</h1>
        {(currentProfile as any).isAdmin === true && onWatchIntro ? <button onClick={onWatchIntro} style={{ padding: '6px 10px', borderRadius: 6, background: '#b45309', color: '#fff', border: '2px solid #facc15', fontWeight: 700, fontSize: 10 }}>ASSISTIR INTRO</button> : <div style={{ width: 80 }} />}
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
        {levels.map((lvl, idx) => {
          const unlocked = isUnlocked(idx);
          const done = completed.has(lvl.id);
          return (
            <button
              key={lvl.id}
              onClick={() => unlocked && onSelect(lvl)}
              disabled={!unlocked}
              style={{
                padding: 14, borderRadius: 10,
                background: done ? 'linear-gradient(180deg, #16a34a, #15803d)' : unlocked ? 'linear-gradient(180deg, #2563eb, #1d4ed8)' : '#1f2937',
                border: unlocked ? '2px solid #FFD700' : '2px solid transparent',
                color: '#fff', cursor: unlocked ? 'pointer' : 'not-allowed', opacity: unlocked ? 1 : 0.5,
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
              }}
            >
              <span style={{ fontSize: 22 }}>{done ? '⭐' : unlocked ? '▶️' : '🔒'}</span>
              <span style={{ fontSize: 11, color: '#FFD700', fontWeight: 700 }}>FASE {idx + 1}</span>
              <span style={{ fontSize: 10, opacity: 0.85 }}>{lvl.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
