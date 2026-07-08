-- Chat: conversations, participants, messages

create table if not exists conversations (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid references listings(id) on delete set null,
  created_at  timestamptz default now()
);

create table if not exists conversation_participants (
  conversation_id uuid references conversations(id) on delete cascade,
  user_id         uuid references profiles(id)      on delete cascade,
  last_read_at    timestamptz default now(),
  primary key (conversation_id, user_id)
);

create table if not exists messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid references conversations(id) on delete cascade not null,
  sender_id       uuid references profiles(id)      on delete cascade not null,
  content         text not null
    check (char_length(trim(content)) > 0 and char_length(content) <= 2000),
  created_at      timestamptz default now()
);

create index if not exists messages_conversation_created
  on messages (conversation_id, created_at);

-- RLS
alter table conversations            enable row level security;
alter table conversation_participants enable row level security;
alter table messages                 enable row level security;

-- Conversations: visible to participants
create policy "conversations: select for participants"
  on conversations for select
  using (
    exists (
      select 1 from conversation_participants cp
      where cp.conversation_id = conversations.id
        and cp.user_id = auth.uid()
    )
  );

-- Participants: select own rows
create policy "participants: select own"
  on conversation_participants for select
  using (user_id = auth.uid());

-- Participants: update own last_read_at
create policy "participants: update own"
  on conversation_participants for update
  using (user_id = auth.uid());

-- Messages: select if participant
create policy "messages: select for participants"
  on messages for select
  using (
    exists (
      select 1 from conversation_participants cp
      where cp.conversation_id = messages.conversation_id
        and cp.user_id = auth.uid()
    )
  );

-- Messages: insert only as sender + must be participant
create policy "messages: insert as participant"
  on messages for insert
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from conversation_participants cp
      where cp.conversation_id = messages.conversation_id
        and cp.user_id = auth.uid()
    )
  );

-- Enable Realtime for messages
alter publication supabase_realtime add table messages;

-- ----------------------------------------------------------------
-- RPC: find_or_create_conversation
-- Returns conversation UUID between auth.uid() and p_other_user_id
-- ----------------------------------------------------------------
create or replace function find_or_create_conversation(
  p_other_user_id uuid,
  p_listing_id    uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_conv_id uuid;
begin
  -- Find existing 1-on-1 conversation
  select cp1.conversation_id into v_conv_id
  from conversation_participants cp1
  join conversation_participants cp2
    on cp1.conversation_id = cp2.conversation_id
   and cp2.user_id = p_other_user_id
  where cp1.user_id = auth.uid()
  limit 1;

  if v_conv_id is not null then
    return v_conv_id;
  end if;

  -- Create new conversation
  insert into conversations (listing_id)
  values (p_listing_id)
  returning id into v_conv_id;

  insert into conversation_participants (conversation_id, user_id)
  values (v_conv_id, auth.uid()), (v_conv_id, p_other_user_id);

  return v_conv_id;
end;
$$;

-- ----------------------------------------------------------------
-- RPC: get_inbox — inbox list for current user
-- ----------------------------------------------------------------
create or replace function get_inbox()
returns table (
  conversation_id      uuid,
  other_user_id        uuid,
  other_user_name      text,
  other_user_avatar    text,
  listing_id           uuid,
  listing_title        text,
  last_message_content text,
  last_message_at      timestamptz,
  last_message_is_mine boolean,
  unread_count         bigint
)
language sql
security definer
set search_path = public
as $$
  select
    c.id                              as conversation_id,
    p.id                              as other_user_id,
    p.full_name                       as other_user_name,
    p.avatar_url                      as other_user_avatar,
    c.listing_id,
    l.title                           as listing_title,
    lm.content                        as last_message_content,
    lm.created_at                     as last_message_at,
    (lm.sender_id = auth.uid())       as last_message_is_mine,
    coalesce(
      count(um.id) filter (
        where um.created_at > cp_me.last_read_at
          and um.sender_id != auth.uid()
      ), 0
    )                                 as unread_count
  from conversations c
  join conversation_participants cp_me
    on cp_me.conversation_id = c.id and cp_me.user_id = auth.uid()
  join conversation_participants cp_other
    on cp_other.conversation_id = c.id and cp_other.user_id != auth.uid()
  join profiles p on p.id = cp_other.user_id
  left join listings l on l.id = c.listing_id
  left join lateral (
    select id, content, created_at, sender_id
    from messages
    where conversation_id = c.id
    order by created_at desc
    limit 1
  ) lm on true
  left join messages um on um.conversation_id = c.id
  group by
    c.id, p.id, p.full_name, p.avatar_url,
    c.listing_id, l.title,
    lm.content, lm.created_at, lm.sender_id,
    cp_me.last_read_at
  order by lm.created_at desc nulls last
$$;

-- ----------------------------------------------------------------
-- RPC: get_unread_messages_count — for navbar badge
-- ----------------------------------------------------------------
create or replace function get_unread_messages_count()
returns bigint
language sql
security definer
set search_path = public
as $$
  select coalesce(count(m.id), 0)
  from messages m
  join conversation_participants cp
    on cp.conversation_id = m.conversation_id
   and cp.user_id = auth.uid()
  where m.sender_id != auth.uid()
    and m.created_at > cp.last_read_at
$$;
