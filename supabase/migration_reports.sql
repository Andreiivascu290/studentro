-- Add suspension support to profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_suspended boolean DEFAULT false;

-- Reports table
CREATE TABLE IF NOT EXISTS reports (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id      uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  listing_id       uuid REFERENCES listings(id) ON DELETE CASCADE,
  reported_user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  reason           text NOT NULL CHECK (char_length(trim(reason)) > 0 AND char_length(reason) <= 500),
  status           text DEFAULT 'pending' CHECK (status IN ('pending', 'resolved', 'dismissed')),
  admin_note       text,
  created_at       timestamptz DEFAULT now(),
  resolved_at      timestamptz,
  CHECK (
    (listing_id IS NOT NULL AND reported_user_id IS NULL) OR
    (listing_id IS NULL AND reported_user_id IS NOT NULL)
  )
);

ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- Utilizatorii pot trimite rapoarte
CREATE POLICY "reports: insert as reporter"
  ON reports FOR INSERT
  WITH CHECK (reporter_id = auth.uid());

-- Utilizatorii pot vedea propriile rapoarte
CREATE POLICY "reports: select own"
  ON reports FOR SELECT
  USING (reporter_id = auth.uid());
