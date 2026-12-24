-- Profil di setiap akun (About #179, 02-database §Profil).
-- Teman satu tim membaca profil lewat fungsi, bukan lewat RLS `profiles`: RLS bekerja per baris,
-- jadi membukanya akan ikut membuka kota, koordinat, dan zona waktu.

alter table public.profiles
  add column headline   text check (char_length(headline) <= 60),
  add column bio        text check (char_length(bio) <= 240),
  add column cover      text not null default 'charcoal' check (cover in ('charcoal', 'paper', 'sky', 'slate')),
  -- Angka bulan ini hanya terlihat teman satu tim bila pemiliknya menyalakan ini.
  add column show_stats boolean not null default false;

create or replace function public.space_member_profile(p_space uuid, p_user uuid)
returns table (
  user_id uuid, display_name text, avatar_path text, headline text, bio text, cover text,
  focus_seconds integer, tasks_done integer)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, coalesce(p.display_name, ''), p.avatar_path, p.headline, p.bio, p.cover,
    -- Sama dengan `monthNumbers` di packages/core: bulan kalender di zona waktu pemilik profil.
    case when p.show_stats then (
      select coalesce(sum(greatest(0,
          floor(extract(epoch from coalesce(s.ended_at, now()) - s.started_at))
          - s.paused_seconds - greatest(0, s.idle_seconds - s.idle_kept_seconds))), 0)::integer
      from public.activity_sessions s
      join public.activity_types a on a.id = s.activity_type_id and a.is_productive
      where s.user_id = p.id and s.deleted_at is null and s.started_at <= now()
        and s.started_at >= date_trunc('month', now() at time zone p.timezone) at time zone p.timezone)
    end,
    case when p.show_stats then (
      select count(*)::integer
      from public.cards c
      where coalesce(c.assignee_id, c.user_id) = p.id and c.deleted_at is null
        and c.completed_at >= date_trunc('month', now() at time zone p.timezone) at time zone p.timezone)
    end
  from public.space_members m
  join public.profiles p on p.id = m.user_id
  where m.space_id = p_space and m.user_id = p_user and m.deleted_at is null
    and public.is_space_member(p_space);
$$;
revoke execute on function public.space_member_profile(uuid, uuid) from public, anon;
grant execute on function public.space_member_profile(uuid, uuid) to authenticated;

-- Foto yang sedang dipakai teman satu tim. Foto lama di foldernya tetap tertutup.
create or replace function public.can_see_avatar(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    join public.space_members theirs on theirs.user_id = p.id and theirs.deleted_at is null
    where p.avatar_path = p_path and public.is_space_member(theirs.space_id));
$$;
revoke execute on function public.can_see_avatar(text) from public, anon;
grant execute on function public.can_see_avatar(text) to authenticated;

create policy "lb_avatars_select_teammate" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and public.can_see_avatar(name));
