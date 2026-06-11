-- Specializări pentru toate facultățile Universității Transilvania din Brașov
-- FIESC (001) este deja seeded în schema.sql

-- ============================================================
-- 002 - Facultatea de Inginerie Mecanică
-- ============================================================
INSERT INTO specializations (faculty_id, name, level) VALUES
  ('10000000-0000-0000-0000-000000000002', 'Inginerie Mecanică', 'bachelor'),
  ('10000000-0000-0000-0000-000000000002', 'Autovehicule Rutiere', 'bachelor'),
  ('10000000-0000-0000-0000-000000000002', 'Mecatronică', 'bachelor'),
  ('10000000-0000-0000-0000-000000000002', 'Ingineria și Managementul Calității', 'bachelor'),
  ('10000000-0000-0000-0000-000000000002', 'Echipamente și Sisteme Medicale', 'bachelor'),
  ('10000000-0000-0000-0000-000000000002', 'Inginerie Mecanică Avansată', 'master'),
  ('10000000-0000-0000-0000-000000000002', 'Sisteme Mecatronice Avansate', 'master');

-- ============================================================
-- 003 - Facultatea de Inginerie Tehnologică și Management Industrial
-- ============================================================
INSERT INTO specializations (faculty_id, name, level) VALUES
  ('10000000-0000-0000-0000-000000000003', 'Inginerie Industrială', 'bachelor'),
  ('10000000-0000-0000-0000-000000000003', 'Ingineria și Managementul Producției', 'bachelor'),
  ('10000000-0000-0000-0000-000000000003', 'Tehnologia Construcțiilor de Mașini', 'bachelor'),
  ('10000000-0000-0000-0000-000000000003', 'Mașini și Sisteme Hidropneumatice', 'bachelor'),
  ('10000000-0000-0000-0000-000000000003', 'Inginerie Economică Industrială', 'bachelor'),
  ('10000000-0000-0000-0000-000000000003', 'Inginerie Avansată a Produselor și Proceselor de Fabricație', 'master');

-- ============================================================
-- 004 - Facultatea de Design de Produs și Mediu
-- ============================================================
INSERT INTO specializations (faculty_id, name, level) VALUES
  ('10000000-0000-0000-0000-000000000004', 'Design Industrial', 'bachelor'),
  ('10000000-0000-0000-0000-000000000004', 'Ingineria Mediului', 'bachelor'),
  ('10000000-0000-0000-0000-000000000004', 'Știința Mediului', 'bachelor'),
  ('10000000-0000-0000-0000-000000000004', 'Design și Inovare de Produs', 'master'),
  ('10000000-0000-0000-0000-000000000004', 'Managementul Mediului', 'master');

-- ============================================================
-- 005 - Facultatea de Design de Mobilier și Ingineria Lemnului
-- ============================================================
INSERT INTO specializations (faculty_id, name, level) VALUES
  ('10000000-0000-0000-0000-000000000005', 'Design Mobilier și Produs', 'bachelor'),
  ('10000000-0000-0000-0000-000000000005', 'Ingineria Prelucrării Lemnului', 'bachelor'),
  ('10000000-0000-0000-0000-000000000005', 'Design și Ingineria Mobilierului', 'master');

-- ============================================================
-- 006 - Facultatea de Silvicultură și Exploatări Forestiere
-- ============================================================
INSERT INTO specializations (faculty_id, name, level) VALUES
  ('10000000-0000-0000-0000-000000000006', 'Silvicultură', 'bachelor'),
  ('10000000-0000-0000-0000-000000000006', 'Exploatări Forestiere', 'bachelor'),
  ('10000000-0000-0000-0000-000000000006', 'Peisagistică', 'bachelor'),
  ('10000000-0000-0000-0000-000000000006', 'Managementul Ecosistemelor Forestiere', 'master');

-- ============================================================
-- 007 - Facultatea de Știința și Ingineria Materialelor
-- ============================================================
INSERT INTO specializations (faculty_id, name, level) VALUES
  ('10000000-0000-0000-0000-000000000007', 'Știința Materialelor', 'bachelor'),
  ('10000000-0000-0000-0000-000000000007', 'Ingineria Materialelor', 'bachelor'),
  ('10000000-0000-0000-0000-000000000007', 'Ingineria Materialelor Avansate', 'master');

