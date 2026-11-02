import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { CharacterId } from '../game/types';
import { UserProfile } from '../game/accounts';
import {
  RoomData, createRoom, joinRoom, updateCharacterInRoom,
  updateRoomStatus, subscribeToRoom, deleteRoom,
} from '../game/multiplayer';
import playerSpriteUrl from '../assets/player-sprite.png';
import henrySpriteUrl from '../assets/henry-sprite.png';

interface MultiplayerLobbyProps {
  currentProfile: UserProfile;
  onStartGame: (character: CharacterId, room: RoomData, isPlayer1: boolean) => void;
  onBack: () => void;
}

const charSprites: Record<string, string> = { jp: playerSpriteUrl, henry: henrySpriteUrl };
const charNames: Record<string, string> = { jp: 'JOÃO', henry: 'HENNRY' };

export default function MultiplayerLobby({ currentProfile, onStartGame, onBack }: MultiplayerLobbyProps) {
  const [mode, setMode] = useState<'menu' | 'create' | 'join'>('menu');
  const [room, setRoom] = useState<RoomData | null>(null);
  const [isPlayer1, setIsPlayer1] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedChar, setSelectedChar] = useState<CharacterId>('jp');

  const isGuest = currentProfile.id === 'guest';
  const hennryLocked = isGuest || !currentProfile.hennryUnlocked;

  // Subscribe to room updates
  useEffect(() => {
    if (!room) return;
    const unsub = subscribeToRoom(room.id, (updated) => {
      setRoom(updated);
    });
    return unsub;
  }, [room?.id]);

  // Update character selection in room
  useEffect(() => {
    if (!room) return;
    updateCharacterInRoom(room.id, isPlayer1, selectedChar);
  }, [selectedChar, room?.id, isPlayer1]);

  const handleCreate = useCallback(async () => {
    setLoading(true);
    setError('');
    const { room: newRoom, error: err } = await createRoom(currentProfile.name);
    setLoading(false);
    if (err) { setError(err); return; }
    if (newRoom) {
      setRoom(newRoom);
      setIsPlayer1(true);
      setMode('create');
    }
  }, [currentProfile.name]);

  const handleJoin = useCallback(async () => {
    if (joinCode.length !== 3) { setError('Código deve ter 3 dígitos'); return; }
    setLoading(true);
    setError('');
    const { room: joined, error: err } = await joinRoom(joinCode, currentProfile.name);
    setLoading(false);
    if (err) { setError(err); return; }
    if (joined) {
      setRoom(joined);
      setIsPlayer1(false);
      setMode('join');
    }
  }, [joinCode, currentProfile.name]);

  const handleStartGame = useCallback(async () => {
    if (!room) return;
    await updateRoomStatus(room.id, 'playing');
    onStartGame(selectedChar, room, isPlayer1);
  }, [room, selectedChar, isPlayer1, onStartGame]);

  const handleLeave = useCallback(async () => {
    if (room && isPlayer1) {
      await deleteRoom(room.id);
    }
    setRoom(null);
    setMode('menu');
    setError('');
  }, [room, isPlayer1]);

  const bothReady = room && room.player1_character && room.player2_character && room.player2_name;
  const canStart = isPlayer1 && bothReady;
  const waitingForStart = !isPlayer1 && room?.status === 'ready';

  // Auto-navigate when game starts (for player 2)
  useEffect(() => {
    if (!isPlayer1 && room?.status === 'playing') {
      const myChar = (room.player2_character || 'jp') as CharacterId;
      onStartGame(myChar, room, false);
    }
  }, [room?.status, isPlayer1, room, onStartGame]);

  // Menu
  if (mode === 'menu') {
    return (
      <div style={{
        width: '100vw', height: '100vh', overflow: 'hidden',
        background: 'linear-gradient(180deg, #0a0e1a 0%, #1a2040 50%, #0a0e1a 100%)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16,
      }}>
        <motion.div
          initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          style={{
            padding: '8px 24px', borderRadius: 8,
            background: 'linear-gradient(90deg, #1a3a6a, #2a5aaa, #1a3a6a)',
            border: '2px solid #4a8aee',
          }}
        >
          <h1 style={{ color: '#FFD700', fontSize: 20, fontWeight: 700, letterSpacing: 3, fontFamily: '"Public Sans", sans-serif', textShadow: '0 0 8px rgba(255,215,0,0.4)' }}>
            MODO MULTIPLAYER
          </h1>
        </motion.div>

        <motion.button
          initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }}
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
          onClick={handleCreate}
          disabled={loading}
          style={{
            padding: '12px 32px', borderRadius: 8, fontSize: 16, fontWeight: 700, letterSpacing: 2,
            background: 'linear-gradient(180deg, #4a8aee, #2a5aaa)', color: '#fff',
            border: '2px solid #4a8aee', cursor: 'pointer', fontFamily: '"Public Sans", sans-serif',
            boxShadow: '0 0 15px rgba(74,138,238,0.3)',
          }}
        >
          CRIAR SALA
        </motion.button>

        <motion.div
          initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }}
          style={{ display: 'flex', gap: 8, alignItems: 'center' }}
        >
          <input
            type="text"
            maxLength={3}
            placeholder="000"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, '').slice(0, 3))}
            style={{
              width: 80, padding: '10px 12px', borderRadius: 8, fontSize: 20, fontWeight: 700,
              textAlign: 'center', letterSpacing: 8, fontFamily: '"Public Sans", sans-serif',
              background: 'rgba(255,255,255,0.08)', color: '#fff',
              border: '2px solid rgba(255,255,255,0.2)', outline: 'none',
            }}
          />
          <button
            onClick={handleJoin}
            disabled={loading || joinCode.length !== 3}
            style={{
              padding: '10px 20px', borderRadius: 8, fontSize: 14, fontWeight: 700,
              background: joinCode.length === 3 ? 'linear-gradient(180deg, #FFD700, #DAA520)' : 'rgba(255,255,255,0.08)',
              color: joinCode.length === 3 ? '#1a1a2e' : '#555',
              border: '2px solid ' + (joinCode.length === 3 ? '#FFD700' : 'rgba(255,255,255,0.1)'),
              cursor: joinCode.length === 3 ? 'pointer' : 'default', fontFamily: '"Public Sans", sans-serif',
            }}
          >
            ENTRAR
          </button>
        </motion.div>

        {error && <span style={{ color: '#FF6B6B', fontSize: 12, fontWeight: 700 }}>{error}</span>}

        <button
          onClick={onBack}
          style={{
            marginTop: 8, padding: '6px 16px', borderRadius: 6, fontSize: 12, fontWeight: 700,
            background: 'rgba(255,255,255,0.08)', color: '#888',
            border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer',
          }}
        >
          ← VOLTAR
        </button>
      </div>
    );
  }

  // Lobby (waiting room)
  return (
    <div style={{
      width: '100vw', height: '100vh', overflow: 'hidden',
      background: 'linear-gradient(180deg, #0a0e1a 0%, #1a2040 50%, #0a0e1a 100%)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12,
    }}>
      {/* Room code display */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ color: '#888', fontSize: 12, fontWeight: 700 }}>CÓDIGO DA SALA:</span>
        <span style={{
          color: '#FFD700', fontSize: 32, fontWeight: 700, letterSpacing: 8,
          fontFamily: '"Public Sans", sans-serif',
          textShadow: '0 0 10px rgba(255,215,0,0.5)',
        }}>
          {room?.room_code}
        </span>
      </div>

      {/* Players */}
      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
        {/* Player 1 */}
        <PlayerSlot
          label="JOGADOR 1"
          name={room?.player1_name || ''}
          character={room?.player1_character as CharacterId | null}
          isMe={isPlayer1}
          selectedChar={isPlayer1 ? selectedChar : undefined}
          onSelectChar={isPlayer1 ? setSelectedChar : undefined}
          hennryLocked={hennryLocked}
          connected={true}
        />

        <div style={{ display: 'flex', alignItems: 'center', height: 120, color: '#4a8aee', fontSize: 24, fontWeight: 700 }}>VS</div>

        {/* Player 2 */}
        <PlayerSlot
          label="JOGADOR 2"
          name={room?.player2_name || null}
          character={room?.player2_character as CharacterId | null}
          isMe={!isPlayer1}
          selectedChar={!isPlayer1 ? selectedChar : undefined}
          onSelectChar={!isPlayer1 ? setSelectedChar : undefined}
          hennryLocked={hennryLocked}
          connected={!!room?.player2_name}
        />
      </div>

      {/* Status */}
      <div style={{ textAlign: 'center' }}>
        {!room?.player2_name && (
          <motion.span
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ repeat: Infinity, duration: 2 }}
            style={{ color: '#4a8aee', fontSize: 14, fontWeight: 700 }}
          >
            Aguardando jogador 2...
          </motion.span>
        )}
        {waitingForStart && (
          <span style={{ color: '#4a8aee', fontSize: 14, fontWeight: 700 }}>
            Aguardando host iniciar...
          </span>
        )}
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 12 }}>
        {canStart && (
          <motion.button
            whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={handleStartGame}
            style={{
              padding: '10px 28px', borderRadius: 8, fontSize: 16, fontWeight: 700, letterSpacing: 2,
              background: 'linear-gradient(180deg, #FFD700, #DAA520)', color: '#1a1a2e',
              border: '2px solid #FFD700', cursor: 'pointer', fontFamily: '"Public Sans", sans-serif',
              boxShadow: '0 0 15px rgba(255,215,0,0.3)',
            }}
          >
            JOGAR
          </motion.button>
        )}
        <button
          onClick={handleLeave}
          style={{
            padding: '8px 16px', borderRadius: 6, fontSize: 12, fontWeight: 700,
            background: 'rgba(255,80,80,0.15)', color: '#FF6B6B',
            border: '1px solid rgba(255,80,80,0.3)', cursor: 'pointer',
          }}
        >
          SAIR DA SALA
        </button>
      </div>

      {error && <span style={{ color: '#FF6B6B', fontSize: 12, fontWeight: 700 }}>{error}</span>}
    </div>
  );
}

