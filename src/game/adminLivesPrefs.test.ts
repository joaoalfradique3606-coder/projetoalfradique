import { describe, expect, it } from 'vitest';
import { readAdminUnlimitedLivesPreference, writeAdminUnlimitedLivesPreference } from './adminLivesPrefs';

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
}

describe('preferência admin de vidas ilimitadas', () => {
  it('mantém vidas ilimitadas ligadas por padrão apenas para o admin', () => {
    const storage = memoryStorage();
    expect(readAdminUnlimitedLivesPreference('admin-1', true, storage)).toBe(true);
    expect(readAdminUnlimitedLivesPreference('user-1', false, storage)).toBe(false);
  });

  it('persiste a opção desligada para o perfil admin', () => {
    const storage = memoryStorage();
    writeAdminUnlimitedLivesPreference('admin-1', true, false, storage);
    expect(readAdminUnlimitedLivesPreference('admin-1', true, storage)).toBe(false);
  });

  it('ignora tentativa de gravar a opção em um perfil que não é admin', () => {
    const storage = memoryStorage();
    writeAdminUnlimitedLivesPreference('user-1', false, true, storage);
    expect(readAdminUnlimitedLivesPreference('user-1', false, storage)).toBe(false);
  });
});