-- ============================================================
-- 008 - Facultatea de Construcții
-- ============================================================
INSERT INTO specializations (faculty_id, name, level) VALUES
  ('10000000-0000-0000-0000-000000000008', 'Construcții Civile, Industriale și Agricole', 'bachelor'),
  ('10000000-0000-0000-0000-000000000008', 'Căi Ferate, Drumuri și Poduri', 'bachelor'),
  ('10000000-0000-0000-0000-000000000008', 'Inginerie Urbană și Dezvoltare Regională', 'bachelor'),
  ('10000000-0000-0000-0000-000000000008', 'Inginerie Structurală', 'master');

-- ============================================================
-- 009 - Facultatea de Matematică și Informatică
-- ============================================================
INSERT INTO specializations (faculty_id, name, level) VALUES
  ('10000000-0000-0000-0000-000000000009', 'Informatică', 'bachelor'),
  ('10000000-0000-0000-0000-000000000009', 'Matematică', 'bachelor'),
  ('10000000-0000-0000-0000-000000000009', 'Matematică-Informatică', 'bachelor'),
  ('10000000-0000-0000-0000-000000000009', 'Matematică Aplicată și Informatică', 'bachelor'),
  ('10000000-0000-0000-0000-000000000009', 'Informatică', 'master'),
  ('10000000-0000-0000-0000-000000000009', 'Matematici Aplicate', 'master');

-- ============================================================
-- 010 - Facultatea de Științe Economice și Administrarea Afacerilor
-- ============================================================
INSERT INTO specializations (faculty_id, name, level) VALUES
  ('10000000-0000-0000-0000-000000000010', 'Management', 'bachelor'),
  ('10000000-0000-0000-0000-000000000010', 'Marketing', 'bachelor'),
  ('10000000-0000-0000-0000-000000000010', 'Finanțe și Bănci', 'bachelor'),
  ('10000000-0000-0000-0000-000000000010', 'Contabilitate și Informatică de Gestiune', 'bachelor'),
  ('10000000-0000-0000-0000-000000000010', 'Economie și Comunicare Economică în Afaceri', 'bachelor'),
  ('10000000-0000-0000-0000-000000000010', 'Administrarea Afacerilor', 'bachelor'),
  ('10000000-0000-0000-0000-000000000010', 'Turism', 'bachelor'),
  ('10000000-0000-0000-0000-000000000010', 'Management', 'master'),
  ('10000000-0000-0000-0000-000000000010', 'Marketing', 'master'),
  ('10000000-0000-0000-0000-000000000010', 'Finanțe Corporative și Bancare', 'master'),
  ('10000000-0000-0000-0000-000000000010', 'Contabilitate și Audit', 'master');

-- ============================================================
-- 011 - Facultatea de Drept
-- ============================================================
INSERT INTO specializations (faculty_id, name, level) VALUES
  ('10000000-0000-0000-0000-000000000011', 'Drept', 'bachelor'),
  ('10000000-0000-0000-0000-000000000011', 'Drept Privat Român și European', 'master'),
  ('10000000-0000-0000-0000-000000000011', 'Drept Public și Administrație', 'master');

-- ============================================================
-- 012 - Facultatea de Medicină
-- ============================================================
INSERT INTO specializations (faculty_id, name, level) VALUES
  ('10000000-0000-0000-0000-000000000012', 'Medicină', 'bachelor'),
  ('10000000-0000-0000-0000-000000000012', 'Medicină Dentară', 'bachelor'),
  ('10000000-0000-0000-0000-000000000012', 'Farmacie', 'bachelor'),
  ('10000000-0000-0000-0000-000000000012', 'Asistență Medicală Generală', 'bachelor'),
  ('10000000-0000-0000-0000-000000000012', 'Balneofiziokinetoterapie și Recuperare', 'bachelor'),
  ('10000000-0000-0000-0000-000000000012', 'Nutriție și Dietetică', 'bachelor'),
  ('10000000-0000-0000-0000-000000000012', 'Cercetare Biomedicală Translațională', 'master');

