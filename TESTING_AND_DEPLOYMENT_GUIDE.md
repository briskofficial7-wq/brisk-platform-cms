# دليل النشر والاختبار العملي — منصة BRISK 1.0

## 1. محتويات الحزمة
- `supabase-brisk-v1-migration.sql`: ملف قاعدة البيانات الكامل (جداول، دوال أمان، صلاحيات RLS على مستوى الخادم، إشعارات تلقائية، سجل تدقيق، وحاويات Storage آمنة). **آمن للتشغيل على قاعدة البيانات الحالية ولا يحذف أي بيانات سابقة.**
- `portal-styles.css`: ملف التنسيق الموحد بهوية BRISK (`#4C2481`، `#E6B036`، خط `Tajawal`، الوضع الليلي والنهاري، متجاوب بالكامل).
- `brisk-shell.js`: الغلاف الموحد لجميع البوابات (القائمة الجانبية `☰` بجميع الصفحات الـ 13، شراكة أكاديمية خطوة + شراكة شركة TechNova بنفس الصيغة، الإشعارات، الملف الشخصي، والتحقق من الصلاحيات).
- `dashboard.html`: الموجّه الذكي حسب نوع الحساب (`student`, `trainer`, `employee`, `admin`).
- `student-portal.html`: بوابة الطالب الكاملة.
- `trainer-portal.html`: بوابة المدرب الكاملة (مقيّدة بالدورات المسندة فقط عبر RLS).
- `employee-portal.html`: بوابة الموظف الكاملة (المهام، رفع الملفات المتعددة، الاجتماعات، التقارير، التقييم، والتواصل الإداري).
- `admin-dashboard.html`: لوحة المدير العام الكاملة.
- ملفات المصادقة المحدّثة: `login.html`, `signup.html`, `verify-otp.html`, `forgot-password.html`, `reset-password.html`.

---

## 2. خطوات التفعيل على Supabase و GitHub Pages

### الخطوة أ: تشغيل ملف قاعدة البيانات في Supabase
1. افتح مشروعك في **Supabase** ← **SQL Editor** ← **New query**.
2. انسخ محتوى الملف `supabase-brisk-v1-migration.sql` بالكامل والصقه ثم اضغط **Run**.
3. تأكد من ظهور رسالة النجاح (`Success`)؛ سيتم إنشاء جميع الجداول، سياسات الحماية (RLS)، حاويات التخزين (`payment-receipts`, `course-materials`, `course-submissions`, `employee-files`, `meeting-files`)، ودورتي **Java** و **Python** التجريبيتين تلقائياً دون المساس بالبيانات القديمة.

### الخطوة ب: رفع الملفات إلى GitHub Pages
1. ارفع جميع ملفات الحزمة إلى مستودع **`BRISK-Platform`** (مع الحفاظ على ملفي `supabase-config.js` و `brisk-logo.png` و `styles.css` و `change-password.html` الموجودة أصلاً).
2. انتظر دقيقة حتى يحدّث GitHub Pages النسخة المنشورة.

---

## 3. إنشاء حسابات الاختبار الخمسة وتوزيع صلاحياتها

من لوحة **Supabase** ← **Authentication** ← **Users** ← **Add user** ← **Create new user** (مع تفعيل خيار **Auto Confirm User** للتجربة السريعة)، أنشئ الحسابات الخمسة التالية بكلمة مرور موحدة للتجربة (مثلاً: `Brisk@2026`):

| الدور | البريد الإلكتروني المقترح | كلمة المرور المقترحة | البوابة التي سيُوجَّه إليها |
|---|---|---|---|
| مدير الموقع | `admin@brisk.test` | `Brisk@2026` | `admin-dashboard.html` |
| مدرب Java | `trainer.java@brisk.test` | `Brisk@2026` | `trainer-portal.html` |
| مدرب Python | `trainer.python@brisk.test` | `Brisk@2026` | `trainer-portal.html` |
| موظف | `employee@brisk.test` | `Brisk@2026` | `employee-portal.html` |
| طالب | `student@brisk.test` | `Brisk@2026` | `student-portal.html` |

بعد إنشاء الحسابات الخمسة في Authentication، نفّذ هذا الاستعلام في **SQL Editor** لربط الأدوار وتخصيص مدرب Java لدورة Java ومدرب Python لدورة Python:

