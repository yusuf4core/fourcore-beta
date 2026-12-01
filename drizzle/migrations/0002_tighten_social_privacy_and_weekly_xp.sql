CREATE OR REPLACE FUNCTION public.weekly_xp(_user_id uuid)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(SUM(amount),0)::integer
  FROM public.xp_events
  WHERE user_id = _user_id
    AND occurred_on >= (date_trunc('week', now() AT TIME ZONE 'Europe/London'))::date
    AND occurred_on < ((date_trunc('week', now() AT TIME ZONE 'Europe/London'))::date + 7)
$$;

DROP POLICY "Users join squads" ON public.squad_members;

DROP POLICY "Users request friends" ON public.friendships;
CREATE POLICY "Eligible users request friends" ON public.friendships
FOR INSERT TO authenticated
WITH CHECK (
  requester_id = auth.uid()
  AND public.social_allowed(auth.uid())
  AND public.social_allowed(addressee_id)
  AND NOT public.is_blocked(requester_id, addressee_id)
);

DROP POLICY "Recipients accept friends" ON public.friendships;
CREATE POLICY "Eligible recipients accept friends" ON public.friendships
FOR UPDATE TO authenticated
USING (addressee_id = auth.uid() AND public.social_allowed(auth.uid()))
WITH CHECK (addressee_id = auth.uid() AND public.social_allowed(auth.uid()) AND public.social_allowed(requester_id));

CREATE OR REPLACE FUNCTION public.get_squad_list()
RETURNS TABLE(id uuid, name text, invite_code text, member_count integer) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id,s.name,s.invite_code,(SELECT count(*)::integer FROM public.squad_members sm WHERE sm.squad_id=s.id)
  FROM public.squads s
  WHERE public.social_allowed(auth.uid())
    AND EXISTS(SELECT 1 FROM public.squad_members mine WHERE mine.squad_id=s.id AND mine.user_id=auth.uid())
$$;

CREATE OR REPLACE FUNCTION public.get_social_activity()
RETURNS TABLE(id uuid, user_id uuid, first_name text, event_type text, label text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT a.id,a.user_id,split_part(p.display_name,' ',1),a.event_type,a.label,a.created_at
  FROM public.activity_events a
  JOIN public.profiles p ON p.id=a.user_id
  WHERE public.social_allowed(auth.uid())
    AND public.social_allowed(a.user_id)
    AND NOT public.is_blocked(auth.uid(),a.user_id)
    AND (
      a.user_id=auth.uid()
      OR EXISTS(
        SELECT 1 FROM public.friendships f
        WHERE f.status='accepted'
          AND ((f.requester_id=auth.uid() AND f.addressee_id=a.user_id) OR (f.addressee_id=auth.uid() AND f.requester_id=a.user_id))
      )
      OR EXISTS(
        SELECT 1 FROM public.squad_members mine
        JOIN public.squad_members theirs ON theirs.squad_id=mine.squad_id
        WHERE mine.user_id=auth.uid() AND theirs.user_id=a.user_id
      )
    )
  ORDER BY a.created_at DESC
  LIMIT 50
$$;

ALTER TABLE public.activity_events ADD CONSTRAINT activity_label_length CHECK (char_length(label) BETWEEN 1 AND 140) NOT VALID;
ALTER TABLE public.activity_events VALIDATE CONSTRAINT activity_label_length;