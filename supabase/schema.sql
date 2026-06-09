-- ============================================================
-- INSTITUTIONS
-- ============================================================
CREATE TABLE institutions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('university', 'high_school')),
  city text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- ============================================================
-- FACULTIES
-- ============================================================
CREATE TABLE faculties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- ============================================================
-- SPECIALIZATIONS
-- ============================================================
CREATE TABLE specializations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  faculty_id uuid NOT NULL REFERENCES faculties(id) ON DELETE CASCADE,
  name text NOT NULL,
  level text NOT NULL CHECK (level IN ('bachelor', 'master', 'phd')),
  created_at timestamptz DEFAULT now()
);

-- ============================================================
-- PROFILES (extends auth.users)
-- ============================================================
CREATE TABLE profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  avatar_url text,
  mode text NOT NULL DEFAULT 'both' CHECK (mode IN ('consumer', 'provider', 'both')),
  verification_type text NOT NULL DEFAULT 'none' CHECK (verification_type IN ('none', 'student', 'alumni')),
  verification_status text NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending', 'verified')),
  institution_id uuid REFERENCES institutions(id),
  faculty_id uuid REFERENCES faculties(id),
  specialization_id uuid REFERENCES specializations(id),
  year_of_study smallint CHECK (year_of_study BETWEEN 1 AND 6),
  graduation_year smallint,
  contribution_score integer NOT NULL DEFAULT 0,
  bio text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- SUBJECTS
-- ============================================================
CREATE TABLE subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  faculty_id uuid REFERENCES faculties(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

-- ============================================================
-- LISTINGS
-- ============================================================
CREATE TABLE listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  type text NOT NULL CHECK (type IN ('material', 'tutoring', 'study_group', 'project')),
  subject_id uuid REFERENCES subjects(id) ON DELETE SET NULL,
  institution_id uuid REFERENCES institutions(id) ON DELETE SET NULL,
  faculty_id uuid REFERENCES faculties(id) ON DELETE SET NULL,
  price decimal(10,2) CHECK (price >= 0),
  is_active boolean NOT NULL DEFAULT true,
  view_count integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ============================================================
-- LISTING MEDIA (files, images)
-- ============================================================
CREATE TABLE listing_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  file_name text NOT NULL,
  mime_type text NOT NULL,
  size_bytes integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE listing_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE faculties ENABLE ROW LEVEL SECURITY;
ALTER TABLE specializations ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;

-- public read pentru lookup tables
CREATE POLICY "public read institutions" ON institutions FOR SELECT USING (true);
CREATE POLICY "public read faculties" ON faculties FOR SELECT USING (true);
CREATE POLICY "public read specializations" ON specializations FOR SELECT USING (true);
CREATE POLICY "public read subjects" ON subjects FOR SELECT USING (true);

-- profiles
CREATE POLICY "public read profiles" ON profiles FOR SELECT USING (true);
CREATE POLICY "own profile update" ON profiles FOR UPDATE USING (auth.uid() = id);

-- listings
CREATE POLICY "public read active listings" ON listings FOR SELECT USING (is_active = true);
CREATE POLICY "author insert listing" ON listings FOR INSERT WITH CHECK (auth.uid() = author_id);
CREATE POLICY "author update listing" ON listings FOR UPDATE USING (auth.uid() = author_id);
CREATE POLICY "author delete listing" ON listings FOR DELETE USING (auth.uid() = author_id);

-- listing_media
CREATE POLICY "public read listing media" ON listing_media FOR SELECT USING (true);
CREATE POLICY "author insert media" ON listing_media FOR INSERT
  WITH CHECK (auth.uid() = (SELECT author_id FROM listings WHERE id = listing_id));
CREATE POLICY "author delete media" ON listing_media FOR DELETE
  USING (auth.uid() = (SELECT author_id FROM listings WHERE id = listing_id));

-- ============================================================
-- SEED — Universitatea Transilvania Brașov
-- ============================================================
INSERT INTO institutions (id, name, type, city) VALUES
  ('00000000-0000-0000-0000-000000000001', 'Universitatea Transilvania din Brașov', 'university', 'Brașov');

INSERT INTO faculties (id, institution_id, name) VALUES
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Facultatea de Inginerie Electrică și Știința Calculatoarelor'),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Facultatea de Inginerie Mecanică'),
  ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'Facultatea de Inginerie Tehnologică și Management Industrial'),
  ('10000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'Facultatea de Design de Produs și Mediu'),
  ('10000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001', 'Facultatea de Design de Mobilier și Ingineria Lemnului'),
  ('10000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000001', 'Facultatea de Silvicultură și Exploatări Forestiere'),
  ('10000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000001', 'Facultatea de Știința și Ingineria Materialelor'),
  ('10000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000001', 'Facultatea de Construcții'),
  ('10000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-000000000001', 'Facultatea de Matematică și Informatică'),
  ('10000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000001', 'Facultatea de Științe Economice și Administrarea Afacerilor'),
  ('10000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', 'Facultatea de Drept'),
  ('10000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 'Facultatea de Medicină'),
  ('10000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000001', 'Facultatea de Psihologie și Științele Educației'),
  ('10000000-0000-0000-0000-000000000014', '00000000-0000-0000-0000-000000000001', 'Facultatea de Sociologie și Comunicare'),
  ('10000000-0000-0000-0000-000000000015', '00000000-0000-0000-0000-000000000001', 'Facultatea de Litere'),
  ('10000000-0000-0000-0000-000000000016', '00000000-0000-0000-0000-000000000001', 'Facultatea de Muzică'),
  ('10000000-0000-0000-0000-000000000017', '00000000-0000-0000-0000-000000000001', 'Facultatea de Educație Fizică și Sporturi Montane'),
  ('10000000-0000-0000-0000-000000000018', '00000000-0000-0000-0000-000000000001', 'Facultatea de Alimentație și Turism');

-- FIESC specializări licență
INSERT INTO specializations (faculty_id, name, level) VALUES
  ('10000000-0000-0000-0000-000000000001', 'Electrotehnică', 'bachelor'),
  ('10000000-0000-0000-0000-000000000001', 'Inginerie Electrică și Calculatoare (EN)', 'bachelor'),
  ('10000000-0000-0000-0000-000000000001', 'Electronică Aplicată', 'bachelor'),
  ('10000000-0000-0000-0000-000000000001', 'Tehnologii și Sisteme de Telecomunicații', 'bachelor'),
  ('10000000-0000-0000-0000-000000000001', 'Calculatoare', 'bachelor'),
  ('10000000-0000-0000-0000-000000000001', 'Automatică și Informatică Aplicată', 'bachelor'),
  ('10000000-0000-0000-0000-000000000001', 'Tehnologia Informației', 'bachelor'),
  ('10000000-0000-0000-0000-000000000001', 'Robotică', 'bachelor');

-- FIESC specializări masterat
INSERT INTO specializations (faculty_id, name, level) VALUES
  ('10000000-0000-0000-0000-000000000001', 'Cyber Security (EN)', 'master'),
  ('10000000-0000-0000-0000-000000000001', 'Sisteme Electrice Avansate (EN)', 'master'),
  ('10000000-0000-0000-0000-000000000001', 'Sisteme Electronice și de Comunicații Integrate', 'master'),
  ('10000000-0000-0000-0000-000000000001', 'Sisteme Avansate în Automatică și Tehnologii Informatice', 'master');
