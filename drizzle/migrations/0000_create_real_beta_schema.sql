CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'New member',
  date_of_birth date,
  goal text NOT NULL DEFAULT 'build',
  training_days integer NOT NULL DEFAULT 3 CHECK (training_days BETWEEN 1 AND 7),
  usual_training_time time NOT NULL DEFAULT '18:30',
  height_cm numeric,
  weight_kg numeric,
  units text NOT NULL DEFAULT 'metric' CHECK (units IN ('metric','imperial')),
  timezone text NOT NULL DEFAULT 'Europe/London',
  onboarding_complete boolean NOT NULL DEFAULT false,
  social_enabled boolean NOT NULL DEFAULT false,
  friend_code text NOT NULL UNIQUE DEFAULT upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),
  invite_code text NOT NULL UNIQUE DEFAULT upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)),
  welcome_seen_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;

CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "Users create own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  policy_version text NOT NULL DEFAULT '2026-12-01',
  health_accepted boolean NOT NULL,
  marketing_accepted boolean NOT NULL DEFAULT false,
  accepted_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, policy_version)
);
GRANT SELECT, INSERT, UPDATE ON public.consents TO authenticated;
GRANT ALL ON public.consents TO service_role;
ALTER TABLE public.consents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own consents" ON public.consents FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.app_state (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  state jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.app_state TO authenticated;
GRANT ALL ON public.app_state TO service_role;
ALTER TABLE public.app_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own app state" ON public.app_state FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.food_logs (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  logged_on date NOT NULL,
  logged_at timestamptz NOT NULL DEFAULT now(),
  meal text NOT NULL,
  kind text NOT NULL DEFAULT 'food',
  name text NOT NULL,
  brand text,
  serving_label text NOT NULL DEFAULT '1 serving',
  quantity numeric NOT NULL DEFAULT 1,
  nutrients jsonb NOT NULL DEFAULT '{}'::jsonb,
  source text NOT NULL DEFAULT 'manual',
  external_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.food_logs TO authenticated;
GRANT ALL ON public.food_logs TO service_role;
ALTER TABLE public.food_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own food logs" ON public.food_logs FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE INDEX food_logs_user_day_idx ON public.food_logs(user_id, logged_on);

CREATE TABLE public.water_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  logged_on date NOT NULL,
  amount_ml integer NOT NULL CHECK (amount_ml > 0 AND amount_ml <= 5000),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.water_logs TO authenticated;
GRANT ALL ON public.water_logs TO service_role;
ALTER TABLE public.water_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own water logs" ON public.water_logs FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE INDEX water_logs_user_day_idx ON public.water_logs(user_id, logged_on);

