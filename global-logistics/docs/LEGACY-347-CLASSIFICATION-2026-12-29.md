# تصنيف السجلات القديمة (347) — من نسخة app.db فقط، بدون ختم

التاريخ: 2026-12-29. المصدر: نسخة ملف من `app.db` (sha256 الأصلية
`38fb6371…78a0` لم تتغير). القاعدة الحية على ترحيلات 0002–0005 فقط:
جدول `records` بلا أعمدة company/branch/owner بعد، فالتصنيف من
`section` ومن `fields.company` / `fields.branch` داخل JSON.

## الإجمالي
- 347 سجلًا، كلها غير مؤرشفة (archived=0).
- 1 منها `demo-topup-v2` (علامة زرع قديمة)، و8 `audit-log` قديمة الشكل.

## حسب الشركة (fields.company)
| الشركة | العدد |
|---|---|
| فارغ | 329 |
| شركة جلوبال للخدمات اللوجستية | 16 |
| — | 2 |

## حسب الفرع (fields.branch)
| الفرع | العدد |
|---|---|
| فارغ | 321 |
| فرع الدمام | 7 |
| فرع جدة | 7 |
| فرع الرياض | 6 |
| فرع ينبع | 6 |

السجلات الـ26 ذات الفرع كلها مركبات (14) وسائقون (12) موزعة على
الفروع الأربعة. تقاطع شركة×فرع: 303 فارغ/فارغ، 16 جلوبال/فارغ،
26 فارغ/فرع معروف، 2 «—»/فارغ.

## حسب القسم (section)
commercial 20، inventory 20، routes 16، users 14، vehicles 14،
workshop 14، orders 13، drivers 12، org 12، expenses 11، customs 10،
history 10، customers 9، assignments 8، audit-log 8، contact-requests 8،
corrections 8، documents 8، rep-aging 8، rep-ban 8، rep-custody 8،
rep-finance 8، rep-fuel 8، rep-movement 8، rep-workshop 8، contracts 7،
file-review 6، gps-link 6، media-library 6، my-trips 6، petroapp 6،
pricing 6، settlements 6، site-pages 6، zatca 6، carriers 5،
import-expenses 5، readiness 4، demo-topup-v2 1.

## ملاحظة للختم لاحقًا (لم يُنفذ)
عند تطبيق 0006+0007 في النشر القادم: 321 سجلًا بلا فرع في fields
ستحتاج فرعًا مختارًا في `stampLegacyRecords`، و26 ستأخذ فرعها من
fields تلقائيًا، و329 بلا شركة ستعامل كشركة جلوبال افتراضيًا.
