-- Security rules decided for PR "fix/sql-schema-security".
--
--   A. Suspended accounts (profiles.is_suspended) cannot write anything:
--      listings, targeting, media, timeslots, bookings, messages, new
--      conversations, reviews, reports, favorites, profile, avatar/banner.
--      Reading stays allowed. Their listings are hidden from everyone else.
--   B. Listings get blocked_by_admin (admin only). is_active stays the author's.
--      Blocked listings are hidden from everyone except their author.
--   C. Users may update only the editable columns of their profile.
--      is_suspended, verification_status, contribution_score: admin only.
--      verification_type: self-declared only while the profile is not verified.
--   D. No direct UPDATE on sessions (RPCs will come with the cancel/confirm UI).
--
-- Requires 20261202142500_sessions_insert_tutor_is_author.sql and
-- 20261202160000_sync_live_schema.sql to be applied first.
-- The admin panel uses the service role, which bypasses RLS and column grants.
-- Safe for the currently deployed code: it only writes columns that stay
-- writable (see the GRANT lists below).

BEGIN;

-- ── Helper ──────────────────────────────────────────────────────────────────
-- SECURITY DEFINER so policies can call it without depending on profiles RLS.
-- is_suspended is already publicly readable, so this exposes nothing new.
CREATE OR REPLACE FUNCTION public.is_user_suspended(p_user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT coalesce((SELECT is_suspended FROM profiles WHERE id = p_user_id), false)
$function$;

-- ═══ C. profiles ════════════════════════════════════════════════════════════
REVOKE UPDATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (
  full_name, bio, avatar_url, banner_color, banner_url, mode,
  institution_id, faculty_id, specialization_id, year_of_study, graduation_year,
  verification_type, updated_at
) ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "own profile update" ON public.profiles;
CREATE POLICY "own profile update" ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id AND NOT public.is_user_suspended(id))
  WITH CHECK (auth.uid() = id);

-- verification_type is self-declared only until the admin verifies the profile.
-- Applies to API users only (anon/authenticated), not to the service role or
-- the SQL Editor.
CREATE OR REPLACE FUNCTION public.profiles_lock_verified_type()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF current_user IN ('anon', 'authenticated')
     AND NEW.verification_type IS DISTINCT FROM OLD.verification_type
     AND OLD.verification_status = 'verified' THEN
    RAISE EXCEPTION 'verification_locked';
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_profiles_lock_verified_type ON public.profiles;
CREATE TRIGGER trg_profiles_lock_verified_type
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.profiles_lock_verified_type();

-- ═══ B. listings ════════════════════════════════════════════════════════════
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS blocked_by_admin boolean NOT NULL DEFAULT false;

-- Authors may edit their content and is_active; never author_id,
-- blocked_by_admin, view_count or created_at.
REVOKE UPDATE ON public.listings FROM anon, authenticated;
GRANT UPDATE (
  title, description, type, subject_id, institution_id, faculty_id, price,
  is_active, updated_at
) ON public.listings TO authenticated;

-- Visible to everyone: active, not blocked, author not suspended.
-- The author always sees their own listings; the admin uses the service role.
DROP POLICY IF EXISTS "public read active listings" ON public.listings;
DROP POLICY IF EXISTS "read visible listings" ON public.listings;
CREATE POLICY "read visible listings" ON public.listings
  FOR SELECT USING (
    (is_active AND NOT blocked_by_admin AND NOT public.is_user_suspended(author_id))
    OR author_id = auth.uid()
  );

DROP POLICY IF EXISTS "author insert listing" ON public.listings;
CREATE POLICY "author insert listing" ON public.listings
  FOR INSERT WITH CHECK (auth.uid() = author_id AND NOT public.is_user_suspended(auth.uid()));

DROP POLICY IF EXISTS "author update listing" ON public.listings;
CREATE POLICY "author update listing" ON public.listings
  FOR UPDATE
  USING (auth.uid() = author_id AND NOT public.is_user_suspended(auth.uid()))
  WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "author delete listing" ON public.listings;
CREATE POLICY "author delete listing" ON public.listings
  FOR DELETE USING (auth.uid() = author_id AND NOT public.is_user_suspended(auth.uid()));

-- Live definition (soft delete) plus the suspension check.
CREATE OR REPLACE FUNCTION public.delete_own_listing(p_listing_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF public.is_user_suspended(auth.uid()) THEN
    RAISE EXCEPTION 'suspended';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM listings
    WHERE id = p_listing_id
      AND author_id = auth.uid()
      AND is_active = true
  ) THEN
    RAISE EXCEPTION 'unauthorized';
  END IF;

  UPDATE listings SET is_active = false WHERE id = p_listing_id;
END;
$function$;