CREATE TABLE public.saved_meals (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  meal text,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_meals TO authenticated;
GRANT ALL ON public.saved_meals TO service_role;
ALTER TABLE public.saved_meals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own saved meals" ON public.saved_meals FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.saved_foods (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  list_kind text NOT NULL CHECK (list_kind IN ('favourite','recent')),
  food jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_foods TO authenticated;
GRANT ALL ON public.saved_foods TO service_role;
ALTER TABLE public.saved_foods ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own saved foods" ON public.saved_foods FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.workouts (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  programme_id text,
  day_id text,
  title text NOT NULL,
  scheduled_for date,
  started_at timestamptz,
  completed_at timestamptz,
  status text NOT NULL DEFAULT 'planned',
  readiness jsonb NOT NULL DEFAULT '{}'::jsonb,
  notes text,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workouts TO authenticated;
GRANT ALL ON public.workouts TO service_role;
ALTER TABLE public.workouts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own workouts" ON public.workouts FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE INDEX workouts_user_completed_idx ON public.workouts(user_id, completed_at);

CREATE TABLE public.workout_sets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  workout_id uuid NOT NULL REFERENCES public.workouts(id) ON DELETE CASCADE,
  exercise_id text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  set_number integer NOT NULL DEFAULT 1,
  weight_kg numeric,
  reps integer,
  effort numeric,
  completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workout_sets TO authenticated;
GRANT ALL ON public.workout_sets TO service_role;
ALTER TABLE public.workout_sets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own workout sets" ON public.workout_sets FOR ALL TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.workouts w WHERE w.id = workout_id AND w.user_id = auth.uid())) WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.workouts w WHERE w.id = workout_id AND w.user_id = auth.uid()));

CREATE TABLE public.planned_sessions (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  scheduled_for date NOT NULL,
  day_id text NOT NULL,
  title text NOT NULL,
  session_time time,
  plan jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.planned_sessions TO authenticated;
GRANT ALL ON public.planned_sessions TO service_role;
ALTER TABLE public.planned_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own planned sessions" ON public.planned_sessions FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.personal_records (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  exercise_id text NOT NULL,
  achieved_on date NOT NULL,
  weight_kg numeric,
  reps integer,
  estimated_max_kg numeric,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.personal_records TO authenticated;
GRANT ALL ON public.personal_records TO service_role;
ALTER TABLE public.personal_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own personal records" ON public.personal_records FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.daily_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  progress_on date NOT NULL,
  cores jsonb NOT NULL DEFAULT '{}'::jsonb,
  energy_percent integer NOT NULL DEFAULT 0,
  performance_percent integer NOT NULL DEFAULT 0,
  hydration_percent integer NOT NULL DEFAULT 0,
  recovery_percent integer NOT NULL DEFAULT 0,
  perfect_day boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, progress_on)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_progress TO authenticated;
GRANT ALL ON public.daily_progress TO service_role;
ALTER TABLE public.daily_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own daily progress" ON public.daily_progress FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.user_game (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  xp integer NOT NULL DEFAULT 0,
  level integer NOT NULL DEFAULT 1,
  current_streak integer NOT NULL DEFAULT 0,
  longest_streak integer NOT NULL DEFAULT 0,
  last_activity_on date,
  freezes integer NOT NULL DEFAULT 0,
  game jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.user_game TO authenticated;
GRANT ALL ON public.user_game TO service_role;
ALTER TABLE public.user_game ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own game" ON public.user_game FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users create own game" ON public.user_game FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users update own game" ON public.user_game FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.xp_events (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount integer NOT NULL CHECK (amount > 0 AND amount <= 1000),
  event_key text NOT NULL,
  label text NOT NULL,
  occurred_on date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, id)
);
GRANT SELECT, INSERT ON public.xp_events TO authenticated;
GRANT ALL ON public.xp_events TO service_role;
ALTER TABLE public.xp_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own XP" ON public.xp_events FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users add own XP" ON public.xp_events FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE INDEX xp_events_user_created_idx ON public.xp_events(user_id, created_at);

CREATE TABLE public.user_badges (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  badge_key text NOT NULL,
  label text NOT NULL,
  earned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, badge_key)
);
GRANT SELECT, INSERT, DELETE ON public.user_badges TO authenticated;
GRANT ALL ON public.user_badges TO service_role;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own badges" ON public.user_badges FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.quests (
  key text PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL,
  xp integer NOT NULL,
  active boolean NOT NULL DEFAULT true
);
GRANT SELECT ON public.quests TO authenticated;
GRANT ALL ON public.quests TO service_role;
ALTER TABLE public.quests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read quests" ON public.quests FOR SELECT TO authenticated USING (true);
INSERT INTO public.quests(key,title,description,xp) VALUES
('first-log','Log your first food or drink','Start a real log today.',10),
('first-workout','Finish your first workout','Complete a planned session.',25),
('perfect-day','Close all 4 Cores','Complete Energy, Performance, Hydration and Recovery.',50),
('three-day-streak','Build a 3-day streak','Be active on three days in a row.',30);

