-- Junction table: listing → faculties targeting
CREATE TABLE listing_faculties (
  listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  faculty_id uuid NOT NULL REFERENCES faculties(id) ON DELETE CASCADE,
  PRIMARY KEY (listing_id, faculty_id)
);

-- RLS
ALTER TABLE listing_faculties ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public read listing_faculties"
  ON listing_faculties FOR SELECT USING (true);

CREATE POLICY "author insert listing_faculties"
  ON listing_faculties FOR INSERT
  WITH CHECK (
    auth.uid() = (SELECT author_id FROM listings WHERE id = listing_id)
  );

CREATE POLICY "author delete listing_faculties"
  ON listing_faculties FOR DELETE
  USING (
    auth.uid() = (SELECT author_id FROM listings WHERE id = listing_id)
  );
