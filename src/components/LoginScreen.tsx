import { useState } from 'react';
import { motion } from 'framer-motion';
import { validatePassword, getOrCreateProfile, UserProfile } from '../game/accounts';

interface LoginScreenProps {
  onLogin: (profile: UserProfile) => void;
}

export default function LoginScreen({ onLogin }: LoginScreenProps) {
  const [selectedProfile, setSelectedProfile] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const profiles = [
    { id: 'joao', label: 'João', icon: '🔴', needsPassword: true },
    { id: 'hennry', label: 'Hennry', icon: '🔵', needsPassword: true },
    { id: 'andrey', label: 'Andrey', icon: '🦜', needsPassword: true },
    { id: 'guest', label: 'Visitante', icon: '⚪', needsPassword: false },
  ];

  const profileDisplayName = (id: string) =>
    id === 'joao' ? 'João' : id === 'hennry' ? 'Hennry' : id === 'andrey' ? 'Andrey' : id;

  const handleSelect = (id: string) => {
    if (id === 'guest') {
      onLogin(getOrCreateProfile('guest'));
      return;
    }
    setSelectedProfile(id);
    setPassword('');
    setError('');
  };

  const handleSubmit = () => {
    if (!selectedProfile) return;
    if (validatePassword(selectedProfile, password)) {
      onLogin(getOrCreateProfile(selectedProfile));
    } else {
      setError('Senha incorreta!');
    }
  };

  return (
    <div
      className="flex items-center justify-center"
      style={{
        minHeight: '100vh', width: '100%',
        background: 'linear-gradient(180deg, #0a0e1a 0%, #1a2040 50%, #0a0e1a 100%)',
      }}
    >
      <div className="flex flex-col items-center gap-4 p-4 w-full" style={{ maxWidth: 400 }}>
        {/* Title */}
        <motion.h1
          initial={{ y: -30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-xl sm:text-2xl font-bold tracking-widest text-center"
          style={{
            color: '#FFD700',
            textShadow: '0 0 10px rgba(255, 215, 0, 0.5), 2px 2px 0 #8B6914',
            fontFamily: '"Public Sans", sans-serif',
          }}
        >
          JP E AMIGOS
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-xs sm:text-sm text-center"
          style={{ color: '#8899bb' }}
        >
          Faça login para jogar
        </motion.p>

        {selectedProfile ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col gap-3 w-full p-4 rounded-xl"
            style={{
              background: 'rgba(255,255,255,0.05)',
              border: '2px solid #4a8aee',
            }}
          >
            <span className="text-sm text-center" style={{ color: '#aab' }}>
              Senha para {profileDisplayName(selectedProfile)}:
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              className="px-4 py-3 rounded-lg text-center text-lg tracking-widest"
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.15)',
                color: '#fff', outline: 'none',
              }}
              autoFocus
              placeholder="***"
            />
            {error && <span className="text-xs text-center" style={{ color: '#ff6b6b' }}>{error}</span>}
            <div className="flex gap-2">
              <button
                onClick={() => { setSelectedProfile(null); setError(''); }}
                className="flex-1 px-3 py-2.5 rounded-lg text-sm font-bold"
                style={{ background: 'rgba(255,255,255,0.08)', color: '#aaa' }}
              >
                VOLTAR
              </button>
              <button
                onClick={handleSubmit}
                className="flex-1 px-3 py-2.5 rounded-lg text-sm font-bold"
                style={{ background: '#4a8aee', color: '#fff' }}
              >
                ENTRAR
              </button>
            </div>
          </motion.div>
        ) : (
          <div className="flex flex-col gap-2 w-full">
            {profiles.map((p, i) => (
              <motion.button
                key={p.id}
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.1 * i }}
                onClick={() => handleSelect(p.id)}
                className="w-full px-4 py-3 rounded-xl text-left font-bold flex items-center gap-3 transition-all active:scale-[0.98]"
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  color: '#ddd',
                  border: '2px solid rgba(255,255,255,0.1)',
                  fontSize: '0.9rem',
                }}
              >
                <span className="text-xl">{p.icon}</span>
                <span>{p.label}</span>
                {!p.needsPassword && <span className="text-xs ml-auto" style={{ color: 'rgba(255,255,255,0.3)' }}>sem save</span>}
                {p.needsPassword && <span className="text-xs ml-auto" style={{ color: 'rgba(255,255,255,0.3)' }}>🔒</span>}
              </motion.button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
