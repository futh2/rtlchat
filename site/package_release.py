# -*- coding: utf-8 -*-
"""Package only runtime files. Keep private reports and QA fixtures separate."""
from pathlib import Path
import hashlib,json,sys,shutil,zipfile
from PIL import Image
from bs4 import BeautifulSoup
from urllib.parse import urljoin,urlsplit
from xml.etree import ElementTree as ET
p=Path(__file__).resolve().parent
site=p/'web'
ext=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]).resolve()
ver=json.loads((ext/'manifest.json').read_text('utf8'))['version']
assert ver==json.loads((ext.parent/'package.json').read_text('utf8'))['version']
out.mkdir(parents=True,exist_ok=True)
def package(file,base,paths):
    names=sorted({f.relative_to(base).as_posix() for f in paths if f.is_file()})
    assert all(not n.startswith('.') and not any(x in n.lower() for x in ['backup','search-console','checks/','node_modules','test-runtime','profile/','.env','desktop.ini']) for n in names)
    with zipfile.ZipFile(file,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        for n in names:z.write(base/n,n)
    with zipfile.ZipFile(file) as z:
        assert z.testzip() is None and sorted(z.namelist())==names
        assert all(z.read(n)==(base/n).read_bytes() for n in names)
    print(file.name,len(names),'verified files,',file.stat().st_size,'bytes')
    return set(names)
extzip=out/f'rtl-free-{ver}.zip'
webzip=out/f'rtlchat-web-{ver}.zip'
storezip=out/f'rtl-free-store-assets-{ver}.zip'
sources=out/f'rtlchat-site-source-{ver}.zip'
manifest=json.loads((ext/'manifest.json').read_text('utf8'))
assert not manifest.get('host_permissions')
assert manifest['permissions']==['storage','activeTab','scripting','contextMenus','sidePanel']
extfiles=package(extzip,ext,ext.rglob('*'))
assert {'manifest.json','icons/icon128.png','vendor/marked.js','content.js','_locales/ar/messages.json','_locales/en/messages.json'}<=extfiles
assert 'force-open-shadow.js' not in extfiles
for f in ext.glob('*.html'):
    d=BeautifulSoup(f.read_text('utf8'),'html.parser')
    for x in d.select('script[src],link[href],img[src]'):
        assert (x.get('src') or x.get('href')) in extfiles
paths=[*site.rglob('*.html'),site/'sitemap.xml',site/'robots.txt',site/'assets/css/site.css',site/'assets/js/site.js',site/'assets/js/preview.js',*site.glob('icon*.png'),*site.glob('assets/fonts/*'),*site.glob('assets/images/rtlchat-icon-*.png'),*site.glob('assets/images/popup-*.png'),site/'assets/images/rtlchat-share-v2.jpg',*site.glob('assets/editor/**/*')]
webfiles=package(webzip,site,paths)
for f in site.rglob('*.html'):
    slug=f.relative_to(site).as_posix().removesuffix('index.html')
    d=BeautifulSoup(f.read_text('utf8'),'html.parser')
    for tag in d.select('[src],link[href],a[href],meta[property="og:image"],meta[name="twitter:image"]'):
        ref=tag.get('src') or tag.get('href') or tag.get('content')
        loc=urlsplit(urljoin('https://rtlchat.com/'+slug,ref))
        if loc.hostname!='rtlchat.com':continue
        name=loc.path.lstrip('/')
        assert name+('index.html' if loc.path.endswith('/') else '') in webfiles,(name,ref)
assert Image.open(site/'assets/images/rtlchat-share-v2.jpg').size==(1200,630)
assert (out/'store').is_dir()
for f in (out/'store').glob('*.png'): assert Image.open(f).size==(1280,800)
package(storezip,out/'store',list((out/'store').glob('*.png'))+list((out/'store').glob('listing-*.md')))
package(sources,p,paths+list(p.glob('*.py'))+list(p.glob('*.fragment'))+[p/'guides.json',p/'README.md'])
shutil.copyfile(extzip,ext.parent/'rtl-free-latest.zip')
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
(out/'SHA256SUMS.txt').write_text(''.join(sha(f)+'  '+f.name+'\n' for f in (extzip,webzip,storezip,sources)),encoding='ascii')
print('Verified outputs for',ver)
