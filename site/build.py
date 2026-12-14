# -*- coding: utf-8 -*-
"""Build static HTML. The extension is the only source of the editor and dependencies."""
from pathlib import Path
import json,sys,shutil,re
from html import escape
P=Path(__file__).resolve().parent
WEB=P/'web'
EXT=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else P.parent/'rtl-free-v1.1'
read=lambda path:path.read_text(encoding='utf8')
def write(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(data,encoding='utf8')
version=json.loads(read(EXT/'manifest.json'))['version']
editor=read(EXT/'sidepanel.html').split('<main>')[1].split('</main>')[0]
dest=WEB/'assets/editor'
shutil.copytree(EXT/'vendor',dest/'vendor',dirs_exist_ok=True)
files=['vendor/marked.js','vendor/purify.js','vendor/katex.js','vendor/fflate.js','formatter.js','docx.js','sidepanel.js']
for name in files[4:]+['sidepanel.css']:
    shutil.copy2(EXT/name,dest/name)
guides=json.loads(read(P/'guides.json'))
store='https://chromewebstore.google.com/detail/ddblkikoaiihedkkhjklnlmheffpehgf'
repo='https://github.com/futh2/rtlchat'
base='https://rtlchat.com/'
icon='/assets/images/rtlchat-icon-128.png'
image=base+'assets/images/rtlchat-share-v2.jpg'
pages=[]
def glyph(name):
    icons={'arrow':'M20 12H4m7 7-7-7 7-7','down':'M12 4v16m7-7-7 7-7-7','lock':'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3','world':'M3 12h18 M12 3C6 9 6 15 12 21C18 15 18 9 12 3M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0','spark':'M11 3Q11 12 2 12Q11 12 11 21Q11 12 20 12Q11 12 11 3M20 2v5m-2.5-2.5h5','out':'M5 19 19 5 M7 5h12v12','check':'M4 12l5 5L20 6'}
    return '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>'
chrome='<svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#e6ab25"/><path d="M2.5 6.5A11 11 0 0 1 22 7H12L8 15Z" fill="#e8453b"/><path d="M2.5 6.5 8 15h8l-5 8A11 11 0 0 1 2.5 6.5" fill="#19a865"/><circle cx="12" cy="12" r="4.9" fill="#3984ed" stroke="white" stroke-width="2"/></svg>'
brand=f'<a class="brand" href="/" dir="ltr"><img width="43" height="43" alt="" src="{icon}">RTLChat</a>'
def install(en=False):
    return f'<a class="cta install" href="{store}" target="_blank" rel="noopener">{chrome}'+('Add to Chrome' if en else 'أضف إلى Chrome')+'</a>'
def menu(en,home=False):
    h='' if home else '/'
    lang='العربية' if en else 'English'
    url='/' if en else '/en/'
    tabs=[('app','Try it','جرّب الأداة'),('features','Features','المميزات'),('guides','Guides','الأدلة'),('faq','FAQ','الأسئلة الشائعة')]
    links=''.join(f'<a href="{h}#{id}">{english if en else ar}</a>' for id,english,ar in tabs)
    return f'<header class="sitebar"><div class="wrap">{brand}<nav>{links}</nav><div class="actions"><a class="language" href="{url}">{glyph("world")}{lang}</a>{install(en)}</div></div></header>'
def footer(en):
    labels=['Privacy','Terms','Contact'] if en else ['الخصوصية','الشروط','تواصل معنا']
    links=''.join(f'<a href="/{k}.html">{label}</a>' for k,label in zip(['privacy','terms','contact'],labels))
    return f'<footer id="open-source"><div class="wrap">{brand}<div>{links}<a href="{repo}">GitHub</a><a href="mailto:support@rtlchat.com">support@rtlchat.com</a></div></div></footer>'
def page(path,title,desc,body,en=False,work=True,faq=None,category='WebPage'):
    pages.append(path)
    lang='en' if en else 'ar'
    locale='en_US' if en else 'ar_SA'
    direction='ltr' if en else 'rtl'
    home=path in ('','en/')
    link=base+path
    alter=''
    if home:
        alter=f'<link rel="alternate" hreflang="ar" href="{base}"><link rel="alternate" hreflang="en" href="{base}en/"><link rel="alternate" hreflang="x-default" href="{base}">'
    graph=[dict({'@type':category},name=title,url=link,description=desc,inLanguage=lang)]
    if home:
        graph.extend([
            {'@type':'WebSite','name':'RTLChat','url':base,'inLanguage':['ar','en']},
            {'@type':'Organization','name':'RTLChat','url':base,'logo':base+icon[1:],'sameAs':[repo]},
            {'@type':'SoftwareApplication','name':'RTL Free by RTLChat','applicationCategory':'BrowserApplication','operatingSystem':'Chrome','url':base,'installUrl':store,'offers':{'@type':'Offer','price':'0','priceCurrency':'USD'}}])
    else:
        graph.append({'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'RTLChat','item':base},{'@type':'ListItem','position':2,'name':title,'item':link}]})
    if faq: graph.append({'@type':'FAQPage','mainEntity':[{'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}} for q,a in faq]})
    schema=json.dumps({'@context':'https://schema.org','@graph':graph},ensure_ascii=False)
    scripts=''.join(f'<script defer src="/assets/editor/{f}?v={version}"></script>' for f in files) if work else ''
    if work: scripts+='<script defer src="/assets/js/site.js?v='+version+'"></script>'
    css='<link rel="stylesheet" href="/assets/editor/vendor/katex.css"><link rel="stylesheet" href="/assets/editor/sidepanel.css?v='+version+'">' if work else ''
    output=f'''<!doctype html>
<html lang="{lang}" dir="{direction}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{escape(title)}</title><meta name="description" content="{escape(desc)}">
<link rel="canonical" href="{link}">{alter}
<link rel="icon" type="image/png" href="/assets/images/rtlchat-icon-32.png">
<link rel="apple-touch-icon" href="/assets/images/rtlchat-icon-180.png">
<meta name="theme-color" content="#073d37">
<meta property="og:title" content="{escape(title)}"><meta property="og:description" content="{escape(desc)}">
<meta property="og:url" content="{link}"><meta property="og:locale" content="{locale}"><meta property="og:site_name" content="RTLChat">
<meta property="og:type" content="{'article' if category=='Article' else 'website'}"><meta property="og:image" content="{image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="RTL Free · RTLChat">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{image}"><meta name="twitter:title" content="{escape(title)}"><meta name="twitter:description" content="{escape(desc)}">
<link rel="preload" href="/assets/fonts/ibm-plex-arabic-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css?v={version}">{css}
<script type="application/ld+json">{schema}</script>{scripts}
</head><body>{menu(en,home)}<main>{body}</main>{footer(en)}</body></html>'''
    rel='../' if path.endswith('/') else './'
    output=re.sub(r'(href|src)="/(?!/)',lambda m:m.group(1)+'="'+rel,output)
    output=output.replace('</body>','<script src="'+rel+'assets/js/preview.js"></script></body>')
    write(WEB/(path if path.endswith('.html') else path+'index.html'),output)
def workshop(en=False,sample='',heading=True):
    title='Your Arabic workspace' if en else 'مساحة تنسيق النصوص'
    sub='Paste your text, check the preview and copy or export it.' if en else 'الصق النص وراجع اتجاه كل فقرة، ثم انسخ النتيجة أو نزّلها.'
    intro=f'<div class="sec-head"><h2>{title}</h2><p>{sub}</p></div>' if heading else ''
    return f'<section class="studio" id="app"><div class="wrap" id="tool">{intro}<noscript>فعّل JavaScript لاستخدام المحرر. Enable JavaScript to use this tool.</noscript><template id="example">{escape(sample)}</template>{editor}</div></section>'
def directory(en=False):
    names=['ChatGPT RTL','Gemini RTL','Claude RTL','AI Studio RTL','Direction troubleshooting','Online text fixer','ChatGPT to Word','Markdown to Word']
    links=''.join(f'<a href="/{g[0]}"><span>{names[i] if en else g[1]}</span>{glyph("out")}</a>' for i,g in enumerate(guides))
    title='Arabic guides and tools' if en else 'أدلة المنصات وأدوات الكتابة'
    return f'<section id="guides" class="wrap directory"><h2>{title}</h2><div class="guide-grid">{links}</div></section>'
def home(en=False):
    def t(a,b):return b if en else a
    title=t('RTLChat | إضافة RTL Free لضبط العربية في ChatGPT وGemini','RTL Free by RTLChat | Arabic RTL extension for Chrome')
    desc=t('اضبط اتجاه العربية في محادثات ChatGPT وGemini مع إبقاء الروابط والأكواد واضحة. جرّب تنسيق النص على الهاتف أو ثبّت إضافة Chrome المجانية على الكمبيوتر.','Fix Arabic text direction in ChatGPT, Gemini and Claude. Use the free Chrome extension on selected sites or format mixed text on mobile and export to Word.')
    faq=[
      (t('هل أحتاج إلى تثبيت الإضافة؟','Do I have to install anything?'),t('يمكنك لصق النص في مساحة التنسيق من الهاتف أو الكمبيوتر دون تسجيل. للتصحيح داخل المحادثة نفسها، ثبّت RTL Free في Chrome على الكمبيوتر.','Use the online workspace on mobile or desktop without signing in. Install RTL Free for in-page corrections in Chrome on your computer.')),
      (t('كيف أفعّلها على موقع واحد؟','How do I enable it on one site?'),t('افتح الموقع، واضغط على أيقونة RTL Free ثم «تفعيل على هذا الموقع». راجع إذن Chrome. اضغط الزر مجددًا لتعطيل الإضافة على الموقع.','Visit the site, choose Enable on this site from RTL Free and review the Chrome permission. Use the same button to turn it off.')),
      (t('هل يُرسل نص المحادثة إلى خادم؟','Is my text uploaded?'),t('تتم المعالجة في المتصفح. يمكنك حفظ مسودة محلية باختيارك. قد يزامن Chrome تفضيلات الإضافة، وقد تُحمّل بعض الخطوط من Google Fonts عند اختيارها.','Processing happens in the browser. Drafts are optional and local. Chrome may sync preferences. Selecting a web font in the extension can load it from Google Fonts.')),
      (t('كيف أنسخ ردًا إلى Word؟','How do I paste into Word?'),t('الصق الرد في الأداة واختر «نسخ منسّق». إذا لم يحافظ تطبيق الوجهة على التنسيق، نزّل ملف Word وافتحه مباشرة. لحفظ المعادلات مرسومة استخدم طباعة PDF.','Paste the reply and choose Copy formatted. If your editor discards formatting, download Word instead. Print to PDF to preserve rendered equations.'))]
    headline=t('اضبط اتجاه العربية<br><em>في محادثاتك</em>','Arabic that reads<br><em>right to left</em>')
    lead=t('اقرأ واكتب بالعربية في ChatGPT وGemini وClaude. حافظ على ترتيب الكلمات الإنجليزية والأكواد، وانقل ردودك إلى Word.','Read and write Arabic in ChatGPT, Gemini and Claude. Keep English and code in order, then copy your reply to Word.')
    hero=f'''<section class="hero"><div class="wrap hero-inner">
      <div class="intro"><div class="product"><span></span> {t('إضافة RTL Free المجانية','Free Chrome extension · RTL Free')}</div>
      <h1>{headline}</h1><p>{lead}</p>
      <div class="hero-actions" id="install">{install(en)}<a class="cta try" href="#app">{t('جرّب بنصّك الآن','Try your own text')}{glyph('down')}</a></div>
      <small>{glyph('lock')}{t('بدون تسجيل · معالجة محلية في متصفحك','No sign-up · Processed in your browser')}</small></div>
      <div class="demo">
        <div class="mock-head"><b>{glyph('spark')}{t('مثال من محادثة','Example reply')}</b>
        <div class="compare"><button data-side="before" aria-pressed="false">{t('قبل','Before')}</button><button data-side="after" aria-pressed="true">{t('بعد','After')}</button></div></div>
        <div class="mock-body" id="preview" dir="rtl" lang="ar">
        <p>لتشغيل المشروع، افتح <mark>Terminal</mark> ثم نفّذ الأمر التالي.</p>
        <div class="snippet" dir="ltr"><span>npm</span> run dev<i aria-hidden="true">⌘</i></div>
        <p>افتح الموقع على <bdi>localhost:3000</bdi>.<br>هل ظهرت صفحة <mark>Welcome</mark>؟</p>
        </div><div class="mock-bottom">{glyph("check")}<span id="state">{t('العربية من اليمين، والكود من اليسار','Arabic flows right to left. Code stays left to right.')}</span></div>
      </div></div></section>'''
    features=[
      (t('اتجاه لكل فقرة','Direction by paragraph'),t('تتبّع الرد أثناء الكتابة، مع الحفاظ على كتلة الكود في اتجاهها.','Follow streaming replies while keeping code left to right.')),
      (t('قراءة تناسبك','Your reading preferences'),t('خصّص خط المحادثة وحجم النص وتباعد الأسطر لكل موقع تختاره.','Set the font, size and spacing for each site you enable.')),
      (t('من المحادثة إلى المستند','From chat to document'),t('حوّل عناوين Markdown والجداول إلى مستند يمكنك تعديله، أو اطبعها مع المعادلات.','Turn Markdown and tables into an editable document or print with equations.'))]
    rows=''.join(f'<div><h3>{a}</h3><p>{b}</p></div>' for a,b in features)
    detail=f'''<section id="features" class="wrap feature"><div><h2>{t('كيف تساعدك RTL Free؟','What can RTL Free do?')}</h2>{rows}
    <a class="text-link" href="{store}">{t('عرض الإضافة في متجر Chrome','View on Chrome Web Store')}{glyph('out')}</a></div>
    <div class="shot"><img src="/assets/images/popup-{'en' if en else 'ar'}.png" alt="{t('إعدادات القراءة واتجاه الكتابة في الإضافة','Reading and typing settings in RTL Free')}" width="380" height="570" loading="lazy"></div></section>'''
    answers=''.join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q,a in faq)
    bottom=f'<section class="wrap faq" id="faq"><h2>{t("الأسئلة الشائعة","Frequently asked questions")}</h2><div>{answers}</div></section>'
    page('en/' if en else '',title,desc,hero+workshop(en)+directory(en)+detail+bottom,en,faq=faq)

home();home(True)
for path,name,title,heading,desc,sample,steps in guides:
    tool=path=='rtl-text-fixer/'
    head=f'''<div class="article-top"><div class="wrap"><a href="/">RTLChat</a> / <bdi>{name}</bdi><h1>{heading}</h1><p>{desc}</p>
    <div class="hero-actions"><a href="#app" class="cta try" data-example>جرّب المثال {glyph('down')}</a>{install()}</div></div></div>'''
    article='<article class="wrap prose steps">'+''.join(f'<section><h2>{a}</h2><p>{b}</p></section>' for a,b in steps)+'</article>'
    toolhtml=workshop(False,sample,not tool)
    page(path,title,desc,head+(toolhtml+article if tool else article+toolhtml)+directory(),category='WebPage' if tool else 'Article')
for name,title,desc in [
  ('privacy','سياسة الخصوصية','تعرّف على طريقة معالجة النصوص محليًا وكيفية إدارة المسودة وأذونات مواقع Chrome ومزامنة تفضيلات RTL Free.'),
  ('contact','تواصل معنا','أرسل اقتراحك لفريق RTLChat أو أبلغ عن مشكلة في اتجاه النص والنسخ. استخدم مثالًا خاليًا من البيانات الخاصة.'),
  ('terms','الشروط والأحكام','راجع شروط استخدام أدوات RTLChat لتنظيم النصوص العربية ونسخها وتصديرها، وحدود الاستخدام ومسؤولية مراجعة النتائج.')]:
    body=f'<article class="wrap prose policy"><a href="/">RTLChat</a><h1>{title}</h1>'+read(P/(name+'.fragment'))+'<a class="text-link" href="/#app">فتح أداة تنسيق النصوص</a></article>'
    page(name+'.html',title+' | RTLChat',desc,body,work=False)
write(WEB/'sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'  <url><loc>{base}{slug}</loc></url>\n' for slug in pages)+'</urlset>\n')
write(WEB/'robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'sitemap.xml\n')
print('Built',len(pages),'pages with editor',version)
