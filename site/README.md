# RTLChat

الموقع ثابت. مجلد web هو جذر النشر، ويعمل index.html على القرص للمعاينة. لا ترفع ملفات البناء والتقارير والاختبارات ومجلد الصور الأصلية إلى الاستضافة.

## البناء

استخدم Python 3.13. يشترك الموقع مع إضافة RTL Free في المحرر والمكتبات المحلية. اقرأ build.py وguides.json وملفات fragment قبل تحرير الصفحات المولّدة. يوجد تصميم الموقع في web/assets/css/site.css وسلوك المقارنة في web/assets/js/site.js.

```powershell
py -3.13 build.py
py -3.13 render_media.py ..\store
py -3.13 verify.py
py -3.13 browser_test.py ..\artifacts\checks
```

يمكن تمرير مسار مجلد الإضافة إلى build.py كوسيط أول. يلتقط render_media.py بطاقة المشاركة ولقطات المتجر باستخدام Chromium. تتطلب الاختبارات Playwright وChromium وBeautifulSoup وpython-docx وPyMuPDF. أنشئ صور نافذة الإضافة في اختبارات المستودع وانسخ popup-ar.png وpopup-en.png إلى web/assets/images قبل إخراج الصور.

## النشر

يمكن فحص الصفحات العامة بعد النشر بالأمر `py -3.13 browser_test.py ..\artifacts\live --live`. تعمل الاختبارات في ملف متصفح مؤقت باستخدام بيانات أمثلة.

حزمة rtlchat-web تحتوي على ملفات النشر فقط مع index.html في الجذر. حافظ على ملفات توثيق النطاق وإعدادات الاستضافة الحالية. بعد النشر افحص الرئيسية والدليلين وملف sitemap.xml وصورة المشاركة في assets/images/rtlchat-share-v2.jpg. راجع سياسة الخصوصية المحدثة قبل إرسال تحديث الإضافة إلى المتجر. لا تستبدل إضافة مختلفة لها اسم قريب. استخدم معرّف المتجر ddblkikoaiihedkkhjklnlmheffpehgf.

ملف Search Console وتقرير الاختبارات خاصان بمالك النطاق ولا يدخلان في حزمة الموقع. بعد مرور 28 يومًا مكتملة من النشر قارن أداء الدليلين واستعلامات ChatGPT والنقرات من الهاتف مع الفترة السابقة، ومؤشرات التثبيت في المتجر بشكل مستقل.
