-- Hardening added to PR "fix/sql-schema-security" after review.
-- Requires 20261202160100_security_rules.sql.
--
--   1. conversation_participants: users may update only last_read_at.
--      Before, "participants: update own" let a user change conversation_id on
--      their own row and move into any conversation whose id they knew, then
--      read its messages. The app only writes last_read_at from the browser
--      (ChatWindow); last_notified_at is written with the service role.
--   2. favorites: users read only their own. Every read in the app filters by
--      the current user; the notification trigger is SECURITY DEFINER.
--   3. search_path on the SECURITY DEFINER functions that had none.

BEGIN;

-- 1 ─────────────────────────────────────────────────────────────────────────
REVOKE UPDATE ON public.conversation_participants FROM anon, authenticated;
GRANT UPDATE (last_read_at) ON public.conversation_participants TO authenticated;

DROP POLICY IF EXISTS "participants: update own" ON public.conversation_participants;
CREATE POLICY "participants: update own" ON public.conversation_participants
  FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- 2 ─────────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "public read favorites" ON public.favorites;
DROP POLICY IF EXISTS "users read own favorites" ON public.favorites;
CREATE POLICY "users read own favorites" ON public.favorites
  FOR SELECT USING (auth.uid() = user_id);

-- 3 ─ get_inbox already has it live; set again so a fresh database matches ──
ALTER FUNCTION public.get_timeslots_for_listing(uuid) SET search_path = public;
ALTER FUNCTION public.notify_on_listing_favorited() SET search_path = public;
ALTER FUNCTION public.notify_on_session_booked() SET search_path = public;
ALTER FUNCTION public.get_inbox() SET search_path = public;

COMMIT;
