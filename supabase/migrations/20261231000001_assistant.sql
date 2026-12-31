-- Asisten AI tahap 1 (About #279, docs/blueprint/13-asisten.md): persetujuan, jatah per orang, dan
-- batas biaya bulanan. Yang disimpan hanya jumlah; isi pesan dan foto tidak pernah masuk database.

-- ---------- Persetujuan pengguna ----------
alter table public.user_settings
  add column assistant jsonb not null default '{}'::jsonb;

-- ---------- Batas yang diatur admin ----------
-- Satu baris untuk semua orang, jadi tanpa user_id. Tanpa policy: hanya lewat fungsi di bawah.
create table public.assistant_limits (
  id                     boolean primary key default true check (id),
  enabled                boolean not null default true,
  photos_per_day         integer not null default 5 check (photos_per_day between 0 and 50),
  messages_per_day       integer not null default 20 check (messages_per_day between 0 and 200),
  monthly_budget_micros  bigint not null default 5000000
                         check (monthly_budget_micros between 0 and 100000000),
  updated_by             uuid references auth.users(id) on delete set null,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
alter table public.assistant_limits enable row level security;
revoke all on public.assistant_limits from anon, authenticated;
create trigger assistant_limits_set_updated_at before insert or update on public.assistant_limits
  for each row execute function public.set_updated_at();
insert into public.assistant_limits default values;

-- ---------- Pemakaian per orang per hari ----------
-- Pengguna boleh melihat pemakaiannya sendiri, tetapi tidak mengubahnya: kalau bisa, jatahnya tidak
-- ada artinya. Karena itu hanya ada policy SELECT.
create table public.assistant_usage (
  user_id      uuid not null references auth.users(id) on delete cascade,
  usage_date   date not null,
  photos       integer not null default 0 check (photos >= 0),
  messages     integer not null default 0 check (messages >= 0),
  cost_micros  bigint not null default 0 check (cost_micros >= 0),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (user_id, usage_date)
);
alter table public.assistant_usage enable row level security;
revoke insert, update, delete, truncate on public.assistant_usage from anon, authenticated;
create policy assistant_usage_select_own on public.assistant_usage for select to authenticated
  using (user_id = (select auth.uid()));
create trigger assistant_usage_set_updated_at before insert or update on public.assistant_usage
  for each row execute function public.set_updated_at();
create index assistant_usage_user_updated_idx on public.assistant_usage (user_id, updated_at);
create index assistant_usage_date_idx on public.assistant_usage (usage_date);

-- Hari ini menurut zona waktu pengguna: jatahnya terisi lagi saat harinya berganti di sana.
create function public.assistant_today(p_user uuid)
returns date language sql stable security definer set search_path = '' as $$
  select (now() at time zone coalesce(
    (select p.timezone from public.profiles p
      where p.id = p_user and exists (select 1 from pg_catalog.pg_timezone_names z where z.name = p.timezone)),
    'Asia/Jakarta'))::date;
$$;
revoke all on function public.assistant_today(uuid) from public, anon, authenticated;

create function public.assistant_month_cost()
returns bigint language sql stable security definer set search_path = '' as $$
  select coalesce(sum(cost_micros), 0)::bigint from public.assistant_usage
  where usage_date >= date_trunc('month', now() at time zone 'Asia/Jakarta')::date;
$$;
revoke all on function public.assistant_month_cost() from public, anon, authenticated;

-- ---------- Dipakai Edge Function (service role) ----------
create function public.assistant_reserve(p_user uuid, p_photo boolean, p_reserved bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_limits public.assistant_limits;
  v_day date := public.assistant_today(p_user);
  v_usage public.assistant_usage;
begin
  -- Satu antrean untuk semua: tanpa ini permintaan yang bersamaan bisa melewati batas biaya.
  perform pg_advisory_xact_lock(hashtext('assistant_reserve'));
  select * into strict v_limits from public.assistant_limits;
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
  if p_photo and v_usage.photos >= v_limits.photos_per_day then
    return jsonb_build_object('ok', false, 'reason', 'photos');
  end if;
  if not p_photo and v_usage.messages >= v_limits.messages_per_day then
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

-- Ganti biaya yang dipesan dengan yang sebenarnya; jatah kembali bila AI tidak memberi jawaban.
create function public.assistant_settle(
  p_user uuid, p_day date, p_photo boolean, p_reserved bigint, p_cost bigint, p_refund boolean)
returns void language sql security definer set search_path = '' as $$
  update public.assistant_usage set
    cost_micros = greatest(0, cost_micros - p_reserved + p_cost),
    photos = greatest(0, photos - (p_refund and p_photo)::int),
    messages = greatest(0, messages - (p_refund and not p_photo)::int)
  where user_id = p_user and usage_date = p_day;
$$;
revoke all on function public.assistant_reserve(uuid, boolean, bigint) from public, anon, authenticated;
revoke all on function public.assistant_settle(uuid, date, boolean, bigint, bigint, boolean) from public, anon, authenticated;
grant execute on function public.assistant_reserve(uuid, boolean, bigint) to service_role;
grant execute on function public.assistant_settle(uuid, date, boolean, bigint, bigint, boolean) to service_role;

-- ---------- Dipakai aplikasi ----------
create function public.assistant_status()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'enabled', l.enabled,
    'budgetReached', public.assistant_month_cost() >= l.monthly_budget_micros,
    'photosPerDay', l.photos_per_day,
    'messagesPerDay', l.messages_per_day,
    'photosUsed', coalesce(u.photos, 0),
    'messagesUsed', coalesce(u.messages, 0))
  from public.assistant_limits l
  left join public.assistant_usage u
    on u.user_id = (select auth.uid())
    and u.usage_date = public.assistant_today((select auth.uid()));
$$;
revoke all on function public.assistant_status() from public, anon;
grant execute on function public.assistant_status() to authenticated;

-- Hanya jumlah gabungan: admin tidak bisa melihat siapa memakai berapa.
create function public.assistant_admin_summary()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_app_admin() then
    raise exception 'hanya admin' using errcode = '42501';
  end if;
  return (
    select jsonb_build_object(
      'limits', jsonb_build_object(
        'enabled', l.enabled,
        'photosPerDay', l.photos_per_day,
        'messagesPerDay', l.messages_per_day,
        'monthlyBudgetMicros', l.monthly_budget_micros),
      'month', (
        select jsonb_build_object(
          'costMicros', coalesce(sum(u.cost_micros), 0),
          'photos', coalesce(sum(u.photos), 0),
          'messages', coalesce(sum(u.messages), 0),
          'users', count(distinct u.user_id) filter (where u.photos + u.messages > 0))
        from public.assistant_usage u
        where u.usage_date >= date_trunc('month', now() at time zone 'Asia/Jakarta')::date))
    from public.assistant_limits l);
end;
$$;

create function public.assistant_set_limits(
  p_enabled boolean, p_photos integer, p_messages integer, p_budget_micros bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_app_admin() then
    raise exception 'hanya admin' using errcode = '42501';
  end if;
  update public.assistant_limits set
    enabled = p_enabled,
    photos_per_day = p_photos,
    messages_per_day = p_messages,
    monthly_budget_micros = p_budget_micros,
    updated_by = (select auth.uid())
  where id;
end;
$$;
revoke all on function public.assistant_admin_summary() from public, anon;
revoke all on function public.assistant_set_limits(boolean, integer, integer, bigint) from public, anon;
grant execute on function public.assistant_admin_summary() to authenticated;
grant execute on function public.assistant_set_limits(boolean, integer, integer, bigint) to authenticated;
