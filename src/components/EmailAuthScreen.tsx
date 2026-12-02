import { useState } from 'react';
import { Crown, Loader2 } from 'lucide-react';
import { signIn, signUp, adminLogin, signInWithGoogle } from '../game/cloudProfile';
import type { CloudProfile } from '../game/cloudProfile';

interface Props { onAuthed: (profile?: CloudProfile) => void; onGuest?: () => void }

export default function EmailAuthScreen({ onAuthed, onGuest }: Props) {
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
    try {
      const r = mode === 'signin' ? await signIn(email.trim(), password) : await signUp(email.trim(), password, name || undefined);
      if (r.error) { setError(r.error.message || 'NÃ£o foi possÃ­vel entrar.'); return; }
      onAuthed();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'NÃ£o foi possÃ­vel conectar ao serviÃ§o de login.');
    } finally { setLoading(false); }
  };

  const submitCrown = async () => {
    setLoading(true); setError('');
    try {
      const r = await adminLogin(crownPw);
      if (r.error) { setError('Senha do administrador incorreta'); return; }
      onAuthed(r.profile ?? undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'NÃ£o foi possÃ­vel abrir o ADMIN.');
    } finally { setLoading(false); }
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
              placeholder="â¢â¢â¢"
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
              onKeyDown={e => e.key === 'Enter' && submit()} placeholder="Senha (mÃ­n. 6)"
              className="rounded bg-black/40 px-3 py-2 text-xs text-white outline-none" />
            <button onClick={submit} disabled={loading || !email || password.length < 6}
              className="rounded bg-gradient-to-b from-sky-400 to-sky-700 px-4 py-2 text-xs text-white disabled:opacity-50">
              {loading ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : (mode === 'signin' ? 'ENTRAR' : 'CRIAR CONTA')}
            </button>
            <div className="my-1 flex items-center gap-2">
              <span className="h-px flex-1 bg-sky-500/30" />
              <span className="text-[8px] text-sky-400">OU</span>
              <span className="h-px flex-1 bg-sky-500/30" />
            </div>
            <button onClick={async () => {
              setLoading(true); setError('');
              try {
                const { error } = await signInWithGoogle();
                if (error) setError(error.message || 'NÃ£o foi possÃ­vel entrar com Google.');
              } catch (e) {
                setError(e instanceof Error ? e.message : 'NÃ£o foi possÃ­vel entrar com Google.');
              } finally { setLoading(false); }
            }} disabled={loading}
              className="flex items-center justify-center gap-2 rounded bg-white px-4 py-2 text-[10px] text-[#1f1f1f] disabled:opacity-60">
              <svg viewBox="0 0 48 48" className="h-4 w-4" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.5 2.6 30.1.5 24 .5 14.6.5 6.5 5.9 2.6 13.8l7.8 6.1C12.3 13.7 17.6 9.5 24 9.5z"/>
                <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.1 5.4-4.5 7l7.1 5.5c4.2-3.8 6.6-9.5 6.6-17z"/>
                <path fill="#FBBC05" d="M10.4 28.1c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-7.8-6.1C1 16.1 0 19.9 0 23.5s1 7.4 2.6 10.7l7.8-6.1z"/>
                <path fill="#34A853" d="M24 47.5c6.1 0 11.3-2 15-5.5l-7.1-5.5c-2 1.3-4.6 2.1-7.9 2.1-6.4 0-11.7-4.2-13.6-10l-7.8 6.1C6.5 42.6 14.6 47.5 24 47.5z"/>
              </svg>
              ENTRAR COM GOOGLE
            </button>
            {onGuest && (
              <button onClick={onGuest}
                className="rounded border-2 border-sky-500/50 px-4 py-2 text-[9px] text-sky-200 hover:bg-sky-500/10">
                JOGAR SEM CONTA
              </button>
            )}
            <span className="text-center text-[7px] leading-3 text-sky-400/70">Sem conta, nada Ã© salvo</span>
            <button onClick={() => { setMode(m => m === 'signin' ? 'signup' : 'signin'); setError(''); }}
              className="text-[9px] text-sky-300 hover:text-yellow-300">
              {mode === 'signin' ? 'NÃ£o tem conta? Criar uma' : 'JÃ¡ tem conta? Entrar'}
            </button>
          </div>
        )}

        {error && <div className="mt-3 text-center text-[9px] text-red-400">{error}</div>}
      </div>
    </div>
  );
}
