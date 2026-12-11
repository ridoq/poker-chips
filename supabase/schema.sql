-- ============================================================================
-- PokerChips Companion — Supabase Schema (Jalankan di SQL Editor Supabase)
-- ============================================================================
-- Catatan Auth:
-- 1. Agar login Username + Password langsung masuk tanpa konfirmasi email,
--    matikan "Confirm email" di Supabase Dashboard -> Authentication -> Providers -> Email.
-- 2. Untuk menjadikan akun kamu sebagai Admin, jalankan di SQL Editor:
--    update public.profiles set is_admin = true where username = 'username_kamu';

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  chips integer not null default 20000 check (chips >= 0),
  last_daily_claim date default current_date,
  is_admin boolean not null default false,
  total_champion integer not null default 0 check (total_champion >= 0),
  total_podium integer not null default 0 check (total_podium >= 0),
  total_games integer not null default 0 check (total_games >= 0),
  winrate numeric(5, 2) not null default 0.00 check (winrate >= 0 and winrate <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Pastikan kolom baru ada jika tabel sebelumnya sudah dibuat
alter table public.profiles add column if not exists chips integer not null default 20000;
alter table public.profiles add column if not exists last_daily_claim date default current_date;
alter table public.profiles add column if not exists is_admin boolean not null default false;
alter table public.profiles add column if not exists achievements jsonb not null default '[]'::jsonb;

-- Username unik (case-insensitive)
create unique index if not exists profiles_username_lower_idx
  on public.profiles (lower(username));

-- RPC aman untuk membuka Trophy / Achievement baru
create or replace function public.unlock_poker_achievements(p_ids text[])
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_merged jsonb;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if not found then
    raise exception 'Profile not found';
  end if;

  select coalesce(jsonb_agg(distinct val), '[]'::jsonb)
  into v_merged
  from (
    select jsonb_array_elements_text(coalesce(v_profile.achievements, '[]'::jsonb)) as val
    union
    select unnest(coalesce(p_ids, array[]::text[])) as val
  ) t
  where val is not null and val <> '';

  update public.profiles
  set achievements = v_merged,
      updated_at = now()
  where id = v_uid
  returning * into v_profile;

  return v_profile;
end;
$$;

-- Tabel Friendships (Add Friend & Friendlist)
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);

create unique index if not exists friendships_pair_idx
  on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));

alter table public.friendships enable row level security;

drop policy if exists "User melihat relasi temannya" on public.friendships;
create policy "User melihat relasi temannya"
  on public.friendships
  for select
  to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

drop policy if exists "User mengirim permintaan teman" on public.friendships;
create policy "User mengirim permintaan teman"
  on public.friendships
  for insert
  to authenticated
  with check (auth.uid() = requester_id and requester_id <> addressee_id);

drop policy if exists "Penerima menerima permintaan teman" on public.friendships;
create policy "Penerima menerima permintaan teman"
  on public.friendships
  for update
  to authenticated
  using (auth.uid() = addressee_id)
  with check (auth.uid() = addressee_id);

drop policy if exists "User menghapus relasi temannya" on public.friendships;
create policy "User menghapus relasi temannya"
  on public.friendships
  for delete
  to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

-- Tabel Room Invitations (Invite Teman ke Meja)
create table if not exists public.room_invitations (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  room_code text not null,
  room_mode text not null default 'online',
  starting_chips integer not null default 5000,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now()
);

alter table public.room_invitations enable row level security;
grant select, insert, update, delete on public.room_invitations to authenticated;

drop policy if exists "User melihat undangan miliknya" on public.room_invitations;
create policy "User melihat undangan miliknya"
  on public.room_invitations
  for select
  to authenticated
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

drop policy if exists "User mengirim undangan room" on public.room_invitations;
create policy "User mengirim undangan room"
  on public.room_invitations
  for insert
  to authenticated
  with check (auth.uid() = sender_id and sender_id <> receiver_id);

drop policy if exists "Penerima merespons undangan room" on public.room_invitations;
create policy "Penerima merespons undangan room"
  on public.room_invitations
  for update
  to authenticated
  using (auth.uid() = receiver_id)
  with check (auth.uid() = receiver_id);

