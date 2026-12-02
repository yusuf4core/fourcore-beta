REVOKE UPDATE ON public.chat_members FROM authenticated;
GRANT UPDATE(last_read_at, muted, left_at) ON public.chat_members TO authenticated;
CREATE TABLE public.beta_settings (id boolean PRIMARY KEY DEFAULT true CHECK (id), email_alerts_requested boolean NOT NULL DEFAULT false);
GRANT SELECT, UPDATE ON public.beta_settings TO authenticated;
GRANT ALL ON public.beta_settings TO service_role;
ALTER TABLE public.beta_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read beta settings" ON public.beta_settings FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins update beta settings" ON public.beta_settings FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
INSERT INTO public.beta_settings(id,email_alerts_requested) VALUES(true,false);
COMMENT ON TABLE public.beta_settings IS 'TODO: Connect email alerts after a verified email domain is configured. Requested preference does not send email yet.';
CREATE OR REPLACE FUNCTION public.is_chat_member(_chat_id uuid, _user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT EXISTS(SELECT 1 FROM public.chat_members m JOIN public.chats c ON c.id=m.chat_id JOIN public.profiles p ON p.id=m.user_id
 WHERE m.chat_id=_chat_id AND m.user_id=_user_id AND m.left_at IS NULL AND p.messaging_enabled AND public.social_allowed(_user_id)
 AND NOT EXISTS(SELECT 1 FROM public.user_suspensions s WHERE s.user_id=_user_id)
 AND ((c.kind='squad' AND EXISTS(SELECT 1 FROM public.squad_members sm WHERE sm.squad_id=c.squad_id AND sm.user_id=_user_id))
 OR (c.kind='dm' AND EXISTS(SELECT 1 FROM public.chat_members o JOIN public.profiles op ON op.id=o.user_id WHERE o.chat_id=c.id AND o.user_id<>_user_id AND op.messaging_enabled AND public.social_allowed(o.user_id) AND NOT public.is_blocked(_user_id,o.user_id)
 AND EXISTS(SELECT 1 FROM public.friendships f WHERE f.status='accepted' AND ((f.requester_id=_user_id AND f.addressee_id=o.user_id) OR (f.addressee_id=_user_id AND f.requester_id=o.user_id)))))))
$$;
CREATE OR REPLACE FUNCTION public.deliver_moderated_message(_chat_id uuid, _sender uuid, _body text, _kind text, _masked boolean) RETURNS TABLE(message_id uuid, limited boolean) LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE mid uuid;
BEGIN
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(_sender::text,0));
 IF NOT public.is_chat_member(_chat_id,_sender) THEN RAISE EXCEPTION 'Chat access unavailable'; END IF;
 IF (SELECT count(*) FROM public.messages m WHERE m.sender_id=_sender AND m.created_at>=now()-interval '1 hour')>=60 THEN RETURN QUERY SELECT NULL::uuid,true; RETURN; END IF;
 IF char_length(_body)<1 OR char_length(_body)>1000 OR _kind NOT IN ('text','nudge','cheer','train') THEN RAISE EXCEPTION 'Invalid message'; END IF;
 INSERT INTO public.messages(chat_id,sender_id,body,kind,masked) VALUES(_chat_id,_sender,_body,_kind,_masked) RETURNING id INTO mid;
 RETURN QUERY SELECT mid,false;
END $$;
REVOKE ALL ON FUNCTION public.deliver_moderated_message(uuid,uuid,text,text,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.deliver_moderated_message(uuid,uuid,text,text,boolean) TO service_role;
CREATE OR REPLACE FUNCTION public.get_my_chats() RETURNS TABLE(chat_id uuid,kind text,title text,other_user_id uuid,last_body text,last_at timestamptz,unread integer,muted boolean,other_read_at timestamptz) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT c.id,c.kind,CASE WHEN c.kind='squad' THEN (SELECT s.name FROM public.squads s WHERE s.id=c.squad_id) ELSE (SELECT split_part(p.display_name,' ',1) FROM public.chat_members o JOIN public.profiles p ON p.id=o.user_id WHERE o.chat_id=c.id AND o.user_id<>auth.uid() LIMIT 1) END,
 CASE WHEN c.kind='dm' THEN (SELECT o.user_id FROM public.chat_members o WHERE o.chat_id=c.id AND o.user_id<>auth.uid() LIMIT 1) END,
 (SELECT CASE WHEN m.deleted_at IS NULL THEN m.body ELSE 'Message removed' END FROM public.messages m WHERE m.chat_id=c.id AND NOT public.is_blocked(auth.uid(),m.sender_id) ORDER BY m.created_at DESC LIMIT 1),
 (SELECT max(m.created_at) FROM public.messages m WHERE m.chat_id=c.id),
 (SELECT count(*)::integer FROM public.messages m WHERE m.chat_id=c.id AND m.created_at>me.last_read_at AND m.sender_id<>auth.uid() AND m.deleted_at IS NULL AND NOT public.is_blocked(auth.uid(),m.sender_id)),me.muted,
 CASE WHEN c.kind='dm' THEN (SELECT o.last_read_at FROM public.chat_members o WHERE o.chat_id=c.id AND o.user_id<>auth.uid() LIMIT 1) END
 FROM public.chats c JOIN public.chat_members me ON me.chat_id=c.id AND me.user_id=auth.uid() WHERE public.is_chat_member(c.id,auth.uid())
$$;
DROP POLICY "Members read messages" ON public.messages;
CREATE POLICY "Members read messages" ON public.messages FOR SELECT TO authenticated USING(public.is_chat_member(chat_id,auth.uid()) AND NOT public.is_blocked(auth.uid(),sender_id));