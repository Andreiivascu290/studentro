-- Migration: notifications system
-- Run in Supabase SQL Editor

CREATE TABLE IF NOT EXISTS notifications (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type       text NOT NULL,  -- 'session_booked' | 'new_favorite'
  title      text NOT NULL,
  body       text NOT NULL,
  data       jsonb NOT NULL DEFAULT '{}',
  is_read    boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notifications_user_id_idx ON notifications(user_id, created_at DESC);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notifications_select" ON notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "notifications_update" ON notifications
  FOR UPDATE USING (auth.uid() = user_id);

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;

-- ─── Trigger: sesiune rezervată → notificare tutore ───────────────────────────

CREATE OR REPLACE FUNCTION notify_on_session_booked()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_title   text;
  v_student text;
BEGIN
  SELECT l.title INTO v_title FROM listings l WHERE l.id = NEW.listing_id;
  SELECT p.full_name INTO v_student FROM profiles p WHERE p.id = NEW.student_id;

  INSERT INTO notifications (user_id, type, title, body, data)
  VALUES (
    NEW.tutor_id,
    'session_booked',
    'Rezervare nouă',
    COALESCE(v_student, 'Cineva') || ' s-a programat la "' || COALESCE(v_title, 'anunțul tău') || '"',
    jsonb_build_object('listing_id', NEW.listing_id, 'session_id', NEW.id)
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_session_booked ON sessions;
CREATE TRIGGER trg_notify_session_booked
  AFTER INSERT ON sessions
  FOR EACH ROW EXECUTE FUNCTION notify_on_session_booked();

-- ─── Trigger: anunț adăugat la favorite → notificare autor ───────────────────

CREATE OR REPLACE FUNCTION notify_on_listing_favorited()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_title  text;
  v_author uuid;
  v_user   text;
BEGIN
  SELECT l.title, l.author_id INTO v_title, v_author FROM listings l WHERE l.id = NEW.listing_id;
  SELECT p.full_name INTO v_user FROM profiles p WHERE p.id = NEW.user_id;

  -- Nu notifica dacă userul își dă favorite la propriul anunț
  IF v_author = NEW.user_id THEN
    RETURN NEW;
  END IF;

  INSERT INTO notifications (user_id, type, title, body, data)
  VALUES (
    v_author,
    'new_favorite',
    'Anunț salvat',
    COALESCE(v_user, 'Cineva') || ' a salvat anunțul "' || COALESCE(v_title, 'anunțul tău') || '"',
    jsonb_build_object('listing_id', NEW.listing_id)
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_listing_favorited ON favorites;
CREATE TRIGGER trg_notify_listing_favorited
  AFTER INSERT ON favorites
  FOR EACH ROW EXECUTE FUNCTION notify_on_listing_favorited();
