create table if not exists reviews (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid references sessions(id) on delete cascade not null,
  reviewer_id uuid references profiles(id) on delete cascade not null,
  reviewee_id uuid references profiles(id) on delete cascade not null,
  rating      smallint not null check (rating between 1 and 5),
  comment     text check (char_length(coalesce(comment, '')) <= 500),
  created_at  timestamptz default now(),
  unique (session_id, reviewer_id)
);

alter table reviews enable row level security;

-- Oricine poate citi review-urile (publice)
create policy "reviews: public read"
  on reviews for select using (true);

-- Poate adăuga review doar dacă:
--   - ești reviewer_id
--   - sesiunea te implică (student sau tutor)
--   - sesiunea e confirmed și în trecut
create policy "reviews: insert own"
  on reviews for insert
  with check (
    reviewer_id = auth.uid()
    and exists (
      select 1 from sessions s
      where s.id = session_id
        and (s.student_id = auth.uid() or s.tutor_id = auth.uid())
        and s.status = 'confirmed'
        and s.scheduled_at < now()
    )
  );
