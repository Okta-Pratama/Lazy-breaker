-- Lazy Breaker · Data awal saat pengguna mendaftar
-- Sumber: docs/blueprint/02-database.md §6 (identik dengan docs/blueprint/sql/schema-draft.sql).
-- Jangan diedit setelah dijalankan di project remote; buat migration baru (CLAUDE.md §8).

-- ---------- 12. Data awal saat pengguna baru mendaftar ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_board uuid := gen_random_uuid();
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)));

  insert into public.user_settings (user_id) values (new.id);

  insert into public.activity_types (user_id, slug, name, icon, color, weight, position) values
    (new.id, 'membaca',  'Membaca',  'book-open',  '#2563EB', 1.00, 1),
    (new.id, 'ngoding',  'Ngoding',  'code',       '#7C3AED', 1.00, 2),
    (new.id, 'belajar',  'Belajar',  'graduation-cap', '#0891B2', 1.00, 3),
    (new.id, 'bekerja',  'Bekerja',  'briefcase',  '#EA580C', 1.00, 4),
    (new.id, 'olahraga', 'Olahraga', 'dumbbell',   '#16A34A', 1.00, 5),
    (new.id, 'menulis',  'Menulis',  'pen-line',   '#DB2777', 1.00, 6),
    (new.id, 'lainnya',  'Lainnya',  'sparkles',   '#64748B', 0.80, 7);

  insert into public.boards (id, user_id, title) values (v_board, new.id, 'Papan Utama');
  insert into public.board_columns (user_id, board_id, title, position, is_done_column) values
    (new.id, v_board, 'Akan Dikerjakan',   1, false),
    (new.id, v_board, 'Sedang Dikerjakan', 2, false),
    (new.id, v_board, 'Selesai',           3, true);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

