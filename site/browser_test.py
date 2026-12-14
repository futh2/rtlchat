# -*- coding: utf-8 -*-
from pathlib import Path
from urllib.parse import urlsplit, unquote
from uuid import uuid4
import os,sys,threading,functools
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from xml.etree import ElementTree as ET
import fitz
from docx import Document
P=Path(__file__).resolve().parent
web=P/'web'
out=Path(sys.argv[1]).resolve()
out.mkdir(exist_ok=True,parents=True)
class Serve(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
httpd=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Serve,directory=str(web)))
threading.Thread(target=httpd.serve_forever,daemon=True).start()
base='https://rtlchat.com' if '--live' in sys.argv[2:] else 'http://127.0.0.1:'+str(httpd.server_port)
pages=[e.text.split('.com',1)[1] for e in ET.parse(web/'sitemap.xml').iterfind('.//{*}loc')]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    ctx=browser.new_context(viewport={'width':1280,'height':720},permissions=['clipboard-read','clipboard-write'])
    page=ctx.new_page()
    page.set_default_timeout(20000 if base.startswith('https:') else 5000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
    marker=uuid4().hex
    cdn=set()
    def check_request(r):
        if not r.url.startswith('http'):return
        if marker in unquote(r.url+' '+(r.post_data or '')+' '+str(r.headers)):
            errors.append('editor text in an HTTP request')
        target=urlsplit(r.url)
        if base.startswith('https:') and (
            (r.url.startswith('https://static.cloudflareinsights.com/beacon.min.js/') and r.method=='GET')
            or (r.url.startswith(base+'/cdn-cgi/rum') and r.method=='POST')
        ):
            cdn.add((r.method,target.hostname,target.path[:20]))
        elif not r.url.startswith(base+'/') or r.method!='GET':
            errors.append('unexpected request '+r.method+' '+target.hostname+target.path)
    page.on('request',check_request)
    def visit(path):
        page.goto(base+path,wait_until='load')
        page.evaluate('document.fonts.ready')
    def shot(file):page.screenshot(path=str(out/(file+'.png')),animations='disabled')
    def size(w,h):page.set_viewport_size(dict(width=w,height=h))
    def fit(path):
        width=page.evaluate('document.documentElement.scrollWidth-innerWidth')
        assert width<=1,(path,width)
    try:
        visit('/')
        page.wait_for_load_state('networkidle')
        shot('desktop')
        assert page.locator('.hero .install').bounding_box()['y']+54<720
        assert 'ddblkikoaiihedkkhjklnlmheffpehgf' in page.locator('.hero .install').get_attribute('href')
        page.locator('[data-side=before]').click()
        assert page.locator('#preview').get_attribute('dir')=='ltr'
        page.locator('[data-side=after]').click()
        assert page.locator('#preview').get_attribute('dir')=='rtl'
        size(390,844);shot('mobile')
        assert page.locator('.hero .try').bounding_box()['x']>page.locator('.hero .install').bounding_box()['x']
        page.locator('.hero .try').click()
        page.locator('#input').fill('السعر = 100 ريال\n\nافتح https://example.com/?id=42 هنا\n\nEnglish paragraph '+marker)
        assert page.locator('#output pre').count()==0
        assert page.locator('#output p[dir=rtl]').count()==2
        page.locator('#clearBtn').click()
        page.locator('#sample').click()
        page.locator('#output .katex').wait_for()
        page.locator('#copyRich').click()
        page.wait_for_function("document.querySelector('#toast').innerText.includes('تم النسخ')")
        types=page.evaluate("async()=> (await navigator.clipboard.read())[0].types")
        assert set(types)>={'text/html','text/plain'},types
        html=page.evaluate("async()=> (await (await navigator.clipboard.read())[0].getType('text/html')).text()")
        assert '<table' in html and 'dir="rtl"' in html and '<pre' in html
        fit('rich output')
        with page.expect_download() as d:page.locator('#downloadWord').click()
        d.value.save_as(str(out/'workspace.docx'))
        doc=Document(out/'workspace.docx')
        assert len(doc.tables)==1 and doc.tables[0].cell(1,1).text=='42'
        page.locator('#expand').click()
        page.keyboard.press('Escape')
        assert not page.locator('.focus-mode').count()
        page.locator('.wdrafts summary').click()
        page.locator('#saveDraft').click()
        page.reload(wait_until='networkidle')
        page.locator('.wdrafts summary').click()
        page.locator('#restoreDraft').click()
        page.locator('#output .katex').wait_for()
        page.locator('#deleteDraft').click()
        page.locator('.wdrafts summary').click()
        size(1280,850)
        page.locator('#app').evaluate("el=>el.scrollIntoView({behavior:'instant'})")
        shot('workspace')
        page.pdf(path=str(out/'workspace.pdf'),format='A4',print_background=True)
        with fitz.open(out/'workspace.pdf') as pdf:
            body=''.join(page.get_text() for page in pdf)
            assert 'total' in body and '42' in body and 'Chrome' not in body and 'support@' not in body,(len(pdf),body[:180])
        print('PASS rich clipboard, draft, DOCX, PDF output')
        for path in pages:
            for w,h in [(1280,780),(390,844),(320,740),(768,1024)]:
                size(w,h)
                if w==1280:visit(path)
                page.evaluate('document.fonts.ready')
                fit(path+str(w))
                if path=='/en/' and w==1280:shot('english')
            if page.locator('[data-example]').count():
                page.locator('[data-example]').click()
                assert page.locator('#input').input_value()
                assert page.locator('#output').inner_text().strip()
                if 'gemini' in path: assert page.locator('#output pre').count()==1
            print('PASS',path)
        size(1280,720)
        visit('/#tool')
        assert page.locator('#app').is_visible()
        page.goto((web/'index.html').as_uri(),wait_until='networkidle')
        page.locator('#sample').click()
        assert page.locator('#output table').count()==1
        page.locator('a.language').click()
        page.locator('html[lang=en]').wait_for()
        print('PASS offline preview and language navigation')
        if cdn:print('Hosting requests:',sorted(cdn))
        print('errors:',errors[:8])
        assert not errors
    finally:
        browser.close()
        httpd.shutdown()