alter table public.profiles enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.friendships to authenticated;

drop policy if exists "Profiles bisa dibaca semua user terautentikasi" on public.profiles;
create policy "Profiles bisa dibaca semua user terautentikasi"
  on public.profiles
  for select
  to anon, authenticated
  using (true);

drop policy if exists "User hanya bisa insert profil miliknya sendiri" on public.profiles;
create policy "User hanya bisa insert profil miliknya sendiri"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "User hanya bisa update profil miliknya sendiri" on public.profiles;
create policy "User hanya bisa update profil miliknya sendiri"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Trigger otomatis membuat baris profil (20.000 chips awal) saat user baru mendaftar
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text;
begin
  v_username := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    split_part(new.email, '@', 1)
  );

  insert into public.profiles (id, username, chips, last_daily_claim)
  values (new.id, v_username, 20000, current_date)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RPC aman: Klaim bonus login harian (+2.000 chips, maksimal 1x per hari)
create or replace function public.claim_daily_login_chips()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_claimed boolean := false;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_profile from public.profiles where id = v_uid for update;
  if not found then
    raise exception 'Profile not found';
  end if;

  if v_profile.last_daily_claim is null or v_profile.last_daily_claim < current_date then
    update public.profiles
    set
      chips = chips + 2000,
      last_daily_claim = current_date,
      updated_at = now()
    where id = v_uid
    returning * into v_profile;
    v_claimed := true;
  end if;

  return jsonb_build_object(
    'claimed', v_claimed,
    'bonus', case when v_claimed then 2000 else 0 end,
    'profile', to_jsonb(v_profile)
  );
end;
$$;

-- RPC aman untuk mencatat hasil pertandingan ke statistik pemain
create or replace function public.record_poker_match_result(
  p_is_champion boolean default false,
  p_is_podium boolean default false
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  update public.profiles
  set
    total_games = total_games + 1,
    total_champion = total_champion + case when p_is_champion then 1 else 0 end,
    total_podium = total_podium + case when p_is_podium then 1 else 0 end,
    winrate = round(
      ((total_podium + case when p_is_podium then 1 else 0 end)::numeric
      / (total_games + 1)::numeric) * 100,
      2
    ),
    updated_at = now()
  where id = v_uid
  returning * into v_profile;

  return v_profile;
end;
$$;

-- RPC Admin: Daftar semua user & update jumlah chips user
create or replace function public.admin_list_profiles()
returns setof public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_is_admin boolean := false;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select is_admin into v_is_admin from public.profiles where id = v_uid;
  if coalesce(v_is_admin, false) = false then
    raise exception 'Akses ditolak: hanya Admin.';
  end if;

  return query
    select * from public.profiles order by created_at asc;
end;
$$;

create or replace function public.admin_update_user_chips(
  p_target_user_id uuid,
  p_new_chips integer
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_is_admin boolean := false;
  v_updated public.profiles;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select is_admin into v_is_admin from public.profiles where id = v_uid;
  if coalesce(v_is_admin, false) = false then
    raise exception 'Akses ditolak: hanya Admin.';
  end if;

  if p_new_chips is null or p_new_chips < 0 then
    raise exception 'Jumlah chips harus >= 0.';
  end if;

  update public.profiles
  set
    chips = p_new_chips,
    updated_at = now()
  where id = p_target_user_id
  returning * into v_updated;

  if not found then
    raise exception 'User target tidak ditemukan.';
  end if;

  return v_updated;
end;
$$;

-- RPC aman: Potong buy-in atau kembalikan sisa chips saat main Mode Online
create or replace function public.adjust_user_chips(
  p_delta integer
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_updated public.profiles;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  update public.profiles
  set
    chips = chips + p_delta,
    updated_at = now()
  where id = v_uid
    and (chips + p_delta) >= 0
  returning * into v_updated;

  if not found then
    raise exception 'Saldo chips tidak mencukupi.';
  end if;

  return v_updated;
end;
$$;
