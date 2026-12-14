// Isolated world only. Page scripts and Element.prototype are never patched.
(() => {
  'use strict';
  if (window.__RTL_FREE_LOADED__) return;
  window.__RTL_FREE_LOADED__ = true;

  const key = 'rtlfree_settings';
  const host = location.hostname.toLowerCase();
  const defaults = {
    autoDetect:true, forceRTL:false, fontFamily:'site', fontSize:100, fontWeight:400,
    letterSpacing:0, lineHeight:1.8, smoothFonts:true, convertNumerals:'none',
    fixInputs:true, inputDirection:'auto', fixCode:false, readingMode:false
  };
  const skip = 'script,style,template,svg,canvas,iframe,noscript,select,option,button,video,audio,math,.katex,.MathJax,mjx-container,[role=math],[aria-hidden=true],[data-rtlchat-workspace]';
  const code = 'pre,code,kbd,samp,tt,var,.hljs,.prism-code,.monaco-editor,.cm-editor,.CodeMirror,[data-language]';
  const fields = 'textarea,input:not([type]),input[type=text],input[type=search],[contenteditable]:not([contenteditable=false])';
  const blocks = 'p,h1,h2,h3,h4,h5,h6,li,dt,dd,td,th,figcaption,summary,label,legend,caption,blockquote';
  const rtl = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u;
  const url = /(?:https?:\/\/|www\.)[^\s]+|[\w.+-]+@[\w.-]+|\x60[^\x60]*\x60|\b[a-z]+\d+(?:\.\d+)*\b/gi;
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  const isRTL = text => {
    let right=0, left=0, first;
    for (const c of text.replace(url,'')) {
      if (!/\p{L}/u.test(c)) continue;
      const r=rtl.test(c);
      first ??= r;
      if (r) right++; else left++;
    }
    return right>0 && (first || right>=left);
  };

  let prefs, active=false, epoch=0, frame=0, fontLink;
  const owned = new Map(), transformed = new Map(), roots = new Map();
  const dirty = new Set(), added = new Set();
  const attr = 'data-rtlfree';
  function restore(el) {
    const old=owned.get(el);
    if (!old) return;
    owned.delete(el);
    for (const [name,target,value] of old) {
      if (el.getAttribute(name)!==target || target===value) continue;
      if (value===null) el.removeAttribute(name); else el.setAttribute(name,value);
    }
  }
  function mark(el, kind, dir) {
    if (owned.has(el) && el.getAttribute(attr)===kind && el.dir===dir) return;
    restore(el);
    const old=[[attr,kind,el.getAttribute(attr)],['dir',dir,el.getAttribute('dir')]];
    owned.set(el,old);
    for (const [name,value,prev] of old) if (value!==prev) el.setAttribute(name,value);
  }
  function restoreText(node) {
    const pair=transformed.get(node);
    if (!pair) return;
    transformed.delete(node);
    if (node.data===pair.after) node.data=pair.before;
  }
  function convert(node) {
    const pair=transformed.get(node);
    if (pair?.after===node.data) return;
    transformed.delete(node);
    const before=node.data;
    if ((!prefs.hideTashkeel && prefs.convertNumerals==='none') || !rtl.test(before)
        || node.parentElement.closest('a,'+code+','+fields)) return;
    // Only ordinary prose is eligible. Never rewrite URLs, addresses or inline code.
    let last=0, after='';
    const plain=part=>{
      if (prefs.hideTashkeel) part=part.replace(/[\u064b-\u0652\u0670]/g,'');
      if (prefs.convertNumerals==='hindi') return part.replace(/[0-9]/g,d=>arabicDigits[d]);
      if (prefs.convertNumerals==='arabic') return part.replace(/[٠-٩]/g,d=>String(arabicDigits.indexOf(d)));
      return part;
    };
    for (const m of before.matchAll(url)) {
      after+=plain(before.slice(last,m.index))+m[0];
      last=m.index+m[0].length;
    }
    after+=plain(before.slice(last));
    if (before!==after) {
      transformed.set(node,{before,after});
      node.data=after;
    }
  }
  function styles() {
    const num=(v,min,max,def)=>Number.isFinite(v)?Math.min(max,Math.max(min,v)):def;
    const family=prefs.fontFamily==='__custom__'?prefs.customFontName:prefs.fontFamily;
    const font=family && !['site','system-ui'].includes(family) && /^[\p{L}\p{N} _-]{1,80}$/u.test(family)
      ? 'font-family:"'+family+'",Tahoma,sans-serif!important;' : '';
    const size=num(prefs.fontSize,60,200,100)/100;
    return [
      '[data-rtlfree="rtl"] {direction:rtl!important;text-align:start!important;unicode-bidi:isolate!important;'+font,
      'line-height:'+num(prefs.lineHeight,1,3,1.8)+'!important;letter-spacing:'+num(prefs.letterSpacing,-.05,.2,0)+'em!important;',
      'font-weight:'+num(prefs.fontWeight,300,800,400)+';',
      prefs.smoothFonts?'-webkit-font-smoothing:antialiased;':'',
      '}',
      size===1?'':'[data-rtlfree="rtl"]:not([data-rtlfree="rtl"] *){font-size:'+size+'em!important}',
      '[data-rtlfree="input"]{text-align:start!important;'+font+'}',
      prefs.fixCode?'':'pre,code,kbd,samp,.hljs,.katex,.MathJax,mjx-container {direction:ltr!important;unicode-bidi:isolate!important;text-align:left!important}',
      '[data-rtlfree="rtl"] a{unicode-bidi:isolate}',
      prefs.forceRTL?'body{direction:rtl!important}':'',
      prefs.readingMode?'p[data-rtlfree="rtl"],blockquote[data-rtlfree="rtl"]{max-inline-size:66ch;margin-inline:auto;line-height:2.05!important;word-spacing:.06em;letter-spacing:normal!important;text-wrap:pretty}':''
    ].join('\n');
  }
  function process(el) {
    if (el.closest(skip) || (!prefs.fixCode && el.closest(code))) return restore(el);
    if (el.matches(fields)) {
      const dir=['rtl','ltr'].includes(prefs.inputDirection)?prefs.inputDirection:'auto';
      if (prefs.fixInputs && (owned.has(el)||!el.hasAttribute('dir')||dir!=='auto')) mark(el,'input',dir);
      else restore(el);
      return;
    }
    if (el.closest('[contenteditable],a') || el.matches('input,textarea') || !prefs.autoDetect && !prefs.forceRTL) return restore(el);
    const children=[...el.childNodes];
    let text='';
    for (const n of children) {
      if (n.nodeType!==3) continue;
      convert(n);
      text+=n.data;
    }
    if (el.matches(blocks) && el.childElementCount) {
      text='';
      const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
      let n;
      while ((n=walker.nextNode())) {
        if (!n.parentElement.closest(code+','+skip+','+fields)) text+=n.data+' ';
      }
    }
    if (text.trim() && (prefs.forceRTL || isRTL(text))) mark(el,'rtl','rtl');
    else restore(el);
  }

  function observe(root) {
    if (roots.has(root)) return;
    const style=document.createElement('style');
    style.textContent=styles();
    (root===document ? document.head || document.documentElement : root).append(style);
    const observer=new MutationObserver(changes);
    observer.observe(root===document?document.body:root,{childList:true,subtree:true,characterData:true});
    roots.set(root,{observer,style});
  }
  function visit(root) {
    if (root.nodeType===1) {
      if (root.matches(skip) || (!prefs.fixCode && root.matches(code))) return;
      process(root);
      if (root.matches(fields+',a,input')) return;
      let shadow=root.shadowRoot;
      if (!shadow && root.localName.includes('-')) {
        try { shadow=chrome.dom?.openOrClosedShadowRoot?.(root); } catch {}
      }
      if (shadow && !roots.has(shadow)) {
        observe(shadow);
        visit(shadow);
      }
    }
    for (const child of root.children) visit(child);
  }
  function clearBranch(n) {
    if (n.nodeType===3) return restoreText(n);
    if (n.nodeType!==1 && n.nodeType!==11) return;
    restore(n);
    for (const c of n.childNodes) clearBranch(c);
    for (const [root,entry] of roots) {
      if (root.host!==n) continue;
      entry.observer.disconnect();
      entry.style.remove();
      roots.delete(root);
      clearBranch(root);
    }
  }
  function changes(list) {
    if (!active) return;
    for (const m of list) {
      const el=m.target.nodeType===3?m.target.parentElement:m.target;
      if (!el) continue;
      for (const n of m.removedNodes) clearBranch(n);
      for (const n of m.addedNodes) if (n.nodeType===1) added.add(n);
      if (el.nodeType!==1) continue;
      dirty.add(el);
      const block=el.closest(blocks);
      if (block) dirty.add(block);
    }
    if (frame) return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      const batch=[...added], updates=[...dirty];
      added.clear(); dirty.clear();
      for (const n of batch) if (n.isConnected && !n.closest(skip+','+code+','+fields+' *')) visit(n);
      for (const n of updates) if (n.isConnected) process(n);
    });
  }
  function stop() {
    active=false;
    if (frame) cancelAnimationFrame(frame);
    frame=0; dirty.clear(); added.clear();
    for (const {observer,style} of roots.values()) { observer.disconnect(); style.remove(); }
    roots.clear();
    fontLink?.remove();
    for (const n of transformed.keys()) restoreText(n);
    for (const el of owned.keys()) restore(el);
  }
  async function reload() {
    const id=++epoch;
    const stored=(await chrome.storage.sync.get(key))[key] || {};
    if (!document.body) await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}));
    if (id!==epoch) return;
    stop();
    if (!stored.enabledSites?.some(s=>s===host || (s.startsWith('*.') && host.endsWith(s.slice(1))))) return;
    prefs={...defaults,...stored,...stored.siteProfiles?.[host]};
    active=true;
    if (['Tajawal','Amiri','IBM Plex Sans Arabic','Vazirmatn'].includes(prefs.fontFamily)) {
      fontLink=document.createElement('link');
      fontLink.rel='stylesheet';
      fontLink.href='https://fonts.googleapis.com/css2?family='+encodeURIComponent(prefs.fontFamily)+'&display=swap';
      document.head.append(fontLink);
    }
    observe(document);
    visit(document.body);
  }
  chrome.storage.onChanged.addListener((changes,area)=>{
    if (area==='sync' && changes[key]) reload();
  });
  chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
    if (msg?.type==='rtlfree:get-status') { reply({active,hostname:host,settings:prefs}); return; }
    if (['rtlfree:reload','rtlfree:rescan'].includes(msg?.type)) {
      reload().then(()=>reply({ok:true,active}),()=>reply({ok:false}));
      return true;
    }
  });
  reload();
})();
