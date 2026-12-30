-- اختياري: ينسخ مشاريع الموقع القديم للأرشيف (من غير ما يعدّل القديم)
-- الصور والملفات القديمة بتفضل لينكات عامة على bucket اسمه media
insert into archive_projects(name,client,sector,type,place,year,notes,files)
select p.name, p.company, p.industry, p.type, p.place, p.year, p.description,
  coalesce((select jsonb_agg(jsonb_build_object('name','image','url',i,'type','image/jpeg')) from jsonb_array_elements_text(p.images) i),'[]')
  || coalesce((select jsonb_agg(f) from jsonb_array_elements(p.files) f),'[]')
  || case when coalesce(p.video,'')<>'' then jsonb_build_array(jsonb_build_object('name','video','url',p.video)) else '[]' end
from projects p
where not exists(select 1 from archive_projects a where a.name=p.name and a.client=p.company);
