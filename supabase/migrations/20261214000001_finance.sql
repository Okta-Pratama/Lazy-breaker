-- Lazy Breaker · Fase 5D Keuangan pribadi (docs/blueprint/12-fitur-keuangan.md §8).
-- Uang = rupiah bulat (bigint), persen = basis poin 0–10000. Keuangan tidak pernah terlihat oleh
-- ruang tim: semua tabel memakai RLS `user_id = auth.uid()` (pola lama, 4 policy).
-- Jangan diedit setelah dijalankan di project remote; buat migration baru (CLAUDE.md §8).

alter table public.user_settings add column finance jsonb not null default '{}'::jsonb;

-- ---------- Target tabungan ----------
create table public.finance_goals (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  name           text not null check (char_length(name) between 1 and 60),
  target_amount  bigint not null check (target_amount > 0),
  due_date       date,
  is_done        boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  deleted_at     timestamptz,
  unique (id, user_id)
);

-- ---------- Pos (amplop) ----------
create table public.finance_pockets (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  parent_id         uuid,
  name              text not null check (char_length(name) between 1 and 40),
  color             text,
  rule              text not null check (rule in ('fixed','percent','remainder')),
  -- fixed: rupiah · percent: basis poin (5000 = 50%) · remainder: 0
  rule_value        bigint not null default 0 check (rule_value >= 0),
  priority          integer not null default 0,
  is_daily          boolean not null default false,
  -- Tagihan berulang: tanggal jatuh tempo (About #112). Bulan pendek = hari terakhir.
  due_day           smallint check (due_day between 1 and 31),
  rollover          text not null default 'carry' check (rollover in ('carry','to_goal','reset')),
  -- to_goal tanpa target (target dihapus) diperlakukan seperti carry di klien.
  rollover_goal_id  uuid,
  is_archived       boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  deleted_at        timestamptz,
  unique (id, user_id),
  check (rule <> 'percent' or rule_value <= 10000),
  check (rule <> 'remainder' or rule_value = 0),
  check (parent_id is null or parent_id <> id),
  foreign key (parent_id, user_id) references public.finance_pockets(id, user_id) on delete cascade,
  foreign key (rollover_goal_id, user_id) references public.finance_goals(id, user_id)
    on delete set null (rollover_goal_id)
);

-- Sub-pos hanya satu level: induk tidak boleh punya induk, dan pos yang punya anak tidak boleh
-- menjadi anak.
create or replace function public.finance_pockets_one_level()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.parent_id is not null and (
    exists (select 1 from public.finance_pockets p where p.id = new.parent_id and p.parent_id is not null)
    or exists (select 1 from public.finance_pockets c where c.parent_id = new.id)
  ) then
    raise exception 'FINANCE_POCKET_ONE_LEVEL' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger finance_pockets_one_level before insert or update of parent_id on public.finance_pockets
  for each row execute function public.finance_pockets_one_level();

-- ---------- Pemasukan ----------
create table public.finance_incomes (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  amount        bigint not null check (amount > 0),
  received_on   date not null,
  -- Awal periode gajian tempat pemasukan ini dihitung (disimpan agar mengubah tanggal gajian
  -- tidak memindahkan sejarah).
  period_start  date not null,
  kind          text not null check (kind in ('salary','other')),
  note          text check (char_length(note) <= 200),
  -- Hasil pembagian saat dicatat: { "<pocket_id>": rupiah }. Mengubah aturan tidak mengubah sejarah.
  allocation    jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz
);
-- Satu gaji per periode (selain UUID v5 deterministik di klien).
create unique index finance_incomes_one_salary_per_period
  on public.finance_incomes (user_id, period_start)
  where kind = 'salary' and deleted_at is null;
create index finance_incomes_by_period on public.finance_incomes (user_id, period_start);

-- ---------- Pengeluaran ----------
create table public.finance_expenses (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  pocket_id   uuid not null,
  amount      bigint not null check (amount > 0),
  spent_at    timestamptz not null,
  note        text check (char_length(note) <= 200),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  foreign key (pocket_id, user_id) references public.finance_pockets(id, user_id) on delete cascade
);
create index finance_expenses_by_time on public.finance_expenses (user_id, spent_at desc);

-- ---------- Transfer & penutupan periode ----------
-- manual   : dari pos ke pos lain atau ke target, amount > 0.
-- rollover : sisa pos `from_pocket_id` di periode sebelum `period_start`, dibawa ke periode
--            `period_start`: ke pos yang sama (carry), ke target (to_goal), atau ke sisa uang
--            umum (reset, kedua tujuan kosong). Minus (lewat batas) disimpan sebagai amount < 0.
create table public.finance_transfers (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  from_pocket_id  uuid,
  to_pocket_id    uuid,
  to_goal_id      uuid,
  amount          bigint not null check (amount <> 0),
  kind            text not null check (kind in ('manual','rollover')),
  period_start    date not null,
  note            text check (char_length(note) <= 200),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  deleted_at      timestamptz,
  check (to_pocket_id is null or to_goal_id is null),
  check (kind <> 'manual' or (amount > 0 and from_pocket_id is not null
                              and (to_pocket_id is not null or to_goal_id is not null)
                              and from_pocket_id is distinct from to_pocket_id)),
  check (kind <> 'rollover' or (from_pocket_id is not null and (to_goal_id is null or amount > 0))),
  foreign key (from_pocket_id, user_id) references public.finance_pockets(id, user_id) on delete cascade,
  foreign key (to_pocket_id, user_id) references public.finance_pockets(id, user_id) on delete cascade,
  foreign key (to_goal_id, user_id) references public.finance_goals(id, user_id) on delete cascade
);
-- Satu penutupan per pos per periode (selain UUID v5 deterministik di klien).
create unique index finance_transfers_one_rollover
  on public.finance_transfers (user_id, from_pocket_id, period_start)
  where kind = 'rollover' and deleted_at is null;
create index finance_transfers_by_period on public.finance_transfers (user_id, period_start);

-- ---------- RLS (pemilik saja), updated_at server, index sync ----------
do $$
declare
  t text;
begin
  foreach t in array array[
    'finance_goals','finance_pockets','finance_incomes','finance_expenses','finance_transfers'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated using (user_id = (select auth.uid()))', t || '_select_own', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t || '_insert_own', t);
    execute format('create policy %I on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t || '_update_own', t);
    execute format('create policy %I on public.%I for delete to authenticated using (user_id = (select auth.uid()))', t || '_delete_own', t);
    execute format('create trigger %I before insert or update on public.%I for each row execute function public.set_updated_at()', t || '_set_updated_at', t);
    execute format('create index %I on public.%I (user_id, updated_at)', t || '_sync_idx', t);
  end loop;
end;
$$;
