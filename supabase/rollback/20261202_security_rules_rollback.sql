-- ROLLBACK for the migrations of PR "fix/sql-schema-security":
--   20261202142500_sessions_insert_tutor_is_author.sql
--   20261202160100_security_rules.sql
--   20261202160200_participants_favorites_search_path.sql
--
-- Restores policies, grants and functions to the live state exported on
-- 2026-12-02 (before any of these migrations). Run it in the Supabase SQL
-- Editor only if something breaks on the site. It runs as one transaction.
--
-- Not rolled back:
--   * 20261202160000_sync_live_schema.sql: identical to the live state already.
--   * listings.blocked_by_admin: the column is kept (see the end of the file),
--     because the deployed code reads it. Blocking is simply no longer enforced.
--   * Data: verification_status values set by the admin after the migration
--     stay as they are (the column existed before).
--
-- Table-level UPDATE grants: restored to anon + authenticated, the Supabase
-- default seen for every table in the grants export. That export was cut at
-- 100 rows, so confirm it for profiles and listings BEFORE applying the
-- migrations (expect 6 rows):
--   select table_name, grantee from information_schema.role_table_grants
--   where table_schema = 'public' and privilege_type = 'UPDATE'
--     and grantee in ('anon', 'authenticated')
--     and table_name in ('profiles', 'listings', 'conversation_participants');

BEGIN;

-- ═══ profiles ═══════════════════════════════════════════════════════════════
DROP TRIGGER IF EXISTS trg_profiles_lock_verified_type ON public.profiles;
DROP FUNCTION IF EXISTS public.profiles_lock_verified_type();

REVOKE UPDATE (
  full_name, bio, avatar_url, banner_color, banner_url, mode,
  institution_id, faculty_id, specialization_id, year_of_study, graduation_year,
  verification_type, updated_at
) ON public.profiles FROM authenticated;
GRANT UPDATE ON public.profiles TO anon, authenticated;

DROP POLICY IF EXISTS "own profile update" ON public.profiles;
CREATE POLICY "own profile update" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- ═══ listings ═══════════════════════════════════════════════════════════════
REVOKE UPDATE (
  title, description, type, subject_id, institution_id, faculty_id, price,
  is_active, updated_at
) ON public.listings FROM authenticated;
GRANT UPDATE ON public.listings TO anon, authenticated;

DROP POLICY IF EXISTS "read visible listings" ON public.listings;
DROP POLICY IF EXISTS "public read active listings" ON public.listings;
CREATE POLICY "public read active listings" ON public.listings
  FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "author insert listing" ON public.listings;
CREATE POLICY "author insert listing" ON public.listings
  FOR INSERT WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "author update listing" ON public.listings;
CREATE POLICY "author update listing" ON public.listings
  FOR UPDATE USING (auth.uid() = author_id) WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "author delete listing" ON public.listings;
CREATE POLICY "author delete listing" ON public.listings
  FOR DELETE USING (auth.uid() = author_id);

