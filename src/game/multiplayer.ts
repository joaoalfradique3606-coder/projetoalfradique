import { supabase } from '@/integrations/supabase/client';
import { CharacterId } from './types';

export interface RoomData {
  id: string;
  room_code: string;
  player1_name: string;
  player1_character: string | null;
  player2_name: string | null;
  player2_character: string | null;
  status: string;
  game_state: any;
  created_at: string;
  updated_at: string;
}

export interface PlayerSyncData {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  isGrounded: boolean;
  frameIdx: number;
  isDead: boolean;
  power: string;
  coffeeActive: boolean;
}

function generateRoomCode(): string {
  return String(Math.floor(100 + Math.random() * 900));
}

function generateCoopRoomCode(): string {
  const bytes = new Uint32Array(1);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else bytes[0] = Math.floor(Math.random() * 0xffffffff);
  return String(100000 + (bytes[0] % 900000));
}

/** New co-op rooms use the existing table as an invite-code directory. The
 * actual roster and high-frequency state travel over Realtime Presence/Broadcast,
 * so the legacy two-player game_state writer is left completely untouched. */
export async function createCoopRoom(playerName: string): Promise<{ room: RoomData | null; error: string | null }> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const { data, error } = await supabase
      .from('game_rooms')
      .insert({
        room_code: generateCoopRoomCode(),
        player1_name: playerName,
        status: 'playing', // Keeps the old two-player join flow from claiming a co-op room.
        game_state: { protocol: 'coop-v1' },
      })
      .select()
      .single();

    if (!error && data) return { room: data as unknown as RoomData, error: null };
    if (error?.code !== '23505' && !error?.message.toLowerCase().includes('duplicate')) {
      return { room: null, error: error?.message || 'Não foi possível criar a sala.' };
    }
  }
  return { room: null, error: 'Não foi possível gerar um código livre. Tente novamente.' };
}

export async function findCoopRoom(code: string): Promise<{ room: RoomData | null; error: string | null }> {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from('game_rooms')
    .select('*')
    .eq('room_code', code)
    .filter('game_state->>protocol', 'eq', 'coop-v1')
    .gte('created_at', cutoff)
    .maybeSingle();

  if (error) return { room: null, error: 'Não foi possível consultar a sala. Tente novamente.' };
  if (!data) return { room: null, error: 'Sala não encontrada ou expirada.' };
  return { room: data as unknown as RoomData, error: null };
}

export async function createRoom(playerName: string): Promise<{ room: RoomData | null; error: string | null }> {
  // Try up to 5 times to get a unique code
  for (let i = 0; i < 5; i++) {
    const code = generateRoomCode();
    const { data, error } = await supabase
      .from('game_rooms')
      .insert({ room_code: code, player1_name: playerName, status: 'waiting' })
      .select()
      .single();
    
    if (!error && data) {
      return { room: data as unknown as RoomData, error: null };
    }
    if (error && !error.message.includes('duplicate')) {
      return { room: null, error: error.message };
    }
  }
  return { room: null, error: 'Não foi possível gerar código único. Tente novamente.' };
}

export async function joinRoom(code: string, playerName: string): Promise<{ room: RoomData | null; error: string | null }> {
  // Find the room
  const { data: room, error: findError } = await supabase
    .from('game_rooms')
    .select('*')
    .eq('room_code', code)
    .eq('status', 'waiting')
    .single();

  if (findError || !room) {
    return { room: null, error: 'Sala não encontrada ou já está cheia.' };
  }

  // Join
  const { data: updated, error: updateError } = await supabase
    .from('game_rooms')
    .update({ player2_name: playerName, status: 'ready' })
    .eq('id', room.id)
    .eq('status', 'waiting')
    .select()
    .single();

  if (updateError || !updated) {
    return { room: null, error: 'Erro ao entrar na sala.' };
  }

  return { room: updated as unknown as RoomData, error: null };
}

export async function updateCharacterInRoom(roomId: string, isPlayer1: boolean, character: CharacterId) {
  const patch = isPlayer1 ? { player1_character: character } : { player2_character: character };
  await supabase.from('game_rooms').update(patch).eq('id', roomId);
}

export async function updateRoomStatus(roomId: string, status: string) {
  await supabase
    .from('game_rooms')
    .update({ status })
    .eq('id', roomId);
}

export async function updateGameState(roomId: string, gameState: any) {
  await supabase
    .from('game_rooms')
    .update({ game_state: gameState, updated_at: new Date().toISOString() })
    .eq('id', roomId);
}

export async function deleteRoom(roomId: string) {
  await supabase
    .from('game_rooms')
    .delete()
    .eq('id', roomId);
}

export function subscribeToRoom(roomId: string, callback: (room: RoomData) => void) {
  const channel = supabase
    .channel(`room-${roomId}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'game_rooms', filter: `id=eq.${roomId}` },
      (payload) => {
        callback(payload.new as unknown as RoomData);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
