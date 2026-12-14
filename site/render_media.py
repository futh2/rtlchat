# -*- coding: utf-8 -*-
"""Render the local website's share card and store previews with the shipping UI."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
import sys,threading,functools
P=Path(__file__).resolve().parent
web=P/'web'
out=Path(sys.argv[1]).resolve()
out.mkdir(exist_ok=True,parents=True)
class Serve(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Serve,directory=str(web)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    page=browser.new_page(viewport={'width':1200,'height':630})
    def snap(path):
        page.evaluate('document.fonts.ready')
        page.screenshot(path=str(path),animations='disabled')
    try:
        for lang in ['ar','en']:
            page.goto(base+('/' if lang=='ar' else '/en/'),wait_until='networkidle')
            page.set_viewport_size(dict(width=1200,height=630))
            page.add_style_tag(content=""".sitebar nav,.sitebar .actions,.hero-actions{display:none}.hero-inner{height:548px;padding-block:40px}.intro small{margin-top:24px}
            .sitebar .wrap:after{content:"rtlchat.com";font:800 22px Manrope;color:#126d60}""")
            if lang=='ar':snap(web/'assets/images/rtlchat-share-v2.jpg')
            page.set_viewport_size(dict(width=1280,height=800))
            page.evaluate("""()=>{document.querySelector('.hero').remove();document.querySelectorAll('main > :not(#app)').forEach(e=>e.remove());document.querySelector('footer').remove()}""")
            page.add_style_tag(content="""#app{padding:25px 0;min-height:718px}.sec-head p,.whint{display:none}.woutput,.workbox textarea{height:358px}.workbox{font-size:16px}""")
            page.locator('#sample').click()
            snap(out/(lang+'-01-workspace.png'))
            page.goto(base+('/' if lang=='ar' else '/en/'),wait_until='networkidle')
            page.evaluate("""()=>{document.querySelector('.sitebar .actions').remove(); document.querySelector('.sitebar nav').remove();
              document.querySelector('.feature img').loading='eager';document.querySelector('.feature img').decode();
              document.querySelectorAll('main > :not(#features)').forEach(e=>e.remove());document.querySelector('footer').remove()}""")
            page.add_style_tag(content=""".feature{height:718px;padding-block:36px}.feature .text-link{display:none}.feature h2{font-size:44px}.feature p{font-size:20px}.feature h3{font-size:26px}.shot{max-height:650px;padding:30px}.shot img{width:380px}.sitebar .wrap:after{content:"rtlchat.com";font:800 22px Manrope;color:#126d60}""")
            page.evaluate('document.querySelector(".feature img").decode()')
            snap(out/(lang+'-02-settings.png'))
        print('Share image and four store screenshots generated.')
    finally:
        browser.close()
        server.shutdown()
