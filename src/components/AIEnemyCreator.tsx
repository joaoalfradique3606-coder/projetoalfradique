import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { AIEnemyDef, listAIEnemies, upsertAIEnemy, deleteAIEnemy, nextFreeChar } from '../game/aiEnemies';
import { AIEnemySpec } from '../game/types';

interface Props { onClose: () => void; }

interface ChatMsg { role: 'user' | 'assistant'; content: string }

export default function AIEnemyCreator({ onClose }: Props) {
  const [enemies, setEnemies] = useState<AIEnemyDef[]>([]);
  const [editing, setEditing] = useState<AIEnemyDef | null>(null);
  const [history, setHistory] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [refImages, setRefImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [previewSpec, setPreviewSpec] = useState<AIEnemySpec | null>(null);
  const [previewSprite, setPreviewSprite] = useState<string>('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setEnemies(listAIEnemies()); }, []);

  function startNew() {
    setEditing(null);
    setHistory([]);
    setPreviewSpec(null);
    setPreviewSprite('');
    setRefImages([]);
    setInput('');
    setError('');
  }

  function loadEnemy(e: AIEnemyDef) {
    setEditing(e);
    setHistory(e.history || []);
    setPreviewSpec(e.spec);
    setPreviewSprite(e.spriteUrl);
    setRefImages([]);
    setInput('');
    setError('');
  }

  async function onPickFiles(files: FileList | null) {
    if (!files) return;
    const arr: string[] = [];
    for (const f of Array.from(files).slice(0, 3)) {
      arr.push(await new Promise<string>((res) => {
        const r = new FileReader();
        r.onload = () => res(r.result as string);
        r.readAsDataURL(f);
      }));
    }
    setRefImages(arr);
  }

  async function generate() {
    if (!input.trim()) return;
    setLoading(true); setError('');
    const userMsg: ChatMsg = { role: 'user', content: input };
    try {
      const { data, error: err } = await supabase.functions.invoke('ai-create-enemy', {
        body: {
          history,
          userMessage: input,
          previousSpec: previewSpec,
          referenceImages: refImages,
        },
      });
      if (err) throw err;
      if ((data as any).error) throw new Error((data as any).error);
      const { spec, spriteUrl, assistantReply } = data as any;
      setPreviewSpec(spec);
      setPreviewSprite(spriteUrl);
      setHistory([...history, userMsg, { role: 'assistant', content: assistantReply }]);
      setInput('');
      setRefImages([]);
    } catch (e: any) {
      setError(e.message || 'Erro ao gerar');
    } finally {
      setLoading(false);
    }
  }

  function saveEnemy() {
    if (!previewSpec || !previewSprite) return;
    const id = editing?.id || `ai_${Date.now()}`;
    const char = editing?.char || nextFreeChar();
    if (!char) { setError('Limite de 9 inimigos IA atingido. Apague algum.'); return; }
    const def: AIEnemyDef = {
      id, char, spec: previewSpec, spriteUrl: previewSprite,
      createdAt: editing?.createdAt || Date.now(),
      history,
    };
    upsertAIEnemy(def);
    setEnemies(listAIEnemies());
    setEditing(def);
  }

  function removeEnemy(id: string) {
    if (!confirm('Apagar este inimigo IA?')) return;
    deleteAIEnemy(id);
    setEnemies(listAIEnemies());
    if (editing?.id === id) startNew();
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 10000,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12,
    }}>
      <div style={{
        width: '100%', maxWidth: 900, maxHeight: '92vh', background: '#0f172a',
        border: '2px solid #FFD700', borderRadius: 12, color: '#fff',
        fontFamily: '"Public Sans", sans-serif', display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderBottom: '1px solid #334155' }}>
          <h2 style={{ fontSize: 18, fontWeight: 800, color: '#FFD700' }}>🤖 IA: Criar Inimigo</h2>
          <button onClick={onClose} style={btn('#dc2626')}>✕ Fechar</button>
        </div>

        <div style={{ display: 'flex', gap: 8, padding: 10, flexWrap: 'wrap', borderBottom: '1px solid #334155' }}>
          <button onClick={startNew} style={btn('#2563eb')}>+ Novo</button>
          {enemies.map(e => (
            <div key={e.id} style={{ display: 'flex', alignItems: 'center', gap: 4, background: editing?.id === e.id ? '#FFD700' : '#1f2937', borderRadius: 6, padding: '4px 8px', color: editing?.id === e.id ? '#000' : '#fff' }}>
              <img src={e.spriteUrl} alt="" style={{ width: 24, height: 24, imageRendering: 'pixelated' }} />
              <button onClick={() => loadEnemy(e)} style={{ background: 'none', border: 'none', color: 'inherit', fontWeight: 700, cursor: 'pointer' }}>
                [{e.char}] {e.spec.name}
              </button>
              <button onClick={() => removeEnemy(e.id)} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}>🗑</button>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
          {/* Chat */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', borderRight: '1px solid #334155' }}>
            <div style={{ flex: 1, overflowY: 'auto', padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {history.length === 0 && (
                <p style={{ color: '#9ca3af', fontSize: 12 }}>
                  Descreva o inimigo: aparência, comportamento (anda, pula, atira, voa), tamanho, etc.
                  Ex: "Crie um morcego roxo que voa e atira bolas de fogo verdes a cada 2 segundos."
                </p>
              )}
              {history.map((m, i) => (
                <div key={i} style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  background: m.role === 'user' ? '#2563eb' : '#1f2937',
                  padding: '6px 10px', borderRadius: 8, maxWidth: '85%', fontSize: 12,
                  whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                }}>{m.content}</div>
              ))}
              {loading && <p style={{ color: '#FFD700', fontSize: 12 }}>⏳ Gerando inimigo + sprite (Gemini Pro)…</p>}
              {error && <p style={{ color: '#dc2626', fontSize: 12 }}>❌ {error}</p>}
            </div>
            <div style={{ padding: 10, borderTop: '1px solid #334155' }}>
              {refImages.length > 0 && (
                <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                  {refImages.map((src, i) => <img key={i} src={src} style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 4 }} />)}
                  <button onClick={() => setRefImages([])} style={{ ...btn('#374151'), fontSize: 10 }}>Limpar</button>
                </div>
              )}
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !loading) generate(); }}
                  placeholder={previewSpec ? 'Diga o que mudar…' : 'Descreva o inimigo…'}
                  style={{ flex: 1, padding: '8px 10px', borderRadius: 6, background: '#1f2937', color: '#fff', border: '1px solid #374151', fontSize: 13 }}
                />
                <button onClick={() => fileRef.current?.click()} style={btn('#374151')}>📎</button>
                <input ref={fileRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={(e) => onPickFiles(e.target.files)} />
                <button onClick={generate} disabled={loading || !input.trim()} style={btn('#16a34a')}>
                  {loading ? '...' : '🎨 Gerar'}
                </button>
              </div>
            </div>
          </div>

          {/* Preview */}
          <div style={{ width: 280, padding: 12, overflowY: 'auto' }}>
            <h3 style={{ fontSize: 13, color: '#FFD700', marginBottom: 8 }}>Preview</h3>
            {previewSprite ? (
              <>
                <div style={{ background: '#1e293b', padding: 12, borderRadius: 8, display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
                  <img src={previewSprite} alt="" style={{
                    width: previewSpec ? Math.min(160, previewSpec.width * 2) : 100,
                    height: previewSpec ? Math.min(160, previewSpec.height * 2) : 100,
                    imageRendering: 'pixelated', objectFit: 'contain',
                  }} />
                </div>
                {previewSpec && (
                  <div style={{ fontSize: 11, color: '#cbd5e1', marginBottom: 8 }}>
                    <div><b>{previewSpec.name}</b></div>
                    <div>Comp: {previewSpec.behaviors.join(', ')}</div>
                    <div>Veloc: {previewSpec.speed} | {previewSpec.width}×{previewSpec.height}px</div>
                    <div>Stomp mata: {previewSpec.killOnStomp ? 'sim' : 'não'}</div>
                  </div>
                )}
                <button onClick={saveEnemy} style={{ ...btn('#16a34a'), width: '100%' }}>
                  {editing ? '💾 Atualizar' : '💾 Salvar no editor'}
                </button>
              </>
            ) : (
              <p style={{ color: '#9ca3af', fontSize: 12 }}>Nenhum inimigo ainda. Descreva acima e clique em Gerar.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function btn(bg: string, color = '#fff'): React.CSSProperties {
  return { padding: '6px 12px', borderRadius: 6, background: bg, color, border: 'none', fontSize: 12, fontWeight: 700, cursor: 'pointer' };
}
