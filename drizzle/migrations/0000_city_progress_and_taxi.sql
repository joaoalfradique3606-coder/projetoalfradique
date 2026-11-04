ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS completed_levels jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS seen_characters jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS taxi_pass_used boolean NOT NULL DEFAULT false;
CREATE TABLE public.city_settings (
  id text PRIMARY KEY DEFAULT 'main',
  taxi_x numeric NOT NULL DEFAULT 715,
  taxi_y numeric NOT NULL DEFAULT 155,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.city_settings TO anon;
GRANT SELECT, INSERT, UPDATE ON public.city_settings TO authenticated;
GRANT ALL ON public.city_settings TO service_role;
ALTER TABLE public.city_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "City settings are visible" ON public.city_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Signed in map authors insert city settings" ON public.city_settings FOR INSERT TO authenticated WITH CHECK (id = 'main');
CREATE POLICY "Signed in map authors update city settings" ON public.city_settings FOR UPDATE TO authenticated USING (id = 'main') WITH CHECK (id = 'main');
UPDATE public.profiles p SET completed_levels = COALESCE((SELECT jsonb_agg(DISTINCT lp.level_id::text) FROM public.level_progress lp WHERE lp.profile_id = p.id::text), '[]'::jsonb);
CREATE OR REPLACE FUNCTION public.claim_city_reward(_level_id uuid, _character text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE result jsonb;
BEGIN
  UPDATE public.profiles SET completed_levels = completed_levels || jsonb_build_array(_level_id::text),
    seen_characters = CASE WHEN _character IS NULL OR seen_characters ? _character THEN seen_characters ELSE seen_characters || jsonb_build_array(_character) END
  WHERE id = auth.uid() AND NOT (completed_levels ? _level_id::text)
  RETURNING to_jsonb(profiles.*) INTO result;
  RETURN result;
END;
$$;
GRANT EXECUTE ON FUNCTION public.claim_city_reward(uuid, text) TO authenticated;
CREATE OR REPLACE FUNCTION public.pay_city_taxi(_fare integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE result jsonb;
BEGIN
  IF _fare < 5 OR _fare > 50 THEN RAISE EXCEPTION 'Invalid taxi fare'; END IF;
  UPDATE public.profiles SET coin_bank = coin_bank - CASE WHEN taxi_pass_used THEN _fare ELSE 0 END, taxi_pass_used = true
  WHERE id = auth.uid() AND (NOT taxi_pass_used OR coin_bank >= _fare)
  RETURNING to_jsonb(profiles.*) INTO result;
  RETURN result;
END;
$$;
GRANT EXECUTE ON FUNCTION public.pay_city_taxi(integer) TO authenticated;