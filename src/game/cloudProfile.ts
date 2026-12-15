// Cloud-backed profile system built on Supabase Auth + `profiles` table.
// Keeps a shape close to the legacy UserProfile so existing components keep working.
import { supabase } from '@/integrations/supabase/client';
import type { UserProfile } from './accounts';


export function guestProfile(): CloudProfile {
  return rowToProfile({ id: 'guest', name: 'Convidado', coin_bank: 0, spins: 0, is_admin: false, characters_unlocked: {} }, null);
}

export async function signInWithGoogle() {
  const { lovable } = await import('@/integrations/lovable/index');
  const r = await lovable.auth.signInWithOAuth('google', { redirect_uri: window.location.origin });
  return { error: r.error ?? null };
}

export interface CloudProfile extends UserProfile {
  spins: number;
  isAdmin: boolean;
  daviUnlocked: boolean;
  emilyUnlocked: boolean;
  isabellaUnlocked: boolean;
  stherUnlocked: boolean;
  davisantosUnlocked: boolean;
  marianeUnlocked: boolean;
  pedroUnlocked: boolean;
  joaomiguelUnlocked: boolean;
  bernardoUnlocked: boolean;
  jeanUnlocked: boolean;
  joaopauloUnlocked: boolean;
  wallaceUnlocked: boolean;
  violonistaUnlocked: boolean;
  calendarioUnlocked: boolean;
  seenCharacters: string[];
  taxiPassUsed: boolean;
}

type UnlockedMap = {
  henry?: boolean; andrey?: boolean; larissa?: boolean;
  davi?: boolean; emily?: boolean; isabella?: boolean;
  sther?: boolean; davisantos?: boolean; mariane?: boolean;
  pedro?: boolean; joaomiguel?: boolean; bernardo?: boolean; jean?: boolean; joaopaulo?: boolean; wallace?: boolean; violonista?: boolean; calendario?: boolean;
};

function rowToProfile(row: any, email: string | null): CloudProfile {
  const u: UnlockedMap = row.characters_unlocked || {};
  return {
    id: row.id,
    name: row.name || (email ? email.split('@')[0] : 'Jogador'),
    coinBank: row.is_admin ? 999999999 : row.coin_bank || 0,
    hennryUnlocked: row.is_admin || !!u.henry,
    andreyUnlocked: row.is_admin || !!u.andrey,
    larissaUnlocked: row.is_admin || !!u.larissa,
    daviUnlocked: row.is_admin || !!u.davi,
    emilyUnlocked: row.is_admin || !!u.emily,
    isabellaUnlocked: row.is_admin || !!u.isabella,
    stherUnlocked: row.is_admin || !!u.sther,
    davisantosUnlocked: row.is_admin || !!u.davisantos,
    marianeUnlocked: row.is_admin || !!u.mariane,
    pedroUnlocked: row.is_admin || !!u.pedro,
    joaomiguelUnlocked: row.is_admin || !!u.joaomiguel,
    bernardoUnlocked: row.is_admin || !!u.bernardo,
    jeanUnlocked: row.is_admin || !!u.jean,
    joaopauloUnlocked: row.is_admin || !!u.joaopaulo,
    wallaceUnlocked: row.is_admin || !!u.wallace,
    violonistaUnlocked: row.is_admin || !!u.violonista,
    calendarioUnlocked: row.is_admin || !!u.calendario,
    isAdmin: !!row.is_admin,
    spins: row.spins || 0,
    taxiPassUsed: !!row.taxi_pass_used,
    seenCharacters: Array.isArray(row.seen_characters) ? row.seen_characters : [],
  };
}

export async function loadCurrentProfile(): Promise<CloudProfile | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (error) return null;
  if (!data) {
    // OAuth can create the auth session before the profile trigger finishes.
    // Keep the player in the game instead of returning to the login screen.
    return rowToProfile({ id: user.id, name: user.user_metadata?.name, coin_bank: 0, spins: 0, is_admin: false, characters_unlocked: {} }, user.email ?? null);
  }
  const { data: isAdmin } = await supabase.rpc('has_role', { _user_id: user.id, _role: 'admin' });
  return rowToProfile({ ...data, is_admin: isAdmin === true || data.is_admin === true }, user.email ?? null);
}