CREATE OR REPLACE FUNCTION public.delete_own_listing(p_listing_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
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

-- ═══ listing_faculties / listing_specializations / listing_media ════════════
DROP POLICY IF EXISTS "author insert listing_faculties" ON public.listing_faculties;
CREATE POLICY "author insert listing_faculties" ON public.listing_faculties
  FOR INSERT WITH CHECK (auth.uid() = (SELECT listings.author_id FROM listings WHERE listings.id = listing_faculties.listing_id));
DROP POLICY IF EXISTS "author delete listing_faculties" ON public.listing_faculties;
CREATE POLICY "author delete listing_faculties" ON public.listing_faculties
  FOR DELETE USING (auth.uid() = (SELECT listings.author_id FROM listings WHERE listings.id = listing_faculties.listing_id));

DROP POLICY IF EXISTS "author insert listing specializations" ON public.listing_specializations;
CREATE POLICY "author insert listing specializations" ON public.listing_specializations
  FOR INSERT WITH CHECK (auth.uid() = (SELECT listings.author_id FROM listings WHERE listings.id = listing_specializations.listing_id));
DROP POLICY IF EXISTS "author delete listing specializations" ON public.listing_specializations;
CREATE POLICY "author delete listing specializations" ON public.listing_specializations
  FOR DELETE USING (auth.uid() = (SELECT listings.author_id FROM listings WHERE listings.id = listing_specializations.listing_id));

DROP POLICY IF EXISTS "author insert media" ON public.listing_media;
CREATE POLICY "author insert media" ON public.listing_media
  FOR INSERT WITH CHECK (auth.uid() = (SELECT listings.author_id FROM listings WHERE listings.id = listing_media.listing_id));
DROP POLICY IF EXISTS "author delete media" ON public.listing_media;
CREATE POLICY "author delete media" ON public.listing_media
  FOR DELETE USING (auth.uid() = (SELECT listings.author_id FROM listings WHERE listings.id = listing_media.listing_id));

-- ═══ listing_timeslots ══════════════════════════════════════════════════════
DROP POLICY IF EXISTS "timeslots_insert" ON public.listing_timeslots;
CREATE POLICY "timeslots_insert" ON public.listing_timeslots
  FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM listings WHERE listings.id = listing_timeslots.listing_id AND listings.author_id = auth.uid()));
DROP POLICY IF EXISTS "timeslots_delete" ON public.listing_timeslots;
CREATE POLICY "timeslots_delete" ON public.listing_timeslots
  FOR DELETE USING (EXISTS (SELECT 1 FROM listings WHERE listings.id = listing_timeslots.listing_id AND listings.author_id = auth.uid()));

ALTER FUNCTION public.get_timeslots_for_listing(uuid) RESET search_path;

-- ═══ sessions ═══════════════════════════════════════════════════════════════
-- Live state before PR #5: only student_id = auth.uid(). To keep the PR #5
-- rule (tutor = listing author) instead, use the policy from
-- 20261202142500_sessions_insert_tutor_is_author.sql.
DROP POLICY IF EXISTS "student insert session" ON public.sessions;
CREATE POLICY "student insert session" ON public.sessions
  FOR INSERT WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "participants update session" ON public.sessions;
CREATE POLICY "participants update session" ON public.sessions
  FOR UPDATE USING ((auth.uid() = student_id) OR (auth.uid() = tutor_id));

