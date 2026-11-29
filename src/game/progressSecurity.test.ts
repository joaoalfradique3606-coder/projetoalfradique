import { describe, expect, it } from 'vitest';
import migration from '../../drizzle/migrations/0001_restrict_level_progress_to_own_account.sql?raw';

describe('progress access migration', () => {
  it.each(['SELECT', 'INSERT', 'DELETE'])('restricts %s to the signed-in account', command => {
    const policy = migration.split(';').find(sql => sql.includes('CREATE POLICY') && sql.includes(`FOR ${command} `));
    expect(policy).toBeDefined();
    expect(policy).toContain('TO authenticated');
    expect(policy).toContain('profile_id = (select auth.uid())::text');
    expect(policy).not.toMatch(/\(\s*true\s*\)/i);
  });
  it('removes anonymous access to progress', () => {
    expect(migration).toContain('REVOKE ALL ON TABLE public.level_progress FROM anon;');
  });
});