# أرشيف BTL HOUSE
داشبورد خاص بالفريق: رفع الشغل، بحث، وألبومات حسب القطاع / العميل / النوع / السنة. من غير build.

بعد `setup.sql` شغّل `share.sql`: المشاريع المعلّمة "ظاهر للزوار" تتشاف من غير حساب.

## التشغيل
1. Supabase > SQL Editor: شغّل `setup.sql` مرة واحدة.
2. Authentication > Users > Add user لكل فرد، وبعدين شغّل سطر `insert into archive_team` اللي في آخر `setup.sql` بإيميلاتهم.
3. (اختياري) شغّل `import-old.sql` لنسخ مشاريع الموقع القديم.
4. ارفع الفولدر على Netlify أو Vercel (static site). ده اللينك.

للتجربة على جهازك: `npx serve .`

لو هتستخدم مشروع Supabase جديد، غيّر القيم في `config.js`.
