-- Migration: listing timeslots + atomic booking
-- Run in Supabase SQL Editor

CREATE TABLE IF NOT EXISTS listing_timeslots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  max_participants int NOT NULL DEFAULT 1 CHECK (max_participants >= 1),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE listing_timeslots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "timeslots_select" ON listing_timeslots
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM listings WHERE id = listing_id AND is_active = true)
  );

CREATE POLICY "timeslots_insert" ON listing_timeslots
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM listings WHERE id = listing_id AND author_id = auth.uid())
  );

CREATE POLICY "timeslots_delete" ON listing_timeslots
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM listings WHERE id = listing_id AND author_id = auth.uid())
  );

-- Add timeslot_id to sessions (nullable for backward compat)
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS timeslot_id uuid REFERENCES listing_timeslots(id) ON DELETE SET NULL;

-- Function: get timeslots with booking counts (SECURITY DEFINER to bypass sessions RLS for counts)
CREATE OR REPLACE FUNCTION get_timeslots_for_listing(p_listing_id uuid)
RETURNS TABLE (
  id uuid,
  listing_id uuid,
  starts_at timestamptz,
  ends_at timestamptz,
  max_participants int,
  bookings_count bigint,
  is_booked_by_me boolean
)
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT
    lt.id,
    lt.listing_id,
    lt.starts_at,
    lt.ends_at,
    lt.max_participants,
    COUNT(s.id) FILTER (WHERE s.status != 'cancelled') AS bookings_count,
    COALESCE(BOOL_OR(s.student_id = auth.uid() AND s.status != 'cancelled'), false) AS is_booked_by_me
  FROM listing_timeslots lt
  LEFT JOIN sessions s ON s.timeslot_id = lt.id
  WHERE lt.listing_id = p_listing_id
  GROUP BY lt.id
  ORDER BY lt.starts_at ASC;
$$;

-- Function: atomic booking (prevents race conditions with FOR UPDATE lock)
CREATE OR REPLACE FUNCTION book_timeslot(p_timeslot_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_slot    listing_timeslots;
  v_listing listings;
  v_count   bigint;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  SELECT * INTO v_slot FROM listing_timeslots WHERE id = p_timeslot_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'slot_not_found';
  END IF;

  SELECT * INTO v_listing FROM listings WHERE id = v_slot.listing_id AND is_active = true;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'listing_not_found';
  END IF;

  IF v_listing.author_id = v_user_id THEN
    RAISE EXCEPTION 'cannot_book_own';
  END IF;

  IF v_slot.starts_at < now() THEN
    RAISE EXCEPTION 'slot_in_past';
  END IF;

  SELECT COUNT(*) INTO v_count
  FROM sessions
  WHERE timeslot_id = p_timeslot_id AND status != 'cancelled';

  IF v_count >= v_slot.max_participants THEN
    RAISE EXCEPTION 'slot_full';
  END IF;

  IF EXISTS (
    SELECT 1 FROM sessions
    WHERE timeslot_id = p_timeslot_id AND student_id = v_user_id AND status != 'cancelled'
  ) THEN
    RAISE EXCEPTION 'already_booked';
  END IF;

  INSERT INTO sessions (listing_id, timeslot_id, student_id, tutor_id, scheduled_at, status)
  VALUES (v_slot.listing_id, p_timeslot_id, v_user_id, v_listing.author_id, v_slot.starts_at, 'confirmed');

  RETURN json_build_object('success', true);
END;
$$;