export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return { error };
}

export async function signUp(email: string, password: string, name?: string) {
  const { error } = await supabase.auth.signUp({
    email, password,
    options: {
      emailRedirectTo: window.location.origin,
      data: name ? { name } : undefined,
    },
  });
  return { error };
}

export async function signOut() {
  await supabase.auth.signOut();
}

/** Ensures the reserved admin account exists and signs in as it. Called by the coroa 👑 button. */
export const ADMIN_EMAIL = 'admin@jp.local';
export const ADMIN_PASSWORD = '1299';
const ADMIN_AUTH_PW = 'admin-jp-127';

/** Login do ADMIN interno do jogo: libera todos os personagens. */
export async function adminLogin(password: string) {
  if (password !== ADMIN_PASSWORD) return { error: new Error('Senha incorreta'), profile: null };
  // O ADMIN interno é local e entra sem depender do Supabase/rede.
  return { error: null, profile: localAdminProfile() };
}

async function ensureAdminFlag() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from('profiles').update({ is_admin: true, name: 'João' }).eq('id', user.id);
}

function localAdminProfile(): CloudProfile {
  return rowToProfile({ id: 'local-admin', name: 'Administrador', coin_bank: 999999999, spins: 999999999, is_admin: true, characters_unlocked: {} }, null);
}

export async function addCoins(profile: CloudProfile, amount: number): Promise<CloudProfile> {
  if (profile.isAdmin || amount === 0) return profile;
  const next = Math.max(0, profile.coinBank + amount);
  await supabase.from('profiles').update({ coin_bank: next }).eq('id', profile.id);
  return { ...profile, coinBank: next };
}

export async function addSpins(profile: CloudProfile, delta: number): Promise<CloudProfile> {
  const next = Math.max(0, profile.spins + delta);
  await supabase.from('profiles').update({ spins: next }).eq('id', profile.id);
  return { ...profile, spins: next };
}

export async function buyCharacter(profile: CloudProfile, key: keyof UnlockedMap, price: number) {
  if (profile.isAdmin) return { success: true, profile };
  if (profile.coinBank < price) return { success: false, profile };
  const unlocked = {
    henry: profile.hennryUnlocked, andrey: profile.andreyUnlocked, larissa: profile.larissaUnlocked,
    davi: profile.daviUnlocked, emily: profile.emilyUnlocked, isabella: profile.isabellaUnlocked,
    sther: profile.stherUnlocked, davisantos: profile.davisantosUnlocked, mariane: profile.marianeUnlocked,
    pedro: profile.pedroUnlocked, joaomiguel: profile.joaomiguelUnlocked, bernardo: profile.bernardoUnlocked, jean: profile.jeanUnlocked, joaopaulo: profile.joaopauloUnlocked, wallace: profile.wallaceUnlocked, violonista: profile.violonistaUnlocked, calendario: profile.calendarioUnlocked,
    [key]: true,
  };
  const nextCoins = profile.coinBank - price;
  await supabase.from('profiles').update({ coin_bank: nextCoins, characters_unlocked: unlocked }).eq('id', profile.id);
  return { success: true, profile: { ...profile, coinBank: nextCoins,
    hennryUnlocked: unlocked.henry!, andreyUnlocked: unlocked.andrey!, larissaUnlocked: unlocked.larissa!,
    daviUnlocked: unlocked.davi!, emilyUnlocked: unlocked.emily!, isabellaUnlocked: unlocked.isabella!,
    stherUnlocked: unlocked.sther!, davisantosUnlocked: unlocked.davisantos!, marianeUnlocked: unlocked.mariane!,
    pedroUnlocked: unlocked.pedro!, joaomiguelUnlocked: unlocked.joaomiguel!, bernardoUnlocked: unlocked.bernardo!, jeanUnlocked: unlocked.jean!, joaopauloUnlocked: unlocked.joaopaulo!, wallaceUnlocked: unlocked.wallace!, violonistaUnlocked: unlocked.violonista!, calendarioUnlocked: unlocked.calendario! } };
}

