// Simple localStorage-based account system
export interface UserProfile {
  id: string;
  name: string;
  coinBank: number;
  hennryUnlocked: boolean;
  andreyUnlocked: boolean;
  larissaUnlocked: boolean;
}

const STORAGE_KEY = 'cogumelo_profiles';
const PASSWORDS: Record<string, string> = {
  joao: '127',
  hennry: '667',
  andrey: '321',
  larissa: '888',
};

const INFINITE_COINS = 999999999;
const INFINITE_PROFILES = new Set(['joao']);

function applyInfinite(p: UserProfile) {
  if (INFINITE_PROFILES.has(p.id)) {
    p.coinBank = INFINITE_COINS;
    // Joao always owns everything
    p.hennryUnlocked = true;
    p.andreyUnlocked = true;
    p.larissaUnlocked = true;
  }
}

function loadProfiles(): Record<string, UserProfile> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, UserProfile>;
      Object.values(parsed).forEach(p => {
        if (typeof p.andreyUnlocked !== 'boolean') p.andreyUnlocked = false;
        if (typeof p.larissaUnlocked !== 'boolean') p.larissaUnlocked = false;
        applyInfinite(p);
      });
      return parsed;
    }
  } catch {}
  return {};
}

function saveProfiles(profiles: Record<string, UserProfile>) {
  Object.values(profiles).forEach(applyInfinite);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
}

export function validatePassword(profileId: string, password: string): boolean {
  return PASSWORDS[profileId] === password;
}

export function getProfile(profileId: string): UserProfile | null {
  const profiles = loadProfiles();
  return profiles[profileId] || null;
}

function defaultName(profileId: string): string {
  if (profileId === 'joao') return 'João';
  if (profileId === 'hennry') return 'Hennry';
  if (profileId === 'andrey') return 'Andrey';
  if (profileId === 'larissa') return 'Larissa';
  return 'Convidado';
}

export function getOrCreateProfile(profileId: string): UserProfile {
  const profiles = loadProfiles();
  if (!profiles[profileId]) {
    profiles[profileId] = {
      id: profileId,
      name: defaultName(profileId),
      coinBank: 0,
      hennryUnlocked: false,
      andreyUnlocked: profileId === 'andrey',
      larissaUnlocked: profileId === 'larissa',
    };
    applyInfinite(profiles[profileId]);
    saveProfiles(profiles);
  }
  return profiles[profileId];
}

export function addCoinsToBank(profileId: string, coins: number): UserProfile {
  if (profileId === 'guest') return getOrCreateProfile('guest');
  const profiles = loadProfiles();
  if (!profiles[profileId]) {
    profiles[profileId] = getOrCreateProfile(profileId);
  }
  if (INFINITE_PROFILES.has(profileId)) {
    profiles[profileId].coinBank = INFINITE_COINS;
  } else {
    profiles[profileId].coinBank = Math.max(0, profiles[profileId].coinBank + coins);
  }
  saveProfiles(profiles);
  return profiles[profileId];
}

function buyChar(profileId: string, key: 'hennryUnlocked' | 'andreyUnlocked' | 'larissaUnlocked', price: number) {
  if (profileId === 'guest') return { success: false, profile: getOrCreateProfile('guest') };
  const profiles = loadProfiles();
  const profile = profiles[profileId] || getOrCreateProfile(profileId);
  if (profile.coinBank >= price && !profile[key]) {
    if (!INFINITE_PROFILES.has(profileId)) profile.coinBank -= price;
    profile[key] = true;
    profiles[profileId] = profile;
    saveProfiles(profiles);
    return { success: true, profile };
  }
  return { success: false, profile };
}

export function purchaseHennry(profileId: string) { return buyChar(profileId, 'hennryUnlocked', 100); }
export function purchaseAndrey(profileId: string) { return buyChar(profileId, 'andreyUnlocked', 150); }
export function purchaseLarissa(profileId: string) { return buyChar(profileId, 'larissaUnlocked', 200); }
