"""Exercise the unpacked extension against an isolated local fixture, no user profile."""
import sys,json,tempfile,shutil,os
from pathlib import Path
from playwright.sync_api import sync_playwright
src=Path(__file__).resolve().parents[1]/'rtl-free-v1.1'
out=Path(sys.argv[1]).resolve()
out.mkdir(exist_ok=True,parents=True)
def run(p, fixture):
  with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as temp:
    temp=Path(temp)
    ext=src
    if fixture:
        ext=temp/'extension'
        shutil.copytree(src,ext)
        m=json.loads((ext/'manifest.json').read_text(encoding='utf8'))
        m['host_permissions']=['http://127.0.0.1/*']
        (ext/'manifest.json').write_text(json.dumps(m),encoding='utf8')
    browser=p.chromium.launch_persistent_context(str(temp/'profile'),headless=True,channel='chromium',
        args=[f'--disable-extensions-except={ext}',f'--load-extension={ext}','--no-first-run'])
    try:
        worker=browser.service_workers[0] if browser.service_workers else browser.wait_for_event('serviceworker',timeout=8000)
        url=worker.url.rsplit('/',1)[0]+'/'
        errors=[]
        page=browser.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(10000)
        page.set_viewport_size(dict(width=380,height=570))
        if fixture:
            page.route('http://127.0.0.1/**',lambda route:route.fulfill(body='<!doctype html><meta charset="utf-8"><p id="message" style="text-align:center">العدد 123</p><pre><code><span>v12 // تعليق</span></code></pre><input>',content_type='text/html'))
            worker.evaluate("""async()=>chrome.storage.sync.set({rtlfree_settings:{enabledSites:['127.0.0.1'],convertNumerals:'hindi'}})""")
            result=worker.evaluate("""async()=>chrome.scripting.getRegisteredContentScripts()""")
            for _ in range(20):
                if result:break
                page.wait_for_timeout(80)
                result=worker.evaluate("""async()=>chrome.scripting.getRegisteredContentScripts()""")
            assert len(result)==1,result
            page.goto('http://127.0.0.1/fixture',wait_until='networkidle')
            page.locator('p[dir=rtl]').wait_for()
            assert page.locator('code').text_content()=='v12 // تعليق'
            assert '١٢٣' in page.locator('p').text_content()
            page.evaluate("document.querySelector('p').firstChild.data='Only English now.'")
            page.locator('p:not([dir])').wait_for()
            worker.evaluate("async()=>chrome.storage.sync.set({rtlfree_settings:{enabledSites:[]}})")
            page.locator('input:not([dir])').wait_for()
            assert page.locator('p').evaluate('p=>p.style.textAlign')=='center'
            print('PASS local-only permission fixture / registration, replies, code, disable')
        else:
            page.goto(url+'options.html',wait_until='networkidle')
            assert page.locator('[data-version]').first.inner_text()=='v2.0.0'
            page.locator('#localeBtn').click()
            page.locator('html[lang=en]').wait_for()
            page.get_by_text('Automatic direction',exact=True).wait_for()
            page.locator('#localeBtn').click()
            page.locator('html[lang=ar]').wait_for()
            # Example hostname for the settings screenshot, no remote requests.
            page.route('https://chatgpt.com/**',lambda route:route.fulfill(body='<p>Local test only</p>',content_type='text/html'))
            page.goto(url+'popup.html',wait_until='networkidle')
            await_tab=browser.new_page()
            await_tab.route('https://chatgpt.com/**',lambda route:route.fulfill(body='<p>Local test only</p>',content_type='text/html'))
            await_tab.goto('https://chatgpt.com/')
            page.bring_to_front()
            worker.evaluate("""async()=>chrome.storage.sync.set({rtlfree_settings:{enabledSites:['chatgpt.com'],siteProfiles:{'chatgpt.com':{readingMode:true}}}})""")
            for lang in ['ar','en']:
                # Mock only tab metadata, as an extension tab does not itself grant activeTab.
                page.add_init_script("""chrome.tabs.query=async()=>[{id:10,url:"https://chatgpt.com/"}]""")
                page.goto(url+'popup.html',wait_until='networkidle')
                if lang=='en':
                    page.locator('#localeBtn').click()
                    page.locator('html[lang=en]').wait_for()
                page.locator('body.state-on').wait_for()
                assert page.locator('#readingMode').is_checked()
                page.evaluate("Promise.all(document.getAnimations().map(a=>a.finished))")
                page.screenshot(path=str(out/f'popup-{lang}.png'),animations='disabled')
            page.goto(url+'sidepanel.html',wait_until='networkidle')
            page.locator('#sample').click()
            page.locator('#output table').wait_for()
            assert page.locator('#output .katex').count()==1
            with page.expect_download() as d: page.locator('#downloadWord').click()
            d.value.save_as(str(out/'extension.docx'))
            page.locator('.wdrafts summary').click()
            page.locator('#saveDraft').click()
            page.locator('#clearBtn').click()
            page.locator('#restoreDraft').click()
            assert page.locator('textarea').input_value()
            page.locator('#deleteDraft').click()
            tab_id=page.evaluate("async()=> (await chrome.tabs.getCurrent()).id")
            worker.evaluate("async id=>chrome.storage.session.set({['selection:'+id]:'تحديد مستقل 42'})",tab_id)
            page.goto(url+'options.html',wait_until='domcontentloaded')
            page.goto(url+'sidepanel.html#selection',wait_until='networkidle')
            assert page.locator('#input').input_value()=='تحديد مستقل 42'
            assert worker.evaluate("async id=>!(('selection:'+id) in await chrome.storage.session.get(null))",tab_id)
            print('PASS selection delivered to its destination tab only and cleared')
            print('PASS release extension / worker, settings, locales, popup, document, local draft')
        assert not errors,errors
    finally:
        browser.close()
with sync_playwright() as p:
    run(p,False)
    run(p,True)
