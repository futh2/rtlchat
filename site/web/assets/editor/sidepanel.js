(() => {
  const $=id=>document.getElementById(id);
  const input=$('input'), output=$('output'), box=input.closest('.workbox');
  const en=document.documentElement.lang==='en', t=(ar,english)=>en?english:ar;
  const draftKey='rtlchat-draft-v2';
  let mode='smart', timer, toastTimer;
  if(en) {
    for(const el of box.querySelectorAll('[data-en]')) el.textContent=el.dataset.en;
    input.placeholder='Paste a reply or Markdown here…';
  }
  function notice(text) {
    $('toast').textContent=text;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>$('toast').textContent='',3500);
  }
  function update() {
    clearTimeout(timer);
    const s=input.value;
    let ready=!!s.trim();
    $('count').textContent=s.length+t(' حرف',' characters');
    output.replaceChildren();
    try {
      if(ready) output.append(RTLFormat.render(s,mode,$('cleanup').checked));
      $('status').textContent=ready?t('جاهز للنسخ','Ready to copy'):t('بانتظار النص','Waiting for text');
    } catch {
      ready=false;
      $('status').textContent=t('تعذّر التنسيق. جرّب مقطعًا أقصر.','Formatting failed. Try a shorter selection.');
    }
    for(const b of box.querySelectorAll('[data-result]')) b.disabled=!ready;
  }
  function fill(text) {
    if(input.value && input.value!==text && !confirm(t('استبدال النص الحالي؟','Replace current text?'))) return;
    input.value=text; update();
  }
  function draftState() {
    let saved=false;
    try { saved=localStorage.getItem(draftKey)!==null; } catch {}
    $('deleteDraft').disabled=$('restoreDraft').disabled=!saved;
  }
  for(const id of ['saveDraft','deleteDraft','restoreDraft']) $(id).onclick=()=>{
    try {
      if(id==='saveDraft') localStorage.setItem(draftKey,input.value);
      if(id==='deleteDraft') localStorage.removeItem(draftKey);
      if(id==='restoreDraft') fill(localStorage.getItem(draftKey)||'');
      draftState();
      notice(id==='deleteDraft'?t('حُذفت المسودة','Draft deleted'):id==='saveDraft'?t('حُفظت على هذا الجهاز','Saved on this device'):t('راجِع النص الحالي','Check your text'));
    } catch {notice(t('التخزين المحلي غير متاح','Local storage is unavailable'));}
  };
  window.addEventListener('storage',draftState);
  input.addEventListener('input',()=>{
    clearTimeout(timer);
    if(input.value.length<12000) return update();
    for(const b of box.querySelectorAll('[data-result]')) b.disabled=true;
    $('status').textContent=t('جارٍ التنسيق…','Formatting…');
    timer=setTimeout(update,180);
  });
  $('cleanup').onchange=update;
  for(const b of box.querySelectorAll('[data-mode]')) b.onclick=()=>{
    mode=b.dataset.mode;
    for(const item of box.querySelectorAll('[data-mode]')) item.setAttribute('aria-pressed',String(item===b));
    update();
  };
  $('pasteBtn').onclick=async()=>{
    try {fill(await navigator.clipboard.readText());} catch {input.focus();notice(t('استخدم أمر اللصق في جهازك','Use your device’s Paste command'));}
  };
  $('clearBtn').onclick=()=>{input.value=''; update(); input.focus();};
  $('sample').onclick=()=>fill('## تقرير الأسبوع\n\nافتح **Settings** ثم اختر الإصدار v2.1.\nPrice = 100 SAR\n\n| البند | العدد |\n| --- | --- |\n| الطلبات | 42 |\n| المراجعات | 12 |\n\nمساحة الدائرة $A = \\pi r^2$\n\n~~~js\nconst total = 42;\n~~~');
  const blob=(data,type)=>new Blob([data],{type});
  async function copy(kind) {
    const text=RTLFormat.plain(output), html=RTLFormat.printable(output);
    try {
      if (kind==='rich') {
        if(!window.ClipboardItem||!navigator.clipboard?.write) {
          await navigator.clipboard.writeText(text);
          notice(t('المتصفح يدعم نسخ النص العادي فقط','Plain text copied. Rich clipboard unavailable.'));
          return;
        }
        await navigator.clipboard.write([new ClipboardItem({'text/html':blob(html,'text/html'),'text/plain':blob(text,'text/plain')})]);
      } else await navigator.clipboard.writeText(kind==='html'?html:text);
      notice(kind==='rich'?t('تم النسخ بالتنسيق','Formatted copy ready'):t('تم النسخ','Copied'));
    } catch {notice(t('تعذّر النسخ. حدّد النص وانسخه يدويًا.','Select the preview and copy manually.'));}
  }
  $('copyHtml').onclick=()=>copy('html');
  $('copyText').onclick=()=>copy('plain');
  $('copyRich').onclick=()=>copy('rich');
  $('downloadWord').onclick=()=>{
    try {
      const url=URL.createObjectURL(blob(RTLDocx.create(output),'application/vnd.openxmlformats-officedocument.wordprocessingml.document'));
      const a=document.createElement('a');
      a.href=url; a.download='RTLChat.docx'; a.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    } catch {notice(t('تعذّر تصدير الملف','Export failed'));}
  };
  $('printPdf').onclick=()=>window.print();
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && box.classList.contains('focus-mode')) $('expand').click();});
  $('expand').onclick=()=>{
    const focused=box.classList.toggle('focus-mode');
    $('expand').setAttribute('aria-pressed',String(focused));
    $('expand').textContent=focused?t('عودة','Exit focus'):t('وضع التركيز','Focus mode');
    document.body.classList.toggle('editor-open',focused);
  };
  // A selection is delivered to this one tab by the extension, without URL parameters.
  if(location.protocol==='chrome-extension:' && location.hash==='#selection') {
    chrome.runtime.sendMessage({type:'rtlfree:selection'}).then(r=>{
      if(r?.text) {input.value=r.text;update();}
    });
  }
  draftState(); update();
})();
