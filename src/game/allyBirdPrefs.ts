export interface PreferenceStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const preferenceKey = (profileId: string) => `jp.admin.ally-bird.v1:${profileId}`;

function getSessionStorage(): PreferenceStorage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.sessionStorage;
  } catch {
    return undefined;
  }
}

export function readAllyBirdPreference(
  profileId: string | undefined,
  isAdmin: boolean,
  storage: PreferenceStorage | undefined = getSessionStorage(),
): boolean {
  if (!profileId || !isAdmin || !storage) return false;
  try {
    return storage.getItem(preferenceKey(profileId)) === '1';
  } catch {
    return false;
  }
}

export function writeAllyBirdPreference(
  profileId: string | undefined,
  isAdmin: boolean,
  enabled: boolean,
  storage: PreferenceStorage | undefined = getSessionStorage(),
): void {
  if (!profileId || !isAdmin || !storage) return;
  try {
    storage.setItem(preferenceKey(profileId), enabled ? '1' : '0');
  } catch {
    // Storage can be disabled by the browser; the live React state still works.
  }
}

const hatchedBirdKey = (profileId: string) => `jp.hatched.gray-bird.v1:${profileId}`;

export function readHatchedBirdPreference(profileId: string | undefined): boolean {
  if (!profileId) return false;
  try { return typeof localStorage !== 'undefined' && localStorage.getItem(hatchedBirdKey(profileId)) === '1'; }
  catch { return false; }
}

export function writeHatchedBirdPreference(profileId: string | undefined, enabled: boolean): void {
  if (!profileId) return;
  try { localStorage.setItem(hatchedBirdKey(profileId), enabled ? '1' : '0'); } catch { /* persistence unavailable */ }
}
