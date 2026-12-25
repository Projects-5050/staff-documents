# تتبع وثائق الموظفين — Staff Documents Tracker

تطبيق ويب لمتابعة البطاقة السكانية (CPR) وجوازات السفر والتأشيرات لموظفي الشركة، مع تنبيهات قبل الانتهاء.

## الحالة الحالية
- [x] مخطط قاعدة البيانات وسياسات الصلاحيات (`supabase/schema.sql`)
- [ ] هيكل الواجهة (React + Vite + Tailwind، RTL/LTR)
- [ ] اختيار التصميم (بانتظار اختيارك)
- [ ] لوحة التحكم
- [ ] إدارة الموظفين والوثائق
- [ ] التصدير (Excel / PDF)
- [ ] التنبيهات التلقائية (Edge Function مجدولة)
- [ ] النشر على GitHub Pages

## المكدس التقني
- Frontend: React + Vite + Tailwind CSS
- Backend: Supabase (PostgreSQL + Auth + Storage + RLS)
- Hosting: GitHub Pages

## تشغيل قاعدة البيانات
1. أنشئ مشروع Supabase جديد.
2. افتح SQL Editor والصق محتوى `supabase/schema.sql` ونفّذه.
3. أنشئ أول مستخدم من Authentication ثم أضف سطراً في `profiles` بدور `admin`.
