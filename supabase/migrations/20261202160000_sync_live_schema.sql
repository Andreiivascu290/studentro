-- Sync the repo with the live database (schema export of 2026-12-02).
--
-- Everything here already exists in the live database with exactly these
-- definitions: applying it there changes nothing. On a fresh database it
-- recreates what was only ever created by hand in the SQL Editor.
--
-- Differences found between the live database and supabase/*.sql:
--   1. conversation_participants.last_notified_at  (missing from the repo)
--   2. delete_own_listing(uuid)                    (missing from the repo)
--   3. find_or_create_conversation(uuid, uuid)     (repo: one conversation per
--      pair of users; live: one conversation per pair of users AND listing)
--   4. handle_new_user()                           (live: SET search_path, public.profiles)
--   5. policy "author update listing"              (live also has WITH CHECK)
-- Item 2 is replaced again (with a suspension check) and item 5 is replaced by
-- the next migration, 20261202160100_security_rules.sql.

BEGIN;

-- 1 ─────────────────────────────────────────────────────────────────────────
ALTER TABLE public.conversation_participants
  ADD COLUMN IF NOT EXISTS last_notified_at timestamptz;

-- 2 ─ soft delete: the author's listing is set inactive, not removed ────────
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

-- 3 ─────────────────────────────────────────────────────────────────────────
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

-- 4 ─────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
  RETURN NEW;
END;
$function$;

-- 5 ─────────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "author update listing" ON public.listings;
CREATE POLICY "author update listing" ON public.listings
  FOR UPDATE USING (auth.uid() = author_id) WITH CHECK (auth.uid() = author_id);

COMMIT;
