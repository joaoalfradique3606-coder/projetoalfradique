CREATE TABLE public.levels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  author text NOT NULL DEFAULT 'joao',
  order_index integer NOT NULL DEFAULT 0,
  width integer NOT NULL,
  height integer NOT NULL,
  map_data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.levels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view levels" ON public.levels FOR SELECT USING (true);
CREATE POLICY "Anyone can insert levels" ON public.levels FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update levels" ON public.levels FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete levels" ON public.levels FOR DELETE USING (true);

CREATE INDEX idx_levels_order ON public.levels(order_index);

CREATE TABLE public.level_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id text NOT NULL,
  level_id uuid NOT NULL REFERENCES public.levels(id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(profile_id, level_id)
);

ALTER TABLE public.level_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view progress" ON public.level_progress FOR SELECT USING (true);
CREATE POLICY "Anyone can insert progress" ON public.level_progress FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can delete progress" ON public.level_progress FOR DELETE USING (true);

CREATE OR REPLACE FUNCTION public.update_levels_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER trg_levels_updated
BEFORE UPDATE ON public.levels
FOR EACH ROW EXECUTE FUNCTION public.update_levels_updated_at();