/** Libera um personagem pela chave da prisão; diferente da loja, não cobra moedas. */
export async function unlockCharacterWithKey(profile: CloudProfile, id: keyof UnlockedMap) {
  if (profile.isAdmin) return { success: true, profile };
  const unlocked = {
    henry: profile.hennryUnlocked, andrey: profile.andreyUnlocked, larissa: profile.larissaUnlocked,
    davi: profile.daviUnlocked, emily: profile.emilyUnlocked, isabella: profile.isabellaUnlocked,
    sther: profile.stherUnlocked, davisantos: profile.davisantosUnlocked, mariane: profile.marianeUnlocked,
    pedro: profile.pedroUnlocked, joaomiguel: profile.joaomiguelUnlocked, bernardo: profile.bernardoUnlocked,
    jean: profile.jeanUnlocked, joaopaulo: profile.joaopauloUnlocked, wallace: profile.wallaceUnlocked,
    violonista: profile.violonistaUnlocked, calendario: profile.calendarioUnlocked, [id]: true,
  } as UnlockedMap;
  if (profile.id !== 'guest') {
    const { error } = await supabase.from('profiles').update({ characters_unlocked: unlocked }).eq('id', profile.id);
    if (error) return { success: false, profile };
  }
  return { success: true, profile: { ...profile,
    hennryUnlocked: !!unlocked.henry, andreyUnlocked: !!unlocked.andrey, larissaUnlocked: !!unlocked.larissa,
    daviUnlocked: !!unlocked.davi, emilyUnlocked: !!unlocked.emily, isabellaUnlocked: !!unlocked.isabella,
    stherUnlocked: !!unlocked.sther, davisantosUnlocked: !!unlocked.davisantos, marianeUnlocked: !!unlocked.mariane,
    pedroUnlocked: !!unlocked.pedro, joaomiguelUnlocked: !!unlocked.joaomiguel, bernardoUnlocked: !!unlocked.bernardo,
    jeanUnlocked: !!unlocked.jean, joaopauloUnlocked: !!unlocked.joaopaulo, wallaceUnlocked: !!unlocked.wallace,
    violonistaUnlocked: !!unlocked.violonista, calendarioUnlocked: !!unlocked.calendario,
  } };
}

/** Save which freed characters are roaming the city for this account. */
export async function saveSeenCharacters(profile: CloudProfile, seen: string[]) {
  if (profile.id === 'guest') return;
  await supabase.from('profiles').update({ seen_characters: seen } as any).eq('id', profile.id);
}

/** Pays a taxi ride (first ride is free). Returns the updated profile or null when coins are short. */
export async function payTaxi(profile: CloudProfile, fare: number): Promise<CloudProfile | null> {
  if (profile.isAdmin) return { ...profile, taxiPassUsed: true };
  const f = fare <= 0 ? 0 : Math.min(50, Math.max(5, Math.round(fare)));
  if (profile.id === 'guest') {
    if (!profile.taxiPassUsed) return { ...profile, taxiPassUsed: true };
    if (profile.coinBank < f) return null;
    return { ...profile, coinBank: profile.coinBank - f };
  }
  if (!profile.taxiPassUsed) {
    const { data, error } = await supabase.from('profiles').update({ taxi_pass_used: true }).eq('id', profile.id).select().single();
    if (error || !data) return null;
    return rowToProfile(data, null);
  }
  const { data, error } = await supabase.rpc('pay_city_taxi', { _fare: f });
  if (error || !data) return null;
  return rowToProfile(data, null);
}
