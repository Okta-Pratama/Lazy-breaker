-- Angka ketiga di profil: buku yang ditulis sendiri (About #182). Kolom hasil fungsi bertambah, jadi
-- fungsinya dibuat ulang; aturan siapa yang boleh melihat tidak berubah (About #179).
drop function public.space_member_profile(uuid, uuid);

create function public.space_member_profile(p_space uuid, p_user uuid)
returns table (
  user_id uuid, display_name text, avatar_path text, headline text, bio text, cover text,
  focus_seconds integer, tasks_done integer, books_written integer)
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
    end,
    -- Jumlahnya saja; judul buku pribadi tidak pernah ikut.
    case when p.show_stats then (
      select count(*)::integer from public.notebooks n where n.user_id = p.id and n.deleted_at is null)
    end
  from public.space_members m
  join public.profiles p on p.id = m.user_id
  where m.space_id = p_space and m.user_id = p_user and m.deleted_at is null
    and public.is_space_member(p_space);
$$;
revoke execute on function public.space_member_profile(uuid, uuid) from public, anon;
grant execute on function public.space_member_profile(uuid, uuid) to authenticated;
