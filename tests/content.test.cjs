const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const source = fs.readFileSync(path.join(__dirname, '../rtl-free-v1.1/content.js'), 'utf8');
const key = 'rtlfree_settings';
const settle = () => new Promise(resolve => setTimeout(resolve, 100));

async function page(t, html, preferences = {}) {
  const { window } = new JSDOM('<!doctype html><body>' + html, {
    url: 'https://chat.example.test/', runScripts: 'outside-only', pretendToBeVisual: true
  });
  t.after(() => window.close());
  const doc = window.document;
  const el = selector => doc.querySelector(selector);
  const shadow = el('chat-message')?.attachShadow({ mode: 'open' });
  if (shadow) shadow.innerHTML = '<p dir="auto" style="margin-left:8px">رسالة عربية</p>';
  let prefs = { enabledSites: ['chat.example.test'], ...preferences };
  const subscribers = new Set();
  window.chrome = {
    storage: {
      sync: { async get(_keys, cb) {
        const data = { [key]: structuredClone(prefs) };
        cb?.(data);
        return data;
      } },
      onChanged: { addListener: fn => subscribers.add(fn) }
    },
    runtime: { onMessage: { addListener() {} } }
  };
  const timers = [];
  window.setInterval = fn => timers.push(fn);
  window.requestIdleCallback = fn => window.setTimeout(() => fn({ timeRemaining: () => 50 }), 0);
  window.cancelIdleCallback = id => window.clearTimeout(id);
  window.eval(source);
  await settle();
  async function configure(next) {
    const oldValue = prefs;
    prefs = { ...oldValue, ...next };
    for (const fn of subscribers) fn({ [key]: { oldValue, newValue: prefs } }, 'sync');
    await settle();
  }
  return { doc, el, shadow, configure, timers };
}

test('only enabled sites receive Arabic direction corrections', async t => {
  const { el, configure } = await page(t, '<p>فقرة عربية</p>', { enabledSites: ['other.test'] });
  assert.equal(el('p').dir, '');
  await configure({ enabledSites: ['chat.example.test'] });
  assert.equal(el('p').dir, 'rtl');
});

for (const [label, markup, expected] of [
  ['nested syntax token', '<pre><code><span>v12 // تعليق</span></code></pre>', 'v12 // تعليق'],
  ['nested link label', '<a href="/v12"><span>رابط 123</span></a>', 'رابط 123'],
  ['editable message', '<div contenteditable="true"><span>مسودة 123</span></div>', 'مسودة 123']
]) {
  test('number conversion preserves ' + label, async t => {
    const { el } = await page(t, markup, { convertNumerals: 'hindi' });
    assert.equal(el('span').textContent, expected);
    if (label === 'nested syntax token') assert.notEqual(el('span').dir, 'rtl');
  });
}

test('autoDetect off leaves new Arabic paragraphs alone', async t => {
  const { doc, el } = await page(t, '', { autoDetect: false });
  doc.body.insertAdjacentHTML('beforeend', '<p>فقرة عربية</p>');
  await settle();
  assert.notEqual(el('p').dir, 'rtl');
  assert.notEqual(el('p').style.direction, 'rtl');
});

test('streamed replacement of Arabic by English removes forced direction', async t => {
  const { el } = await page(t, '<p>رد عربي</p>');
  const p = el('p');
  assert.equal(p.dir, 'rtl');
  p.firstChild.data = 'English response';
  await settle();
  assert.notEqual(p.dir, 'rtl');
  assert.notEqual(p.style.direction, 'rtl');
  assert.notEqual(p.style.textAlign, 'right');
});

test('disabling restores existing inline styles and direction over repeated toggles', async t => {
  const { el, configure } = await page(t,
    '<p dir="auto" style="text-align:center!important;margin-right:4px;padding-left:11px">عربي</p>');
  for (let cycle = 0; cycle < 2; cycle++) {
    if (cycle) await configure({ enabledSites: ['chat.example.test'] });
    await configure({ enabledSites: [] });
    const p = el('p');
    assert.equal(p.dir, 'auto');
    assert.equal(p.style.textAlign, 'center');
    assert.equal(p.style.getPropertyPriority('text-align'), 'important');
    assert.equal(p.style.marginRight, '4px');
    assert.equal(p.style.paddingLeft, '11px');
  }
});

test('disabling restores original numerals without overwriting later site edits', async t => {
  const { el, configure } = await page(t,
    '<p>السعر 123 ريال</p><p id="updated">العدد 456</p>', { convertNumerals: 'hindi' });
  el('#updated').textContent = 'New content';
  await configure({ enabledSites: [] });
  assert.equal(el('p').textContent, 'السعر 123 ريال');
  assert.equal(el('#updated').textContent, 'New content');
});

test('disabling clears automatic input direction but respects explicit attributes', async t => {
  const { el, configure } = await page(t, '<input><textarea dir="ltr"></textarea>');
  assert.equal(el('input').dir, 'auto');
  await configure({ enabledSites: [] });
  assert.equal(el('input').hasAttribute('dir'), false);
  assert.equal(el('textarea').dir, 'ltr');
});

test('disabling restores open shadow-root content and removes injected style tags', async t => {
  const { shadow, configure } = await page(t, '<chat-message></chat-message>');
  await configure({ enabledSites: [] });
  assert.equal(shadow.querySelector('p').dir, 'auto');
  assert.equal(shadow.querySelector('p').style.marginLeft, '8px');
  assert.equal(shadow.querySelectorAll('style').length, 0);
});

test('idle periodic callbacks do not rescan the document tree', async t => {
  const { doc, timers } = await page(t, '<p>نص ثابت</p>');
  let scans = 0;
  const query = doc.querySelectorAll.bind(doc);
  doc.querySelectorAll = selector => {
    if (selector === '*') scans++;
    return query(selector);
  };
  for (const tick of timers) tick();
  await settle();
  assert.equal(scans, 0);
});
test('field mode restores the original direction',async t=>{
  const {el,configure}=await page(t,'<textarea dir="ltr"></textarea>',{inputDirection:'rtl'});
  assert.equal(el('textarea').dir,'rtl');
  await configure({enabledSites:[]});
  assert.equal(el('textarea').dir,'ltr');
});
test('protected nodes added after the first scan remain unchanged',async t=>{
  const {el}=await page(t,'<code></code><div contenteditable="true"></div><a href="#"></a>',{convertNumerals:'hindi'});
  for(const host of ['code','div','a']) el(host).innerHTML='<span>رد 123</span>';
  await settle();
  for(const host of ['code','div','a']) assert.equal(el(host).textContent,'رد 123');
});
