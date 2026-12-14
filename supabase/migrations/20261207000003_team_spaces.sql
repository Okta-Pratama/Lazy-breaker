-- Lazy Breaker · Ruang Tim (Fase 5B, 11-fitur-tim §3–§4, §6–§7, About #94)
--
-- Fondasi ruang (spaces, space_members, space_id) sudah ada sejak Fase 4. Migration ini menambah:
--   1. Penjaga peran yang lebih ketat: tepat satu owner, admin tidak bisa menyentuh owner,
--      anggota baru HANYA lewat undangan (persetujuan, UU PDP), kepemilikan pindah lewat RPC.
--   2. Undangan (`space_invites`): token acak, yang disimpan hanya hash SHA-256-nya.
--   3. Komentar kartu (`card_comments`) dengan sebutan anggota.
--   4. Riwayat aktivitas (`space_activity`): hanya ditambah, ditulis trigger (tidak bisa dipalsukan).
--   5. Assignee kartu wajib anggota aktif.
-- Analogi Laravel: RPC security definer di sini mirip action/controller yang memeriksa Policy
-- sendiri lalu menulis tanpa batasan mass-assignment.

-- Fungsi internal yang menerima baris tabel ditaruh di skema `private`: skema ini tidak diekspos
-- PostgREST, jadi fungsi itu tidak muncul sebagai kolom hitung atau RPC di API.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------- 1. Penjaga anggota & ruang ----------
-- Penanda transaksi: perubahan anggota dari RPC di file ini (terima undangan, keluar, pindah
-- kepemilikan) sudah memeriksa izinnya sendiri, jadi aturan peran untuk API dilewati.
create or replace function public.space_rpc_active()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(current_setting('lb.space_rpc', true), '') = 'on';
$$;

create unique index space_members_one_owner on public.space_members (space_id)
  where role = 'owner' and deleted_at is null;

create or replace function public.guard_space_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kind text;
  v_my_rank integer;
  v_space_deleted boolean;
begin
  select kind, deleted_at is not null into v_kind, v_space_deleted
  from public.spaces where id = new.space_id;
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
  if auth.uid() is null or public.space_rpc_active() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- Satu-satunya insert lewat API: pembuat ruang tim baru sebagai owner (trigger add_space_owner).
    if new.role = 'owner'
       and new.user_id = (select s.user_id from public.spaces s where s.id = new.space_id)
       and not exists (select 1 from public.space_members m where m.space_id = new.space_id) then
      return new;
    end if;
    raise exception 'SPACE_JOIN_VIA_INVITE' using errcode = '42501';
  end if;

  -- UPDATE lewat API (RLS: hanya owner/admin).
  v_my_rank := public.space_role_rank(public.space_role(new.space_id));
  if old.role = 'owner' or new.role = 'owner' then
    -- Kecuali ruangnya sedang dihapus (baris owner ikut ditandai), owner hanya berubah lewat
    -- transfer_space_ownership supaya ruang tim selalu punya tepat satu owner.
    if not (v_space_deleted and new.role = old.role) then
      raise exception 'SPACE_OWNER_VIA_TRANSFER' using errcode = '42501';
    end if;
  end if;
  if public.space_role_rank(old.role) > v_my_rank then
    raise exception 'SPACE_MEMBER_PROTECTED' using errcode = '42501';
  end if;
  if public.space_role_rank(new.role) > v_my_rank then
    raise exception 'SPACE_ROLE_TOO_HIGH' using errcode = '42501';
  end if;
  if new.consented_at is distinct from old.consented_at then
    raise exception 'SPACE_CONSENT_BY_MEMBER' using errcode = '42501';
  end if;
  return new;
end;
$$;

-- Hapus permanen baris anggota: hanya bila ruangnya ikut dihapus (cascade), dan admin tidak
-- bisa menghapus anggota yang perannya lebih tinggi.
create or replace function public.guard_space_member_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or public.space_rpc_active()
     or not exists (select 1 from public.spaces s where s.id = old.space_id and s.deleted_at is null) then
    return old;
  end if;
  if old.role = 'owner' then
    raise exception 'SPACE_OWNER_VIA_TRANSFER' using errcode = '42501';
  end if;
  if public.space_role_rank(old.role) > public.space_role_rank(public.space_role(old.space_id)) then
    raise exception 'SPACE_MEMBER_PROTECTED' using errcode = '42501';
  end if;
  return old;
end;
$$;
create trigger space_members_guard_delete before delete on public.space_members
  for each row execute function public.guard_space_member_delete();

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
  -- Admin boleh mengubah nama/warna/pengaturan, tetapi menghapus ruang hanya owner.
  if new.deleted_at is distinct from old.deleted_at and auth.uid() is not null
     and not public.is_space_member(new.id, 'owner') then
    raise exception 'SPACE_DELETE_OWNER_ONLY' using errcode = '42501';
  end if;
  return new;
end;
$$;

-- Anggota masuk HANYA lewat undangan (persetujuan tercatat). Tidak ada insert langsung lewat API.
drop policy space_members_insert_admin on public.space_members;
create policy space_members_insert_none on public.space_members for insert to authenticated
  with check (false);

-- Baris keanggotaan sendiri tetap terlihat setelah keluar/dikeluarkan, supaya perangkat tahu dan
-- membersihkan data lokal ruang itu (11 §7.4). Ruang yang dihapus juga tetap terlihat oleh
-- mantan anggotanya untuk alasan yang sama (hanya nama/warna; isinya tidak).
drop policy space_members_select_member on public.space_members;
create policy space_members_select_member on public.space_members for select to authenticated
  using (user_id = (select auth.uid()) or public.is_space_member(space_id));

create or replace function public.was_space_member(p_space uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.space_members m
    where m.space_id = p_space and m.user_id = (select auth.uid()));
$$;
drop policy spaces_select_member on public.spaces;
create policy spaces_select_member on public.spaces for select to authenticated
  using (user_id = (select auth.uid()) or public.is_space_member(id) or public.was_space_member(id));

-- ---------- 2. Undangan ----------
create table public.space_invites (
  id          uuid primary key default gen_random_uuid(),
  space_id    uuid not null references public.spaces(id) on delete cascade,
  -- Pembuat undangan.
  user_id     uuid not null references auth.users(id) on delete cascade,
  -- Null = undangan tautan (siapa pun pemegang tautan). Terisi = hanya akun dengan email ini.
  email       text check (email is null or email ~ '^[^@\s]+@[^@\s]+$'),
  role        text not null check (role in ('admin', 'editor', 'viewer')),
  -- SHA-256 (hex) dari token. Token mentah hanya dikembalikan sekali saat dibuat.
  token_hash  text not null unique,
  expires_at  timestamptz not null,
  max_uses    integer check (max_uses is null or max_uses between 1 and 100),
  used_count  integer not null default 0 check (used_count >= 0),
  revoked_at  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);
create index space_invites_sync_idx on public.space_invites (user_id, updated_at);
create index space_invites_space_idx on public.space_invites (space_id, updated_at);
create index space_invites_email_idx on public.space_invites (lower(email)) where email is not null;
create trigger space_invites_set_updated_at before insert or update on public.space_invites
  for each row execute function public.set_updated_at();

alter table public.space_invites enable row level security;
-- Dibaca & dicabut owner/admin ruang. Dibuat hanya lewat create_space_invite (token di server).
create policy space_invites_select_admin on public.space_invites for select to authenticated
  using (public.is_space_member(space_id, 'admin'));
create policy space_invites_insert_none on public.space_invites for insert to authenticated
  with check (false);
create policy space_invites_update_admin on public.space_invites for update to authenticated
  using (public.is_space_member(space_id, 'admin'))
  with check (public.is_space_member(space_id, 'admin'));
create policy space_invites_delete_admin on public.space_invites for delete to authenticated
  using (public.is_space_member(space_id, 'admin'));

-- Pencabutan hanya boleh mengubah revoked_at/deleted_at; token, peran, dan kuota tetap.
create or replace function public.guard_space_invite()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.space_rpc_active() or auth.uid() is null then
    return new;
  end if;
  if new.space_id <> old.space_id or new.user_id <> old.user_id
     or new.email is distinct from old.email or new.role <> old.role
     or new.token_hash <> old.token_hash or new.expires_at <> old.expires_at
     or new.max_uses is distinct from old.max_uses or new.used_count <> old.used_count then
    raise exception 'SPACE_INVITE_IMMUTABLE' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger space_invites_guard before update on public.space_invites
  for each row execute function public.guard_space_invite();

create or replace function public.hash_invite_token(p_token text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(extensions.digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex');
$$;

create or replace function public.my_email()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select lower(u.email) from auth.users u where u.id = (select auth.uid());
$$;

-- Buat undangan. Mengembalikan token mentah SEKALI; aplikasi menyusun tautan /invite/{token}.
create or replace function public.create_space_invite(
  p_space uuid,
  p_role text,
  p_email text default null,
  p_max_uses integer default null,
  p_days integer default 7
)
returns table (id uuid, token text, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text := encode(extensions.gen_random_bytes(24), 'hex');
  v_id uuid;
  v_expires timestamptz := now() + make_interval(days => least(greatest(coalesce(p_days, 7), 1), 30));
begin
  if not exists (select 1 from public.spaces s
                 where s.id = p_space and s.kind = 'team' and s.deleted_at is null) then
    raise exception 'SPACE_NOT_TEAM' using errcode = '42501';
  end if;
  if not public.is_space_member(p_space, 'admin') then
    raise exception 'SPACE_ADMIN_ONLY' using errcode = '42501';
  end if;
  if p_role = 'owner' or public.space_role_rank(p_role) = 0 then
    raise exception 'SPACE_INVITE_ROLE_INVALID' using errcode = '22023';
  end if;
  if public.space_role_rank(p_role) > public.space_role_rank(public.space_role(p_space)) then
    raise exception 'SPACE_ROLE_TOO_HIGH' using errcode = '42501';
  end if;
  insert into public.space_invites (space_id, user_id, email, role, token_hash, expires_at, max_uses)
  values (p_space, (select auth.uid()), nullif(lower(trim(p_email)), ''), p_role,
          public.hash_invite_token(v_token), v_expires,
          case when p_email is not null and trim(p_email) <> '' then 1 else p_max_uses end)
  returning space_invites.id into v_id;
  return query select v_id, v_token, v_expires;
end;
$$;

-- Status undangan untuk pemanggil: valid | expired | revoked | used_up | wrong_email | member.
create or replace function private.invite_status(p_invite public.space_invites)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_invite.revoked_at is not null or p_invite.deleted_at is not null then return 'revoked'; end if;
  if exists (select 1 from public.spaces s where s.id = p_invite.space_id and s.deleted_at is not null) then
    return 'revoked';
  end if;
  if p_invite.expires_at <= now() then return 'expired'; end if;
  if p_invite.max_uses is not null and p_invite.used_count >= p_invite.max_uses then return 'used_up'; end if;
  if p_invite.email is not null and p_invite.email <> public.my_email() then return 'wrong_email'; end if;
  if public.is_space_member(p_invite.space_id) then return 'member'; end if;
  return 'valid';
end;
$$;

-- Ringkasan undangan sebelum layar persetujuan (penerima belum anggota, jadi belum bisa membaca
-- ruangnya lewat RLS).
create or replace function public.preview_space_invite(p_token text)
returns table (
  invite_id uuid, space_id uuid, space_name text, space_color text, role text,
  inviter_name text, status text, expires_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, i.space_id, s.name, s.color, i.role,
         coalesce(p.display_name, ''), private.invite_status(i), i.expires_at
  from public.space_invites i
  join public.spaces s on s.id = i.space_id
  left join public.profiles p on p.id = i.user_id
  where i.token_hash = public.hash_invite_token(p_token);
$$;

-- Undangan email yang ditujukan ke akun ini dan masih berlaku ("Undangan untukmu").
create or replace function public.my_space_invites()
returns table (
  invite_id uuid, space_id uuid, space_name text, space_color text, role text,
  inviter_name text, expires_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, i.space_id, s.name, s.color, i.role, coalesce(p.display_name, ''), i.expires_at
  from public.space_invites i
  join public.spaces s on s.id = i.space_id
  left join public.profiles p on p.id = i.user_id
  where i.email = public.my_email()
    and private.invite_status(i) = 'valid'
  order by i.created_at desc;
$$;

-- Inti terima undangan: memeriksa status, lalu menambah/menghidupkan lagi keanggotaan dengan
-- persetujuan tercatat. Masuk lagi setelah keluar memakai baris lama (unik per ruang+pengguna).
create or replace function private.join_space_from_invite(p_invite public.space_invites)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text := private.invite_status(p_invite);
  v_user uuid := (select auth.uid());
begin
  if v_user is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  if v_status = 'member' then
    return p_invite.space_id;
  end if;
  if v_status <> 'valid' then
    raise exception 'SPACE_INVITE_%', upper(v_status) using errcode = '42501';
  end if;

  perform set_config('lb.space_rpc', 'on', true);
  insert into public.space_members (space_id, user_id, role, consented_at, joined_at)
  values (p_invite.space_id, v_user, p_invite.role, now(), now())
  on conflict (space_id, user_id) do update
    set role = excluded.role, consented_at = excluded.consented_at,
        joined_at = excluded.joined_at, deleted_at = null;
  update public.space_invites set used_count = used_count + 1 where id = p_invite.id;
  perform set_config('lb.space_rpc', 'off', true);
  return p_invite.space_id;
end;
$$;

create or replace function public.accept_space_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invite public.space_invites;
begin
  select * into v_invite from public.space_invites
  where token_hash = public.hash_invite_token(p_token)
  for update;
  if not found then
    raise exception 'SPACE_INVITE_NOT_FOUND' using errcode = '42501';
  end if;
  return private.join_space_from_invite(v_invite);
end;
$$;

-- Terima undangan email dari daftar "Undangan untukmu" (penerima tidak memegang token).
create or replace function public.accept_space_invite_by_id(p_invite uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invite public.space_invites;
begin
  select * into v_invite from public.space_invites where id = p_invite for update;
  if not found or v_invite.email is null then
    raise exception 'SPACE_INVITE_NOT_FOUND' using errcode = '42501';
  end if;
  return private.join_space_from_invite(v_invite);
end;
$$;

-- Tolak undangan email yang ditujukan ke saya.
create or replace function public.decline_space_invite(p_invite uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform set_config('lb.space_rpc', 'on', true);
  update public.space_invites set revoked_at = now()
  where id = p_invite and email = public.my_email() and revoked_at is null;
  perform set_config('lb.space_rpc', 'off', true);
end;
$$;

-- Keluar dari ruang tim. Owner harus memindahkan kepemilikan dulu.
create or replace function public.leave_space(p_space uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text := public.space_role(p_space);
begin
  if v_role is null then
    raise exception 'SPACE_NOT_MEMBER' using errcode = '42501';
  end if;
  if exists (select 1 from public.spaces s where s.id = p_space and s.kind = 'personal') then
    raise exception 'PERSONAL_SPACE_UNDELETABLE' using errcode = '42501';
  end if;
  if v_role = 'owner' then
    raise exception 'OWNER_MUST_TRANSFER' using errcode = '42501';
  end if;
  perform set_config('lb.space_rpc', 'on', true);
  update public.space_members set deleted_at = now()
  where space_id = p_space and user_id = (select auth.uid());
  perform set_config('lb.space_rpc', 'off', true);
end;
$$;

-- Pindahkan kepemilikan ke anggota aktif lain. Owner lama menjadi admin.
create or replace function public.transfer_space_ownership(p_space uuid, p_new_owner uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_space_member(p_space, 'owner') then
    raise exception 'SPACE_OWNER_ONLY' using errcode = '42501';
  end if;
  if p_new_owner = (select auth.uid()) or not exists (
    select 1 from public.space_members m
    where m.space_id = p_space and m.user_id = p_new_owner and m.deleted_at is null
  ) then
    raise exception 'SPACE_NEW_OWNER_INVALID' using errcode = '22023';
  end if;
  perform set_config('lb.space_rpc', 'on', true);
  update public.space_members set role = 'admin'
  where space_id = p_space and user_id = (select auth.uid());
  update public.space_members set role = 'owner'
  where space_id = p_space and user_id = p_new_owner;
  perform set_config('lb.space_rpc', 'off', true);
end;
$$;

-- Nama anggota (termasuk mantan anggota, agar riwayat tetap bernama). `profiles` hanya bisa
-- dibaca pemiliknya, jadi sesama anggota membaca nama lewat fungsi ini. Email tidak dibuka.
create or replace function public.space_member_profiles(p_space uuid)
returns table (user_id uuid, display_name text, avatar_path text)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, coalesce(p.display_name, ''), p.avatar_path
  from public.space_members m
  left join public.profiles p on p.id = m.user_id
  where m.space_id = p_space
    and public.is_space_member(p_space);
$$;

-- ---------- 3. Komentar kartu ----------
create table public.card_comments (
  id          uuid primary key default gen_random_uuid(),
  -- Penulis komentar.
  user_id     uuid not null references auth.users(id) on delete cascade,
  space_id    uuid not null references public.spaces(id) on delete cascade,
  card_id     uuid not null,
  body        text not null check (char_length(body) between 1 and 4000),
  -- Anggota yang disebut (@nama); dipakai untuk notifikasi.
  mentions    uuid[] not null default '{}',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  foreign key (card_id, space_id) references public.cards(id, space_id) on delete cascade
);
create index card_comments_sync_idx on public.card_comments (user_id, updated_at);
create index card_comments_space_sync_idx on public.card_comments (space_id, updated_at);
create index card_comments_card_idx on public.card_comments (card_id, created_at);
create trigger card_comments_set_updated_at before insert or update on public.card_comments
  for each row execute function public.set_updated_at();
create trigger card_comments_guard_space before update on public.card_comments
  for each row execute function public.guard_space_row();

alter table public.card_comments enable row level security;
-- Semua anggota (termasuk viewer) boleh membaca & berkomentar; ubah/hapus hanya penulisnya.
create policy card_comments_select_member on public.card_comments for select to authenticated
  using (public.is_space_member(space_id));
create policy card_comments_insert_member on public.card_comments for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_space_member(space_id));
create policy card_comments_update_author on public.card_comments for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.is_space_member(space_id));
create policy card_comments_delete_author on public.card_comments for delete to authenticated
  using (user_id = (select auth.uid()));

-- space_id komentar mengikuti kartunya (sama seperti tabel isi ruang lain).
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
      when 'card_comments' then
        select c.space_id into new.space_id from public.cards c where c.id = new.card_id;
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
create trigger card_comments_fill_space before insert on public.card_comments
  for each row execute function public.fill_space_id();

-- ---------- 4. Assignee wajib anggota aktif ----------
create or replace function public.guard_card_assignee()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.assignee_id is not null
     and (tg_op = 'INSERT' or new.assignee_id is distinct from old.assignee_id)
     and not exists (
       select 1 from public.space_members m
       where m.space_id = new.space_id and m.user_id = new.assignee_id and m.deleted_at is null
     ) then
    raise exception 'CARD_ASSIGNEE_NOT_MEMBER' using errcode = '23503';
  end if;
  return new;
end;
$$;
-- Nama berawalan "cards_z" agar berjalan SETELAH cards_fill_space (trigger berurutan abjad).
create trigger cards_z_guard_assignee before insert or update on public.cards
  for each row execute function public.guard_card_assignee();

-- ---------- 5. Riwayat aktivitas ----------
create table public.space_activity (
  id          uuid primary key default gen_random_uuid(),
  space_id    uuid not null references public.spaces(id) on delete cascade,
  -- Pelaku (user_id mengikuti konvensi sync; boleh null untuk perubahan sistem).
  user_id     uuid references auth.users(id) on delete set null,
  kind        text not null check (kind in (
                'card_created', 'card_moved', 'card_completed', 'card_assigned',
                'comment_added', 'member_joined', 'member_left', 'member_removed',
                'member_role_changed')),
  ref_table   text not null,
  ref_id      uuid,
  payload     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  -- Sama dengan created_at (baris tidak pernah diubah); ada karena sync menarik per updated_at.
  updated_at  timestamptz not null default now()
);
create index space_activity_sync_idx on public.space_activity (user_id, updated_at);
create index space_activity_space_sync_idx on public.space_activity (space_id, updated_at);
create trigger space_activity_set_updated_at before insert on public.space_activity
  for each row execute function public.set_updated_at();

alter table public.space_activity enable row level security;
-- Hanya dibaca anggota. Tidak ada policy tulis: baris dibuat trigger security definer di bawah.
create policy space_activity_select_member on public.space_activity for select to authenticated
  using (public.is_space_member(space_id));

create or replace function public.is_team_space(p_space uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.spaces s where s.id = p_space and s.kind = 'team');
$$;

create or replace function public.log_card_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := coalesce((select auth.uid()), new.user_id);
  v_done boolean;
begin
  if not public.is_team_space(new.space_id) then
    return new;
  end if;
  if tg_op = 'INSERT' then
    insert into public.space_activity (space_id, user_id, kind, ref_table, ref_id, payload)
    values (new.space_id, v_actor, 'card_created', 'cards', new.id,
            jsonb_build_object('title', new.title, 'board_id', new.board_id));
    if new.assignee_id is not null then
      insert into public.space_activity (space_id, user_id, kind, ref_table, ref_id, payload)
      values (new.space_id, v_actor, 'card_assigned', 'cards', new.id,
              jsonb_build_object('title', new.title, 'board_id', new.board_id,
                                 'assignee_id', new.assignee_id));
    end if;
    return new;
  end if;

  if new.deleted_at is not null then
    return new;
  end if;
  if new.column_id is distinct from old.column_id then
    select c.is_done_column into v_done from public.board_columns c where c.id = new.column_id;
    insert into public.space_activity (space_id, user_id, kind, ref_table, ref_id, payload)
    values (new.space_id, v_actor,
            case when coalesce(v_done, false) then 'card_completed' else 'card_moved' end,
            'cards', new.id,
            jsonb_build_object(
              'title', new.title, 'board_id', new.board_id, 'assignee_id', new.assignee_id,
              'from', (select c.title from public.board_columns c where c.id = old.column_id),
              'to', (select c.title from public.board_columns c where c.id = new.column_id)));
  end if;
  if new.assignee_id is not null and new.assignee_id is distinct from old.assignee_id then
    insert into public.space_activity (space_id, user_id, kind, ref_table, ref_id, payload)
    values (new.space_id, v_actor, 'card_assigned', 'cards', new.id,
            jsonb_build_object('title', new.title, 'board_id', new.board_id,
                               'assignee_id', new.assignee_id));
  end if;
  return new;
end;
$$;
create trigger cards_log_activity after insert or update on public.cards
  for each row execute function public.log_card_activity();

create or replace function public.log_comment_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_team_space(new.space_id) then
    insert into public.space_activity (space_id, user_id, kind, ref_table, ref_id, payload)
    select new.space_id, new.user_id, 'comment_added', 'cards', new.card_id,
           jsonb_build_object('title', c.title, 'board_id', c.board_id, 'comment_id', new.id,
                              'mentions', to_jsonb(new.mentions),
                              'excerpt', left(new.body, 120))
    from public.cards c where c.id = new.card_id;
  end if;
  return new;
end;
$$;
create trigger card_comments_log_activity after insert on public.card_comments
  for each row execute function public.log_comment_activity();

create or replace function public.log_member_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := coalesce((select auth.uid()), new.user_id);
begin
  if not public.is_team_space(new.space_id) then
    return new;
  end if;
  if (tg_op = 'INSERT' and new.deleted_at is null)
     or (tg_op = 'UPDATE' and old.deleted_at is not null and new.deleted_at is null) then
    -- Pembuat ruang (owner pertama) tidak dicatat sebagai "bergabung".
    if not (tg_op = 'INSERT' and new.role = 'owner') then
      insert into public.space_activity (space_id, user_id, kind, ref_table, ref_id, payload)
      values (new.space_id, new.user_id, 'member_joined', 'space_members', new.user_id,
              jsonb_build_object('role', new.role));
    end if;
  elsif tg_op = 'UPDATE' and old.deleted_at is null and new.deleted_at is not null then
    insert into public.space_activity (space_id, user_id, kind, ref_table, ref_id, payload)
    values (new.space_id, v_actor,
            case when v_actor = new.user_id then 'member_left' else 'member_removed' end,
            'space_members', new.user_id, jsonb_build_object('role', old.role));
  elsif tg_op = 'UPDATE' and new.role <> old.role and new.deleted_at is null then
    insert into public.space_activity (space_id, user_id, kind, ref_table, ref_id, payload)
    values (new.space_id, v_actor, 'member_role_changed', 'space_members', new.user_id,
            jsonb_build_object('from', old.role, 'to', new.role));
  end if;
  return new;
end;
$$;
create trigger space_members_log_activity after insert or update on public.space_members
  for each row execute function public.log_member_activity();

-- ---------- 6. Hak eksekusi RPC ----------
revoke execute on function public.create_space_invite(uuid, text, text, integer, integer) from public, anon;
revoke execute on function public.preview_space_invite(text) from public, anon;
revoke execute on function public.my_space_invites() from public, anon;
revoke execute on function public.accept_space_invite(text) from public, anon;
revoke execute on function public.accept_space_invite_by_id(uuid) from public, anon;
revoke execute on function public.decline_space_invite(uuid) from public, anon;
revoke execute on function public.leave_space(uuid) from public, anon;
revoke execute on function public.transfer_space_ownership(uuid, uuid) from public, anon;
revoke execute on function public.space_member_profiles(uuid) from public, anon;
grant execute on function public.create_space_invite(uuid, text, text, integer, integer) to authenticated;
grant execute on function public.preview_space_invite(text) to authenticated;
grant execute on function public.my_space_invites() to authenticated;
grant execute on function public.accept_space_invite(text) to authenticated;
grant execute on function public.accept_space_invite_by_id(uuid) to authenticated;
grant execute on function public.decline_space_invite(uuid) to authenticated;
grant execute on function public.leave_space(uuid) to authenticated;
grant execute on function public.transfer_space_ownership(uuid, uuid) to authenticated;
grant execute on function public.space_member_profiles(uuid) to authenticated;