```sql
-- 1) تعيين أدوار وبيانات الحسابات الخمسة
INSERT INTO public.profiles (id, full_name, email, role, department, job_title)
SELECT id, 'مدير منصة بريسك', email, 'admin', 'الإدارة العليا', 'مدير المنصة'
FROM auth.users WHERE email = 'admin@brisk.test'
ON CONFLICT (id) DO UPDATE SET role = 'admin', full_name = EXCLUDED.full_name, department = EXCLUDED.department, job_title = EXCLUDED.job_title;

INSERT INTO public.profiles (id, full_name, email, role)
SELECT id, 'م. أحمد - مدرب Java', email, 'trainer'
FROM auth.users WHERE email = 'trainer.java@brisk.test'
ON CONFLICT (id) DO UPDATE SET role = 'trainer', full_name = EXCLUDED.full_name;

INSERT INTO public.profiles (id, full_name, email, role)
SELECT id, 'م. سارة - مدربة Python', email, 'trainer'
FROM auth.users WHERE email = 'trainer.python@brisk.test'
ON CONFLICT (id) DO UPDATE SET role = 'trainer', full_name = EXCLUDED.full_name;

INSERT INTO public.profiles (id, full_name, email, role, department, job_title)
SELECT id, 'موظف اللجنة الإعلامية', email, 'employee', 'اللجنة الإعلامية', 'منسق محتوى وتصميم'
FROM auth.users WHERE email = 'employee@brisk.test'
ON CONFLICT (id) DO UPDATE SET role = 'employee', full_name = EXCLUDED.full_name, department = EXCLUDED.department, job_title = EXCLUDED.job_title;

INSERT INTO public.profiles (id, full_name, email, role)
SELECT id, 'طالب تجريبي بريسك', email, 'student'
FROM auth.users WHERE email = 'student@brisk.test'
ON CONFLICT (id) DO UPDATE SET role = 'student', full_name = EXCLUDED.full_name;

-- 2) ربط مدرب Java بدورة Java فقط، ومدربة Python بدورة Python فقط
UPDATE public.courses
SET trainer_id = (SELECT id FROM public.profiles WHERE email = 'trainer.java@brisk.test')
WHERE title = 'كورس Java التدريبي المتكامل';

UPDATE public.courses
SET trainer_id = (SELECT id FROM public.profiles WHERE email = 'trainer.python@brisk.test')
WHERE title = 'دورة Python من الصفر حتى الاحتراف';

INSERT INTO public.course_trainers (course_id, trainer_id)
SELECT c.id, c.trainer_id FROM public.courses c WHERE c.trainer_id IS NOT NULL
ON CONFLICT (course_id, trainer_id) DO NOTHING;
```

---

## 4. خطة الاختبار العملي لجميع الصلاحيات قبل الاعتماد

1. **اختبار القائمة الموحدة والوضع الليلي وشراكة TechNova:**
   - سجّل دخولاً بأي حساب واضغط على **`☰`** ← جرّب فتح (من نحن، رسالتنا، رؤيتنا، أهدافنا، لماذا BRISK، مجالات عملنا، خدماتنا، فريق العمل، **شركاؤنا** للتأكد من ظهور شراكة **أكاديمية خطوة** وشراكة **شركة TechNova** بنفس الصيغة، تواصل معنا، الملف الشخصي) دون الخروج من الحساب، وجرّب زر الوضع الليلي `🌙`.
2. **اختبار عزل صلاحيات المدربين (Java مقابل Python):**
   - سجّل دخولاً بحساب `trainer.java@brisk.test`: تأكد أن القائمة لا تعرض إلا **كورس Java** فقط، وأن دورة Python غير موجودة نهائياً حتى على مستوى استعلامات قاعدة البيانات (RLS).
   - أضف محاضرة واختباراً وواجباً داخل كورس Java.
   - سجّل خروجاً وادخل بحساب `trainer.python@brisk.test`: تأكد أنه يرى **دورة Python** فقط ولا يرى كورس Java أو طلابه أو محاضراته.
3. **اختبار بوابة الطالب (مجانية + مدفوعة بإيصال + منع الوصول قبل القبول):**
   - سجّل دخولاً بحساب `student@brisk.test`.
   - سجّل في دورة Python (مجانية) ← تأكد أن الحالة تصبح **الطلب قيد المراجعة** ولا يمكن دخول محتوى الدورة.
   - سجّل في كورس Java (مدفوعة) ← ارفع صورة إيصال دفع ← تأكد أن الحالة تصبح **بانتظار التحقق**.
4. **اختبار لوحة المدير (`admin@brisk.test`):**
   - افتح تبويب **طلبات التسجيل والإيصالات** ← افتح صورة إيصال كورس Java وتأكد من ظهورها بوضوح.
   - جرّب **رفض** الإيصال مع كتابة سبب ← ارجع لحساب الطالب وتأكد من ظهور السبب وإمكانية **إعادة رفع إيصال جديد**.
   - اقبل الطلبين من لوحة المدير ← ارجع لحساب الطالب وتأكد من فتح المحاضرات والاختبار والواجب ووصول إشعار القبول.
5. **اختبار بوابة الموظف (`employee@brisk.test`):**
   - من لوحة المدير، أنشئ مهمة للموظف وحدد أولويتها وموعد تسليمها، وجدول اجتماعاً.
   - ادخل بحساب الموظف ← افتح المهمة، ارفع **عدة ملفات** مع شرح ورابط عمل، أضف تحديثاً، وأرسل المهمة للمراجعة (وجرّب طلب تمديد الموعد وتقديم تقرير أسبوعي).
   - من لوحة المدير، راجع الملفات المرفوعة وجرّب **إعادة للتعديل** ثم **اعتماد كمكتملة**، وتحقق من تسجيل جميع العمليات في **سجل التدقيق (Audit Log)**.
