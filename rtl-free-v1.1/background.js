/**
 * RTL Free — Service Worker
 * إدارة القائمة السياقية والإشعارات والشارة
 */

const STORAGE_KEY = 'rtlfree_settings';
const SCRIPT_ID_PREFIX = 'rtlfree-site-';

const DEFAULTS = {
  autoDetect: true,
  forceRTL: false,
  fontFamily: 'site',
  customFontName: '',
  fontSize: 100,
  lineHeight: 1.8,
  letterSpacing: 0,
  fontWeight: 400,
  convertNumerals: 'none',
  hideTashkeel: false,
  fixInputs: true,
  fixCode: false,
  smoothFonts: true,
  enabledSites: [],
  siteProfiles: {}
};

const FONT_CYCLE = [
  'site', 'Tajawal', 'Amiri', 'IBM Plex Sans Arabic', 'Vazirmatn'
];

async function getSettings() {
  const data = await chrome.storage.sync.get(STORAGE_KEY);
  return { ...DEFAULTS, ...(data[STORAGE_KEY] || {}) };
}

async function saveSettings(settings) {
  await chrome.storage.sync.set({ [STORAGE_KEY]: settings });
}

async function getActiveHost() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url) return null;
  try {
    return new URL(tab.url).hostname.toLowerCase();
  } catch { return null; }
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab || null;
}

function originFromUrl(url) {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) return '';
    return `${parsed.protocol}//${parsed.hostname}/*`;
  } catch {
    return '';
  }
}

function hostFromPattern(pattern) {
  try {
    const stripped = String(pattern || '').replace(/\/\*$/, '/');
    return new URL(stripped).hostname.replace(/^\*\./, '').toLowerCase();
  } catch {
    return '';
  }
}

function matchesEnabledSite(host, enabledSites = []) {
  return enabledSites.some(site => {
    const clean = String(site || '').trim().toLowerCase().replace(/^\*\./, '').replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    return clean && (host === clean || (site.startsWith('*.') && host.endsWith('.' + clean)));
  });
}

function scriptId(kind, origin) {
  const scheme = origin.startsWith('https://') ? 'https' : 'http';
  const host = hostFromPattern(origin).replace(/[^a-z0-9_-]/gi, '-').slice(0, 80);
  return `${SCRIPT_ID_PREFIX}${kind}-${scheme}-${host}`;
}

async function grantedOriginsForEnabledSites(settings) {
  const all = await chrome.permissions.getAll();
  return [...new Set((all.origins || []).filter(origin => {
    if (!/^https?:\/\/.+\/\*$/.test(origin)) return false;
    const host = hostFromPattern(origin);
    return host && matchesEnabledSite(host, settings.enabledSites || []);
  }))];
}

let pending=Promise.resolve();
function syncContentScripts() {
  pending=pending.catch(()=>{}).then(async()=>{
    const origins=await grantedOriginsForEnabledSites(await getSettings());
    const desired=origins.map(origin=>({
      id:scriptId('content2',origin), matches:[origin], js:['content.js'],
      runAt:'document_idle',allFrames:true,persistAcrossSessions:true
    }));
    const current=await chrome.scripting.getRegisteredContentScripts();
    const remove=current.filter(s=>s.id.startsWith(SCRIPT_ID_PREFIX) && !desired.some(d=>d.id===s.id)).map(s=>s.id);
    if(remove.length) await chrome.scripting.unregisterContentScripts({ids:remove});
    const add=desired.filter(d=>!current.some(s=>s.id===d.id));
    if(add.length) await chrome.scripting.registerContentScripts(add);
  });
  return pending;
}
async function injectIntoTab(tabId) {
  if (!tabId) return;
  try {
    await chrome.scripting.executeScript({target:{tabId,allFrames:true},files:['content.js']});
  } catch {
    try {await chrome.scripting.executeScript({target:{tabId},files:['content.js']});} catch {}
  }
}

function sendTabMessage(tabId, message) {
  return new Promise(resolve => {
    if (!tabId) {
      resolve(false);
      return;
    }
    chrome.tabs.sendMessage(tabId, message, response => {
      resolve(!chrome.runtime.lastError && !!response?.ok);
    });
  });
}

async function applyToCurrentTab() {
  const tab = await getActiveTab();
  if (!tab?.id || !originFromUrl(tab.url)) return false;

  const prefs=await getSettings();
  if(!matchesEnabledSite(new URL(tab.url).hostname,prefs.enabledSites)) return true;
  if (await sendTabMessage(tab.id, { type: 'rtlfree:reload' })) {
    return true;
  }

  await injectIntoTab(tab.id);
  return await sendTabMessage(tab.id, { type: 'rtlfree:reload' });
}

