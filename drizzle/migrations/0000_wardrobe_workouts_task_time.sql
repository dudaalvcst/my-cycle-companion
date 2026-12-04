ALTER TABLE public.tasks ADD COLUMN due_time time;

CREATE TABLE public.wardrobe_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'top',
  image_path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.wardrobe_items TO authenticated;
GRANT ALL ON public.wardrobe_items TO service_role;
ALTER TABLE public.wardrobe_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own wardrobe" ON public.wardrobe_items FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE INDEX wardrobe_items_user_idx ON public.wardrobe_items (user_id, created_at desc);

CREATE TABLE public.outfits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL DEFAULT '',
  mode text NOT NULL DEFAULT 'collage',
  item_ids uuid[] NOT NULL DEFAULT '{}',
  doll jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.outfits TO authenticated;
GRANT ALL ON public.outfits TO service_role;
ALTER TABLE public.outfits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own outfits" ON public.outfits FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE INDEX outfits_user_idx ON public.outfits (user_id, created_at desc);

CREATE TABLE public.workout_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  goals text[] NOT NULL DEFAULT '{}',
  plan jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workout_plans TO authenticated;
GRANT ALL ON public.workout_plans TO service_role;
ALTER TABLE public.workout_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own workouts" ON public.workout_plans FOR ALL TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE INDEX workout_plans_user_idx ON public.workout_plans (user_id, created_at desc);

CREATE POLICY "wardrobe read own" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'wardrobe' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "wardrobe insert own" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'wardrobe' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "wardrobe delete own" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'wardrobe' AND (storage.foldername(name))[1] = (select auth.uid())::text);