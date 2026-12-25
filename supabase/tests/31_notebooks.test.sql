-- Buku sendiri (About #182): peran, penggabungan per kotak, teks untuk Cari, dan gambar.
begin;
select plan(20);
-- A owner · B editor · C pembaca · D bukan anggota.
select tests.create_user('8b000000-0000-4000-8000-000000000001', 'na@test.local');
select tests.create_user('8b000000-0000-4000-8000-000000000002', 'nb@test.local');
select tests.create_user('8b000000-0000-4000-8000-000000000003', 'nc@test.local');
select tests.create_user('8b000000-0000-4000-8000-000000000004', 'nd@test.local');
insert into public.spaces (id, user_id, name, kind)
  values ('8b000000-0000-4000-8000-0000000000a0', '8b000000-0000-4000-8000-000000000001', 'Tim', 'team');
insert into public.space_members (user_id, space_id, role) values
  ('8b000000-0000-4000-8000-000000000002', '8b000000-0000-4000-8000-0000000000a0', 'editor'),
  ('8b000000-0000-4000-8000-000000000003', '8b000000-0000-4000-8000-0000000000a0', 'viewer');

select has_index('public', 'notebooks', 'notebooks_sync_idx', array['user_id', 'updated_at'], 'index sync buku');
select has_index('public', 'notebook_pages', 'notebook_pages_sync_idx', array['user_id', 'updated_at'], 'index sync halaman');
select is((select count(*) from pg_policies where tablename in ('notebooks', 'notebook_pages')), 8::bigint, 'empat policy per tabel');

-- ---------- Urutan versi ----------
select is(public.notebook_compare_versions('{"a":1}', '{"a":2}'), 'newer', 'lanjutan perangkat yang sama');
select is(public.notebook_compare_versions('{"a":2,"b":1}', '{"a":2}'), 'older', 'kiriman yang tertinggal');
select is(public.notebook_compare_versions('{"a":2}', '{"a":1,"b":1}'), 'both', 'diubah bersamaan');
select is(public.notebook_compare_versions('{"a":2}', '{"a":2}'), 'same', 'kiriman ulang');

-- ---------- Editor ----------
select tests.act_as('8b000000-0000-4000-8000-000000000002');
insert into public.notebooks (id, user_id, space_id, title)
  values ('8b000000-0000-4000-8000-0000000000b0', '8b000000-0000-4000-8000-000000000002',
          '8b000000-0000-4000-8000-0000000000a0', 'PRD');
insert into public.notebook_pages (id, user_id, space_id, notebook_id, content)
  values ('8b000000-0000-4000-8000-0000000000c0', '8b000000-0000-4000-8000-000000000002',
          '8b000000-0000-4000-8000-0000000000a0', '8b000000-0000-4000-8000-0000000000b0',
          '{"boxes":{"p":{"id":"p","v":{"b":1},"y":40,"text":"Tujuan"},"q":{"id":"q","v":{"b":1},"y":10,"text":"Judul"}}}');
select is((select plain_text from public.notebook_pages), E'Judul\nTujuan', 'teks untuk Cari urut dari atas');
select throws_ok($$ update public.notebook_pages set content = '{"boxes": []}' $$, null, null, 'bentuk isi yang salah ditolak');

-- ---------- Pemilik mengubah kotak lain dari salinan lama: keduanya ada ----------
select tests.act_as('8b000000-0000-4000-8000-000000000001');
update public.notebook_pages set content =
  '{"boxes":{"q":{"id":"q","v":{"b":1,"a":1},"y":10,"text":"Judul baru"},"r":{"id":"r","v":{"a":1},"y":80,"text":"Risiko"}}}';
select is((select plain_text from public.notebook_pages), E'Judul baru\nTujuan\nRisiko', 'kotak yang tidak dikirim tidak hilang');

-- ---------- Editor mengubah kotak yang sama tanpa tahu: disimpan sebagai salinan ----------
select tests.act_as('8b000000-0000-4000-8000-000000000002');
create temp table kiriman as select
  '{"boxes":{"q":{"id":"q","v":{"b":2},"y":10,"text":"Judul B"}}}'::jsonb as isi;
update public.notebook_pages set content = (select isi from kiriman);
select is((select content -> 'boxes' -> 'q' ->> 'text' from public.notebook_pages), 'Judul baru', 'yang lebih dulu sampai tetap');
select is((select count(*) from public.notebook_pages, jsonb_each(content -> 'boxes') b
           where b.value ->> 'copyOf' = 'q' and b.value ->> 'text' = 'Judul B'), 1::bigint, 'yang kedua menjadi salinan');
update public.notebook_pages set content = (select isi from kiriman);
select is((select count(*) from public.notebook_pages, jsonb_object_keys(content -> 'boxes')), 4::bigint,
  'kiriman ulang tidak menambah salinan');
update public.notebook_pages set content = '{"boxes":{"r":{"id":"r","v":{"a":1,"b":1},"deleted":true}}}';
select is((select position('Risiko' in plain_text) from public.notebook_pages), 0, 'kotak yang dihapus hilang dari Cari');

-- ---------- Gambar ----------
select lives_ok($$ insert into storage.objects (bucket_id, name) values
  ('notebook-files', '8b000000-0000-4000-8000-0000000000a0/8b000000-0000-4000-8000-0000000000b0/a.png') $$, 'editor mengunggah gambar');
select throws_ok($$ insert into storage.objects (bucket_id, name) values
  ('notebook-files', '8b000000-0000-4000-8000-0000000000a0/lain/a.png') $$, '42501', null, 'folder tanpa buku ditolak');

-- ---------- Pembaca ----------
select tests.act_as('8b000000-0000-4000-8000-000000000003');
update public.notebook_pages set title = 'diubah';
select is((select count(*) from public.notebook_pages where title is null), 1::bigint, 'pembaca melihat, tidak mengubah');
select throws_ok($$ insert into storage.objects (bucket_id, name) values
  ('notebook-files', '8b000000-0000-4000-8000-0000000000a0/8b000000-0000-4000-8000-0000000000b0/b.png') $$, '42501', null, 'pembaca tidak bisa mengunggah');
select is((select count(*) from storage.objects where bucket_id = 'notebook-files'), 1::bigint, 'pembaca melihat gambar');

-- ---------- Bukan anggota ----------
select tests.act_as('8b000000-0000-4000-8000-000000000004');
select is((select count(*) from public.notebooks) + (select count(*) from public.notebook_pages)
  + (select count(*) from storage.objects where bucket_id = 'notebook-files'), 0::bigint, 'bukan anggota tidak melihat apa pun');
select * from finish();
rollback;
