"""Measure DOM work in Chromium. No remote pages or user conversations."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, statistics, sys
source=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'rtl-free-v1.1'/'content.js'
js=source.read_text(encoding='utf8')
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page()
    page.route('http://127.0.0.1/**',lambda r:r.fulfill(content_type='text/html',body='<!doctype html><meta charset="utf-8"><main></main>'))
    page.goto('http://127.0.0.1/')
    page.evaluate("""()=>{
        const noop=()=>{}
        window.chrome ??= {}
        window.chrome.storage={sync:{get:async key=>({[key]:{enabledSites:[location.hostname]}})},onChanged:{addListener:noop}}
        window.chrome.runtime={onMessage:{addListener:cb=>window.handle=cb}}
        document.querySelector('main').innerHTML=Array.from({length:1000},(_,i)=>
          '<article><p>افتح <b>Settings</b> ثم اختر الإصدار v2.1 في الخطوة '+i+'.</p><pre><code>let n = '+i+'</code></pre><p>النتيجة الآن</p></article>').join('')
    }""")
    result=page.evaluate("""async source=>{
        const start=performance.now()
        ;(0,eval)(source)
        await Promise.resolve()
        const firstScan=performance.now()-start
        const initial=[], updates=[]
        for(let i=0;i<5;i++){
            const t=performance.now()
            await new Promise(resolve=>handle({type:'rtlfree:rescan'},null,resolve))
            initial.push(performance.now()-t)
        }
        const count=document.querySelectorAll('article p[data-rtlfree="rtl"]').length
        const tail=document.querySelector('article:last-child p:last-child')
        if(count!==2000) throw Error('Incomplete scan '+count)
        // Time the mutation through frame completion separately from synchronous rescans.
        const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
        await frame()
        for(let i=0;i<60;i++){
            const t=performance.now()
            tail.firstChild.data=i%2?'النتيجة تتحدث الآن '+i:'Streamed text '+i
            await Promise.resolve()
            await frame()
            if((tail.dir==='rtl')!==Boolean(i%2)) throw Error('Stale direction on frame '+i)
            updates.push(performance.now()-t)
        }
        return {firstScan,initial,updates}
    }""",js)
    def stats(values):
        return {'median_ms':round(statistics.median(values),2),'max_ms':round(max(values),2)}
    print(json.dumps(dict(browser=browser.version,messages=1000,paragraphs=2000,first_scan_ms=round(result['firstScan'],2),full_reapply_5=stats(result['initial']),update_including_frame_60=stats(result['updates']))))
    browser.close()
