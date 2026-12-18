import { describe, expect, it } from 'vitest';
import { readAllyBirdPreference, writeAllyBirdPreference, type PreferenceStorage } from './allyBirdPrefs';

function memoryStorage(): PreferenceStorage {
  const entries = new Map<string, string>();
  return {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => { entries.set(key, value); },
  };
}

describe('preferência do pássaro aliado', () => {
  it('persiste por perfil durante a sessão para o administrador', () => {
    const storage = memoryStorage();
    writeAllyBirdPreference('admin-1', true, true, storage);
    expect(readAllyBirdPreference('admin-1', true, storage)).toBe(true);
    expect(readAllyBirdPreference('player-2', true, storage)).toBe(false);
  });

  it('não lê nem grava a preferência para perfis não administradores', () => {
    const storage = memoryStorage();
    writeAllyBirdPreference('player-2', false, true, storage);
    expect(readAllyBirdPreference('player-2', false, storage)).toBe(false);
    expect(readAllyBirdPreference('player-2', true, storage)).toBe(false);
  });
});