CREATE TABLE public.user_quests (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  quest_key text NOT NULL REFERENCES public.quests(key) ON DELETE CASCADE,
  progress integer NOT NULL DEFAULT 0,
  target integer NOT NULL DEFAULT 1,
  completed_at timestamptz,
  UNIQUE(user_id, quest_key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_quests TO authenticated;
GRANT ALL ON public.user_quests TO service_role;
ALTER TABLE public.user_quests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own quests" ON public.user_quests FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.coach_conversations (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Coach chat',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.coach_conversations TO authenticated;
GRANT ALL ON public.coach_conversations TO service_role;
ALTER TABLE public.coach_conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own Coach conversations" ON public.coach_conversations FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.coach_messages (
  id uuid PRIMARY KEY,
  conversation_id uuid NOT NULL REFERENCES public.coach_conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user','assistant','system')),
  content jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.coach_messages TO authenticated;
GRANT ALL ON public.coach_messages TO service_role;
ALTER TABLE public.coach_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own Coach messages" ON public.coach_messages FOR ALL TO authenticated USING (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.coach_conversations c WHERE c.id = conversation_id AND c.user_id = auth.uid())) WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.coach_conversations c WHERE c.id = conversation_id AND c.user_id = auth.uid()));

CREATE TABLE public.coach_usage (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  usage_on date NOT NULL,
  message_count integer NOT NULL DEFAULT 0,
  PRIMARY KEY(user_id, usage_on)
);
GRANT SELECT ON public.coach_usage TO authenticated;
GRANT ALL ON public.coach_usage TO service_role;
ALTER TABLE public.coach_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own Coach usage" ON public.coach_usage FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.consume_coach_message()
RETURNS TABLE(allowed boolean, remaining integer, used integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE current_count integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  INSERT INTO public.coach_usage(user_id, usage_on, message_count)
  VALUES(auth.uid(), (now() AT TIME ZONE 'Europe/London')::date, 0)
  ON CONFLICT(user_id, usage_on) DO NOTHING;
  SELECT message_count INTO current_count FROM public.coach_usage
  WHERE user_id = auth.uid() AND usage_on = (now() AT TIME ZONE 'Europe/London')::date FOR UPDATE;
  IF current_count >= 30 THEN
    RETURN QUERY SELECT false, 0, current_count;
    RETURN;
  END IF;
  UPDATE public.coach_usage SET message_count = message_count + 1
  WHERE user_id = auth.uid() AND usage_on = (now() AT TIME ZONE 'Europe/London')::date
  RETURNING message_count INTO current_count;
  RETURN QUERY SELECT true, 30-current_count, current_count;
END;
$$;
REVOKE ALL ON FUNCTION public.consume_coach_message() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.consume_coach_message() TO authenticated;

CREATE TABLE public.notification_settings (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  preferences jsonb NOT NULL DEFAULT '{}'::jsonb,
  quiet_hours jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.notification_settings TO authenticated;
GRANT ALL ON public.notification_settings TO service_role;
ALTER TABLE public.notification_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own notification settings" ON public.notification_settings FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own notifications" ON public.notifications FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.getting_started (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_key text NOT NULL,
  completed_at timestamptz,
  dismissed_at timestamptz,
  PRIMARY KEY(user_id,item_key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.getting_started TO authenticated;
GRANT ALL ON public.getting_started TO service_role;
ALTER TABLE public.getting_started ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own Getting started" ON public.getting_started FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.user_settings (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  theme text NOT NULL DEFAULT 'system' CHECK (theme IN ('light','dark','system')),
  simple_mode boolean NOT NULL DEFAULT true,
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.user_settings TO authenticated;
GRANT ALL ON public.user_settings TO service_role;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own settings" ON public.user_settings FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.friendships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  addressee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted')),
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  CHECK(requester_id <> addressee_id),
  UNIQUE(requester_id, addressee_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.friendships TO authenticated;
GRANT ALL ON public.friendships TO service_role;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own friendships" ON public.friendships FOR SELECT TO authenticated USING (requester_id = auth.uid() OR addressee_id = auth.uid());
CREATE POLICY "Users request friends" ON public.friendships FOR INSERT TO authenticated WITH CHECK (requester_id = auth.uid());
CREATE POLICY "Recipients accept friends" ON public.friendships FOR UPDATE TO authenticated USING (addressee_id = auth.uid()) WITH CHECK (addressee_id = auth.uid());
CREATE POLICY "Either person removes friendship" ON public.friendships FOR DELETE TO authenticated USING (requester_id = auth.uid() OR addressee_id = auth.uid());

CREATE TABLE public.blocks (
  blocker_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(blocker_id,blocked_id),
  CHECK(blocker_id <> blocked_id)
);
GRANT SELECT, INSERT, DELETE ON public.blocks TO authenticated;
GRANT ALL ON public.blocks TO service_role;
ALTER TABLE public.blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own blocks" ON public.blocks FOR ALL TO authenticated USING (blocker_id = auth.uid()) WITH CHECK (blocker_id = auth.uid());

CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reported_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason text NOT NULL,
  details text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.reports TO authenticated;
GRANT ALL ON public.reports TO service_role;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users create and read own reports" ON public.reports FOR SELECT TO authenticated USING (reporter_id = auth.uid());
CREATE POLICY "Users report others" ON public.reports FOR INSERT TO authenticated WITH CHECK (reporter_id = auth.uid() AND reported_id <> auth.uid());

CREATE TABLE public.squads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  invite_code text NOT NULL UNIQUE DEFAULT upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.squads TO authenticated;
GRANT ALL ON public.squads TO service_role;
ALTER TABLE public.squads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Creators read own squads" ON public.squads FOR SELECT TO authenticated USING (created_by = auth.uid());
CREATE POLICY "Members create squads" ON public.squads FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid());
CREATE POLICY "Creators update squads" ON public.squads FOR UPDATE TO authenticated USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());
CREATE POLICY "Creators delete squads" ON public.squads FOR DELETE TO authenticated USING (created_by = auth.uid());

CREATE TABLE public.squad_members (
  squad_id uuid NOT NULL REFERENCES public.squads(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(squad_id,user_id)
);
GRANT SELECT, INSERT, DELETE ON public.squad_members TO authenticated;
GRANT ALL ON public.squad_members TO service_role;
ALTER TABLE public.squad_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own memberships" ON public.squad_members FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users join squads" ON public.squad_members FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users leave squads" ON public.squad_members FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.activity_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK(event_type IN ('core_closed','workout_completed','streak_milestone','personal_record')),
  label text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.activity_events TO authenticated;
GRANT ALL ON public.activity_events TO service_role;
ALTER TABLE public.activity_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read and add own activity" ON public.activity_events FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users add own activity" ON public.activity_events FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

CREATE TABLE public.feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  screen_name text NOT NULL,
  app_version text NOT NULL,
  message text NOT NULL,
  screenshot_path text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.feedback TO authenticated;
GRANT ALL ON public.feedback TO service_role;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users send and read own feedback" ON public.feedback FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users send feedback" ON public.feedback FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

CREATE TABLE public.error_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  message text NOT NULL,
  stack text,
  screen_name text,
  app_version text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.error_logs TO authenticated;
GRANT ALL ON public.error_logs TO service_role;
ALTER TABLE public.error_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users log and read own errors" ON public.error_logs FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users log own errors" ON public.error_logs FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() OR user_id IS NULL);

CREATE TABLE public.app_sessions (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  active_on date NOT NULL,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(user_id,active_on)
);
GRANT SELECT, INSERT, UPDATE ON public.app_sessions TO authenticated;
GRANT ALL ON public.app_sessions TO service_role;
ALTER TABLE public.app_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own app sessions" ON public.app_sessions FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.age_years(_dob date)
RETURNS integer LANGUAGE sql STABLE AS $$ SELECT floor(date_part('year', age(current_date, _dob)))::integer $$;
CREATE OR REPLACE FUNCTION public.social_allowed(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS(SELECT 1 FROM public.profiles p WHERE p.id = _user_id AND p.date_of_birth IS NOT NULL AND public.age_years(p.date_of_birth) >= 16 AND (public.age_years(p.date_of_birth) >= 18 OR p.social_enabled))
$$;
CREATE OR REPLACE FUNCTION public.weekly_xp(_user_id uuid)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(SUM(amount),0)::integer FROM public.xp_events WHERE user_id = _user_id AND created_at >= (date_trunc('week', now() AT TIME ZONE 'Europe/London') AT TIME ZONE 'Europe/London')
$$;
CREATE OR REPLACE FUNCTION public.is_blocked(_a uuid, _b uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS(SELECT 1 FROM public.blocks WHERE (blocker_id = _a AND blocked_id = _b) OR (blocker_id = _b AND blocked_id = _a))
$$;

CREATE OR REPLACE FUNCTION public.preview_friend_invite(_code text)
RETURNS TABLE(first_name text, valid boolean) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT split_part(p.display_name,' ',1), true FROM public.profiles p WHERE upper(p.invite_code) = upper(_code) OR upper(p.friend_code) = upper(_code) LIMIT 1
$$;
REVOKE ALL ON FUNCTION public.preview_friend_invite(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.preview_friend_invite(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.request_friend(_code text)
RETURNS TABLE(ok boolean, message text) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE target uuid; existing uuid;
BEGIN
  IF NOT public.social_allowed(auth.uid()) THEN RETURN QUERY SELECT false, 'Social is not available for this account.'; RETURN; END IF;
  SELECT id INTO target FROM public.profiles WHERE (upper(invite_code) = upper(_code) OR upper(friend_code) = upper(_code)) AND id <> auth.uid() LIMIT 1;
  IF target IS NULL THEN RETURN QUERY SELECT false, 'That friend code was not found.'; RETURN; END IF;
  IF NOT public.social_allowed(target) OR public.is_blocked(auth.uid(),target) THEN RETURN QUERY SELECT false, 'This person is not available.'; RETURN; END IF;
  SELECT id INTO existing FROM public.friendships WHERE (requester_id = auth.uid() AND addressee_id = target) OR (requester_id = target AND addressee_id = auth.uid());
  IF existing IS NOT NULL THEN
    UPDATE public.friendships SET status = 'accepted', responded_at = now() WHERE id = existing AND addressee_id = auth.uid();
    RETURN QUERY SELECT true, 'Friend request accepted.'; RETURN;
  END IF;
  INSERT INTO public.friendships(requester_id,addressee_id) VALUES(auth.uid(),target);
  RETURN QUERY SELECT true, 'Friend request sent.';
END;
$$;
REVOKE ALL ON FUNCTION public.request_friend(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_friend(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_friend_list()
RETURNS TABLE(friendship_id uuid, user_id uuid, first_name text, streak integer, weekly_xp integer, status text, incoming boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT f.id, p.id, split_part(p.display_name,' ',1), g.current_streak, public.weekly_xp(p.id), f.status, f.addressee_id = auth.uid()
  FROM public.friendships f JOIN public.profiles p ON p.id = CASE WHEN f.requester_id = auth.uid() THEN f.addressee_id ELSE f.requester_id END
  LEFT JOIN public.user_game g ON g.user_id = p.id
  WHERE (f.requester_id = auth.uid() OR f.addressee_id = auth.uid()) AND public.social_allowed(auth.uid()) AND public.social_allowed(p.id) AND NOT public.is_blocked(auth.uid(),p.id)
$$;
REVOKE ALL ON FUNCTION public.get_friend_list() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_friend_list() TO authenticated;

CREATE OR REPLACE FUNCTION public.create_squad(_name text)
RETURNS TABLE(id uuid, name text, invite_code text) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE new_id uuid; new_code text; clean text := left(trim(_name),40);
BEGIN
  IF NOT public.social_allowed(auth.uid()) THEN RAISE EXCEPTION 'Social is not available for this account'; END IF;
  IF length(clean) < 2 THEN RAISE EXCEPTION 'Choose a squad name'; END IF;
  INSERT INTO public.squads(name,created_by) VALUES(clean,auth.uid()) RETURNING squads.id,squads.invite_code INTO new_id,new_code;
  INSERT INTO public.squad_members(squad_id,user_id) VALUES(new_id,auth.uid());
  RETURN QUERY SELECT new_id,clean,new_code;
END;
$$;
REVOKE ALL ON FUNCTION public.create_squad(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_squad(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.join_squad(_code text)
RETURNS TABLE(ok boolean, squad_id uuid, squad_name text) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE found public.squads%ROWTYPE;
BEGIN
  IF NOT public.social_allowed(auth.uid()) THEN RETURN QUERY SELECT false,NULL::uuid,'Social is not available for this account.'; RETURN; END IF;
  SELECT * INTO found FROM public.squads WHERE upper(invite_code)=upper(_code) LIMIT 1;
  IF found.id IS NULL THEN RETURN QUERY SELECT false,NULL::uuid,'That squad invite was not found.'; RETURN; END IF;
  IF public.is_blocked(auth.uid(),found.created_by) THEN RETURN QUERY SELECT false,NULL::uuid,'This squad is not available.'; RETURN; END IF;
  IF (SELECT count(*) FROM public.squad_members WHERE squad_id=found.id) >= 20 AND NOT EXISTS(SELECT 1 FROM public.squad_members WHERE squad_id=found.id AND user_id=auth.uid()) THEN RETURN QUERY SELECT false,NULL::uuid,'This squad is full.'; RETURN; END IF;
  INSERT INTO public.squad_members(squad_id,user_id) VALUES(found.id,auth.uid()) ON CONFLICT DO NOTHING;
  RETURN QUERY SELECT true,found.id,found.name;
END;
$$;
REVOKE ALL ON FUNCTION public.join_squad(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.join_squad(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_squad_list()
RETURNS TABLE(id uuid, name text, invite_code text, member_count integer) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id,s.name,s.invite_code,(SELECT count(*)::integer FROM public.squad_members sm WHERE sm.squad_id=s.id)
  FROM public.squads s WHERE EXISTS(SELECT 1 FROM public.squad_members mine WHERE mine.squad_id=s.id AND mine.user_id=auth.uid())
$$;
REVOKE ALL ON FUNCTION public.get_squad_list() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_squad_list() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_squad_members(_squad_id uuid)
RETURNS TABLE(user_id uuid, first_name text, streak integer, weekly_xp integer) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id,split_part(p.display_name,' ',1),g.current_streak,public.weekly_xp(p.id)
  FROM public.squad_members sm JOIN public.profiles p ON p.id=sm.user_id LEFT JOIN public.user_game g ON g.user_id=p.id
  WHERE sm.squad_id=_squad_id AND EXISTS(SELECT 1 FROM public.squad_members mine WHERE mine.squad_id=_squad_id AND mine.user_id=auth.uid()) AND public.social_allowed(auth.uid()) AND public.social_allowed(p.id) AND NOT public.is_blocked(auth.uid(),p.id)
  ORDER BY public.weekly_xp(p.id) DESC,split_part(p.display_name,' ',1)
$$;
REVOKE ALL ON FUNCTION public.get_squad_members(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_squad_members(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_social_activity()
RETURNS TABLE(id uuid, user_id uuid, first_name text, event_type text, label text, created_at timestamptz) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT a.id,a.user_id,split_part(p.display_name,' ',1),a.event_type,a.label,a.created_at FROM public.activity_events a JOIN public.profiles p ON p.id=a.user_id
  WHERE a.user_id=auth.uid() OR (EXISTS(SELECT 1 FROM public.friendships f WHERE f.status='accepted' AND ((f.requester_id=auth.uid() AND f.addressee_id=a.user_id) OR (f.addressee_id=auth.uid() AND f.requester_id=a.user_id))) AND NOT public.is_blocked(auth.uid(),a.user_id))
  ORDER BY a.created_at DESC LIMIT 50
$$;
REVOKE ALL ON FUNCTION public.get_social_activity() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_social_activity() TO authenticated;

CREATE OR REPLACE FUNCTION public.recalculate_streak(_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE day date; previous date; latest date; run_count integer:=0; latest_run integer:=0; longest integer:=0; broken_latest boolean:=false; today_local date;
BEGIN
  SELECT COALESCE(timezone,'Europe/London') INTO today_local FROM public.profiles WHERE id=_user_id;
  EXECUTE 'SELECT (now() AT TIME ZONE $1)::date' INTO today_local USING COALESCE((SELECT timezone FROM public.profiles WHERE id=_user_id),'Europe/London');
  FOR day IN
    SELECT DISTINCT activity_on FROM (
      SELECT logged_on AS activity_on FROM public.food_logs WHERE user_id=_user_id
      UNION SELECT logged_on FROM public.water_logs WHERE user_id=_user_id
      UNION SELECT (completed_at AT TIME ZONE COALESCE((SELECT timezone FROM public.profiles WHERE id=_user_id),'Europe/London'))::date FROM public.workouts WHERE user_id=_user_id AND completed_at IS NOT NULL
      UNION SELECT progress_on FROM public.daily_progress WHERE user_id=_user_id AND (energy_percent>0 OR performance_percent>0 OR hydration_percent>0 OR recovery_percent>0)
    ) days ORDER BY activity_on DESC
  LOOP
    IF previous IS NULL THEN latest:=day; run_count:=1; latest_run:=1;
    ELSIF previous = day + 1 THEN run_count:=run_count+1; IF NOT broken_latest THEN latest_run:=latest_run+1; END IF;
    ELSE broken_latest:=true; run_count:=1; END IF;
    longest:=greatest(longest,run_count); previous:=day;
  END LOOP;
  INSERT INTO public.user_game(user_id,current_streak,longest_streak,last_activity_on)
  VALUES(_user_id,CASE WHEN latest IS NOT NULL AND latest>=today_local-1 THEN latest_run ELSE 0 END,longest,latest)
  ON CONFLICT(user_id) DO UPDATE SET current_streak=EXCLUDED.current_streak,longest_streak=greatest(public.user_game.longest_streak,EXCLUDED.longest_streak),last_activity_on=EXCLUDED.last_activity_on,updated_at=now();
END;
$$;

CREATE OR REPLACE FUNCTION public.touch_streak()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.recalculate_streak(COALESCE(NEW.user_id,OLD.user_id)); RETURN COALESCE(NEW,OLD); END;
$$;
CREATE TRIGGER food_logs_streak AFTER INSERT OR UPDATE OR DELETE ON public.food_logs FOR EACH ROW EXECUTE FUNCTION public.touch_streak();
CREATE TRIGGER water_logs_streak AFTER INSERT OR UPDATE OR DELETE ON public.water_logs FOR EACH ROW EXECUTE FUNCTION public.touch_streak();
CREATE TRIGGER workouts_streak AFTER INSERT OR UPDATE OR DELETE ON public.workouts FOR EACH ROW EXECUTE FUNCTION public.touch_streak();
CREATE TRIGGER daily_progress_streak AFTER INSERT OR UPDATE OR DELETE ON public.daily_progress FOR EACH ROW EXECUTE FUNCTION public.touch_streak();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE full_name text;
BEGIN
  full_name := COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'given_name'),''),NULLIF(trim(NEW.raw_user_meta_data->>'full_name'),''),NULLIF(trim(NEW.raw_user_meta_data->>'name'),''),split_part(COALESCE(NEW.email,'New member'),'@',1));
  INSERT INTO public.profiles(id,display_name,social_enabled) VALUES(NEW.id,left(full_name,80),false);
  INSERT INTO public.user_game(user_id) VALUES(NEW.id);
  INSERT INTO public.user_settings(user_id) VALUES(NEW.id);
  INSERT INTO public.notification_settings(user_id) VALUES(NEW.id);
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE POLICY "Users upload own feedback screenshots" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='feedback-screenshots' AND (storage.foldername(name))[1]=auth.uid()::text);
CREATE POLICY "Users read own feedback screenshots" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='feedback-screenshots' AND (storage.foldername(name))[1]=auth.uid()::text);
CREATE POLICY "Users delete own feedback screenshots" ON storage.objects FOR DELETE TO authenticated USING (bucket_id='feedback-screenshots' AND (storage.foldername(name))[1]=auth.uid()::text);
