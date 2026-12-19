-- Fases criadas no celular precisam ser persistidas no mesmo banco para
-- aparecerem em outros dispositivos. Mantém leitura pública, mas exige login
-- para escrever; nenhum dado existente é apagado ou substituído.
DROP POLICY IF EXISTS "Admins create levels" ON public.levels;
DROP POLICY IF EXISTS "Admins update levels" ON public.levels;
DROP POLICY IF EXISTS "Admins delete levels" ON public.levels;

CREATE POLICY "Authenticated users create levels"
  ON public.levels FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users update levels"
  ON public.levels FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users delete levels"
  ON public.levels FOR DELETE TO authenticated
  USING (true);
