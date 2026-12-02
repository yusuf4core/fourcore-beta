CREATE OR REPLACE FUNCTION public.join_squad(_code text)
RETURNS TABLE(ok boolean, squad_id uuid, squad_name text) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE found public.squads%ROWTYPE;
BEGIN
  IF NOT public.social_allowed(auth.uid()) THEN RETURN QUERY SELECT false,NULL::uuid,'Social is not available for this account.'; RETURN; END IF;
  SELECT * INTO found FROM public.squads WHERE upper(public.squads.invite_code)=upper(_code) LIMIT 1;
  IF found.id IS NULL THEN RETURN QUERY SELECT false,NULL::uuid,'That squad invite was not found.'; RETURN; END IF;
  IF public.is_blocked(auth.uid(),found.created_by) THEN RETURN QUERY SELECT false,NULL::uuid,'This squad is not available.'; RETURN; END IF;
  IF (SELECT count(*) FROM public.squad_members WHERE public.squad_members.squad_id=found.id) >= 20 AND NOT EXISTS(SELECT 1 FROM public.squad_members WHERE public.squad_members.squad_id=found.id AND public.squad_members.user_id=auth.uid()) THEN RETURN QUERY SELECT false,NULL::uuid,'This squad is full.'; RETURN; END IF;
  INSERT INTO public.squad_members(squad_id,user_id) VALUES(found.id,auth.uid()) ON CONFLICT DO NOTHING;
  RETURN QUERY SELECT true,found.id,found.name;
END;
$$;
REVOKE ALL ON FUNCTION public.join_squad(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.join_squad(text) TO authenticated;