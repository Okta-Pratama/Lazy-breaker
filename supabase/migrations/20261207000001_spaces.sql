-- Lazy Breaker · Fondasi ruang (Fase 4, 11-fitur-tim §7, About #72)
--
-- Board, kolom, kartu, whiteboard, file whiteboard, dan sesi aktivitas kini berada di dalam
-- RUANG (`space_id`). Setiap akun punya satu Ruang Pribadi. Ruang tim (Fase 5B) memakai tabel
-- yang sama. Analogi Laravel: `space_id` seperti `team_id` di Jetstream, dan `is_space_member`
-- seperti Gate/Policy yang memeriksa keanggotaan tim.
--
-- Tabel-tabel ini SUDAH berisi data (Papan Utama tiap akun, sesi baca Buku), jadi migration ini
-- mengisi `space_id` baris lama ke Ruang Pribadi pemiliknya (backfill) sebelum kolomnya wajib.
-- UPDATE backfill memicu set_updated_at, sehingga perangkat menarik ulang baris itu sendiri.

-- ---------- 1. Tabel ruang ----------
create table public.spaces (
  id          uuid primary key default gen_random_uuid(),
  -- Pembuat ruang (= pemilik awal). Peran sebenarnya ada di space_members.
  user_id     uuid not null references auth.users(id) on delete cascade,
  kind        text not null check (kind in ('personal', 'team')),
  name        text not null check (char_length(name) between 1 and 60),
  color       text,
  settings    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);
-- Satu Ruang Pribadi per akun.
create unique index spaces_one_personal on public.spaces (user_id) where kind = 'personal';

create table public.space_members (
  -- `id` sendiri (bukan PK komposit) karena sync engine memakai satu kolom kunci; pasangan
  -- (space_id, user_id) tetap unik dan menjadi kunci alami (About #72).
  id            uuid primary key default gen_random_uuid(),
  space_id      uuid not null references public.spaces(id) on delete cascade,
  user_id       uuid not null references auth.users(id) on delete cascade,
  role          text not null check (role in ('owner', 'admin', 'editor', 'viewer')),
  consented_at  timestamptz,
  joined_at     timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz,
  unique (space_id, user_id)
);

-- ---------- 2. Fungsi pembantu peran ----------
create or replace function public.space_role_rank(p_role text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_role when 'owner' then 4 when 'admin' then 3 when 'editor' then 2
                     when 'viewer' then 1 else 0 end;
$$;

-- Peran pengguna yang sedang masuk di sebuah ruang (null = bukan anggota).
create or replace function public.space_role(p_space uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select m.role
  from public.space_members m
  join public.spaces s on s.id = m.space_id
  where m.space_id = p_space
    and m.user_id = (select auth.uid())
    and m.deleted_at is null
    and s.deleted_at is null;
$$;

-- security definer: membaca space_members tanpa RLS supaya policy tidak saling memanggil.
create or replace function public.is_space_member(p_space uuid, p_min_role text default 'viewer')
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    public.space_role_rank(public.space_role(p_space)) >= public.space_role_rank(p_min_role),
    false);
$$;

-- Ruang Pribadi seorang pengguna. Hanya mengembalikan milik pemanggil sendiri (atau siapa pun
-- bila dipanggil tanpa JWT, yaitu trigger pendaftaran/migration), jadi tidak membocorkan id.
create or replace function public.personal_space_id(p_user uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select s.id from public.spaces s
  where s.user_id = p_user
    and s.kind = 'personal'
    and (auth.uid() is null or auth.uid() = p_user);
$$;

-- ---------- 3. Penjaga ruang & anggota ----------
create or replace function public.guard_space_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.kind <> old.kind then
    raise exception 'SPACE_KIND_IMMUTABLE' using errcode = '42501';
  end if;
  if new.user_id <> old.user_id then
    raise exception 'SPACE_CREATOR_IMMUTABLE' using errcode = '42501';
  end if;
  if old.kind = 'personal' and new.deleted_at is not null then
    raise exception 'PERSONAL_SPACE_UNDELETABLE' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger spaces_guard_update before update on public.spaces
  for each row execute function public.guard_space_update();

-- Ruang tim baru: pembuatnya otomatis menjadi owner.
create or replace function public.add_space_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.kind = 'team' then
    insert into public.space_members (space_id, user_id, role, consented_at)
    values (new.id, new.user_id, 'owner', now());
  end if;
  return new;
end;
$$;
create trigger spaces_add_owner after insert on public.spaces
  for each row execute function public.add_space_owner();

create or replace function public.guard_space_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kind text;
  v_my_role text;
begin
  select kind into v_kind from public.spaces where id = new.space_id;
  if tg_op = 'UPDATE' and (new.space_id <> old.space_id or new.user_id <> old.user_id) then
    raise exception 'SPACE_MEMBER_IMMUTABLE' using errcode = '42501';
  end if;
  -- Ruang Pribadi hanya untuk pemiliknya.
  if v_kind = 'personal' and exists (
    select 1 from public.space_members m
    where m.space_id = new.space_id and m.user_id <> new.user_id
  ) then
    raise exception 'PERSONAL_SPACE_SINGLE_MEMBER' using errcode = '42501';
  end if;
  -- Lewat API: tidak boleh memberi peran lebih tinggi dari peran sendiri. Pengecualian: anggota
  -- pertama ruang tim baru (pembuatnya sebagai owner, ditambahkan trigger add_space_owner).
  if auth.uid() is not null and not (
    tg_op = 'INSERT'
    and new.role = 'owner'
    and new.user_id = (select s.user_id from public.spaces s where s.id = new.space_id)
    and not exists (select 1 from public.space_members m where m.space_id = new.space_id)
  ) then
    v_my_role := public.space_role(new.space_id);
    if public.space_role_rank(new.role) > public.space_role_rank(v_my_role) then
      raise exception 'SPACE_ROLE_TOO_HIGH' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
create trigger space_members_guard before insert or update on public.space_members
  for each row execute function public.guard_space_member();

-- ---------- 4. Kolom baru di tabel isi ruang (nullable dulu untuk backfill) ----------
alter table public.boards           add column space_id uuid references public.spaces(id) on delete cascade;
alter table public.board_columns    add column space_id uuid;
alter table public.cards            add column space_id uuid,
                                    add column assignee_id uuid;
alter table public.whiteboards      add column space_id uuid references public.spaces(id) on delete cascade,
                                    add column lock_user_id uuid references auth.users(id) on delete set null,
                                    add column lock_expires_at timestamptz;
alter table public.whiteboard_files add column space_id uuid;
alter table public.activity_sessions
  add column space_id uuid references public.spaces(id) on delete cascade,
  -- Idle dideteksi (web, Windows, layar mati Android) dan bagian yang tetap dihitung (11 §5.3).
  add column idle_seconds integer not null default 0 check (idle_seconds >= 0),
  add column idle_kept_seconds integer not null default 0 check (idle_kept_seconds >= 0);

-- ---------- 5. Backfill: Ruang Pribadi untuk akun lama + space_id baris lama ----------
insert into public.spaces (user_id, kind, name)
select u.id, 'personal', 'Ruang Pribadi'
from auth.users u
where not exists (select 1 from public.spaces s where s.user_id = u.id and s.kind = 'personal');

insert into public.space_members (space_id, user_id, role, consented_at)
select s.id, s.user_id, 'owner', now()
from public.spaces s
where s.kind = 'personal'
  and not exists (select 1 from public.space_members m where m.space_id = s.id);

update public.boards t set space_id = s.id
  from public.spaces s where s.user_id = t.user_id and s.kind = 'personal' and t.space_id is null;
update public.board_columns t set space_id = b.space_id
  from public.boards b where b.id = t.board_id and t.space_id is null;
update public.cards t set space_id = b.space_id
  from public.boards b where b.id = t.board_id and t.space_id is null;
update public.whiteboards t set space_id = s.id
  from public.spaces s where s.user_id = t.user_id and s.kind = 'personal' and t.space_id is null;
update public.whiteboard_files t set space_id = w.space_id
  from public.whiteboards w where w.id = t.whiteboard_id and t.space_id is null;
update public.activity_sessions t set space_id = s.id
  from public.spaces s where s.user_id = t.user_id and s.kind = 'personal' and t.space_id is null;

alter table public.boards            alter column space_id set not null;
alter table public.board_columns     alter column space_id set not null;
alter table public.cards             alter column space_id set not null;
alter table public.whiteboards       alter column space_id set not null;
alter table public.whiteboard_files  alter column space_id set not null;
alter table public.activity_sessions alter column space_id set not null;

-- ---------- 6. FK komposit: anak harus berada di ruang yang sama dengan induknya ----------
alter table public.boards        add constraint boards_id_space_key        unique (id, space_id);
alter table public.board_columns add constraint board_columns_id_space_key unique (id, space_id);
alter table public.cards         add constraint cards_id_space_key         unique (id, space_id);
alter table public.whiteboards   add constraint whiteboards_id_space_key   unique (id, space_id);

alter table public.board_columns
  drop constraint board_columns_board_id_user_id_fkey,
  add constraint board_columns_board_space_fkey
    foreign key (board_id, space_id) references public.boards(id, space_id) on delete cascade;

alter table public.cards
  drop constraint cards_board_id_user_id_fkey,
  drop constraint cards_column_id_user_id_fkey,
  drop constraint cards_linked_whiteboard_id_user_id_fkey,
  add constraint cards_board_space_fkey
    foreign key (board_id, space_id) references public.boards(id, space_id) on delete cascade,
  add constraint cards_column_space_fkey
    foreign key (column_id, space_id) references public.board_columns(id, space_id) on delete cascade,
  add constraint cards_linked_whiteboard_space_fkey
    foreign key (linked_whiteboard_id, space_id) references public.whiteboards(id, space_id)
    on delete set null (linked_whiteboard_id),
  add constraint cards_assignee_member_fkey
    foreign key (space_id, assignee_id) references public.space_members(space_id, user_id)
    on delete set null (assignee_id);

alter table public.whiteboard_files
  drop constraint whiteboard_files_whiteboard_id_user_id_fkey,
  add constraint whiteboard_files_whiteboard_space_fkey
    foreign key (whiteboard_id, space_id) references public.whiteboards(id, space_id) on delete cascade;

alter table public.activity_sessions
  drop constraint activity_sessions_card_id_user_id_fkey,
  drop constraint activity_sessions_whiteboard_id_user_id_fkey,
  add constraint activity_sessions_card_space_fkey
    foreign key (card_id, space_id) references public.cards(id, space_id) on delete set null (card_id),
  add constraint activity_sessions_whiteboard_space_fkey
    foreign key (whiteboard_id, space_id) references public.whiteboards(id, space_id)
    on delete set null (whiteboard_id),
  add constraint sessions_idle_kept_le_idle check (idle_kept_seconds <= idle_seconds);

-- ---------- 7. space_id otomatis & kolom yang tidak boleh dipindah ----------
-- Klien versi lama (dan baris tanpa space_id) tetap bisa menyimpan: space_id diambil dari induk
-- yang TERLIHAT oleh pemanggil (security invoker), atau Ruang Pribadi pemanggil.
create or replace function public.fill_space_id()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.space_id is null then
    case tg_table_name
      when 'board_columns' then
        select b.space_id into new.space_id from public.boards b where b.id = new.board_id;
      when 'cards' then
        select b.space_id into new.space_id from public.boards b where b.id = new.board_id;
      when 'whiteboard_files' then
        select w.space_id into new.space_id from public.whiteboards w where w.id = new.whiteboard_id;
      when 'activity_sessions' then
        if new.card_id is not null then
          select c.space_id into new.space_id from public.cards c where c.id = new.card_id;
        else
          new.space_id := public.personal_space_id(coalesce(auth.uid(), new.user_id));
        end if;
      else
        new.space_id := public.personal_space_id(coalesce(auth.uid(), new.user_id));
    end case;
  end if;
  return new;
end;
$$;

-- user_id = pembuat baris; space_id = ruangnya. Keduanya tetap selama baris hidup.
create or replace function public.guard_space_row()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.user_id <> old.user_id then
    raise exception 'ROW_CREATOR_IMMUTABLE' using errcode = '42501';
  end if;
  if new.space_id <> old.space_id then
    raise exception 'ROW_SPACE_IMMUTABLE' using errcode = '42501';
  end if;
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'boards','board_columns','cards','whiteboards','whiteboard_files','activity_sessions'
  ]
  loop
    execute format(
      'create trigger %I before insert on public.%I for each row execute function public.fill_space_id()',
      t || '_fill_space', t);
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.guard_space_row()',
      t || '_guard_space', t);
    execute format('create index %I on public.%I (space_id, updated_at)', t || '_space_sync_idx', t);
  end loop;
end;
$$;

-- ---------- 8. RLS ----------
alter table public.spaces enable row level security;
create policy spaces_select_member on public.spaces for select to authenticated
  using (public.is_space_member(id));
-- Ruang Pribadi hanya dibuat trigger pendaftaran; lewat API hanya ruang tim milik sendiri.
create policy spaces_insert_team on public.spaces for insert to authenticated
  with check (user_id = (select auth.uid()) and kind = 'team');
create policy spaces_update_admin on public.spaces for update to authenticated
  using (public.is_space_member(id, 'admin')) with check (public.is_space_member(id, 'admin'));
create policy spaces_delete_owner on public.spaces for delete to authenticated
  using (kind = 'team' and public.is_space_member(id, 'owner'));

alter table public.space_members enable row level security;
create policy space_members_select_member on public.space_members for select to authenticated
  using (public.is_space_member(space_id));
create policy space_members_insert_admin on public.space_members for insert to authenticated
  with check (public.is_space_member(space_id, 'admin'));
create policy space_members_update_admin on public.space_members for update to authenticated
  using (public.is_space_member(space_id, 'admin'))
  with check (public.is_space_member(space_id, 'admin'));
create policy space_members_delete_admin on public.space_members for delete to authenticated
  using (public.is_space_member(space_id, 'admin'));

-- Isi ruang: anggota membaca; editor ke atas menulis. Pembuat baris tetap dirinya sendiri.
do $$
declare
  t text;
begin
  foreach t in array array['boards','board_columns','cards','whiteboards','whiteboard_files']
  loop
    execute format('drop policy %I on public.%I', t || '_select_own', t);
    execute format('drop policy %I on public.%I', t || '_insert_own', t);
    execute format('drop policy %I on public.%I', t || '_update_own', t);
    execute format('drop policy %I on public.%I', t || '_delete_own', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using (public.is_space_member(space_id))',
      t || '_select_member', t);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (user_id = (select auth.uid()) and public.is_space_member(space_id, %L))',
      t || '_insert_editor', t, 'editor');
    execute format(
      'create policy %I on public.%I for update to authenticated using (public.is_space_member(space_id, %L)) with check (public.is_space_member(space_id, %L))',
      t || '_update_editor', t, 'editor', 'editor');
    execute format(
      'create policy %I on public.%I for delete to authenticated using (public.is_space_member(space_id, %L))',
      t || '_delete_editor', t, 'editor');
  end loop;
end;
$$;

-- Sesi: milik sendiri; owner/admin ruang boleh MEMBACA sesi anggota (laporan tim 5C).
drop policy activity_sessions_select_own on public.activity_sessions;
drop policy activity_sessions_insert_own on public.activity_sessions;
drop policy activity_sessions_update_own on public.activity_sessions;
drop policy activity_sessions_delete_own on public.activity_sessions;
create policy activity_sessions_select_own_or_admin on public.activity_sessions for select to authenticated
  using (user_id = (select auth.uid()) or public.is_space_member(space_id, 'admin'));
create policy activity_sessions_insert_own on public.activity_sessions for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_space_member(space_id, 'editor'));
create policy activity_sessions_update_own on public.activity_sessions for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.is_space_member(space_id, 'editor'));
create policy activity_sessions_delete_own on public.activity_sessions for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------- 9. updated_at & index sync tabel baru ----------
do $$
declare
  t text;
