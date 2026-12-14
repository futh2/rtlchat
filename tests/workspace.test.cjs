const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),{JSDOM}=require('jsdom');
const root='rtl-free-v1.1/';
function render(t,s) {
  const {window:w}=new JSDOM(fs.readFileSync(root+'sidepanel.html','utf8'),{url:'https://example.test',runScripts:'outside-only'});
  t.after(()=>w.close());
  for (const script of [...w.document.scripts]) w.eval(fs.readFileSync(root+script.getAttribute('src'),'utf8'));
  const input=w.document.querySelector('#input');
  input.value=s;
  input.dispatchEvent(new w.Event('input'));
  return [w,w.document.querySelector('#output')];
}
test('prices and query strings stay in Arabic paragraphs, only URL is isolated',t=>{
  const [,out]=render(t,'السعر = 100 ريال\nافتح https://example.com/?id=42 الآن');
  assert.equal(out.querySelector('pre'),null);
  assert.equal(out.querySelector('p').dir,'rtl');
  assert.equal(out.querySelector('a').dir,'ltr');
});
test('different languages can alternate on adjacent lines',t=>{
  const [,out]=render(t,'نص عربي\nOpen Settings');
  assert.deepEqual([...out.querySelectorAll('p')].map(x=>x.dir),['rtl','ltr']);
});
test('code fences preserve content, spacing, direction and blank lines',t=>{
  const [,out]=render(t,'~~~js\n// تعليق عربي\n\n  const n = 42;\n~~~');
  assert.equal(out.querySelector('pre').dir,'ltr');
  assert.equal(out.querySelector('code').textContent.trimEnd(),'// تعليق عربي\n\n  const n = 42;');
});
test('recognizes raw code, price is still a sentence',t=>{
  const [,out]=render(t,'const val = 100;\nالسعر = 100 ريال');
  assert.equal(out.querySelector('pre').textContent.trim(),'const val = 100;');
  assert.equal(out.querySelector('p').dir,'rtl');
});
test('no active html, tracking images, unsafe URLs or executable code',t=>{
  const [,out]=render(t,'<img src="https://example.test/pixel" onerror="alert(1)">\n\n[تجربة](javascript:void)\n<script>bad()</script>\n\n![صورة](https://example.test/test)');
  assert.equal(out.querySelector('img,iframe,script,object,[onerror],a[href^=javascript]'),null);
});
test('headings lists tables inline code and math survive cleanup and export',t=>{
  const [w,out]=render(t,'## فصل\n\n- بند **مهم**\n- بند آخر\n\n| اسم | عدد |\n|---|---|\n| منتج | 3 |\n\nمثال $x^2$');
  for (const tag of ['h2','li','strong','td','.katex']) assert.ok(out.querySelector(tag),tag);
  const bytes=w.RTLDocx.create(out);
  const zip=w.fflate.unzipSync(bytes);
  const xml=new w.DOMParser().parseFromString(w.fflate.strFromU8(zip['word/document.xml']),'application/xml');
  assert.equal(xml.querySelector('parsererror'),null);
  assert.ok(xml.getElementsByTagName('w:bidi').length);
  assert.equal(xml.getElementsByTagName('w:tbl').length,1);
  assert.match(xml.documentElement.textContent,/فصل/);
});
test('drafts are opt-in and can be deleted',t=>{
  const [w]=render(t,'مسودة خاصة');
  const $=id=>w.document.getElementById(id);
  assert.equal(w.localStorage.length,0);
  $('saveDraft').click();
  assert.equal(w.localStorage.length,1);
  $('clearBtn').click();
  $('restoreDraft').click();
  assert.equal($('input').value,'مسودة خاصة');
  $('deleteDraft').click();
  assert.equal(w.localStorage.length,0);
});
test('explicit writing direction in Word for Arabic and code',t=>{
  const [w,out]=render(t,'مرحبا\n\n~~~js\nconst n = 1;\n~~~');
  const xml=w.fflate.strFromU8(w.fflate.unzipSync(w.RTLDocx.create(out))['word/document.xml']);
  assert.match(xml,/<w:bidi\/>.*?<w:jc w:val="left"/);
  assert.doesNotMatch(xml,/<w:jc w:val="right"/);
  assert.match(xml,/<w:bidi w:val="0"\/>/);
  assert.match(xml,/<w:rtl w:val="0"\/>/);
});
test('common formulas export as native equations',t=>{
  const [w,out]=render(t,'مساحة $A=\\pi r^2$ ومثال $\\frac{1}{x}$');
  const xml=w.fflate.strFromU8(w.fflate.unzipSync(w.RTLDocx.create(out))['word/document.xml']);
  assert.match(xml,/<m:oMath>/);
  assert.match(xml,/<m:sSup>/);
  assert.match(xml,/<m:f>/);
});
test('math-like code stays literal',t=>{
  const [,out]=render(t,'~~~js\nlet total = 5; // مثال $x^2$\n~~~');
  assert.equal(out.querySelector('code').textContent.trim(),'let total = 5; // مثال $x^2$');
  assert.equal(out.querySelector('.katex'),null);
});
