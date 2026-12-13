import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Copy, Users } from 'lucide-react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import CharacterSelect from './CharacterSelect';
import WorldMap from './WorldMap';
import GameCanvas from './GameCanvas';
import { createCoopRoom, deleteRoom, findCoopRoom, type RoomData } from '../game/multiplayer';
import {
  allCoopPlayersReady, applySharedLifeDelta, coopWorldActionKey, isValidCoopWorldAction,
  limitRoomParticipants, type CoopParticipant, type CityPlayerSync, type CoopEvent,
  type CoopWorldAction, type CoopWorldCommit,
} from '../game/cooperative';
import { listLevels, type LevelData } from '../game/levels';
import { setActiveLevelMap, setActiveLevelTime } from '../game/level';
import type { CharacterId } from '../game/types';
import type { CloudProfile } from '../game/cloudProfile';

interface Props {
  profile: CloudProfile;
  initialCharacter: CharacterId;
  onProfileChange: (profile: CloudProfile) => void;
  onGameEnd: (tempCoins: number, gotStar: boolean) => void | Promise<void>;
  onBack: () => void;
}

type CoopView = 'entry' | 'lobby' | 'world' | 'selecting' | 'game';

function tabPlayerId() {
  try {
    let id = sessionStorage.getItem('jp-coop-player-id');
    if (!id) {
      id = typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
      sessionStorage.setItem('jp-coop-player-id', id);
    }
    return id;
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  }
}

function makeEventId(playerId: string) {
  return `${playerId}:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 8)}`;
}

