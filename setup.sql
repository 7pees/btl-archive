-- شغّله مرة واحدة في Supabase: SQL Editor
create table _team(user_id uuid primary key references auth.users on delete cascade);
alter table _team enable row level security;
create function is__member() returns boolean language sql security definer set search_path=public
  as $$ select exists(select 1 from _team where user_id=auth.uid()) $$;

create table _projects(
  id uuid primary key default gen_random_uuid(), name text not null, client text not null,
  sector text not null, type text not null, place text, year text, notes text,
  files jsonb not null default '[]', created_at timestamptz not null default now());
alter table _projects enable row level security;
create policy _members on _projects for all to authenticated
  using (is__member()) with check (is__member());
grant select, insert, update, delete on _projects to authenticated;

-- bucket خاص: الملفات مش بتتفتح غير بلينك مؤقت لعضو في الفريق
insert into storage.buckets(id,name,public,file_size_limit) values('','',false,52428800);
create policy _files on storage.objects for all to authenticated
  using (bucket_id='' and is__member()) with check (bucket_id='' and is__member());

-- إضافة الفريق: اعمل الحسابات من Authentication ثم Users، وبعدين غيّر الإيميلات وشغّل:
-- insert into _team select id from auth.users where email in ('name@btlhouse.net');