begin
  foreach t in array array['spaces','space_members']
  loop
    execute format(
      'create trigger %I before insert or update on public.%I for each row execute function public.set_updated_at()',
      t || '_set_updated_at', t);
    execute format('create index %I on public.%I (user_id, updated_at)', t || '_sync_idx', t);
  end loop;
end;
$$;
create index space_members_space_sync_idx on public.space_members (space_id, updated_at);

-- ---------- 10. Pendaftaran: Ruang Pribadi dulu, lalu Papan Utama di dalamnya ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_space uuid := gen_random_uuid();
  v_board uuid := gen_random_uuid();
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)));

  insert into public.user_settings (user_id) values (new.id);

  insert into public.spaces (id, user_id, kind, name) values (v_space, new.id, 'personal', 'Ruang Pribadi');
  insert into public.space_members (space_id, user_id, role, consented_at)
    values (v_space, new.id, 'owner', now());

  insert into public.activity_types (user_id, slug, name, icon, color, weight, position) values
    (new.id, 'membaca',  'Membaca',  'book-open',  '#2563EB', 1.00, 1),
    (new.id, 'ngoding',  'Ngoding',  'code',       '#7C3AED', 1.00, 2),
    (new.id, 'belajar',  'Belajar',  'graduation-cap', '#0891B2', 1.00, 3),
    (new.id, 'bekerja',  'Bekerja',  'briefcase',  '#EA580C', 1.00, 4),
    (new.id, 'olahraga', 'Olahraga', 'dumbbell',   '#16A34A', 1.00, 5),
    (new.id, 'menulis',  'Menulis',  'pen-line',   '#DB2777', 1.00, 6),
    (new.id, 'lainnya',  'Lainnya',  'sparkles',   '#64748B', 0.80, 7);

  insert into public.boards (id, user_id, space_id, title) values (v_board, new.id, v_space, 'Papan Utama');
  insert into public.board_columns (user_id, space_id, board_id, title, position, is_done_column) values
    (new.id, v_space, v_board, 'Akan Dikerjakan',   1, false),
    (new.id, v_space, v_board, 'Sedang Dikerjakan', 2, false),
    (new.id, v_space, v_board, 'Selesai',           3, true);

  return new;
end;
$$;
