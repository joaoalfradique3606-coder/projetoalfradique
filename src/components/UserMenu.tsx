import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { validatePassword, getOrCreateProfile, UserProfile } from '../game/accounts';

interface UserMenuProps {
  onLogin: (profile: UserProfile) => void;
  currentProfile: UserProfile | null;
  onLogout: () => void;
}

export default function UserMenu({ onLogin, currentProfile, onLogout }: UserMenuProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [showPasswordInput, setShowPasswordInput] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleProfileSelect = (profileId: string) => {
    if (profileId === 'guest') {
      onLogin(getOrCreateProfile('guest'));
      setShowMenu(false);
      return;
    }
    setShowPasswordInput(profileId);
    setPassword('');
    setError('');
  };

  const handlePasswordSubmit = () => {
    if (!showPasswordInput) return;
    if (validatePassword(showPasswordInput, password)) {
      onLogin(getOrCreateProfile(showPasswordInput));
      setShowMenu(false);
      setShowPasswordInput(null);
      setPassword('');
      setError('');
    } else {
      setError('Senha incorreta!');
    }
  };

  if (currentProfile) {
    return (
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-4 py-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)' }}>
          <span className="text-sm" style={{ color: '#FFD700' }}>🪙 {currentProfile.coinBank}</span>
          <span className="text-sm text-white/70">|</span>
          <span className="text-sm text-white font-bold">{currentProfile.name}</span>
        </div>
        <button
          onClick={onLogout}
          className="px-3 py-2 rounded-lg text-xs font-bold text-white/60 hover:text-white/90 transition-colors"
          style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
        >
          SAIR
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setShowMenu(!showMenu)}
        className="px-6 py-2 rounded-lg font-bold tracking-wider text-sm"
        style={{
          background: 'linear-gradient(180deg, #4a6a9a, #3a5a8a)',
          color: '#fff',
          border: '2px solid #5a8aca',
          boxShadow: '0 0 10px rgba(90, 138, 202, 0.3)',
        }}
      >
        👤 USUÁRIO
      </button>

      <AnimatePresence>
        {showMenu && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-full mt-2 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 p-4 rounded-xl"
            style={{
              background: 'linear-gradient(180deg, #1a2040, #0a0e1a)',
              border: '2px solid #4a8aee',
              boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
              minWidth: 220,
            }}
          >
            {showPasswordInput ? (
              <div className="flex flex-col gap-3">
                <span className="text-sm text-white/70 text-center">
                  Senha para {showPasswordInput === 'joao' ? 'João' : 'Hennry'}:
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  onKeyDown={(e) => e.key === 'Enter' && handlePasswordSubmit()}
                  className="px-3 py-2 rounded-lg text-center text-white text-lg tracking-widest"
                  style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)' }}
                  autoFocus
                  placeholder="***"
                />
                {error && <span className="text-xs text-red-400 text-center">{error}</span>}
                <div className="flex gap-2">
                  <button
                    onClick={() => { setShowPasswordInput(null); setError(''); }}
                    className="flex-1 px-3 py-2 rounded-lg text-xs font-bold"
                    style={{ background: 'rgba(255,255,255,0.1)', color: '#aaa' }}
                  >
                    VOLTAR
                  </button>
                  <button
                    onClick={handlePasswordSubmit}
                    className="flex-1 px-3 py-2 rounded-lg text-xs font-bold"
                    style={{ background: '#4a8aee', color: '#fff' }}
                  >
                    ENTRAR
                  </button>
                </div>
              </div>
            ) : (
              <>
                <span className="text-xs text-white/40 text-center mb-1">SELECIONAR PERFIL</span>
                {[
                  { id: 'joao', label: 'João', icon: '🔴' },
                  { id: 'hennry', label: 'Hennry', icon: '🔵' },
                  { id: 'guest', label: 'Convidado', icon: '⚪' },
                ].map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleProfileSelect(p.id)}
                    className="w-full px-4 py-2.5 rounded-lg text-left text-sm font-bold flex items-center gap-3 hover:brightness-125 transition-all"
                    style={{
                      background: 'rgba(255,255,255,0.05)',
                      color: '#ddd',
                      border: '1px solid rgba(255,255,255,0.1)',
                    }}
                  >
                    <span className="text-lg">{p.icon}</span>
                    <span>{p.label}</span>
                    {p.id === 'guest' && <span className="text-xs text-white/30 ml-auto">sem save</span>}
                  </button>
                ))}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
