-- Kelola Pengguna (About #283): admin aplikasi melihat akun, mengatur jatah Asisten per orang,
-- menonaktifkan akun, dan mengatur admin lain. Isi milik pengguna (keuangan, jadwal, catatan, tugas,
-- pesan) sengaja tidak dibaca fungsi mana pun di sini.

-- ---------- Jatah khusus per orang ----------
-- Tanpa policy: hanya lewat fungsi di bawah. Tidak ada barisnya = ikut `assistant_limits`.
create table public.assistant_quotas (
  user_id           uuid primary key references auth.users(id) on delete cascade,
  photos_per_day    integer not null check (photos_per_day between 0 and 50),
  messages_per_day  integer not null check (messages_per_day between 0 and 200),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
alter table public.assistant_quotas enable row level security;
revoke all on public.assistant_quotas from anon, authenticated;
create trigger assistant_quotas_set_updated_at before insert or update on public.assistant_quotas
  for each row execute function public.set_updated_at();

-- ---------- Riwayat tindakan admin ----------
-- Hanya bertambah. Kalau akunnya dihapus, catatannya tetap ada tanpa menunjuk orangnya.
create table public.admin_actions (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid references auth.users(id) on delete set null,
  target_id   uuid references auth.users(id) on delete set null,
  action      text not null check (action in
                ('quota_set', 'quota_cleared', 'admin_granted', 'admin_revoked', 'disabled', 'enabled')),
  detail      jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
alter table public.admin_actions enable row level security;
revoke all on public.admin_actions from anon, authenticated;
create index admin_actions_target_idx on public.admin_actions (target_id, created_at desc);
create index admin_actions_actor_idx on public.admin_actions (actor_id);

-- ---------- Jatah yang berlaku untuk satu orang ----------
create or replace function public.assistant_reserve(p_user uuid, p_photo boolean, p_reserved bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_limits public.assistant_limits;
  v_quota public.assistant_quotas;
  v_day date := public.assistant_today(p_user);
  v_usage public.assistant_usage;
begin
  -- Satu antrean untuk semua: tanpa ini permintaan yang bersamaan bisa melewati batas biaya.
  perform pg_advisory_xact_lock(hashtext('assistant_reserve'));
  select * into strict v_limits from public.assistant_limits;
  select * into v_quota from public.assistant_quotas where user_id = p_user;
  if not v_limits.enabled then
    return jsonb_build_object('ok', false, 'reason', 'off');
  end if;
  if public.assistant_month_cost() + p_reserved > v_limits.monthly_budget_micros then
    return jsonb_build_object('ok', false, 'reason', 'budget');
  end if;
  insert into public.assistant_usage (user_id, usage_date) values (p_user, v_day)
    on conflict do nothing;
  select * into strict v_usage from public.assistant_usage
    where user_id = p_user and usage_date = v_day for update;
  if p_photo and v_usage.photos >= coalesce(v_quota.photos_per_day, v_limits.photos_per_day) then
    return jsonb_build_object('ok', false, 'reason', 'photos');
  end if;
  if not p_photo
    and v_usage.messages >= coalesce(v_quota.messages_per_day, v_limits.messages_per_day) then
    return jsonb_build_object('ok', false, 'reason', 'messages');
  end if;
  update public.assistant_usage set
    photos = photos + p_photo::int,
    messages = messages + (not p_photo)::int,
    cost_micros = cost_micros + p_reserved
  where user_id = p_user and usage_date = v_day;
  return jsonb_build_object('ok', true, 'day', v_day);
end;
$$;

create or replace function public.assistant_status()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'enabled', l.enabled,
    'budgetReached', public.assistant_month_cost() >= l.monthly_budget_micros,
    'photosPerDay', coalesce(q.photos_per_day, l.photos_per_day),
    'messagesPerDay', coalesce(q.messages_per_day, l.messages_per_day),
    'photosUsed', coalesce(u.photos, 0),
    'messagesUsed', coalesce(u.messages, 0))
  from public.assistant_limits l
  left join public.assistant_quotas q on q.user_id = (select auth.uid())
  left join public.assistant_usage u
    on u.user_id = (select auth.uid())
    and u.usage_date = public.assistant_today((select auth.uid()));
$$;

-- ---------- Penjaga ----------
-- P0001 dengan pesan berupa kode, supaya aplikasi bisa menjelaskan sebabnya.
create function public.assert_app_admin()
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_app_admin() then
    raise exception 'hanya admin' using errcode = '42501';
  end if;
end;
$$;

-- Menonaktifkan akun dan mengubah admin meminta kata sandi lagi, sama seperti katalog (About #64):
-- HP admin yang dipinjam orang lain tidak bisa dipakai mengambil alih.
create function public.assert_confirmed_admin()
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.assert_app_admin();
  if not public.is_confirmed_app_admin() then
    raise exception 'confirm_password';
  end if;
end;
$$;
revoke all on function public.assert_app_admin() from public, anon, authenticated;
revoke all on function public.assert_confirmed_admin() from public, anon, authenticated;

-- ---------- Membaca ----------
create function public.admin_users(p_search text, p_filter text, p_limit integer)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_search text := lower(btrim(coalesce(p_search, '')));
begin
  perform public.assert_app_admin();
  return (
    with people as (
      select u.id, coalesce(nullif(btrim(p.display_name), ''), u.email, '') as name,
        coalesce(u.email, '') as email, u.created_at, u.last_sign_in_at,
        coalesce(u.banned_until > now(), false) as disabled,
        exists (select 1 from public.app_admins a where a.user_id = u.id) as admin
      from auth.users u
      left join public.profiles p on p.id = u.id
      where u.deleted_at is null and not u.is_anonymous
    ), matching as (
      select * from people
      where (v_search = '' or position(v_search in lower(name)) > 0
          or position(v_search in lower(email)) > 0)
        and case p_filter when 'disabled' then disabled when 'admin' then admin else true end
    ), page as (
      select * from matching order by lower(name), id
      limit least(greatest(coalesce(p_limit, 50), 1), 500)
    )
    select jsonb_build_object(
      'total', (select count(*) from people),
      'recent', (select count(*) from people where created_at > now() - interval '7 days'),
      'matching', (select count(*) from matching),
      'users', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', g.id, 'name', g.name, 'email', g.email,
          'createdAt', g.created_at, 'lastSignInAt', g.last_sign_in_at,
          'disabled', g.disabled, 'admin', g.admin,
          'photosToday', coalesce(t.photos, 0), 'messagesToday', coalesce(t.messages, 0))
          order by lower(g.name), g.id)
        from page g
        left join public.assistant_usage t
          on t.user_id = g.id and t.usage_date = public.assistant_today(g.id)), '[]'::jsonb)));
