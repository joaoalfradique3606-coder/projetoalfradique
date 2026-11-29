import { describe, expect, it } from 'vitest';
import sql from '../../drizzle/migrations/0002_admin_only_level_management.sql?raw';

describe('admin level permissions', () => {
  it.each(['INSERT', 'UPDATE', 'DELETE'])('restricts %s to protected admin roles', command => {
    const policy = sql.split(';').find(s => s.includes('CREATE POLICY') && s.includes('ON public.levels') && s.includes(`FOR ${command}`));
    expect(policy).toContain('TO authenticated');
    expect(policy).toContain("public.has_role((select auth.uid()), 'admin')");
    expect(policy).not.toContain('is_admin');
  });
  it('never lets players assign their own role', () => {
    const policies = sql.split(';').filter(s => s.includes('CREATE POLICY') && s.includes('ON public.user_roles'));
    expect(policies).toHaveLength(1);
    expect(policies[0]).toContain('FOR SELECT');
    expect(sql).not.toMatch(/GRANT (?:ALL|INSERT|UPDATE|DELETE).*user_roles TO authenticated/);
  });
});