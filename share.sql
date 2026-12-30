-- شغّله مرة واحدة بعد setup.sql
alter table _projects add column shared boolean not null default false;
grant select on _projects to anon;
create policy _public on _projects for select to anon, authenticated using (shared);
create function is_shared_file(p text) returns boolean language sql security definer set search_path=public
  as $$ select exists(select 1 from _projects a, jsonb_array_elements(a.files) f where a.shared and f->>'path'=p) $$;
create policy _public_files on storage.objects for select to anon, authenticated
  using (bucket_id='' and is_shared_file(name));