end;
$$;

create function public.admin_user(p_user uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.assert_app_admin();
  return (
    select jsonb_build_object(
      'id', u.id,
      'name', coalesce(nullif(btrim(p.display_name), ''), u.email, ''),
      'email', coalesce(u.email, ''),
      'createdAt', u.created_at,
      'lastSignInAt', u.last_sign_in_at,
      'disabled', coalesce(u.banned_until > now(), false),
      'admin', exists (select 1 from public.app_admins a where a.user_id = u.id),
      'onlyAdmin', exists (select 1 from public.app_admins a where a.user_id = u.id)
        and (select count(*) from public.app_admins) = 1,
      'photosToday', coalesce(t.photos, 0),
      'messagesToday', coalesce(t.messages, 0),
      'photosMonth', m.photos,
      'messagesMonth', m.messages,
      'quota', (
        select jsonb_build_object('photosPerDay', q.photos_per_day, 'messagesPerDay', q.messages_per_day)
        from public.assistant_quotas q where q.user_id = u.id),
      'shared', (
        select jsonb_build_object('photosPerDay', l.photos_per_day, 'messagesPerDay', l.messages_per_day)
        from public.assistant_limits l),
      'history', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', h.id, 'action', h.action, 'detail', h.detail, 'at', h.created_at, 'by', h.by)
          order by h.created_at desc, h.id)
        from (
          select a.*, coalesce(nullif(btrim(ap.display_name), ''), au.email) as by
          from public.admin_actions a
          left join auth.users au on au.id = a.actor_id
          left join public.profiles ap on ap.id = a.actor_id
          where a.target_id = u.id
          order by a.created_at desc, a.id limit 20) h), '[]'::jsonb))
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join public.assistant_usage t
      on t.user_id = u.id and t.usage_date = public.assistant_today(u.id)
    cross join lateral (
      select coalesce(sum(s.photos), 0) as photos, coalesce(sum(s.messages), 0) as messages
      from public.assistant_usage s
      where s.user_id = u.id
        and s.usage_date >= date_trunc('month', public.assistant_today(u.id))::date) m
    where u.id = p_user and u.deleted_at is null);
end;
$$;

