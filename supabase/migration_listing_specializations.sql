CREATE TABLE listing_specializations (
  listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  specialization_id uuid NOT NULL REFERENCES specializations(id) ON DELETE CASCADE,
  PRIMARY KEY (listing_id, specialization_id)
);

ALTER TABLE listing_specializations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public read listing specializations" ON listing_specializations FOR SELECT USING (true);
CREATE POLICY "author insert listing specializations" ON listing_specializations FOR INSERT
  WITH CHECK (auth.uid() = (SELECT author_id FROM listings WHERE id = listing_id));
CREATE POLICY "author delete listing specializations" ON listing_specializations FOR DELETE
  USING (auth.uid() = (SELECT author_id FROM listings WHERE id = listing_id));