-- ── listing_faculties / listing_specializations / listing_media ────────────
DROP POLICY IF EXISTS "author insert listing_faculties" ON public.listing_faculties;
CREATE POLICY "author insert listing_faculties" ON public.listing_faculties
  FOR INSERT WITH CHECK (
    auth.uid() = (SELECT listings.author_id FROM listings WHERE listings.id = listing_faculties.listing_id)
    AND NOT public.is_user_suspended(auth.uid())
  );
DROP POLICY IF EXISTS "author delete listing_faculties" ON public.listing_faculties;
CREATE POLICY "author delete listing_faculties" ON public.listing_faculties
  FOR DELETE USING (
    auth.uid() = (SELECT listings.author_id FROM listings WHERE listings.id = listing_faculties.listing_id)
    AND NOT public.is_user_suspended(auth.uid())
  );

DROP POLICY IF EXISTS "author insert listing specializations" ON public.listing_specializations;
CREATE POLICY "author insert listing specializations" ON public.listing_specializations
  FOR INSERT WITH CHECK (
    auth.uid() = (SELECT listings.author_id FROM listings WHERE listings.id = listing_specializations.listing_id)
    AND NOT public.is_user_suspended(auth.uid())
  );
DROP POLICY IF EXISTS "author delete listing specializations" ON public.listing_specializations;
CREATE POLICY "author delete listing specializations" ON public.listing_specializations
  FOR DELETE USING (
    auth.uid() = (SELECT listings.author_id FROM listings WHERE listings.id = listing_specializations.listing_id)
    AND NOT public.is_user_suspended(auth.uid())
  );

DROP POLICY IF EXISTS "author insert media" ON public.listing_media;
CREATE POLICY "author insert media" ON public.listing_media
  FOR INSERT WITH CHECK (
    auth.uid() = (SELECT listings.author_id FROM listings WHERE listings.id = listing_media.listing_id)
    AND NOT public.is_user_suspended(auth.uid())
  );
DROP POLICY IF EXISTS "author delete media" ON public.listing_media;
CREATE POLICY "author delete media" ON public.listing_media
  FOR DELETE USING (
    auth.uid() = (SELECT listings.author_id FROM listings WHERE listings.id = listing_media.listing_id)
    AND NOT public.is_user_suspended(auth.uid())
  );

-- ── listing_timeslots ───────────────────────────────────────────────────────
-- timeslots_select is unchanged: its subquery on listings runs under the new
-- listings policy, so slots of hidden listings are hidden too.
DROP POLICY IF EXISTS "timeslots_insert" ON public.listing_timeslots;
CREATE POLICY "timeslots_insert" ON public.listing_timeslots
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM listings WHERE listings.id = listing_timeslots.listing_id AND listings.author_id = auth.uid())
    AND NOT public.is_user_suspended(auth.uid())
  );
DROP POLICY IF EXISTS "timeslots_delete" ON public.listing_timeslots;
CREATE POLICY "timeslots_delete" ON public.listing_timeslots
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM listings WHERE listings.id = listing_timeslots.listing_id AND listings.author_id = auth.uid())
    AND NOT public.is_user_suspended(auth.uid())
  );

-- ═══ D. sessions ════════════════════════════════════════════════════════════
DROP POLICY IF EXISTS "participants update session" ON public.sessions;

-- Same rule as 20261202142500 plus the suspension check. The listings subquery
-- runs under the new listings policy, so blocked listings and listings of
-- suspended authors cannot be booked.
DROP POLICY IF EXISTS "student insert session" ON public.sessions;
CREATE POLICY "student insert session" ON public.sessions
  FOR INSERT WITH CHECK (
    auth.uid() = student_id
    AND student_id <> tutor_id
    AND NOT public.is_user_suspended(auth.uid())
    AND EXISTS (
      SELECT 1 FROM listings l
      WHERE l.id = sessions.listing_id
        AND l.author_id = sessions.tutor_id
    )
  );

-- Live definition plus: suspended caller, blocked listing, suspended author.
-- (SECURITY DEFINER bypasses RLS, so these are checked explicitly.)
CREATE OR REPLACE FUNCTION public.book_timeslot(p_timeslot_id uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_slot    listing_timeslots;
  v_listing listings;
  v_count   bigint;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  IF public.is_user_suspended(v_user_id) THEN
    RAISE EXCEPTION 'suspended';
  END IF;

  SELECT * INTO v_slot FROM listing_timeslots WHERE id = p_timeslot_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'slot_not_found';
  END IF;

  SELECT * INTO v_listing FROM listings
  WHERE id = v_slot.listing_id
    AND is_active = true
    AND blocked_by_admin = false
    AND NOT public.is_user_suspended(author_id);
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
$function$;

-- ═══ A. messages, conversations, reviews, reports, favorites ════════════════
DROP POLICY IF EXISTS "messages: insert as participant" ON public.messages;
CREATE POLICY "messages: insert as participant" ON public.messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid()
    AND NOT public.is_user_suspended(auth.uid())
    AND EXISTS (
      SELECT 1 FROM conversation_participants cp
      WHERE cp.conversation_id = messages.conversation_id
        AND cp.user_id = auth.uid()
    )
  );