-- ---------- Mengubah ----------
-- Kedua angka kosong = kembali ikut jatah untuk semua orang.
create function public.admin_set_quota(p_user uuid, p_photos integer, p_messages integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_old public.assistant_quotas;
  v_shared public.assistant_limits;
begin
  perform public.assert_app_admin();
  select * into v_old from public.assistant_quotas where user_id = p_user for update;
  if p_photos is null and p_messages is null then
    if v_old.user_id is null then return; end if;
    delete from public.assistant_quotas where user_id = p_user;
    insert into public.admin_actions (actor_id, target_id, action)
      values ((select auth.uid()), p_user, 'quota_cleared');
    return;
  end if;
  if v_old.photos_per_day = p_photos and v_old.messages_per_day = p_messages then return; end if;
  select * into strict v_shared from public.assistant_limits;
  insert into public.assistant_quotas (user_id, photos_per_day, messages_per_day)
    values (p_user, p_photos, p_messages)
    on conflict (user_id) do update set
      photos_per_day = excluded.photos_per_day, messages_per_day = excluded.messages_per_day;
  insert into public.admin_actions (actor_id, target_id, action, detail)
    values ((select auth.uid()), p_user, 'quota_set', jsonb_build_object(
      'photosFrom', coalesce(v_old.photos_per_day, v_shared.photos_per_day), 'photosTo', p_photos,
      'messagesFrom', coalesce(v_old.messages_per_day, v_shared.messages_per_day), 'messagesTo', p_messages));
end;
$$;

create function public.admin_set_admin(p_user uuid, p_admin boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_changed integer;
begin
  -- Antrean sebelum memeriksa: dua admin yang saling mencabut bersamaan tidak boleh menyisakan nol,
  -- dan akun yang sedang dinonaktifkan tidak boleh sekaligus jadi admin.
  perform pg_advisory_xact_lock(hashtext('app_admins'));
  perform public.assert_confirmed_admin();
  if p_admin then
    if exists (select 1 from auth.users where id = p_user and banned_until > now()) then
      raise exception 'account_disabled';
    end if;
    insert into public.app_admins (user_id) values (p_user) on conflict do nothing;
  else
    if (select count(*) from public.app_admins where user_id <> p_user) = 0 then
      raise exception 'last_admin';
    end if;
    delete from public.app_admins where user_id = p_user;
  end if;
  get diagnostics v_changed = row_count;
  if v_changed > 0 then
    insert into public.admin_actions (actor_id, target_id, action)
      values ((select auth.uid()), p_user, case when p_admin then 'admin_granted' else 'admin_revoked' end);
  end if;
end;
$$;

-- `banned_until` diperiksa Supabase Auth saat masuk dan saat sesinya diperpanjang. Sesinya ikut
-- dihapus; token yang sedang dipakai habis sendiri paling lama satu jam.
create function public.admin_set_disabled(p_user uuid, p_disabled boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_changed integer;
begin
  perform pg_advisory_xact_lock(hashtext('app_admins'));
  perform public.assert_confirmed_admin();
  -- Admin (termasuk diri sendiri) dicabut dulu, jadi aplikasi tidak pernah kehilangan pengurusnya.
  if p_disabled and exists (select 1 from public.app_admins where user_id = p_user) then
    raise exception 'is_admin';
  end if;
  update auth.users set banned_until = case when p_disabled then now() + interval '100 years' end
    where id = p_user and coalesce(banned_until > now(), false) <> p_disabled;
  get diagnostics v_changed = row_count;
  if v_changed = 0 then return; end if;
  if p_disabled then
    delete from auth.sessions where user_id = p_user;
  end if;
  insert into public.admin_actions (actor_id, target_id, action)
    values ((select auth.uid()), p_user, case when p_disabled then 'disabled' else 'enabled' end);
end;
$$;

revoke all on function public.admin_users(text, text, integer) from public, anon;
revoke all on function public.admin_user(uuid) from public, anon;
revoke all on function public.admin_set_quota(uuid, integer, integer) from public, anon;
revoke all on function public.admin_set_admin(uuid, boolean) from public, anon;
revoke all on function public.admin_set_disabled(uuid, boolean) from public, anon;
grant execute on function public.admin_users(text, text, integer) to authenticated;
grant execute on function public.admin_user(uuid) to authenticated;
grant execute on function public.admin_set_quota(uuid, integer, integer) to authenticated;
grant execute on function public.admin_set_admin(uuid, boolean) to authenticated;
grant execute on function public.admin_set_disabled(uuid, boolean) to authenticated;
