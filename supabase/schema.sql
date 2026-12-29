create table if not exists public.saves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Untitled world',
  type text not null default 'manual' check (type in ('manual','auto','crash','exit')),
  world jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists saves_user_updated_idx on public.saves(user_id, updated_at desc);

alter table public.saves enable row level security;

drop policy if exists "Users can read their own saves" on public.saves;
create policy "Users can read their own saves" on public.saves
for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users can create their own saves" on public.saves;
create policy "Users can create their own saves" on public.saves
for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users can update their own saves" on public.saves;
create policy "Users can update their own saves" on public.saves
for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own saves" on public.saves;
create policy "Users can delete their own saves" on public.saves
for delete to authenticated using (auth.uid() = user_id);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists profiles_username_ci_idx on public.profiles(lower(username));
alter table public.profiles enable row level security;

drop policy if exists "Authenticated users can view profiles" on public.profiles;
create policy "Authenticated users can view profiles" on public.profiles
for select to authenticated using (true);

create or replace function public.sync_profile_username()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, coalesce(nullif(new.raw_user_meta_data ->> 'username', ''), split_part(new.email, '@', 1)))
  on conflict (id) do update set username = excluded.username;
  return new;
end;
$$;

drop trigger if exists sync_profile_username on auth.users;
create trigger sync_profile_username
after insert or update of raw_user_meta_data on auth.users
for each row execute function public.sync_profile_username();

insert into public.profiles (id, username)
select id, coalesce(nullif(raw_user_meta_data ->> 'username', ''), split_part(email, '@', 1))
from auth.users
on conflict (id) do update set username = excluded.username;

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  constraint friendships_not_self check (requester_id <> addressee_id),
  constraint friendships_unique_pair unique (requester_id, addressee_id)
);

create index if not exists friendships_addressee_status_idx on public.friendships(addressee_id, status);
delete from public.friendships duplicate
using (
  select id, row_number() over (
    partition by least(requester_id, addressee_id), greatest(requester_id, addressee_id)
    order by (status = 'accepted') desc, created_at asc, id
  ) as duplicate_rank
  from public.friendships
) ranked
where duplicate.id = ranked.id and ranked.duplicate_rank > 1;
create unique index if not exists friendships_unique_unordered_pair_idx
  on public.friendships(least(requester_id, addressee_id), greatest(requester_id, addressee_id));
alter table public.friendships enable row level security;
grant select, insert, delete on public.friendships to authenticated;
revoke update on public.friendships from authenticated;
grant update (status) on public.friendships to authenticated;
grant select on public.profiles to authenticated;

drop policy if exists "Users can view their friendships" on public.friendships;
create policy "Users can view their friendships" on public.friendships
for select to authenticated using (auth.uid() = requester_id or auth.uid() = addressee_id);

drop policy if exists "Users can send friend requests" on public.friendships;
create policy "Users can send friend requests" on public.friendships
for insert to authenticated with check (auth.uid() = requester_id and status = 'pending');

drop policy if exists "Recipients can accept friend requests" on public.friendships;
create policy "Recipients can accept friend requests" on public.friendships
for update to authenticated using (auth.uid() = addressee_id and status = 'pending')
with check (auth.uid() = addressee_id and status = 'accepted');

drop policy if exists "Users can remove their friendships" on public.friendships;
create policy "Users can remove their friendships" on public.friendships
for delete to authenticated using (auth.uid() = requester_id or auth.uid() = addressee_id);

create table if not exists public.private_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint private_messages_not_self check (sender_id <> recipient_id)
);

create index if not exists private_messages_sender_created_idx on public.private_messages(sender_id, created_at desc);
create index if not exists private_messages_recipient_created_idx on public.private_messages(recipient_id, created_at desc);
alter table public.private_messages enable row level security;
grant select, insert on public.private_messages to authenticated;
revoke update on public.private_messages from authenticated;
grant update (read_at) on public.private_messages to authenticated;

drop policy if exists "Friends can read private messages" on public.private_messages;
create policy "Friends can read private messages" on public.private_messages
for select to authenticated using (
  (auth.uid() = sender_id or auth.uid() = recipient_id)
  and exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester_id = sender_id and f.addressee_id = recipient_id)
        or (f.requester_id = recipient_id and f.addressee_id = sender_id))
  )
);

drop policy if exists "Friends can send private messages" on public.private_messages;
create policy "Friends can send private messages" on public.private_messages
for insert to authenticated with check (
  auth.uid() = sender_id
  and exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester_id = sender_id and f.addressee_id = recipient_id)
        or (f.requester_id = recipient_id and f.addressee_id = sender_id))
  )
);

drop policy if exists "Recipients can mark messages read" on public.private_messages;
create policy "Recipients can mark messages read" on public.private_messages
for update to authenticated using (auth.uid() = recipient_id)
with check (auth.uid() = recipient_id);

notify pgrst, 'reload schema';