export default function CooperativeMultiplayer({ profile, initialCharacter, onProfileChange, onGameEnd, onBack }: Props) {
  const playerIdRef = useRef(tabPlayerId());
  const channelRef = useRef<RealtimeChannel | null>(null);
  const roomRef = useRef<RoomData | null>(null);
  const localRef = useRef<CoopParticipant | null>(null);
  const viewRef = useRef<CoopView>('entry');
  const participantsRef = useRef<CoopParticipant[]>([]);
  const hostIdRef = useRef<string | null>(null);
  const sharedLivesRef = useRef(3);
  const processedLifeEventsRef = useRef(new Set<string>());
  const committedWorldActionKeysRef = useRef(new Set<string>());
  const worldCommitsRef = useRef<CoopWorldCommit[]>([]);
  const startedLevelRef = useRef<string | null>(null);
  const activeLevelRef = useRef<LevelData | null>(null);
  const selectedRef = useRef<CharacterId>(initialCharacter);
  const [view, setView] = useState<CoopView>('entry');
  const [room, setRoom] = useState<RoomData | null>(null);
  const [participants, setParticipants] = useState<CoopParticipant[]>([]);
  const [codeInput, setCodeInput] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [activeLevel, setActiveLevel] = useState<LevelData | null>(null);
  const [chosenCharacter, setChosenCharacter] = useState<CharacterId>(initialCharacter);
  const [confirmed, setConfirmed] = useState(false);
  const [sharedLives, setSharedLives] = useState(3);
  const [copyMessage, setCopyMessage] = useState('');
  const [worldCommits, setWorldCommits] = useState<CoopWorldCommit[]>([]);

  viewRef.current = view;
  participantsRef.current = participants;
  roomRef.current = room;
  activeLevelRef.current = activeLevel;
  selectedRef.current = chosenCharacter;
  sharedLivesRef.current = sharedLives;

  const applyParticipantList = useCallback((next: CoopParticipant[]) => {
    const limited = limitRoomParticipants(next);
    participantsRef.current = limited;
    setParticipants(limited);
    return limited;
  }, []);

  const setLocalParticipant = useCallback((patch: Partial<CoopParticipant>) => {
    const current = localRef.current;
    const channel = channelRef.current;
    if (!current || !channel) return;
    const next = { ...current, ...patch };
    localRef.current = next;
    applyParticipantList([...participantsRef.current.filter(p => p.playerId !== next.playerId), next]);
    void channel.track(next);
  }, [applyParticipantList]);

  const broadcast = useCallback((event: CoopEvent) => {
    const channel = channelRef.current;
    if (channel) void channel.send({ type: 'broadcast', event: 'coop', payload: event });
  }, []);

  const resetWorldActions = useCallback(() => {
    committedWorldActionKeysRef.current.clear();
    worldCommitsRef.current = [];
    setWorldCommits([]);
  }, []);

  const storeWorldCommit = useCallback((commit: CoopWorldCommit) => {
    const next = [...worldCommitsRef.current, commit].slice(-512);
    worldCommitsRef.current = next;
    setWorldCommits(next);
  }, []);

  const commitWorldAction = useCallback((levelId: string, action: CoopWorldAction) => {
    const local = localRef.current;
    if (hostIdRef.current !== playerIdRef.current || !isValidCoopWorldAction(action)
        || local?.phase !== 'game' || local.activeLevelId !== levelId) return;
    const key = `${levelId}:${coopWorldActionKey(action)}`;
    if (committedWorldActionKeysRef.current.has(key)) return;
    committedWorldActionKeysRef.current.add(key);
    const eventId = makeEventId(playerIdRef.current);
    const commit = { id: eventId, levelId, action };
    storeWorldCommit(commit);
    broadcast({ kind: 'world-commit', from: playerIdRef.current, eventId, levelId, action });
  }, [broadcast, storeWorldCommit]);

  const loadLevel = useCallback(async (levelId: string) => {
    const current = activeLevelRef.current;
    if (current?.id === levelId) return current;
    const levels = await listLevels();
    const found = levels.find(level => level.id === levelId) ?? null;
    if (found) {
      activeLevelRef.current = found;
      setActiveLevel(found);
    }
    return found;
  }, []);

  const enterWorld = useCallback(() => {
    resetWorldActions();
    startedLevelRef.current = null;
    setActiveLevel(null);
    activeLevelRef.current = null;
    setConfirmed(false);
    setLocalParticipant({ phase: 'world', activeLevelId: null, ready: false, character: null });
    setView('world');
  }, [resetWorldActions, setLocalParticipant]);

  const handleEvent = useCallback((event: CoopEvent) => {
    if (!event || typeof event !== 'object' || !('from' in event)) return;
    const roster = participantsRef.current;
    if (!roster.some(player => player.playerId === event.from)) return;

    if (event.kind === 'start-world') {
      if (event.from !== hostIdRef.current) return;
      setView('world');
      setLocalParticipant({ phase: 'world', activeLevelId: null, ready: false, character: null });
      return;
    }
    if (event.kind === 'phase-open') {
      if (!event.levelId || event.levelId.length > 100) return;
      resetWorldActions();
      startedLevelRef.current = null;
      setConfirmed(false);
      setChosenCharacter(initialCharacter);
      selectedRef.current = initialCharacter;
      setActiveLevel(null);
      activeLevelRef.current = null;
      setLocalParticipant({ phase: 'selecting', activeLevelId: event.levelId, ready: false, character: null });
      setView('selecting');
      void loadLevel(event.levelId).then(level => {
        if (!level) setError('Não foi possível carregar essa fase em um dos aparelhos.');
      });
      return;
    }
    if (event.kind === 'phase-start') {
      if (event.from !== hostIdRef.current) return;
      if (!event.levelId || event.levelId.length > 100) return;
      resetWorldActions();
      const chosen = event.selections?.[playerIdRef.current] ?? initialCharacter;
      setChosenCharacter(chosen);
      selectedRef.current = chosen;
      setConfirmed(false);
      startedLevelRef.current = event.levelId;
      sharedLivesRef.current = 3;
      setSharedLives(3);
      setLocalParticipant({ phase: 'game', activeLevelId: event.levelId, character: chosen, ready: true });
      setView('game');
      void loadLevel(event.levelId).then(level => {
        if (level) {
          setActiveLevelMap(level.map_data);
          setActiveLevelTime(level.time_of_day);
        } else {
          setError('Fase indisponível; volte à cidade e tente de novo.');
        }
      });
      return;
    }
    if (event.kind === 'room-ended') {
      if (event.from !== hostIdRef.current) return;
      setError('O criador encerrou a sala.');
      const activeChannel = channelRef.current;
      channelRef.current = null; localRef.current = null; hostIdRef.current = null;
      setRoom(null); setParticipants([]); setView('entry');
      if (activeChannel) void supabase.removeChannel(activeChannel);
      return;
    }
    if (event.kind === 'phase-cancel' || event.kind === 'return-world') {
      if (event.kind === 'phase-cancel' && event.from !== hostIdRef.current) return;
      enterWorld();
      return;
    }
    if (event.kind === 'player-state') {
      const state = event.state as CityPlayerSync | CoopParticipant['gameState'];
      const existing = participantsRef.current.find(p => p.playerId === event.from);
      if (!existing) return;
      const updated = event.scene === 'world'
        ? { ...existing, cityState: state as CityPlayerSync }
        : { ...existing, gameState: state as CoopParticipant['gameState'] };
      applyParticipantList([...participantsRef.current.filter(p => p.playerId !== event.from), updated]);
      return;
    }
    if (event.kind === 'world-action') {
      if (hostIdRef.current !== playerIdRef.current || !event.levelId || event.levelId.length > 100
          || !event.eventId || event.eventId.length > 120 || !isValidCoopWorldAction(event.action)) return;
      const actor = roster.find(player => player.playerId === event.from);
      const local = localRef.current;
      if (!actor || local?.phase !== 'game' || local.activeLevelId !== event.levelId) return;
      commitWorldAction(event.levelId, event.action);
      return;
    }
    if (event.kind === 'world-commit') {
      if (event.from !== hostIdRef.current || !event.levelId || event.levelId.length > 100
          || !event.eventId || event.eventId.length > 120 || !isValidCoopWorldAction(event.action)) return;
      const local = localRef.current;
      if (local?.phase !== 'game' || local.activeLevelId !== event.levelId) return;
      const key = `${event.levelId}:${coopWorldActionKey(event.action)}`;
      if (committedWorldActionKeysRef.current.has(key)) return;
      committedWorldActionKeysRef.current.add(key);
      storeWorldCommit({ id: event.eventId, levelId: event.levelId, action: event.action });
      return;
    }
    if (event.kind === 'life-change') {
      if (!Number.isFinite(event.delta) || Math.abs(event.delta) > 3 || !event.eventId) return;
      if (hostIdRef.current !== playerIdRef.current) return;
      const eventKey = `${event.from}:${event.eventId}`;
      if (processedLifeEventsRef.current.has(eventKey)) return;
      processedLifeEventsRef.current.add(eventKey);
      if (processedLifeEventsRef.current.size > 256) {
        const oldest = processedLifeEventsRef.current.values().next().value;
        if (oldest) processedLifeEventsRef.current.delete(oldest);
      }
      const next = applySharedLifeDelta(sharedLivesRef.current, event.delta);
      sharedLivesRef.current = next;
      setSharedLives(next);
      broadcast({ kind: 'shared-lives', from: playerIdRef.current, eventId: event.eventId, lives: next });
      return;
    }
    if (event.kind === 'shared-lives') {
      const host = participantsRef.current.find(player => player.isHost);
      if (host?.playerId !== event.from || !Number.isFinite(event.lives)) return;
      const next = Math.max(0, Math.min(3, Math.round(event.lives)));
      sharedLivesRef.current = next;
      setSharedLives(next);
      return;
    }
    if (event.kind === 'restart-phase') {
      if (event.from !== hostIdRef.current) return;
      sharedLivesRef.current = 3;
      setSharedLives(3);
    }
  }, [applyParticipantList, broadcast, commitWorldAction, enterWorld, initialCharacter, loadLevel, resetWorldActions, setLocalParticipant, storeWorldCommit]);

  const connectRoom = useCallback((joiningRoom: RoomData, isHost: boolean) => {
    const playerId = playerIdRef.current;
    const participant: CoopParticipant = {
      playerId,
      name: profile.name || 'Jogador',
      isHost,
      joinedAt: Date.now(),
      character: null,
      ready: false,
      phase: 'lobby',
      activeLevelId: null,
    };
    localRef.current = participant;
    hostIdRef.current = isHost ? playerId : null;
    const channel = supabase.channel(`jp-coop-${joiningRoom.room_code}`, {
      config: { presence: { key: playerId }, broadcast: { self: false } },
    });
    channelRef.current = channel;
    channel.on('presence', { event: 'sync' }, () => {
      const values = Object.values(channel.presenceState()).flat() as unknown as CoopParticipant[];
      const roster = applyParticipantList(values);
      const host = roster.find(player => player.isHost);
      const previousHostId = hostIdRef.current;
      hostIdRef.current = host?.playerId ?? previousHostId;
      if (!host && previousHostId && previousHostId !== playerId) {
        setError('O criador desconectou; a sala foi encerrada.');
        channelRef.current = null; localRef.current = null; hostIdRef.current = null;
        setRoom(null); setParticipants([]); setView('entry');
        void supabase.removeChannel(channel);
        return;
      }
      if (!roster.some(player => player.playerId === playerId)) {
        applyParticipantList([...roster, participant]);
      }
      const local = localRef.current;
      if (!isHost && local?.phase === 'lobby' && host?.phase === 'world') {
        setLocalParticipant({ phase: 'world', activeLevelId: null, ready: false, character: null });
        setView('world');
      } else if (!isHost && local?.phase === 'lobby' && host?.phase === 'selecting' && host.activeLevelId) {
        setConfirmed(false); setChosenCharacter(initialCharacter); selectedRef.current = initialCharacter;
        setLocalParticipant({ phase: 'selecting', activeLevelId: host.activeLevelId, ready: false, character: null });
        setView('selecting');
        void loadLevel(host.activeLevelId);
      }
    });
    channel.on('broadcast', { event: 'coop' }, ({ payload }) => handleEvent(payload as CoopEvent));
    channel.subscribe(async status => {
      if (status === 'SUBSCRIBED') {
        await channel.track(participant);
        setRoom(joiningRoom);
        setView('lobby');
        setError('');
        window.setTimeout(() => {
          const rawRoster = Object.values(channel.presenceState()).flat() as unknown as CoopParticipant[];
          const roster = limitRoomParticipants(rawRoster);
          if (!rawRoster.some(player => player.isHost)) {
            setError('O criador não está conectado; esta sala não está mais disponível.');
            void supabase.removeChannel(channel);
            channelRef.current = null;
            localRef.current = null;
            setRoom(null); setParticipants([]); setView('entry');
          } else if (rawRoster.length > 3 || !roster.some(player => player.playerId === playerId)) {
            setError('A sala já está cheia (máximo de 3 jogadores).');
            void supabase.removeChannel(channel);
            channelRef.current = null;
            localRef.current = null;
            setRoom(null);
            setParticipants([]);
            setView('entry');
          }
        }, 900);
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        setError('Falha ao conectar à sala. Verifique a internet e tente novamente.');
      }
    });
  }, [applyParticipantList, handleEvent, initialCharacter, loadLevel, profile.name, setLocalParticipant]);

  useEffect(() => () => {
    const channel = channelRef.current;
    channelRef.current = null;
    if (channel) void supabase.removeChannel(channel);
  }, []);

  const createRoom = async () => {
    setBusy(true); setError('');
    const result = await createCoopRoom(profile.name || 'Jogador');
    if (result.error || !result.room) { setError(result.error || 'Não foi possível criar a sala.'); setBusy(false); return; }
    connectRoom(result.room, true);
    setBusy(false);
  };

  const joinRoom = async () => {
    const code = codeInput.replace(/\D/g, '').slice(0, 6);
    if (!/^\d{6}$/.test(code)) { setError('Digite o código de 6 números.'); return; }
    setBusy(true); setError('');
    const result = await findCoopRoom(code);
    if (result.error || !result.room) { setError(result.error || 'Sala não encontrada.'); setBusy(false); return; }
    connectRoom(result.room, false);
    setBusy(false);
  };

  const startCity = () => {
    if (hostIdRef.current !== playerIdRef.current) return;
    setLocalParticipant({ phase: 'world', activeLevelId: null, ready: false, character: null });
    setView('world');
    broadcast({ kind: 'start-world', from: playerIdRef.current });
  };

  const openLevel = (level: LevelData) => {
    resetWorldActions();
    startedLevelRef.current = null;
    setActiveLevel(level); activeLevelRef.current = level;
    setChosenCharacter(initialCharacter); selectedRef.current = initialCharacter;
    setConfirmed(false);
    setLocalParticipant({ phase: 'selecting', activeLevelId: level.id, ready: false, character: null });
    setView('selecting');
    broadcast({ kind: 'phase-open', from: playerIdRef.current, levelId: level.id });
  };

  const onGameWorldAction = useCallback((levelId: string, action: CoopWorldAction) => {
    if (!levelId || !isValidCoopWorldAction(action)) return;
    if (hostIdRef.current === playerIdRef.current) {
      commitWorldAction(levelId, action);
      return;
    }
    const local = localRef.current;
    if (local?.phase !== 'game' || local.activeLevelId !== levelId) return;
    broadcast({ kind: 'world-action', from: playerIdRef.current, eventId: makeEventId(playerIdRef.current), levelId, action });
  }, [broadcast, commitWorldAction]);

  const confirmCharacter = () => {
    setConfirmed(true);
    setLocalParticipant({ phase: 'selecting', activeLevelId: activeLevelRef.current?.id, character: selectedRef.current, ready: true });
  };

  useEffect(() => {
    if (view !== 'selecting' || !activeLevel || !allCoopPlayersReady(participants)) return;
    if (hostIdRef.current !== playerIdRef.current || startedLevelRef.current === activeLevel.id) return;
    const selections = Object.fromEntries(participants.map(player => [player.playerId, player.character]).filter((entry): entry is [string, CharacterId] => !!entry[1]));
    if (Object.keys(selections).length !== participants.length) return;
    startedLevelRef.current = activeLevel.id;
    const event: CoopEvent = { kind: 'phase-start', from: playerIdRef.current, levelId: activeLevel.id, selections };
    setChosenCharacter(selections[playerIdRef.current] ?? initialCharacter);
    setLocalParticipant({ phase: 'game', activeLevelId: activeLevel.id, character: selections[playerIdRef.current] ?? initialCharacter, ready: true });
    sharedLivesRef.current = 3; setSharedLives(3);
    setActiveLevelMap(activeLevel.map_data); setActiveLevelTime(activeLevel.time_of_day);
    setView('game');
    broadcast(event);
  }, [activeLevel, broadcast, initialCharacter, participants, resetWorldActions, setLocalParticipant, view]);

  const onWorldState = useCallback((state: CityPlayerSync) => {
    broadcast({ kind: 'player-state', from: playerIdRef.current, scene: 'world', state });
  }, [broadcast]);

  const onGameState = useCallback((state: NonNullable<CoopParticipant['gameState']>) => {
    broadcast({ kind: 'player-state', from: playerIdRef.current, scene: 'game', state });
  }, [broadcast]);

  const onLifeLoss = useCallback((delta: number, eventId: string) => {
    if (hostIdRef.current === playerIdRef.current) {
      const next = applySharedLifeDelta(sharedLivesRef.current, delta);
      sharedLivesRef.current = next; setSharedLives(next);
      broadcast({ kind: 'shared-lives', from: playerIdRef.current, eventId, lives: next });
    } else {
      broadcast({ kind: 'life-change', from: playerIdRef.current, eventId, delta });
    }
  }, [broadcast]);

  const returnWorld = useCallback(() => {
    enterWorld();
    broadcast({ kind: 'return-world', from: playerIdRef.current });
  }, [broadcast, enterWorld]);

  const leaveRoom = async () => {
    const channel = channelRef.current;
    const currentRoom = roomRef.current;
    const amHost = hostIdRef.current === playerIdRef.current;
    if (amHost) {
      broadcast({ kind: 'room-ended', from: playerIdRef.current });
      if (currentRoom) await deleteRoom(currentRoom.id);
    }
    channelRef.current = null;
    localRef.current = null; hostIdRef.current = null;
    setRoom(null); setParticipants([]); setActiveLevel(null); setView('entry');
    if (channel) await supabase.removeChannel(channel);
  };

  const copyCode = async () => {
    if (!room) return;
    try { await navigator.clipboard.writeText(room.room_code); setCopyMessage('Código copiado'); }
    catch { setCopyMessage(`Código: ${room.room_code}`); }
    window.setTimeout(() => setCopyMessage(''), 1800);
  };

  const selfId = playerIdRef.current;
  const remotes = participants.filter(player => player.playerId !== selfId);
  const host = hostIdRef.current === selfId;

  if (view === 'entry') return (
    <main className="fixed inset-0 z-50 flex items-center justify-center bg-[#06102b] p-4 text-white" style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}>
      <section className="w-full max-w-lg rounded-2xl border-4 border-sky-300 bg-[#0b1a3d] p-6 text-center shadow-2xl">
        <button onClick={onBack} className="mb-5 flex items-center gap-2 text-[9px] text-sky-200"><ArrowLeft className="h-4 w-4"/> VOLTAR</button>
        <h1 className="mb-3 text-xl text-yellow-300">MULTIJOGADOR</h1>
        <p className="mb-6 text-[9px] leading-5 text-sky-100">Crie uma sala ou entre com um código. Até 3 jogadores.</p>
        <button disabled={busy} onClick={createRoom} className="mb-4 w-full rounded-lg border-2 border-green-300 bg-green-700 px-4 py-4 text-[10px] disabled:opacity-50">{busy ? 'CONECTANDO...' : 'CRIAR SALA'}</button>
        <div className="my-3 text-[9px] text-slate-300">OU ENTRE COM CÓDIGO</div>
        <div className="flex gap-2">
          <input aria-label="Código da sala" value={codeInput} onChange={e => setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder="000000" maxLength={6} className="min-w-0 flex-1 rounded-lg border-2 border-sky-300 bg-slate-950 px-3 py-3 text-center text-lg tracking-[0.3em] text-white" />
          <button disabled={busy} onClick={joinRoom} className="rounded-lg border-2 border-yellow-300 bg-amber-700 px-4 text-[9px] disabled:opacity-50">ENTRAR</button>
        </div>
        {error && <p role="alert" className="mt-4 text-[9px] leading-5 text-red-300">{error}</p>}
      </section>
    </main>
  );

  if (view === 'lobby') return (
    <main className="fixed inset-0 z-50 flex items-center justify-center bg-[#06102b] p-4 text-white" style={{ fontFamily: "'Press Start 2P', system-ui, sans-serif" }}>
      <section className="w-full max-w-lg rounded-2xl border-4 border-sky-300 bg-[#0b1a3d] p-6 text-center shadow-2xl">
        <h1 className="mb-4 text-lg text-yellow-300">SALA CO-OP</h1>
        <button onClick={copyCode} className="mx-auto mb-4 flex items-center gap-2 rounded-lg border-2 border-yellow-300 bg-slate-950 px-5 py-3 text-xl tracking-[0.35em]">{room?.room_code}<Copy className="h-4 w-4" /></button>
        <p className="mb-4 text-[8px] text-sky-200">Envie este código para os outros jogadores.</p>
        <div className="mb-5 space-y-2 text-left">
          {participants.map((player, index) => <div key={player.playerId} className="flex items-center justify-between rounded border border-sky-800 bg-slate-950/60 px-3 py-3 text-[8px]">
            <span><Users className="mr-2 inline h-3 w-3"/>P{index + 1} · {player.name}{player.isHost ? ' (CRIADOR)' : ''}</span><span className="text-green-300">CONECTADO</span>
          </div>)}
          {Array.from({ length: Math.max(0, 3 - participants.length) }).map((_, index) => <div key={`empty-${index}`} className="rounded border border-dashed border-slate-700 px-3 py-3 text-left text-[8px] text-slate-500">AGUARDANDO JOGADOR...</div>)}
        </div>
        {host && <button onClick={startCity} className="w-full rounded-lg border-2 border-green-300 bg-green-700 px-4 py-4 text-[10px]">IR PARA A CIDADE</button>}
        {!host && <p className="text-[8px] text-sky-200">{participants.find(player => player.isHost)?.phase === 'game' ? 'A fase já começou; aguarde o retorno à cidade.' : 'Aguardando o criador iniciar...'}</p>}
        {copyMessage && <p className="mt-3 text-[8px] text-green-300">{copyMessage}</p>}
        {error && <p role="alert" className="mt-3 text-[8px] text-red-300">{error}</p>}
        <button onClick={() => void leaveRoom()} className="mt-5 text-[8px] text-slate-300">SAIR DA SALA</button>
      </section>
    </main>
  );

  if (view === 'world') return (
    <div className="fixed inset-0">
      <WorldMap profile={profile} character={initialCharacter} onProfileChange={onProfileChange} onEnterLevel={openLevel} onBack={() => void leaveRoom()}
        coop={{ playerId: selfId, players: participants, onState: onWorldState }} />
      <div className="pointer-events-none absolute inset-x-0 top-12 flex justify-center">
        <div className="pointer-events-auto rounded border-2 border-sky-300 bg-[#071126]/90 px-3 py-2 text-[8px] text-white">SALA {room?.room_code} · {participants.length}/3 JOGADORES</div>
      </div>
    </div>
  );

  if (view === 'selecting') return (
    <div className="fixed inset-0">
      <CharacterSelect pickerMode selectedCharacter={chosenCharacter} currentProfile={profile} onProfileChange={p => p && onProfileChange(p as CloudProfile)} onPick={character => { setChosenCharacter(character); selectedRef.current = character; setConfirmed(false); setLocalParticipant({ character, ready: false }); }} onSelect={() => {}} onLogout={() => void returnWorld()} />
      <div className="pointer-events-none absolute inset-x-0 bottom-2 z-40 flex flex-col items-center gap-2">
        <div className="pointer-events-auto rounded bg-[#071126]/90 px-3 py-2 text-center text-[10px] text-yellow-200">{activeLevel?.name ?? 'ESCOLHA SEU PERSONAGEM'} · {participants.filter(player => player.ready && player.character).length}/{participants.length} PRONTOS</div>
        <button disabled={confirmed} onClick={confirmCharacter} className="pointer-events-auto rounded-lg border-4 border-green-300 bg-green-700 px-8 py-4 text-[11px] text-white disabled:opacity-60">{confirmed ? 'CONFIRMADO — AGUARDANDO...' : 'CONFIRMAR PERSONAGEM'}</button>
        <button onClick={() => { broadcast({ kind: 'phase-cancel', from: selfId }); void returnWorld(); }} className="pointer-events-auto text-[8px] text-slate-200">CANCELAR E VOLTAR À CIDADE</button>
      </div>
      {error && <div role="alert" className="absolute left-1/2 top-3 z-50 -translate-x-1/2 rounded bg-red-950 px-4 py-2 text-[9px] text-white">{error}</div>}
    </div>
  );

  if (!activeLevel) return <div className="fixed inset-0 flex items-center justify-center bg-[#06102b] text-[10px] text-sky-200">CARREGANDO FASE...</div>;

  return <GameCanvas selectedCharacter={chosenCharacter} currentProfileId={profile.id} activeLevelId={activeLevel.id}
    coop={{ playerId: selfId, channel: channelRef.current, participants, sharedLives, worldCommits, onState: onGameState, onLifeLoss, onWorldAction: onGameWorldAction, onReturnWorld: returnWorld }}
    onBackToSelect={returnWorld} onGameEnd={(coins, star) => { void onGameEnd(coins, star); }} />;
}