// ============================================================
// إنشاء القائمة السياقية
// ============================================================

async function createContextMenus() {
  const en=(await chrome.storage.local.get('language')).language==='en';
  const tr=(ar,eng)=>en?eng:ar;
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({id:'rtlfree-selection',title:tr('تنسيق النص المحدد في RTL Free','Format selection in RTL Free'),contexts:['selection']});
    chrome.contextMenus.create({
      id: 'rtlfree-toggle-site',
      title: tr('تفعيل/تعطيل RTL Free على هذا الموقع','Toggle RTL Free on this site'),
      contexts: ['page', 'selection']
    });
    chrome.contextMenus.create({
      id: 'rtlfree-cycle-font',
      title: tr('تبديل الخط العربي','Change Arabic font'),
      contexts: ['page']
    });
    chrome.contextMenus.create({
      id: 'rtlfree-separator',
      type: 'separator',
      contexts: ['page']
    });
    chrome.contextMenus.create({
      id: 'rtlfree-increase',
      title: tr('تكبير الخط','Increase font size'),
      contexts: ['page']
    });
    chrome.contextMenus.create({
      id: 'rtlfree-decrease',
      title: tr('تصغير الخط','Decrease font size'),
      contexts: ['page']
    });
    chrome.contextMenus.create({
      id: 'rtlfree-reset-size',
      title: tr('إعادة الحجم الافتراضي','Reset font size'),
      contexts: ['page']
    });
    chrome.contextMenus.create({
      id: 'rtlfree-separator2',
      type: 'separator',
      contexts: ['page']
    });
    chrome.contextMenus.create({
      id: 'rtlfree-options',
      title: tr('الإعدادات المتقدمة','Advanced settings'),
      contexts: ['page']
    });
  });
}

chrome.runtime.onInstalled.addListener(async (details) => {
  createContextMenus();
  await syncContentScripts();
  if (details.reason === 'install') {
    chrome.tabs.create({ url: chrome.runtime.getURL('options.html?welcome=1') });
  }
});

chrome.runtime.onStartup.addListener(async () => {
  createContextMenus();
  await syncContentScripts();
});

// ============================================================
// معالج القائمة السياقية
// ============================================================

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if(info.menuItemId==='rtlfree-selection' && info.selectionText) {
    const page=await chrome.tabs.create({url:'about:blank'});
    const k='selection:'+page.id;
    await chrome.storage.session.set({[k]:info.selectionText});
    await chrome.tabs.update(page.id,{url:chrome.runtime.getURL('sidepanel.html#selection')});
    return;
  }
  switch (info.menuItemId) {
    case 'rtlfree-toggle-site':
      await toggleSite();
      break;
    case 'rtlfree-cycle-font':
      await cycleFont();
      break;
    case 'rtlfree-increase':
      await changeSize(10);
      break;
    case 'rtlfree-decrease':
      await changeSize(-10);
      break;
    case 'rtlfree-reset-size':
      await setSize(100);
      break;
    case 'rtlfree-options':
      chrome.runtime.openOptionsPage();
      break;
  }
});

// ============================================================
// اختصارات الكيبورد
// يمكن للمستخدم تعديلها من chrome://extensions/shortcuts
// ============================================================

chrome.commands.onCommand.addListener(async (command) => {
  const host = await getActiveHost();
  if (!host) return;

  switch (command) {
    case 'toggle-site': {
      await toggleSite();
      const settings = await getSettings();
      const nowActive = matchesEnabledSite(host,settings.enabledSites);
      await showToast(nowActive ? `RTL Free مُفعَّل على ${host}` : `RTL Free مُعطَّل على ${host}`);
      break;
    }
    case 'cycle-font':
      await cycleFont();
      break;
    case 'increase-size':
      await changeSize(10);
      break;
    case 'decrease-size':
      await changeSize(-10);
      break;
  }
});

// ============================================================
// الإجراءات
// ============================================================

async function toggleSite() {
  const tab = await getActiveTab();
  const host = tab?.url ? (() => {
    try { return new URL(tab.url).hostname.toLowerCase(); } catch { return null; }
  })() : null;
  if (!host) return;

  const settings = await getSettings();
  const enabled = new Set(settings.enabledSites || []);
  const isEnabled = enabled.has(host);

  if (isEnabled) {
    enabled.delete(host);
  } else {
    const origin = originFromUrl(tab.url);
    if (!origin) return;
    const hasPermission = await chrome.permissions.contains({ origins: [origin] });
    const allowed = hasPermission || await chrome.permissions.request({ origins: [origin] });
    if (!allowed) return;
    enabled.add(host);
  }

  await saveSettings({ ...settings, enabledSites: [...enabled] });
  await syncContentScripts();
  if (!isEnabled) await injectIntoTab(tab.id);
  await updateBadge();
}

