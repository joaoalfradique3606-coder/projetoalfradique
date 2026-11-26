import { supabase } from '@/integrations/supabase/client';
import type { TimeOfDay } from './types';

export type LevelCell =
  | '.' | 'G' | 'B' | '?' | 'c' | 'g' | '*' | 'S';

export interface LevelData {
  id: string;
  name: string;
  author: string;
  order_index: number;
  width: number;
  height: number;
  map_data: string[]; // array of row strings
  time_of_day?: TimeOfDay;
  world_slot?: number | null;
  world_x?: number | null;
  world_y?: number | null;
  created_at?: string;
}

export interface LevelInput {
  name: string;
  order_index: number;
  width: number;
  height: number;
  map_data: string[];
  author?: string;
  time_of_day?: TimeOfDay;
  world_slot?: number | null;
  world_x?: number | null;
  world_y?: number | null;
}


export async function listLevels(): Promise<LevelData[]> {
  const { data, error } = await supabase
    .from('levels')
    .select('*')
    .order('order_index', { ascending: true });
  if (error) throw error;
  return (data || []) as any as LevelData[];
}

export async function createLevel(input: LevelInput): Promise<LevelData> {
  const { data, error } = await supabase
    .from('levels')
    .insert([{ ...input, author: input.author || 'joao' }])
    .select()
    .single();
  if (error) throw error;
  return data as any as LevelData;
}

export async function updateLevel(id: string, patch: Partial<LevelInput>): Promise<LevelData> {
  const { data, error } = await supabase
    .from('levels')
    .update(patch)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data as any as LevelData;
}

export async function deleteLevel(id: string): Promise<void> {
  const { error } = await supabase.from('levels').delete().eq('id', id);
  if (error) throw error;
}

export async function listProgress(profileId: string): Promise<Set<string>> {
  const { data, error } = await supabase
    .from('level_progress')
    .select('level_id')
    .eq('profile_id', profileId);
  if (error) throw error;
  return new Set((data || []).map((r: any) => r.level_id as string));
}

export async function markCompleted(profileId: string, levelId: string): Promise<void> {
  if (profileId === 'guest') return;
  await supabase.from('level_progress').insert([{ profile_id: profileId, level_id: levelId }]);
}
