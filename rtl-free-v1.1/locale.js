// Extension UI only. The language choice is independent of each site's preferences.
const english=localStorage.getItem('rtlchat-language')==='en';
const tr=(ar,en)=>english?en:ar;
(()=>{
  const en={
  "تفعيل على هذا الموقع": "Enable on this site",
  "اضغط لتشغيل RTL Free": "Turn on RTL Free",
  "تطبيق التغييرات على": "Apply changes to",
  "الإعدادات العامة": "Global defaults",
  "هذا الموقع فقط": "This site only",
  "إلغاء تخصيص الموقع": "Remove site overrides",
  "قراءة مريحة للردود الطويلة": "Comfortable reading",
  "كشف الاتجاه تلقائيًا": "Detect direction automatically",
  "ضبط حقول الكتابة": "Adjust writing fields",
  "اتجاه الكتابة": "Typing direction",
  "تلقائي": "Automatic",
  "الخط العربي": "Arabic font",
  "خط الموقع الافتراضي (بدون تغيير)": "Keep site font",
  "Tajawal — تجوّل": "Tajawal",
  "Amiri — أميري": "Amiri",
  "Vazirmatn — وزیرمتن": "Vazirmatn",
  "— خط مخصّص من النظام —": "Custom system font",
  "اكتشاف": "Detect",
  "اضغط «اكتشاف» لعرض كل الخطوط المتاحة على جهازك": "Detect installed fonts",
  "حجم الخط": "Font size",
  "ص": "S",
  "عادي": "Normal",
  "ك": "L",
  "كك": "XL",
  "ضخم": "XXL",
  "تباعد الأسطر": "Line height",
  "تباعد الأحرف": "Letter spacing",
  "سُمك الخط": "Font weight",
  "رفيع": "Light",
  "عريض": "Bold",
  "أسود": "Black",
  "فرض RTL على الصفحة": "Force RTL",
  "يقلب الصفحة بالكامل لليمين": "Change the entire page direction",
  "إخفاء التشكيل": "Hide diacritics",
  "إخفاء الحركات والتنوين": "Hide vowel marks on this page",
  "الأرقام": "Numerals",
  "كما هي": "Original",
  "عربية ١٢٣": "Arabic ١٢٣",
  "لاتينية 123": "Latin 123",
  "تصميم:": "By",
  "فتح مساحة العمل الجانبية": "Open the side panel",
  "إعادة فحص الصفحة": "Rescan page",
  "الإعدادات المتقدمة": "Advanced settings",
  "تبديل الخط": "Cycle font",
  "اسم الخط (أو اكتشفه تلقائيًا)": "Font name",
  "اكتشاف خطوط النظام المثبَّتة": "Detect installed fonts",
  "اختصار: Alt+Shift+R للتفعيل/التعطيل · Alt+Shift+F لتبديل الخط": "Alt+Shift+R to toggle, Alt+Shift+F to change font",
  "RTL Free — الإعدادات المتقدمة": "RTL Free settings",
  "عام": "General",
  "الخطوط": "Fonts",
  "المواقع": "Sites",
  "النسخ الاحتياطي": "Backup",
  "حول": "About",
  "أهلًا بك": "Welcome",
  "مرحبًا بك في RTL Free": "Welcome to RTL Free",
  "إضافة احترافية لإصلاح اتجاه النصوص العربية وتخصيص الخطوط على جميع المواقع.": "Fix Arabic direction and typography on the sites you choose.",
  "كشف تلقائي للنصوص العربية والعبرية والفارسية والأردية": "Detect Arabic, Hebrew, Persian and Urdu",
  "4 خطوط عربية احترافية منتقاة + دعم خطوط النظام": "Four curated fonts and installed fonts",
  "تحكم كامل في الحجم والتباعد والسُمك": "Adjust size, weight and spacing",
  "زرّ واحد كبير لتفعيل/تعطيل الإضافة بسرعة على أي موقع": "Quick per-site toggle",
  "إعدادات مخصصة لكل موقع": "Per-site settings",
  "دعم Shadow DOM والمحتوى الديناميكي": "Dynamic replies and Shadow DOM",
  "ابدأ الاستخدام": "Get started",
  "التحكم الأساسي في تفعيل الإضافة وسلوكها.": "Manage how RTL Free behaves.",
  "كيفية التفعيل": "How to enable",
  "الإضافة تعمل فقط على المواقع التي تُفعّلها عليها من النافذة المنبثقة (الأيقونة في شريط المتصفح)": "Open RTL Free on a site and select Enable on this site.",
  "الكشف التلقائي للنصوص العربية": "Automatic direction",
  "اكتشاف النصوص العربية تلقائيًا وتطبيق RTL عليها فقط": "Identify paragraphs written in RTL languages.",
  "فرض RTL على الصفحة بأكملها": "Force RTL on the page",
  "تطبيق RTL على كل العناصر بغض النظر عن المحتوى (قد يُخلّ بتخطيط بعض المواقع)": "This can affect the layout on some websites.",
  "إصلاح حقول الإدخال": "Writing fields",
  "تطبيق dir=\"auto\" على جميع حقول النص والمناطق النصية": "Use automatic direction for text inputs.",
  "معالجة الأكواد البرمجية": "Process code",
  "افتراضيًا تُترك الأكواد LTR. فعّل لمعاملتها كنص عادي": "By default code stays left-to-right. Enable this to treat it like prose.",
  "تنعيم الخطوط": "Font smoothing",
  "تطبيق تنعيم لرسم أفضل على شاشات Mac": "Smooth type on macOS",
  "الخطوط والطباعة": "Typography",
  "اختر من الخطوط المنتقاة، أو استخدم خطًا من نظامك، وتحكّم بدقة في كل التفاصيل.": "Choose a font, preview its appearance and adjust the text.",
  "الخط الافتراضي": "Default font",
  "اكتشاف خطوط النظام": "Find system fonts",
  "اضغط «اكتشاف خطوط النظام» لفحص كل الخطوط المثبّتة على جهازك وعرضها بمعاينة حيّة. أمثلة: Sakkal Majalla, Traditional Arabic, Dubai, Segoe UI.": "Scan installed fonts and select a sample to preview it.",
  "النص المختلط: Hello مرحبًا World عالم!": "Mixed text · Hello مرحبًا World عالم!",
  "حجم الخط:": "Font size",
  "سُمك الخط:": "Font weight",
  "تباعد الأسطر:": "Line height",
  "تباعد الأحرف:": "Letter spacing",
  "إخفاء التشكيل (الحركات)": "Hide Arabic diacritics",
  "إخفاء الفتحة والضمة والكسرة والسكون والشدة": "Temporarily remove vowel marks from displayed text.",
  "نوع الأرقام": "Numerals",
  "المواقع المُفعَّلة": "Enabled sites",
  "الإضافة تعمل فقط على المواقع المُدرجة هنا. الطريقة الأسهل: افتح الموقع واضغط أيقونة RTL Free ثم زر التفعيل.": "Use the extension button on any site to enable it there.",
  "إضافة موقع يدويًا": "Add a site",
  "أدخل النطاق بدون http. مثال:": "Enter the domain only, for example",
  "استورد أو صدّر جميع إعداداتك.": "Import or export your preferences.",
  "تصدير الإعدادات": "Export settings",
  "حفظ إعداداتك في ملف JSON": "Save a JSON file",
  "تصدير": "Export",
  "استيراد الإعدادات": "Import settings",
  "استعادة من ملف JSON محفوظ": "Restore a JSON file",
  "استيراد": "Import",
  "إعادة التعيين": "Reset",
  "حذف جميع الإعدادات والعودة للافتراضي": "Clear preferences and restore defaults",
  "حول الإضافة": "About RTL Free",
  "إضافة خفيفة لإصلاح اتجاه النصوص العربية وتحسين القراءة والكتابة داخل المواقع التي تختار تفعيلها عليها.": "Read and write Arabic on websites you choose.",
  "محلي": "Local processing",
  "بدون تتبع": "No tracking",
  "إذن لكل موقع": "Per-site access",
  "ماذا تفعل؟": "How it works",
  "تكتشف النصوص العربية وتضبط اتجاهها تلقائيًا.": "Detects and formats Arabic paragraphs.",
  "تحافظ على الأكواد والروابط والواجهات المختلطة.": "Keeps code and links separate.",
  "تدعم المحتوى الديناميكي و Shadow DOM.": "Handles dynamic replies and Shadow DOM.",
  "التخصيص": "Appearance",
  "خطوط عربية جاهزة مع دعم خطوط النظام.": "Curated Arabic and system fonts.",
  "تحكم بالحجم والسُمك وتباعد الأسطر والأحرف.": "Size, weight and spacing controls.",
  "تحويل الأرقام وإخفاء التشكيل عند الحاجة.": "Numeral conversion and diacritic visibility.",
  "الخصوصية": "Privacy",
  "لا تجمع الإضافة بيانات شخصية. الإعدادات تُحفظ في متصفحك، وتفعيل كل موقع يتم بإذن واضح من كروم.": "Chrome stores your preferences and may sync them. Activate sites individually.",
  "مساحة العمل": "Workspace",
  "نسخ منسّق وتصدير Word وطباعة PDF. لا تُحفظ المسودة إلا عند طلبك.": "Copy formatted text, download Word, or print to PDF. Drafts are opt-in.",
  "ملاحظة الصلاحيات": "Site permissions",
  "عند الضغط على تفعيل موقع، يطلب كروم السماح لذلك النطاق فقط. بعد الموافقة يُضاف النطاق إلى قائمة المواقع المُفعّلة وتُحدّث الصفحة لتطبيق الإضافة.": "Each site needs approval in Chrome before the extension can run there.",
  "اكتب اسم الخط من نظامك (أو اكتشفه تلقائيًا)": "Enter or detect a font",
  "أدخل النطاق واضغط Enter": "Enter domain and press Enter",
  "ملخص الإضافة": "Summary",
  "مُفعَّل على هذا الموقع": "Enabled on this site",
  "اضغط للتعطيل": "Click to disable",
  "سيطلب كروم السماح لهذا الموقع فقط": "Chrome will ask for access to this site",
  "افتح موقعًا لتفعيل الإضافة": "Open a website to enable RTL Free",
  "صفحة داخلية": "Browser page",
  "بانتظار السماح من كروم": "Waiting for Chrome",
  "وافق على إذن الموقع لتفعيل RTL Free هنا": "Grant site permission to enable RTL Free",
  "لم يتم منح السماح لهذا الموقع": "Permission was not granted",
  "لا يمكن تفعيل الإضافة على صفحات المتصفح الداخلية": "Open a regular website instead",
  "لم يتم منح إذن هذا الموقع": "Site permission was not granted",
  "تم الحفظ": "Saved",
  "تم التصدير بنجاح": "Export complete",
  "تم الاستيراد بنجاح": "Import complete",
  "ملف غير صالح": "Invalid settings file",
  "تمت إعادة التعيين": "Preferences reset",
  "جارٍ الفحص...": "Detecting…",
  "جارٍ الاكتشاف...": "Detecting…",
  "يتم الآن فحص الخطوط المثبّتة على جهازك...": "Looking for installed fonts…",
  "إعادة الاكتشاف": "Detect again",
  "لم يُعثر على خطوط. جرّب إدخال اسم الخط يدويًا.": "No fonts detected. Enter a font name manually.",
  "حذف": "Remove"
};
  const button=document.getElementById('localeBtn');
  button.textContent=tr('English','العربية');
  button.onclick=async()=>{
    if(document.getElementById('input')?.value && !confirm(tr('سيُعاد فتح المحرر عند تغيير اللغة. احفظ المسودة أولًا إن أردت الاحتفاظ بالنص. هل تتابع؟','Switching languages reloads this editor. Save a draft first to keep your text. Continue?'))) return;
    const lang=tr('en','ar');
    localStorage.setItem('rtlchat-language',lang);
    await chrome.storage.local.set({language:lang});
    location.reload();
  };
  document.querySelectorAll('[data-version]').forEach(el=>el.textContent='v'+chrome.runtime.getManifest().version);
  if(!english)return;
  document.documentElement.lang='en';document.documentElement.dir='ltr';
  if(document.querySelector('.workbox')) return;
  function translate(node){
    if(node.nodeType===3){
      const key=node.data.trim();
      if(Object.hasOwn(en,key)) node.data=node.data.replace(key,en[key]);
      else if(/^تم العثور على \d+ خط|^اكتُشف \d+ خط/.test(key)) node.data=key.match(/\d+/)[0]+' fonts detected';
      return;
    }
    if(node.nodeType!==1||node.matches('script,style,.preview,.preview-large,.font-chip')) return;
    for(const name of ['title','placeholder','aria-label']) {
      const key=node.getAttribute(name);
      if(Object.hasOwn(en,key)) node.setAttribute(name,en[key]);
    }
    for(const n of node.childNodes) translate(n);
  }
  translate(document.documentElement);
  new MutationObserver(changes=>{
    for(const c of changes) for(const n of c.addedNodes) translate(n);
  }).observe(document.body,{childList:true,subtree:true});
})();