async function changeAppearance(key,fn) {
  const host=await getActiveHost();
  const settings=await getSettings();
  const profile=settings.siteProfiles?.[host];
  const value=fn(profile?.[key] ?? settings[key]);
  (profile||settings)[key]=value;
  await saveSettings(settings);
  await showToast(key==='fontSize'?value+'%':value);
}
const cycleFont=()=>changeAppearance('fontFamily',f=>FONT_CYCLE[(FONT_CYCLE.indexOf(f)+1)%FONT_CYCLE.length]);
const changeSize=delta=>changeAppearance('fontSize',size=>Math.max(60,Math.min(200,size+delta)));
const setSize=size=>changeAppearance('fontSize',()=>size);

async function showToast(text) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: (msg) => {
        const t = document.createElement('div');
        t.textContent = msg;
        t.style.cssText = `
          position:fixed;top:20px;left:50%;transform:translateX(-50%);
          background:#1e293b;color:#fff;padding:12px 20px;
          border-radius:12px;font-size:14px;font-family:system-ui;
          z-index:2147483647;box-shadow:0 10px 40px rgba(0,0,0,.3);
          direction:rtl;opacity:0;transition:opacity .2s;
          border:1px solid rgba(255,255,255,.1);
        `;
        document.documentElement.appendChild(t);
        requestAnimationFrame(() => t.style.opacity = '1');
        setTimeout(() => {
          t.style.opacity = '0';
          setTimeout(() => t.remove(), 250);
        }, 1500);
      },
      args: [text]
    });
  } catch (e) { /* بعض الصفحات لا تسمح */ }
}

// ============================================================
// شارة الأيقونة
// ============================================================

async function updateBadge(tabId) {
  const settings = await getSettings();
  const tabs = tabId ? [{ id: tabId, url: (await chrome.tabs.get(tabId)).url }] : await chrome.tabs.query({});

  for (const tab of tabs) {
    if (!tab.url || !tab.id) continue;
    let host;
    try { host = new URL(tab.url).hostname.toLowerCase(); } catch { continue; }

    const active = matchesEnabledSite(host,settings.enabledSites);

    const badge = active ? 'ON' : '';
    const color = active ? '#14b8a6' : '#334155';

    try {
      await chrome.action.setBadgeText({ tabId: tab.id, text: badge });
      await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color });
    } catch { /* تجاهل */ }
  }
}

chrome.tabs.onRemoved.addListener(id=>chrome.storage.session.remove('selection:'+id));
chrome.permissions.onRemoved.addListener(()=>syncContentScripts());
chrome.permissions.onAdded.addListener(()=>syncContentScripts());
chrome.tabs.onActivated.addListener(({ tabId }) => updateBadge(tabId));
chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.status === 'complete') updateBadge(tabId);
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area==='local' && changes.language) createContextMenus();
  if (area === 'sync' && changes[STORAGE_KEY]) {
    if(JSON.stringify(changes[STORAGE_KEY].oldValue?.enabledSites)!==JSON.stringify(changes[STORAGE_KEY].newValue?.enabledSites)) syncContentScripts().catch(console.error);
    updateBadge();
  }
});

// ============================================================
// الرسائل من الصفحات
// ============================================================

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg?.type) return;
  if(msg.type==='rtlfree:selection' && sender.url?.split('#')[0]===chrome.runtime.getURL('sidepanel.html') && sender.tab?.id) {
    const k='selection:'+sender.tab.id;
    chrome.storage.session.get(k).then(data=>{sendResponse({text:data[k]});return chrome.storage.session.remove(k);});
    return true;
  }
  if (msg.type === 'rtlfree:open-options') {
    chrome.runtime.openOptionsPage();
    sendResponse({ ok: true });
  } else if (msg.type === 'rtlfree:get-defaults') {
    sendResponse({ defaults: DEFAULTS });
  } else if (msg.type === 'rtlfree:sync-content-scripts') {
    syncContentScripts()
      .then(() => sendResponse({ ok: true }))
      .catch(error => sendResponse({ ok: false, error: String(error?.message || error) }));
    return true;
  } else if (msg.type === 'rtlfree:apply-current-tab') {
    applyToCurrentTab()
      .then(ok => sendResponse({ ok }))
      .catch(error => sendResponse({ ok: false, error: String(error?.message || error) }));
    return true;
  }
});
