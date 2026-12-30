-- شغّله مرة واحدة بعد setup.sql و share.sql
alter table archive_projects add column if not exists services text,
  add column if not exists challenge text, add column if not exists solution text,
  add column if not exists execution text, add column if not exists results text;
