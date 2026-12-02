DROP POLICY "Members read quests" ON public.quests;
CREATE POLICY "Members read active quest references" ON public.quests FOR SELECT TO authenticated USING (active = true);
CREATE OR REPLACE FUNCTION public.get_public_share(_id text) RETURNS TABLE(id text, first_name text, title text, kind text, stats jsonb, image_path text, invite_code text, created_at timestamptz) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT s.id,split_part(s.first_name,' ',1),left(s.title,80),s.kind,
 jsonb_build_object('kind',s.stats->'kind','durationMin',s.stats->'durationMin','volumeKg',s.stats->'volumeKg','sets',s.stats->'sets','distanceKm',s.stats->'distanceKm','pace',s.stats->'pace','activity',s.stats->'activity','exercises',s.stats->'exercises'),s.image_path,s.invite_code,s.created_at FROM public.workout_shares s WHERE s.id=_id AND public.can_share_publicly(s.user_id) LIMIT 1
$$;