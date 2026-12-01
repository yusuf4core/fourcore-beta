CREATE OR REPLACE FUNCTION public.recalculate_streak(_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE day date; previous date; latest date; run_count integer:=0; latest_run integer:=0; longest integer:=0; broken_latest boolean:=false; today_local date; zone text;
BEGIN
  SELECT COALESCE(timezone,'Europe/London') INTO zone FROM public.profiles WHERE id=_user_id;
  zone := COALESCE(zone,'Europe/London');
  EXECUTE 'SELECT (now() AT TIME ZONE $1)::date' INTO today_local USING zone;
  FOR day IN
    SELECT DISTINCT activity_on FROM (
      SELECT logged_on AS activity_on FROM public.food_logs WHERE user_id=_user_id
      UNION SELECT logged_on FROM public.water_logs WHERE user_id=_user_id
      UNION SELECT (completed_at AT TIME ZONE zone)::date FROM public.workouts WHERE user_id=_user_id AND completed_at IS NOT NULL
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

CREATE OR REPLACE FUNCTION public.request_friend(_code text)
RETURNS TABLE(ok boolean, message text) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE target uuid; existing public.friendships%ROWTYPE;
BEGIN
  IF NOT public.social_allowed(auth.uid()) THEN RETURN QUERY SELECT false, 'Social is not available for this account.'; RETURN; END IF;
  SELECT id INTO target FROM public.profiles WHERE (upper(invite_code) = upper(_code) OR upper(friend_code) = upper(_code)) AND id <> auth.uid() LIMIT 1;
  IF target IS NULL THEN RETURN QUERY SELECT false, 'That friend code was not found.'; RETURN; END IF;
  IF NOT public.social_allowed(target) OR public.is_blocked(auth.uid(),target) THEN RETURN QUERY SELECT false, 'This person is not available.'; RETURN; END IF;
  SELECT * INTO existing FROM public.friendships WHERE (requester_id = auth.uid() AND addressee_id = target) OR (requester_id = target AND addressee_id = auth.uid());
  IF existing.id IS NOT NULL THEN
    IF existing.status = 'accepted' THEN RETURN QUERY SELECT true, 'You are already friends.'; RETURN; END IF;
    IF existing.addressee_id = auth.uid() THEN
      UPDATE public.friendships SET status = 'accepted', responded_at = now() WHERE id = existing.id;
      RETURN QUERY SELECT true, 'Friend request accepted.'; RETURN;
    END IF;
    RETURN QUERY SELECT true, 'Friend request is already pending.'; RETURN;
  END IF;
  INSERT INTO public.friendships(requester_id,addressee_id) VALUES(auth.uid(),target);
  RETURN QUERY SELECT true, 'Friend request sent.';
END;
$$;