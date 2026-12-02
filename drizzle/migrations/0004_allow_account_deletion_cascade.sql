CREATE OR REPLACE FUNCTION public.touch_streak()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = COALESCE(NEW.user_id, OLD.user_id)) THEN
    PERFORM public.recalculate_streak(COALESCE(NEW.user_id, OLD.user_id));
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;