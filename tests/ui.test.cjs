const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('fs'),{JSDOM}=require('jsdom');
const read=f=>fs.readFileSync('rtl-free-v1.1/'+f,'utf8');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
test('background registration avoids page-world hooks, offers isolated selection formatting',()=>{
  const js=read('background.js');
  assert.doesNotMatch(js,/world:\s*'MAIN'|force-open-shadow|matchAboutBlank/);
  assert.match(js,/rtlfree-selection/);
});
test('saved overrides do not overwrite other origins or global defaults',async t=>{
  const {window:w}=new JSDOM(read('popup.html'),{url:'https://extension.test',runScripts:'outside-only'});
  t.after(()=>w.close());
  const $=id=>w.document.getElementById(id);
  let data={rtlfree_settings:{enabledSites:['one.test'],fontSize:95,siteProfiles:{'two.test':{fontSize:90}}}};
  w.chrome={runtime:{getManifest:()=>({version:'2.0.0'}),sendMessage:async()=>({ok:true})},
    tabs:{query:async()=>[{id:5,url:'https://one.test/'}]},permissions:{contains:async()=>true},
    storage:{sync:{get:async(k,cb)=>{cb?.(structuredClone(data));return structuredClone(data)},set:async(val,cb)=>{data=structuredClone(val);cb?.()}},local:{get:async()=>({})}}};
  for (const s of w.document.scripts) w.eval(read(s.getAttribute('src')));
  await wait(35);
  const change=(id,val,type='change')=>{const el=$(id);el.value=val;el.dispatchEvent(new w.Event(type))};
  change('scope','site'); await wait(35);
  change('fontSize','130','input');
  change('inputDirection','rtl'); await wait(280);
  const settings=data.rtlfree_settings;
  assert.equal(settings.fontSize,95); assert.equal(settings.siteProfiles['one.test'].fontSize,130);
  assert.equal(settings.siteProfiles['one.test'].inputDirection,'rtl');
  assert.deepEqual(settings.siteProfiles['two.test'],{fontSize:90});
  change('scope','all');await wait(40);
  assert.equal($('fontSize').value,'95');
  $('resetSite').click();await wait(100);
  assert.equal(data.rtlfree_settings.siteProfiles['one.test'],undefined);
});
test('English and Arabic product locales, manifest and versions agree',()=>{
  const m=JSON.parse(read('manifest.json'));
  for(const locale of ['ar','en']) assert.ok(JSON.parse(read('_locales/'+locale+'/messages.json')).name.message.includes('RTLChat'));
  assert.equal(m.version,require('../package.json').version);
  assert.doesNotMatch(read('options.html')+read('popup.html'),/1\.1\.\d/);
});
