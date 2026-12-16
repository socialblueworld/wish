-- Secret Countdown — Migration 002: Auto-Expiry Date & Max Open Limit Tracking
-- Run this in Supabase SQL Editor if you already ran 001_initial_schema.sql

ALTER TABLE public.surprises
  ADD COLUMN IF NOT EXISTS view_count INTEGER NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.open_public_surprise(target_slug TEXT DEFAULT NULL)
RETURNS JSONB AS $$
DECLARE
  v_row public.surprises%ROWTYPE;
  v_expires_raw TEXT;
  v_expires_ts TIMESTAMPTZ;
  v_max_raw TEXT;
  v_max_views INTEGER;
  v_photos JSONB;
BEGIN
  IF target_slug IS NOT NULL AND btrim(target_slug) <> '' THEN
    SELECT * INTO v_row
    FROM public.surprises
    WHERE slug = lower(btrim(target_slug))
    LIMIT 1;
  ELSE
    SELECT * INTO v_row
    FROM public.surprises
    WHERE is_active = TRUE
    ORDER BY updated_at DESC
    LIMIT 1;
  END IF;

  IF NOT FOUND OR v_row.is_active = FALSE THEN
    RETURN jsonb_build_object('status', 'unavailable');
  END IF;

  -- 1. Check auto-expiry date/time (interpreted in Asia/Kolkata IST when no offset provided)
  v_expires_raw := NULLIF(btrim(COALESCE(v_row.config->>'expiresAt', '')), '');
  IF v_expires_raw IS NOT NULL THEN
    BEGIN
      IF v_expires_raw ~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$' THEN
        v_expires_ts := (v_expires_raw || ':00+05:30')::timestamptz;
      ELSE
        v_expires_ts := v_expires_raw::timestamptz;
      END IF;

      IF NOW() >= v_expires_ts THEN
        UPDATE public.surprises SET is_active = FALSE WHERE id = v_row.id;
        RETURN jsonb_build_object('status', 'expired');
      END IF;
    EXCEPTION WHEN OTHERS THEN
      -- Ignore malformed expiry strings cleanly
      NULL;
    END;
  END IF;

  -- 2. Check maximum open count limit (e.g. 2 or 3 times)
  v_max_raw := NULLIF(btrim(COALESCE(v_row.config->>'maxViews', '')), '');
  IF v_max_raw IS NOT NULL AND v_max_raw ~ '^\d+$' THEN
    v_max_views := v_max_raw::integer;
  ELSE
    v_max_views := NULL;
  END IF;

  IF v_max_views IS NOT NULL AND v_max_views > 0 AND v_row.view_count >= v_max_views THEN
    UPDATE public.surprises SET is_active = FALSE WHERE id = v_row.id;
    RETURN jsonb_build_object('status', 'limit_reached');
  END IF;

  -- 3. Record this open atomically
  UPDATE public.surprises
  SET view_count = view_count + 1
  WHERE id = v_row.id
  RETURNING * INTO v_row;

  SELECT COALESCE(jsonb_agg(to_jsonb(m) ORDER BY m.display_order ASC), '[]'::jsonb)
  INTO v_photos
  FROM public.surprise_media m
  WHERE m.surprise_id = v_row.id AND m.media_type = 'photo';

  RETURN jsonb_build_object(
    'status', 'ok',
    'surprise', to_jsonb(v_row),
    'photos', v_photos
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.open_public_surprise(TEXT) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
