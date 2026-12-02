-- Admin bootstrap
CREATE TABLE public.admin_emails (email text PRIMARY KEY);
GRANT ALL ON public.admin_emails TO service_role;
ALTER TABLE public.admin_emails ENABLE ROW LEVEL SECURITY;
INSERT INTO public.admin_emails(email) VALUES ('yusuf@4corenutrition.com') ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.grant_admin_by_email()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.email IS NOT NULL AND EXISTS (SELECT 1 FROM public.admin_emails a WHERE a.email = lower(NEW.email)) THEN
    INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.grant_admin_by_email() FROM PUBLIC;
CREATE TRIGGER on_auth_user_grant_admin AFTER INSERT OR UPDATE OF email ON auth.users FOR EACH ROW EXECUTE FUNCTION public.grant_admin_by_email();
INSERT INTO public.user_roles(user_id, role)
SELECT u.id, 'admin'::public.app_role FROM auth.users u WHERE lower(u.email) IN (SELECT email FROM public.admin_emails)
ON CONFLICT DO NOTHING;

-- Profile preference
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS messaging_enabled boolean NOT NULL DEFAULT true;

-- Suspensions (admin only)
CREATE TABLE public.user_suspensions (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.user_suspensions TO authenticated;
GRANT ALL ON public.user_suspensions TO service_role;
ALTER TABLE public.user_suspensions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read suspensions" ON public.user_suspensions FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users see own suspension" ON public.user_suspensions FOR SELECT TO authenticated USING (user_id = auth.uid());

-- Public workout shares
CREATE OR REPLACE FUNCTION public.can_share_publicly(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS(SELECT 1 FROM public.profiles p WHERE p.id = _user_id AND p.date_of_birth IS NOT NULL AND public.age_years(p.date_of_birth) >= 16)
$$;
REVOKE ALL ON FUNCTION public.can_share_publicly(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_share_publicly(uuid) TO authenticated;

CREATE TABLE public.workout_shares (
  id text PRIMARY KEY CHECK (id ~ '^[A-Za-z0-9]{8,16}$'),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  workout_ref text NOT NULL,
  first_name text NOT NULL CHECK (char_length(first_name) <= 40),
  title text NOT NULL CHECK (char_length(title) <= 80),
  kind text NOT NULL CHECK (kind IN ('strength','cardio')),
  stats jsonb NOT NULL DEFAULT '{}'::jsonb,
  image_path text,
  invite_code text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workout_shares TO authenticated;
GRANT ALL ON public.workout_shares TO service_role;
ALTER TABLE public.workout_shares ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read shares" ON public.workout_shares FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "16 plus create shares" ON public.workout_shares FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND public.can_share_publicly(auth.uid()));
CREATE POLICY "Owners update shares" ON public.workout_shares FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Owners delete shares" ON public.workout_shares FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.get_public_share(_id text)
RETURNS TABLE(id text, first_name text, title text, kind text, stats jsonb, image_path text, invite_code text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id, s.first_name, s.title, s.kind, s.stats, s.image_path, s.invite_code, s.created_at FROM public.workout_shares s WHERE s.id = _id LIMIT 1
$$;
REVOKE ALL ON FUNCTION public.get_public_share(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_share(text) TO anon, authenticated;

-- Messaging
CREATE TABLE public.chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('dm','squad')),
  squad_id uuid UNIQUE REFERENCES public.squads(id) ON DELETE CASCADE,
  dm_key text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.chat_members (
  chat_id uuid NOT NULL REFERENCES public.chats(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  last_read_at timestamptz NOT NULL DEFAULT now(),
  muted boolean NOT NULL DEFAULT false,
  left_at timestamptz,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (chat_id, user_id)
);
CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id uuid NOT NULL REFERENCES public.chats(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  kind text NOT NULL DEFAULT 'text' CHECK (kind IN ('text','nudge','cheer','train')),
  masked boolean NOT NULL DEFAULT false,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX messages_chat_created_idx ON public.messages(chat_id, created_at);
CREATE INDEX messages_sender_created_idx ON public.messages(sender_id, created_at);
CREATE TABLE public.message_reactions (
  message_id uuid NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  emoji text NOT NULL CHECK (char_length(emoji) <= 8),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (message_id, user_id, emoji)
);
CREATE TABLE public.message_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason text NOT NULL,
  details text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','dismissed','actioned')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.message_flags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid REFERENCES public.messages(id) ON DELETE CASCADE,
  chat_id uuid NOT NULL REFERENCES public.chats(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL,
  category text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','dismissed','actioned')),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.chats TO authenticated;
GRANT SELECT, UPDATE ON public.chat_members TO authenticated;
GRANT SELECT ON public.messages TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.message_reactions TO authenticated;
GRANT SELECT, INSERT ON public.message_reports TO authenticated;
GRANT SELECT ON public.message_flags TO authenticated;
GRANT ALL ON public.chats, public.chat_members, public.messages, public.message_reactions, public.message_reports, public.message_flags TO service_role;
ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_flags ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_chat_member(_chat_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS(SELECT 1 FROM public.chat_members m WHERE m.chat_id = _chat_id AND m.user_id = _user_id AND m.left_at IS NULL)
$$;
REVOKE ALL ON FUNCTION public.is_chat_member(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_chat_member(uuid, uuid) TO authenticated;

CREATE POLICY "Members read chats" ON public.chats FOR SELECT TO authenticated USING (public.is_chat_member(id, auth.uid()));
CREATE POLICY "Members read chat members" ON public.chat_members FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_chat_member(chat_id, auth.uid()));
CREATE POLICY "Members update own membership" ON public.chat_members FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Members read messages" ON public.messages FOR SELECT TO authenticated USING (public.is_chat_member(chat_id, auth.uid()));
CREATE POLICY "Admins read reported or flagged messages" ON public.messages FOR SELECT TO authenticated USING (
  public.has_role(auth.uid(), 'admin') AND (EXISTS (SELECT 1 FROM public.message_reports r WHERE r.message_id = messages.id) OR EXISTS (SELECT 1 FROM public.message_flags f WHERE f.message_id = messages.id))
);
CREATE POLICY "Members read reactions" ON public.message_reactions FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.messages m WHERE m.id = message_id AND public.is_chat_member(m.chat_id, auth.uid())));
CREATE POLICY "Members react" ON public.message_reactions FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.messages m WHERE m.id = message_id AND public.is_chat_member(m.chat_id, auth.uid())));
CREATE POLICY "Members remove own reaction" ON public.message_reactions FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Members report messages" ON public.message_reports FOR INSERT TO authenticated WITH CHECK (reporter_id = auth.uid() AND EXISTS (SELECT 1 FROM public.messages m WHERE m.id = message_id AND public.is_chat_member(m.chat_id, auth.uid()) AND m.sender_id <> auth.uid()));
CREATE POLICY "Reporters and admins read reports" ON public.message_reports FOR SELECT TO authenticated USING (reporter_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins read flags" ON public.message_flags FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;

CREATE OR REPLACE FUNCTION public.open_dm(_friend uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid(); k text; cid uuid;
BEGIN
  IF me IS NULL OR _friend IS NULL OR _friend = me THEN RAISE EXCEPTION 'Invalid chat'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.friendships f WHERE f.status = 'accepted' AND ((f.requester_id = me AND f.addressee_id = _friend) OR (f.requester_id = _friend AND f.addressee_id = me))) THEN RAISE EXCEPTION 'Only friends can chat'; END IF;
  IF public.is_blocked(me, _friend) THEN RAISE EXCEPTION 'Chat unavailable'; END IF;
  IF NOT public.social_allowed(me) THEN RAISE EXCEPTION 'Messaging is locked'; END IF;
  k := CASE WHEN me::text < _friend::text THEN me::text || ':' || _friend::text ELSE _friend::text || ':' || me::text END;
  SELECT c.id INTO cid FROM public.chats c WHERE c.dm_key = k;
  IF cid IS NULL THEN
    INSERT INTO public.chats(kind, dm_key) VALUES ('dm', k) RETURNING chats.id INTO cid;
  END IF;
  INSERT INTO public.chat_members(chat_id, user_id) VALUES (cid, me), (cid, _friend) ON CONFLICT (chat_id, user_id) DO NOTHING;
  UPDATE public.chat_members SET left_at = NULL WHERE chat_members.chat_id = cid AND chat_members.user_id = me;
  RETURN cid;
END $$;
REVOKE ALL ON FUNCTION public.open_dm(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.open_dm(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.open_squad_chat(_squad uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid(); cid uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.squad_members sm WHERE sm.squad_id = _squad AND sm.user_id = me) THEN RAISE EXCEPTION 'Not a squad member'; END IF;
  IF NOT public.social_allowed(me) THEN RAISE EXCEPTION 'Messaging is locked'; END IF;
  SELECT c.id INTO cid FROM public.chats c WHERE c.squad_id = _squad;
  IF cid IS NULL THEN
    INSERT INTO public.chats(kind, squad_id) VALUES ('squad', _squad) RETURNING chats.id INTO cid;
  END IF;
  INSERT INTO public.chat_members(chat_id, user_id)
    SELECT cid, sm.user_id FROM public.squad_members sm WHERE sm.squad_id = _squad
    ON CONFLICT (chat_id, user_id) DO NOTHING;
  UPDATE public.chat_members cm SET left_at = now() WHERE cm.chat_id = cid AND cm.left_at IS NULL
    AND NOT EXISTS (SELECT 1 FROM public.squad_members sm WHERE sm.squad_id = _squad AND sm.user_id = cm.user_id);
  UPDATE public.chat_members SET left_at = NULL WHERE chat_members.chat_id = cid AND chat_members.user_id = me;
  RETURN cid;
END $$;
REVOKE ALL ON FUNCTION public.open_squad_chat(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.open_squad_chat(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_chats()
RETURNS TABLE(chat_id uuid, kind text, title text, other_user_id uuid, last_body text, last_at timestamptz, unread integer, muted boolean, other_read_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.kind,
    CASE WHEN c.kind = 'squad' THEN (SELECT s.name FROM public.squads s WHERE s.id = c.squad_id)
         ELSE (SELECT split_part(p.display_name,' ',1) FROM public.chat_members o JOIN public.profiles p ON p.id = o.user_id WHERE o.chat_id = c.id AND o.user_id <> auth.uid() LIMIT 1) END,
    CASE WHEN c.kind = 'dm' THEN (SELECT o.user_id FROM public.chat_members o WHERE o.chat_id = c.id AND o.user_id <> auth.uid() LIMIT 1) END,
    (SELECT CASE WHEN m.deleted_at IS NULL THEN m.body ELSE 'Message removed' END FROM public.messages m WHERE m.chat_id = c.id ORDER BY m.created_at DESC LIMIT 1),
    (SELECT max(m.created_at) FROM public.messages m WHERE m.chat_id = c.id),
    (SELECT count(*)::integer FROM public.messages m WHERE m.chat_id = c.id AND m.created_at > me.last_read_at AND m.sender_id <> auth.uid() AND m.deleted_at IS NULL),
    me.muted,
    CASE WHEN c.kind = 'dm' THEN (SELECT o.last_read_at FROM public.chat_members o WHERE o.chat_id = c.id AND o.user_id <> auth.uid() LIMIT 1) END
  FROM public.chats c JOIN public.chat_members me ON me.chat_id = c.id AND me.user_id = auth.uid() AND me.left_at IS NULL
  WHERE c.kind = 'squad' OR NOT EXISTS (
    SELECT 1 FROM public.chat_members o WHERE o.chat_id = c.id AND o.user_id <> auth.uid() AND public.is_blocked(auth.uid(), o.user_id)
  )
$$;
REVOKE ALL ON FUNCTION public.get_my_chats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_chats() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_chat_people(_chat_id uuid)
RETURNS TABLE(user_id uuid, first_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.user_id, split_part(p.display_name,' ',1) FROM public.chat_members m JOIN public.profiles p ON p.id = m.user_id
  WHERE m.chat_id = _chat_id AND public.is_chat_member(_chat_id, auth.uid())
$$;
REVOKE ALL ON FUNCTION public.get_chat_people(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_chat_people(uuid) TO authenticated;

-- Feedback and issue reports
ALTER TABLE public.feedback
  ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'feedback',
  ADD COLUMN IF NOT EXISTS issue_type text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'new',
  ADD COLUMN IF NOT EXISTS admin_reply text,
  ADD COLUMN IF NOT EXISTS replied_at timestamptz,
  ADD COLUMN IF NOT EXISTS route text,
  ADD COLUMN IF NOT EXISTS theme text,
  ADD COLUMN IF NOT EXISTS device jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS console_errors jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.feedback ADD CONSTRAINT feedback_status_check CHECK (status IN ('new','looking','fixed','wont_fix'));
ALTER TABLE public.feedback ADD CONSTRAINT feedback_issue_type_check CHECK (issue_type IS NULL OR issue_type IN ('bug','looks_wrong','idea','other'));