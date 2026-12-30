-- شغّله مرة واحدة في Supabase: SQL Editor
create table archive_team(user_id uuid primary key references auth.users on delete cascade);
alter table archive_team enable row level security;
create function is_archive_member() returns boolean language sql security definer set search_path=public
  as $$ select exists(select 1 from archive_team where user_id=auth.uid()) $$;

create table archive_projects(
  id uuid primary key default gen_random_uuid(), name text not null, client text not null,
  sector text not null, type text not null, place text, year text, notes text,
  files jsonb not null default '[]', created_at timestamptz not null default now());
alter table archive_projects enable row level security;
create policy archive_members on archive_projects for all to authenticated
  using (is_archive_member()) with check (is_archive_member());
grant select, insert, update, delete on archive_projects to authenticated;

-- bucket خاص: الملفات مش بتتفتح غير بلينك مؤقت لعضو في الفريق
insert into storage.buckets(id,name,public,file_size_limit) values('archive','archive',false,52428800);
create policy archive_files on storage.objects for all to authenticated
  using (bucket_id='archive' and is_archive_member()) with check (bucket_id='archive' and is_archive_member());

-- إضافة الفريق: اعمل الحسابات من Authentication ثم Users، وبعدين غيّر الإيميلات وشغّل:
-- insert into archive_team select id from auth.users where email in ('name@btlhouse.net');