-- ============================================================
-- 013 - Facultatea de Psihologie și Științele Educației
-- ============================================================
INSERT INTO specializations (faculty_id, name, level) VALUES
  ('10000000-0000-0000-0000-000000000013', 'Psihologie', 'bachelor'),
  ('10000000-0000-0000-0000-000000000013', 'Pedagogie', 'bachelor'),
  ('10000000-0000-0000-0000-000000000013', 'Pedagogia Învățământului Primar și Preșcolar', 'bachelor'),
  ('10000000-0000-0000-0000-000000000013', 'Psihopedagogie Specială', 'bachelor'),
  ('10000000-0000-0000-0000-000000000013', 'Psihologie Clinică și Consiliere', 'master'),
  ('10000000-0000-0000-0000-000000000013', 'Psihologia Sănătății', 'master');

-- ============================================================
-- 014 - Facultatea de Sociologie și Comunicare
-- ============================================================
INSERT INTO specializations (faculty_id, name, level) VALUES
  ('10000000-0000-0000-0000-000000000014', 'Sociologie', 'bachelor'),
  ('10000000-0000-0000-0000-000000000014', 'Asistență Socială', 'bachelor'),
  ('10000000-0000-0000-0000-000000000014', 'Comunicare și Relații Publice', 'bachelor'),
  ('10000000-0000-0000-0000-000000000014', 'Jurnalism', 'bachelor'),
  ('10000000-0000-0000-0000-000000000014', 'Managementul Resurselor Umane', 'master'),
  ('10000000-0000-0000-0000-000000000014', 'Comunicare Organizațională și Relații Publice', 'master');

-- ============================================================
-- 015 - Facultatea de Litere
-- ============================================================
INSERT INTO specializations (faculty_id, name, level) VALUES
  ('10000000-0000-0000-0000-000000000015', 'Limba și Literatura Română - Engleză', 'bachelor'),
  ('10000000-0000-0000-0000-000000000015', 'Limba și Literatura Română - Franceză', 'bachelor'),
  ('10000000-0000-0000-0000-000000000015', 'Limba și Literatura Română - Germană', 'bachelor'),
  ('10000000-0000-0000-0000-000000000015', 'Traducere și Interpretare (Engleză-Franceză)', 'bachelor'),
  ('10000000-0000-0000-0000-000000000015', 'Studii Literare și Culturale', 'master');

-- ============================================================
-- 016 - Facultatea de Muzică
-- ============================================================
INSERT INTO specializations (faculty_id, name, level) VALUES
  ('10000000-0000-0000-0000-000000000016', 'Interpretare Muzicală — Instrumente', 'bachelor'),
  ('10000000-0000-0000-0000-000000000016', 'Interpretare Muzicală — Canto', 'bachelor'),
  ('10000000-0000-0000-0000-000000000016', 'Pedagogie Muzicală', 'bachelor'),
  ('10000000-0000-0000-0000-000000000016', 'Muzicologie', 'bachelor'),
  ('10000000-0000-0000-0000-000000000016', 'Compoziție', 'bachelor'),
  ('10000000-0000-0000-0000-000000000016', 'Artă Interpretativă Muzicală', 'master');

-- ============================================================
-- 017 - Facultatea de Educație Fizică și Sporturi Montane
-- ============================================================
INSERT INTO specializations (faculty_id, name, level) VALUES
  ('10000000-0000-0000-0000-000000000017', 'Educație Fizică și Sport', 'bachelor'),
  ('10000000-0000-0000-0000-000000000017', 'Kinetoterapie și Motricitate Specială', 'bachelor'),
  ('10000000-0000-0000-0000-000000000017', 'Sport și Performanță Motrică', 'bachelor'),
  ('10000000-0000-0000-0000-000000000017', 'Managementul și Administrarea Sportului', 'master');

-- ============================================================
-- 018 - Facultatea de Alimentație și Turism
-- ============================================================
INSERT INTO specializations (faculty_id, name, level) VALUES
  ('10000000-0000-0000-0000-000000000018', 'Tehnologia Produselor Alimentare', 'bachelor'),
  ('10000000-0000-0000-0000-000000000018', 'Ingineria Produselor Alimentare', 'bachelor'),
  ('10000000-0000-0000-0000-000000000018', 'Gastrotehnie (Tehnologia Restaurației)', 'bachelor'),
  ('10000000-0000-0000-0000-000000000018', 'Management în Turism', 'bachelor'),
  ('10000000-0000-0000-0000-000000000018', 'Managementul Calității în Industria Alimentară', 'master'),
  ('10000000-0000-0000-0000-000000000018', 'Afaceri în Turism și Alimentație', 'master');
