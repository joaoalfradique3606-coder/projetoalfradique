import { useState } from 'react';
import { Crown, Loader2 } from 'lucide-react';
import { signIn, signUp, adminLogin } from '../game/cloudProfile';

interface Props { onAuthed: () => void }

export default function EmailAuthScreen({ onAuthed }: Props) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showCrown, setShowCrown] = useState(false);
  const [crownPw, setCrownPw] = useState('');

  const submit = async () => {
    setLoading(true); setError('');
    const r = mode === 'signin' ? await signIn(email, password) : await signUp(email, password, name || undefined);
    setLoading(false);
    if (r.error) { setError(r.error.message); return; }
    onAuthed();
  };

  const submitCrown = async () => {
    setLoading(true); setError('');
    const r = await adminLogin(crownPw);
    setLoading(false);
    if (r.error) { setError('Senha do administrador incorreta'); return; }
    onAuthed();
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center px-4"
      style={{ background: 'linear-gradient(180deg,#0a0e1a,#1a2040 50%,#0a0e1a)' }}>
      <div className="w-full max-w-sm rounded-xl border-2 border-sky-500/60 bg-[#0a1230]/90 p-5 shadow-[0_0_30px_rgba(56,189,248,0.35)]"
        style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}>
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-sm text-yellow-300" style={{ letterSpacing: '0.1em' }}>
            {showCrown ? 'ADMIN' : mode === 'signin' ? 'ENTRAR' : 'CRIAR CONTA'}
          </h1>
          <button
            title="Administrador"
            onClick={() => { setShowCrown(v => !v); setError(''); }}
            className="rounded p-1.5 text-yellow-300 hover:bg-yellow-400/10"
          >
            <Crown className="h-4 w-4" />
          </button>
        </div>

        {showCrown ? (
          <div className="flex flex-col gap-3">
            <label className="text-[9px] text-sky-300">SENHA</label>
            <input
              autoFocus type="password" value={crownPw}
              onChange={e => setCrownPw(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && submitCrown()}
              className="rounded bg-black/40 px-3 py-2 text-center text-lg tracking-widest text-white outline-none"
              placeholder="•••"
            />
            <button onClick={submitCrown} disabled={loading}
              className="rounded bg-gradient-to-b from-yellow-400 to-amber-600 px-4 py-2 text-xs text-white disabled:opacity-50">
              {loading ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : 'ENTRAR COMO ADMIN'}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {mode === 'signup' && (
              <input value={name} onChange={e => setName(e.target.value)} placeholder="Nome"
                className="rounded bg-black/40 px-3 py-2 text-xs text-white outline-none" />
            )}
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email"
              className="rounded bg-black/40 px-3 py-2 text-xs text-white outline-none" />
            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && submit()} placeholder="Senha (mín. 6)"
              className="rounded bg-black/40 px-3 py-2 text-xs text-white outline-none" />
            <button onClick={submit} disabled={loading || !email || password.length < 6}
              className="rounded bg-gradient-to-b from-sky-400 to-sky-700 px-4 py-2 text-xs text-white disabled:opacity-50">
              {loading ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : (mode === 'signin' ? 'ENTRAR' : 'CRIAR CONTA')}
            </button>
            <button onClick={() => { setMode(m => m === 'signin' ? 'signup' : 'signin'); setError(''); }}
              className="text-[9px] text-sky-300 hover:text-yellow-300">
              {mode === 'signin' ? 'Não tem conta? Criar uma' : 'Já tem conta? Entrar'}
            </button>
          </div>
        )}

        {error && <div className="mt-3 text-center text-[9px] text-red-400">{error}</div>}
      </div>
    </div>
  );
}
