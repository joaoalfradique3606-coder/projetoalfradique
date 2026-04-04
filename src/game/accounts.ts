// Simple localStorage-based account system
export interface UserProfile {
  id: string;
  name: string;
  coinBank: number;
  hennryUnlocked: boolean;
}

const STORAGE_KEY = 'cogumelo_profiles';
const PASSWORDS: Record<string, string> = {
  joao: '127',
  hennry: '667',
};

function loadProfiles(): Record<string, UserProfile> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {};
}

function saveProfiles(profiles: Record<string, UserProfile>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
}

export function validatePassword(profileId: string, password: string): boolean {
  return PASSWORDS[profileId] === password;
}

export function getProfile(profileId: string): UserProfile | null {
  const profiles = loadProfiles();
  return profiles[profileId] || null;
}

export function getOrCreateProfile(profileId: string): UserProfile {
  const profiles = loadProfiles();
  if (!profiles[profileId]) {
    profiles[profileId] = {
      id: profileId,
      name: profileId === 'joao' ? 'João' : profileId === 'hennry' ? 'Hennry' : 'Convidado',
      coinBank: 0,
      hennryUnlocked: false,
    };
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
  profiles[profileId].coinBank = Math.max(0, profiles[profileId].coinBank + coins);
  saveProfiles(profiles);
  return profiles[profileId];
}

export function purchaseHennry(profileId: string): { success: boolean; profile: UserProfile } {
  if (profileId === 'guest') return { success: false, profile: getOrCreateProfile('guest') };
  const profiles = loadProfiles();
  const profile = profiles[profileId] || getOrCreateProfile(profileId);
  if (profile.coinBank >= 100 && !profile.hennryUnlocked) {
    profile.coinBank -= 100;
    profile.hennryUnlocked = true;
    profiles[profileId] = profile;
    saveProfiles(profiles);
    return { success: true, profile };
  }
  return { success: false, profile };
}
