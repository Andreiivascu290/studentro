-- Sessions: the tutor of a new session must be the author of its listing.
--
-- Before: the insert policy only checked student_id = auth.uid(), so any
-- client with the public anon key could insert a session naming any user as
-- tutor, or book their own listing. bookSession now derives tutor_id from the
-- listing on the server; this policy enforces the same rule in the database.
--
-- Not affected: book_timeslot() is SECURITY DEFINER (bypasses RLS) and already
-- sets tutor_id = listings.author_id. SELECT/UPDATE policies are unchanged.
-- Existing rows are not re-checked.
--
-- BEFORE APPLYING, check the policy names in the live database:
--   select policyname, cmd from pg_policies where tablename = 'sessions';
-- If the INSERT policy has a different name than "student insert session",
-- drop that one too: permissive policies are OR-ed, so an old permissive
-- policy left in place would make this one ineffective.

DROP POLICY IF EXISTS "student insert session" ON sessions;

CREATE POLICY "student insert session" ON sessions
  FOR INSERT WITH CHECK (
    auth.uid() = student_id
    AND student_id <> tutor_id
    AND EXISTS (
      SELECT 1 FROM listings l
      WHERE l.id = sessions.listing_id
        AND l.author_id = sessions.tutor_id
    )
  );