CREATE OR REPLACE FUNCTION public.book_timeslot(p_timeslot_id uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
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
$function$;
-- The live book_timeslot had no search_path. CREATE OR REPLACE already drops
-- the one set by the migration; the RESET only makes that explicit.
ALTER FUNCTION public.book_timeslot(uuid) RESET search_path;

-- ═══ messages / conversations / conversation_participants ═══════════════════
DROP POLICY IF EXISTS "messages: insert as participant" ON public.messages;
CREATE POLICY "messages: insert as participant" ON public.messages
  FOR INSERT WITH CHECK (
    (sender_id = auth.uid()) AND (EXISTS (
      SELECT 1 FROM conversation_participants cp
      WHERE (cp.conversation_id = messages.conversation_id) AND (cp.user_id = auth.uid())
    ))
  );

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

  -- Creează conversație nouă
  insert into conversations (listing_id)
  values (p_listing_id)
  returning id into v_conv_id;

  insert into conversation_participants (conversation_id, user_id)
  values (v_conv_id, auth.uid()), (v_conv_id, p_other_user_id);

  return v_conv_id;
end;
$function$;

REVOKE UPDATE (last_read_at) ON public.conversation_participants FROM authenticated;
GRANT UPDATE ON public.conversation_participants TO anon, authenticated;

DROP POLICY IF EXISTS "participants: update own" ON public.conversation_participants;
CREATE POLICY "participants: update own" ON public.conversation_participants
  FOR UPDATE USING (user_id = auth.uid());

-- get_inbox had search_path = public live: unchanged.

-- ═══ reviews / reports ══════════════════════════════════════════════════════
DROP POLICY IF EXISTS "reviews: insert own" ON public.reviews;
CREATE POLICY "reviews: insert own" ON public.reviews
  FOR INSERT WITH CHECK (
    (reviewer_id = auth.uid()) AND (EXISTS (
      SELECT 1 FROM sessions s
      WHERE (s.id = reviews.session_id)
        AND ((s.student_id = auth.uid()) OR (s.tutor_id = auth.uid()))
        AND (s.status = 'confirmed'::text)
        AND (s.scheduled_at < now())
    ))
  );

DROP POLICY IF EXISTS "reports: insert as reporter" ON public.reports;
CREATE POLICY "reports: insert as reporter" ON public.reports
  FOR INSERT WITH CHECK (reporter_id = auth.uid());

-- ═══ favorites ══════════════════════════════════════════════════════════════
DROP POLICY IF EXISTS "users add own favorites" ON public.favorites;
DROP POLICY IF EXISTS "users remove own favorites" ON public.favorites;
DROP POLICY IF EXISTS "users read own favorites" ON public.favorites;
DROP POLICY IF EXISTS "users manage own favorites" ON public.favorites;
CREATE POLICY "users manage own favorites" ON public.favorites
  FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "public read favorites" ON public.favorites;
CREATE POLICY "public read favorites" ON public.favorites
  FOR SELECT USING (true);

ALTER FUNCTION public.notify_on_listing_favorited() RESET search_path;
ALTER FUNCTION public.notify_on_session_booked() RESET search_path;

-- ═══ storage (avatars, banners) ═════════════════════════════════════════════
DROP POLICY IF EXISTS "User upload avatar" ON storage.objects;
CREATE POLICY "User upload avatar" ON storage.objects
  FOR INSERT WITH CHECK ((bucket_id = 'avatars'::text) AND ((auth.uid())::text = (storage.foldername(name))[1]));
DROP POLICY IF EXISTS "User update avatar" ON storage.objects;
CREATE POLICY "User update avatar" ON storage.objects
  FOR UPDATE USING ((bucket_id = 'avatars'::text) AND ((auth.uid())::text = (storage.foldername(name))[1]));
DROP POLICY IF EXISTS "User delete avatar" ON storage.objects;
CREATE POLICY "User delete avatar" ON storage.objects
  FOR DELETE USING ((bucket_id = 'avatars'::text) AND ((auth.uid())::text = (storage.foldername(name))[1]));

DROP POLICY IF EXISTS "User upload banner" ON storage.objects;
CREATE POLICY "User upload banner" ON storage.objects
  FOR INSERT WITH CHECK ((bucket_id = 'banners'::text) AND ((auth.uid())::text = (storage.foldername(name))[1]));
DROP POLICY IF EXISTS "User update banner" ON storage.objects;
CREATE POLICY "User update banner" ON storage.objects
  FOR UPDATE USING ((bucket_id = 'banners'::text) AND ((auth.uid())::text = (storage.foldername(name))[1]));
DROP POLICY IF EXISTS "User delete banner" ON storage.objects;
CREATE POLICY "User delete banner" ON storage.objects
  FOR DELETE USING ((bucket_id = 'banners'::text) AND ((auth.uid())::text = (storage.foldername(name))[1]));

-- ═══ helper ═════════════════════════════════════════════════════════════════
-- Last, once nothing references it. No CASCADE: if a policy still uses it the
-- whole rollback fails and nothing is changed.
DROP FUNCTION IF EXISTS public.is_user_suspended(uuid);

-- ═══ blocked_by_admin ═══════════════════════════════════════════════════════
-- Kept on purpose. Drop it only after the app code is also reverted to before
-- this PR (the current code selects it):
--   ALTER TABLE public.listings DROP COLUMN blocked_by_admin;

COMMIT;