-- Live definition plus: a suspended user cannot start a new conversation
-- (an existing one is still returned, so it can be read).
CREATE OR REPLACE FUNCTION public.find_or_create_conversation(p_other_user_id uuid, p_listing_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_conv_id uuid;
begin
  -- Caută conversație existentă între cei doi useri PENTRU ACELAȘI ANUNȚ
  select cp1.conversation_id into v_conv_id
  from conversation_participants cp1
  join conversation_participants cp2
    on cp1.conversation_id = cp2.conversation_id
   and cp2.user_id = p_other_user_id
  join conversations c on c.id = cp1.conversation_id
  where cp1.user_id = auth.uid()
    and (
      (p_listing_id is not null and c.listing_id = p_listing_id)
      or (p_listing_id is null and c.listing_id is null)
    )
  limit 1;

  if v_conv_id is not null then
    return v_conv_id;
  end if;

  if public.is_user_suspended(auth.uid()) then
    raise exception 'suspended';
  end if;

  -- Creează conversație nouă
  insert into conversations (listing_id)
  values (p_listing_id)
  returning id into v_conv_id;

  insert into conversation_participants (conversation_id, user_id)
  values (v_conv_id, auth.uid()), (v_conv_id, p_other_user_id);

  return v_conv_id;
end;
$function$;

DROP POLICY IF EXISTS "reviews: insert own" ON public.reviews;
CREATE POLICY "reviews: insert own" ON public.reviews
  FOR INSERT WITH CHECK (
    reviewer_id = auth.uid()
    AND NOT public.is_user_suspended(auth.uid())
    AND EXISTS (
      SELECT 1 FROM sessions s
      WHERE s.id = reviews.session_id
        AND (s.student_id = auth.uid() OR s.tutor_id = auth.uid())
        AND s.status = 'confirmed'
        AND s.scheduled_at < now()
    )
  );

DROP POLICY IF EXISTS "reports: insert as reporter" ON public.reports;
CREATE POLICY "reports: insert as reporter" ON public.reports
  FOR INSERT WITH CHECK (reporter_id = auth.uid() AND NOT public.is_user_suspended(auth.uid()));

-- "users manage own favorites" was FOR ALL; the app only inserts and deletes.
-- "public read favorites" (SELECT) is unchanged.
DROP POLICY IF EXISTS "users manage own favorites" ON public.favorites;
DROP POLICY IF EXISTS "users add own favorites" ON public.favorites;
DROP POLICY IF EXISTS "users remove own favorites" ON public.favorites;
CREATE POLICY "users add own favorites" ON public.favorites
  FOR INSERT WITH CHECK (auth.uid() = user_id AND NOT public.is_user_suspended(auth.uid()));
CREATE POLICY "users remove own favorites" ON public.favorites
  FOR DELETE USING (auth.uid() = user_id AND NOT public.is_user_suspended(auth.uid()));

-- ── storage: avatar / banner uploads are profile edits ──────────────────────
DROP POLICY IF EXISTS "User upload avatar" ON storage.objects;
CREATE POLICY "User upload avatar" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1] AND NOT public.is_user_suspended(auth.uid()));
DROP POLICY IF EXISTS "User update avatar" ON storage.objects;
CREATE POLICY "User update avatar" ON storage.objects
  FOR UPDATE USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1] AND NOT public.is_user_suspended(auth.uid()));
DROP POLICY IF EXISTS "User delete avatar" ON storage.objects;
CREATE POLICY "User delete avatar" ON storage.objects
  FOR DELETE USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1] AND NOT public.is_user_suspended(auth.uid()));

DROP POLICY IF EXISTS "User upload banner" ON storage.objects;
CREATE POLICY "User upload banner" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'banners' AND auth.uid()::text = (storage.foldername(name))[1] AND NOT public.is_user_suspended(auth.uid()));
DROP POLICY IF EXISTS "User update banner" ON storage.objects;
CREATE POLICY "User update banner" ON storage.objects
  FOR UPDATE USING (bucket_id = 'banners' AND auth.uid()::text = (storage.foldername(name))[1] AND NOT public.is_user_suspended(auth.uid()));
DROP POLICY IF EXISTS "User delete banner" ON storage.objects;
CREATE POLICY "User delete banner" ON storage.objects
  FOR DELETE USING (bucket_id = 'banners' AND auth.uid()::text = (storage.foldername(name))[1] AND NOT public.is_user_suspended(auth.uid()));

-- Not changed on purpose: notifications_update and "participants: update own"
-- (marking notifications / conversations as read is not content).
-- No data migration: the 7 inactive listings cannot be told apart (both
-- delete_own_listing and the old admin button only set is_active = false).

COMMIT;
