import type { PreferenceStorage } from './allyBirdPrefs';

const preferenceKey = (profileId: string) => `jp.admin.unlimited-lives.v1:${profileId}`;

function getStorage(): PreferenceStorage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

export function readAdminUnlimitedLivesPreference(
  profileId: string | undefined,
  isAdmin: boolean,
  storage: PreferenceStorage | undefined = getStorage(),
): boolean {
  if (!profileId || !isAdmin) return false;
  if (!storage) return true;
  try {
    return storage.getItem(preferenceKey(profileId)) !== '0';
  } catch {
    return true;
  }
}

export function writeAdminUnlimitedLivesPreference(
  profileId: string | undefined,
  isAdmin: boolean,
  enabled: boolean,
  storage: PreferenceStorage | undefined = getStorage(),
): void {
  if (!profileId || !isAdmin || !storage) return;
  try {
    storage.setItem(preferenceKey(profileId), enabled ? '1' : '0');
  } catch {
    // Storage can be disabled; the current React state still takes effect.
  }
}
