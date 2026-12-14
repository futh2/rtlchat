"""Check the assembled static site, with no requests to production."""
from pathlib import Path
import json, re
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree as ET
from bs4 import BeautifulSoup
root=Path(__file__).resolve().parent / 'web'
base='https://rtlchat.com/'
pages={f.relative_to(root).as_posix().removesuffix('index.html'):BeautifulSoup(f.read_text('utf8'),'html.parser') for f in root.rglob('*.html')}
expected={'','en/','chatgpt-rtl.html','gemini-rtl.html','claude-rtl/','ai-studio-rtl/','arabic-rtl-fix/','rtl-text-fixer/','chatgpt-to-word/','markdown-to-word/','privacy.html','contact.html','terms.html'}
assert expected==set(pages),expected.symmetric_difference(pages)
assert {base+x for x in pages}=={i.text for i in ET.parse(root/'sitemap.xml').iterfind('.//{*}loc')}
assert len(set(d.title.text for d in pages.values()))==len(pages)
assert len(set(d.select_one('meta[name=description]')['content'] for d in pages.values()))==len(pages)
linked=set()
for slug,d in pages.items():
    url=base+slug
    assert d.main and len(d.select('h1'))==1 and d.select_one('link[rel=canonical]')['href']==url,slug
    assert len(d.select('[id]'))==len({x['id'] for x in d.select('[id]')}),slug
    for x in d.select('script[type="application/ld+json"]'): assert json.loads(x.string)['@graph']
    assert d.select_one('meta[property="og:image"]') and d.select_one('meta[name="twitter:card"]')
    assert all(x.has_attr('width') and x.has_attr('height') and x.has_attr('alt') for x in d.select('img'))
    for x in d.select('a[href],link[href],img[src],script[src],meta[property="og:image"],meta[name="twitter:image"]'):
        u=urlsplit(urljoin(url,x.get('href') or x.get('src') or x.get('content')))
        if u.hostname!='rtlchat.com': continue
        path=u.path.lstrip('/')
        if x.name=='a':
            assert path in pages,(slug,path)
            if u.fragment: assert pages[path].find(id=u.fragment),(slug,path,u.fragment)
            if not slug:linked.add(path)
        else: assert path in pages or (root/path).is_file(),(slug,path)
    if d.select_one('.workbox'): assert d.select_one('#copyRich') and d.select_one('#downloadWord')
    assert '1.1.3' not in str(d)
assert set(pages)<=linked,set(pages)-linked
for css in root.rglob('*.css'):
    if css.name=='styles.css': continue
    for u in re.findall(r'url\(([^)]+)\)',css.read_text('utf8')):
        u=u.strip('"\'')
        if not u.startswith('data:'): assert (css.parent/u).is_file(),u
print(len(pages),'pages validated, including fragments, canonical URLs, metadata, schema, sitemap, fonts and images')