function PlayerSlot({
  label, name, character, isMe, selectedChar, onSelectChar, hennryLocked, connected,
}: {
  label: string;
  name: string | null;
  character: CharacterId | null;
  isMe: boolean;
  selectedChar?: CharacterId;
  onSelectChar?: (c: CharacterId) => void;
  hennryLocked: boolean;
  connected: boolean;
}) {
  const displayChar = isMe ? selectedChar || 'jp' : character;

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
      padding: '10px 16px', borderRadius: 10, minWidth: 130,
      background: connected ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.02)',
      border: `2px solid ${connected ? 'rgba(74,138,238,0.4)' : 'rgba(255,255,255,0.05)'}`,
    }}>
      <span style={{ color: '#4a8aee', fontSize: 10, fontWeight: 700, letterSpacing: 2 }}>{label}</span>

      {connected ? (
        <>
          <span style={{ color: '#fff', fontSize: 13, fontWeight: 700 }}>{name}</span>
          {displayChar && (
            <canvas
              width={48} height={54}
              ref={(canvas) => {
                if (!canvas || !displayChar) return;
                const ctx = canvas.getContext('2d');
                if (!ctx) return;
                const img = new Image();
                img.src = charSprites[displayChar] || playerSpriteUrl;
                img.onload = () => {
                  const frameW = img.naturalWidth / 3;
                  ctx.clearRect(0, 0, 48, 54);
                  ctx.imageSmoothingEnabled = false;
                  const fixedH = 48;
                  const dw = fixedH * (frameW / img.naturalHeight);
                  ctx.drawImage(img, 0, 0, frameW, img.naturalHeight, (48 - dw) / 2, 54 - fixedH, dw, fixedH);
                };
              }}
              style={{ imageRendering: 'pixelated' }}
            />
          )}
          <span style={{ color: '#FFD700', fontSize: 10, fontWeight: 700 }}>
            {displayChar ? charNames[displayChar] || 'JOÃO' : '...'}
          </span>

          {/* Character switcher for own slot */}
          {isMe && onSelectChar && (
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                onClick={() => onSelectChar('jp')}
                style={{
                  padding: '2px 8px', borderRadius: 4, fontSize: 9, fontWeight: 700,
                  background: selectedChar === 'jp' ? '#E84030' : 'rgba(255,255,255,0.08)',
                  color: selectedChar === 'jp' ? '#fff' : '#888',
                  border: 'none', cursor: 'pointer',
                }}
              >JOÃO</button>
              <button
                onClick={() => !hennryLocked && onSelectChar('henry')}
                style={{
                  padding: '2px 8px', borderRadius: 4, fontSize: 9, fontWeight: 700,
                  background: selectedChar === 'henry' ? '#6B8BA4' : 'rgba(255,255,255,0.08)',
                  color: hennryLocked ? '#444' : (selectedChar === 'henry' ? '#fff' : '#888'),
                  border: 'none', cursor: hennryLocked ? 'default' : 'pointer',
                  opacity: hennryLocked ? 0.4 : 1,
                }}
              >{hennryLocked ? '🔒' : 'HENNRY'}</button>
            </div>
          )}
        </>
      ) : (
        <motion.span
          animate={{ opacity: [0.3, 0.7, 0.3] }}
          transition={{ repeat: Infinity, duration: 2 }}
          style={{ color: '#555', fontSize: 12, padding: '20px 0' }}
        >
          Aguardando...
        </motion.span>
      )}
    </div>
  );
}
