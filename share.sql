-- شغّله مرة واحدة بعد setup.sql
alter table archive_projects add column shared boolean not null default false;
grant select on archive_projects to anon;
create policy archive_public on archive_projects for select to anon, authenticated using (shared);
create function is_shared_file(p text) returns boolean language sql security definer set search_path=public
  as $$ select exists(select 1 from archive_projects a, jsonb_array_elements(a.files) f where a.shared and f->>'path'=p) $$;
create policy archive_public_files on storage.objects for select to anon, authenticated
  using (bucket_id='archive' and is_shared_file(name));
