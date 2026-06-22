-- Seed listings pentru StudentRO — UTB Brașov
-- Rulează în Supabase SQL Editor
-- author_id = primul utilizator din baza de date (înlocuiește dacă vrei alt user)

DO $$
DECLARE
  v_author     uuid;
  v_utb        uuid;
  v_fac_inginerie    uuid;
  v_fac_stiinte      uuid;
  v_fac_economie     uuid;
  v_fac_drept        uuid;
  v_fac_medicina     uuid;
  v_fac_litere       uuid;
  v_fac_muzica       uuid;
  v_fac_constructii  uuid;
BEGIN

  -- Author: primul user disponibil
  SELECT id INTO v_author FROM auth.users ORDER BY created_at LIMIT 1;

  -- Instituție UTB
  SELECT id INTO v_utb FROM institutions WHERE name ILIKE '%Transilvania%' LIMIT 1;

  -- Facultăți
  SELECT id INTO v_fac_inginerie   FROM faculties WHERE name ILIKE '%Inginerie Electric%' LIMIT 1;
  SELECT id INTO v_fac_stiinte     FROM faculties WHERE name ILIKE '%Matematică%' LIMIT 1;
  SELECT id INTO v_fac_economie    FROM faculties WHERE name ILIKE '%Economic%' LIMIT 1;
  SELECT id INTO v_fac_drept       FROM faculties WHERE name ILIKE '%Drept%' LIMIT 1;
  SELECT id INTO v_fac_medicina    FROM faculties WHERE name ILIKE '%Medicin%' LIMIT 1;
  SELECT id INTO v_fac_litere      FROM faculties WHERE name ILIKE '%Litere%' LIMIT 1;
  SELECT id INTO v_fac_muzica      FROM faculties WHERE name ILIKE '%Muzic%' LIMIT 1;
  SELECT id INTO v_fac_constructii FROM faculties WHERE name ILIKE '%Construcții%' OR name ILIKE '%Civil%' LIMIT 1;

  -- ============================================================
  -- MATERIALE
  -- ============================================================

  INSERT INTO listings (title, description, type, price, author_id, institution_id, faculty_id, is_active, created_at)
  VALUES (
    'Curs complet Analiză Matematică 1 + exerciții rezolvate',
    'Notițe complete de la curs + seminar pentru Analiză Matematică 1, acoperind limite, derivate, integrale. Include 200+ exerciții rezolvate pas cu pas, organizate pe teme. Format PDF, 180 pagini. Utile pentru examenul de sesiune.',
    'material', 20, v_author, v_utb, v_fac_stiinte,
    true, NOW() - INTERVAL '12 days'
  );

  INSERT INTO listings (title, description, type, price, author_id, institution_id, faculty_id, is_active, created_at)
  VALUES (
    'Rezumat Algebră Liniară — toate teoremele și demonstrațiile',
    'Rezumat condensat de 40 pagini cu toate teoremele importante din Algebră Liniară: spații vectoriale, transformări liniare, valori proprii, forme pătratice. Perfecte pentru recapitulare rapidă înaintea examenului.',
    'material', 15, v_author, v_utb, v_fac_stiinte,
    true, NOW() - INTERVAL '8 days'
  );

  INSERT INTO listings (title, description, type, price, author_id, institution_id, faculty_id, is_active, created_at)
  VALUES (
    'Culegere probleme Circuite Electrice 1 — rezolvate complet',
    'Colecție de 120 probleme din Circuite Electrice 1 rezolvate complet, organizate pe capitole: legi Kirchhoff, analiza nodală, teorema Thevenin/Norton, regim tranzitoriu. Am luat 9 la examen cu aceste materiale.',
    'material', 25, v_author, v_utb, v_fac_inginerie,
    true, NOW() - INTERVAL '5 days'
  );

  INSERT INTO listings (title, description, type, price, author_id, institution_id, faculty_id, is_active, created_at)
  VALUES (
    'Notițe Drept Civil — Teoria generală a obligațiilor',
    'Notițe complete de la cursul de Drept Civil, partea a II-a — Obligații. Structurate clar pe instituții juridice: izvoarele obligațiilor, executarea, stingerea, răspunderea contractuală și delictuală. Verificate cu manualul prof. Stoica.',
    'material', 18, v_author, v_utb, v_fac_drept,
    true, NOW() - INTERVAL '3 days'
  );

  INSERT INTO listings (title, description, type, price, author_id, institution_id, faculty_id, is_active, created_at)
  VALUES (
    'Fișe anatomie — sistemul cardiovascular și respirator (GRATUIT)',
    'Fișe color cu scheme și diagrame pentru sistemul cardiovascular și respirator. Includ denumirile în română și latină. Le-am folosit pentru colocviu și le ofer gratuit comunității.',
    'material', 0, v_author, v_utb, v_fac_medicina,
    true, NOW() - INTERVAL '15 days'
  );

  INSERT INTO listings (title, description, type, price, author_id, institution_id, faculty_id, is_active, created_at)
  VALUES (
    'Suport curs Microeconomie + întrebări grilă examen',
    'Suport de curs complet Microeconomie + 150 întrebări tip grilă cu răspunsuri, modelate după examenele din ultimii 3 ani. Acoperă elasticitatea, teoria firmei, structuri de piață, echilibrul general.',
    'material', 22, v_author, v_utb, v_fac_economie,
    true, NOW() - INTERVAL '7 days'
  );

  INSERT INTO listings (title, description, type, price, author_id, institution_id, faculty_id, is_active, created_at)
  VALUES (
    'Proiecte C++ rezolvate — Programare Orientată Obiect',
    'Colecție de 8 proiecte C++ complete cu cod sursă și documentație: implementări STL, design patterns (Singleton, Observer, Factory), moștenire multiplă, templates. Fiecare proiect are README și comentarii explicative.',
    'material', 30, v_author, v_utb, v_fac_inginerie,
    true, NOW() - INTERVAL '2 days'
  );

  -- ============================================================
  -- MEDITAȚII
  -- ============================================================

  INSERT INTO listings (title, description, type, price, author_id, institution_id, faculty_id, is_active, created_at)
  VALUES (
    'Meditații Matematică — Analiză și Algebră, online sau față în față',
    'Ofer meditații la Analiză Matematică 1 și 2, Algebră Liniară și Ecuații Diferențiale. Sunt în anul 3 la Matematică-Informatică, am medii 9+ la toate aceste materii. Sesiunile durează 90 min, cu exerciții practice. Disponibil weekenduri și seara în săptămână.',
    'tutoring', 60, v_author, v_utb, v_fac_stiinte,
    true, NOW() - INTERVAL '10 days'
  );

  INSERT INTO listings (title, description, type, price, author_id, institution_id, faculty_id, is_active, created_at)
  VALUES (
    'Meditații Circuite Electrice & Electrotehnică — ing. electrică',
    'Ajut studenții de la Inginerie Electrică cu Circuite Electrice 1 și 2, Electrotehnică și Teoria Câmpului Electromagnetic. Am absolvit cu 9.5 media și știu exact ce se cere la examenele din facultate. Sesiune de 1h = 70 RON, pachet 5 sesiuni = 300 RON.',
    'tutoring', 70, v_author, v_utb, v_fac_inginerie,
    true, NOW() - INTERVAL '6 days'
  );

  INSERT INTO listings (title, description, type, price, author_id, institution_id, faculty_id, is_active, created_at)
  VALUES (
    'Pregătire examen licență Drept — toate materiile',
    'Absolvent Drept UTB, ofer pregătire pentru examenul de licență. Structurăm împreună un plan de studiu, facem recapitulări pe instituții juridice și simulăm examenul oral. Am trecut licența cu 9.8. 80 RON/sesiune de 90 min.',
    'tutoring', 80, v_author, v_utb, v_fac_drept,
    true, NOW() - INTERVAL '4 days'
  );

  INSERT INTO listings (title, description, type, price, author_id, institution_id, faculty_id, is_active, created_at)
  VALUES (
    'Meditații Contabilitate și Fiscalitate — ASE transfer UTB',
    'Ofer meditații la Contabilitate Financiară, Fiscalitate și Contabilitate de Gestiune. Am lucrat 2 ani ca asistent contabil și știu diferența dintre teorie și practică. Potrivit și pentru studenții care vor să înțeleagă, nu doar să memoreze. 55 RON/oră.',
    'tutoring', 55, v_author, v_utb, v_fac_economie,
    true, NOW() - INTERVAL '9 days'
  );

  -- ============================================================
  -- GRUPURI DE STUDIU
  -- ============================================================

  INSERT INTO listings (title, description, type, price, author_id, institution_id, faculty_id, is_active, created_at)
  VALUES (
    'Grup studiu sesiune — Analiză Matematică 2 (săptămâna viitoare)',
    'Organizez un grup de studiu pentru Analiză Matematică 2 înaintea sesiunii. Ne întâlnim zilnic 2h în biblioteca UTB sau online pe Discord. Fiecare zi are o temă fixă: integrale duble/triple, serii, ecuații diferențiale. Maxim 6 persoane pentru eficiență. Gratuit, contribuie fiecare cu ce știe.',
    'study_group', 0, v_author, v_utb, v_fac_stiinte,
    true, NOW() - INTERVAL '1 day'
  );

  INSERT INTO listings (title, description, type, price, author_id, institution_id, faculty_id, is_active, created_at)
  VALUES (
    'Cerc de studiu Drept Comercial — întâlniri săptămânale',
    'Grup săptămânal de discuții și studiu pentru Drept Comercial. Analizăm spețe din jurisprudența română, comentăm articole din Codul Civil și Legea societăților. Ideal pentru cei care vor să aprofundeze dincolo de curs. Ne întâlnim joi 18:00, Biblioteca Județeană Brașov.',
    'study_group', 0, v_author, v_utb, v_fac_drept,
    true, NOW() - INTERVAL '20 days'
  );

  INSERT INTO listings (title, description, type, price, author_id, institution_id, faculty_id, is_active, created_at)
  VALUES (
    'Study group programare — rezolvăm leetcode în grup, limba română',
    'Grup de studenți care se pregătesc pentru interviuri tehnice și concursuri de algoritmică. Rezolvăm probleme LeetCode și Codeforces împreună, explicăm soluțiile în română. Nivel: începător-intermediar. Ne întâlnim marți și joi 19:00 pe Discord.',
    'study_group', 0, v_author, v_utb, v_fac_inginerie,
    true, NOW() - INTERVAL '14 days'
  );

  -- ============================================================
  -- PROIECTE
  -- ============================================================

  INSERT INTO listings (title, description, type, price, author_id, institution_id, faculty_id, is_active, created_at)
  VALUES (
    'Caut colegi pentru proiect aplicație mobilă — React Native',
    'Vreau să construiesc o aplicație mobilă pentru studenții UTB care să afișeze orarul în timp real și să trimită notificări înaintea cursurilor. Caut 1-2 colegi cu cunoștințe de React Native sau dorință de a învăța. Proiectul va fi open-source. Experiență: am finalizat 3 proiecte web.',
    'project', null, v_author, v_utb, v_fac_inginerie,
    true, NOW() - INTERVAL '11 days'
  );

  INSERT INTO listings (title, description, type, price, author_id, institution_id, faculty_id, is_active, created_at)
  VALUES (
    'Proiect startup EdTech — caut co-founder tehnic',
    'Am o idee validată de platformă de quiz-uri interactive pentru studenți (similar Kahoot dar focusat pe examene universitare românești). Caut un co-founder care să se ocupe de backend (Node.js sau Python). Eu mă ocup de produs, design și biz-dev. Avem deja 3 profesori interesați să testeze.',
    'project', null, v_author, v_utb, null,
    true, NOW() - INTERVAL '16 days'
  );

  INSERT INTO listings (title, description, type, price, author_id, institution_id, faculty_id, is_active, created_at)
  VALUES (
    'Colaborare lucrare de licență — cercetare în machine learning aplicat',
    'Lucrez la o lucrare de licență despre detecția emoțiilor din text în limba română folosind modele transformer (BERT-RO). Caut un coleg cu cunoștințe de Python/PyTorch pentru a colabora la experimentele empirice. Ne-ar putea ajuta și pe amândoi să publicăm un articol la conferință studențească.',
    'project', null, v_author, v_utb, v_fac_inginerie,
    true, NOW() - INTERVAL '3 days'
  );

  RAISE NOTICE 'Seed listings finalizat cu succes. Author: %', v_author;

END $$;
