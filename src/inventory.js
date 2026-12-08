import { createExtensionLayout } from './extension-layout.js';
import { rememberExtensionOrder, sortExtensions } from './extension-order.js';

const text = value => String(value || '').replace(/\s+/g,' ').trim().slice(0,180);
function identity(element, label, scope) {
  if (element.id) return 'id:' + element.id;
  const translated = element.getAttribute('data-i18n') || element.querySelector('[data-i18n]')?.getAttribute('data-i18n');
  return scope + ':' + (translated || label);
}
function unique(choices) {
  const seen = new Map();
  return choices.map(choice => {
    const n = (seen.get(choice.key) || 0) + 1; seen.set(choice.key,n);
    return {...choice,key:choice.key + (n > 1 ? ':' + n : '')};
  });
}

function topLevelHeaders(element) {
  const all = [...element.querySelectorAll('.inline-drawer-header')];
  if (element.matches?.('.inline-drawer-header')) all.unshift(element);
  if (!all.length) return [];
  const top = all.filter(header => {
    const content = header.closest?.('.inline-drawer-content');
    return !content || !element.contains(content);
  });
  return top.length ? top : all;
}

// Only direct children of existing menus/settings are observed (never subtree:true).
// Chat content and internal plugin re-renders are never observed.
export function createInventory(get, update, host) {
  let dead = false, queued = false, rafId = 0, refreshing = false, wand = [], extensions = [];
  const watched = new Map(), slotWatchers = new Map(), hidden = new Map(), emptyWrappers = new Set();
  const originScopes = new WeakMap(), stableMeta = new WeakMap();
  const extensionLayout = createExtensionLayout(get, update);
  const offs = [];

  function watchDirect(root) {
    if (!root || watched.has(root)) return;
    const observer = new MutationObserver(records => {
      if (refreshing || dead) return;
      if (records.some(r => [...r.addedNodes, ...r.removedNodes].some(n => n.nodeType === 1))) schedule();
    });
    observer.observe(root, { childList: true, subtree: false });
    watched.set(root, observer);
  }

  function watchVacantSlot(slot) {
    if (!slot || slotWatchers.has(slot)) return;
    const observer = new MutationObserver(records => {
      if (dead) return;
      if (!records.some(r => [...r.addedNodes].some(n => n.nodeType === 1))) return;
      observer.disconnect();
      slotWatchers.delete(slot);
      if (!refreshing) schedule();
    });
    observer.observe(slot, { childList: true, subtree: false });
    slotWatchers.set(slot, observer);
  }

  function readWand() {
    const root = document.getElementById('extensionsMenu'); if (!root) return [];
    watchDirect(root); const choices = [];
    for (const outer of root.children) {
      if (outer.matches('script,style,hr,input,textarea,select')) continue;
      if (outer.classList.contains('extension_container')) watchDirect(outer);
      const rows = outer.classList.contains('extension_container') ? [...outer.children] : [outer];
      for (const element of rows) {
        if (element.matches('script,style,hr,input,textarea,select') || !element.textContent.trim()) continue;
        if (element.querySelector('input,textarea,select') && !element.matches('a,button,[role="menuitem"],.list-group-item')) continue;
        const label = text(element.querySelector('span')?.textContent || element.textContent || element.title);
        if (label) choices.push({key:identity(element,label,outer.id || 'wand'),label,element,wrapper:outer});
      }
    }
    return unique(choices);
  }

  function readExtensions() {
    const raw = [], seen = new Set();
    const sources = [];
    for (const id of ['extensions_settings', 'extensions_settings2']) {
      const root = document.getElementById(id);
      if (!root) continue;
      watchDirect(root);
      sources.push([root, id]);
    }
    const body = extensionLayout.getBody?.();
    if (body?.isConnected) sources.push([body, 'extensions_settings']);

    const usedKeys = new Set();
    for (const [container, scopeId] of sources) {
      for (const element of [...container.children]) {
        if (!element || seen.has(element) || element.classList.contains('yt-if-extension-group') || element.classList.contains('yt-if-extras-row')) continue;
        seen.add(element);
        if (element.id === 'yt-interface-settings') continue; // Recovery must stay reachable.
        if (container !== body && !originScopes.has(element)) originScopes.set(element, scopeId);
        const scope = originScopes.get(element) || scopeId;

        const cached = stableMeta.get(element);
        const headers = topLevelHeaders(element);
        if (!headers.length) {
          // Keep already-identified panels stable across transient framework re-renders
          // so a folded extension never flashes open and immediately collapses back.
          if (cached) {
            usedKeys.add(cached.key);
            raw.push({ element, scope, root: document.getElementById(scope) || container, cached });
            continue;
          }
          if (element.classList.contains('extension_container') && !element.children.length) {
            watchVacantSlot(element);
          }
          continue; // Unknown custom layouts are left intact.
        }

        if (slotWatchers.has(element)) {
          slotWatchers.get(element).disconnect();
          slotWatchers.delete(element);
        }

        const labels = headers.map(h => text(h.querySelector('b,strong')?.textContent || h.textContent)).filter(Boolean);
        const label = [...new Set(labels)].join(' / ') || cached?.label || '';
        if (!label) continue;
        if (cached) {
          usedKeys.add(cached.key);
          raw.push({ element, scope, root: document.getElementById(scope) || container, cached, label });
        } else {
          raw.push({ element, scope, root: document.getElementById(scope) || container, cached: null, label });
        }
      }
    }

    const choices = [];
    for (const item of raw) {
      if (item.cached) {
        const meta = { key: item.cached.key, label: item.label || item.cached.label };
        stableMeta.set(item.element, meta);
        choices.push({ key: meta.key, label: meta.label, element: item.element, root: item.root });
        continue;
      }
      const base = identity(item.element, item.label, item.scope);
      let key = base, suffix = 1;
      while (usedKeys.has(key)) { suffix += 1; key = base + ':' + suffix; }
      usedKeys.add(key);
      const meta = { key, label: item.label };
      stableMeta.set(item.element, meta);
      choices.push({ key: meta.key, label: meta.label, element: item.element, root: item.root });
    }
    return choices;
  }

  function restoreWand() {
    for (const [e,hadClass] of hidden) {e.classList.remove('yt-if-menu-hidden');if(!hadClass&&!e.classList.length)e.removeAttribute('class');} hidden.clear();
    for (const e of emptyWrappers) e.classList.remove('yt-if-wand-empty'); emptyWrappers.clear();
  }
  function applyWand() {
    restoreWand(); if (!get().enabled) return;
    for (const choice of wand) if (get().hiddenWand.includes(choice.key)) {
      hidden.set(choice.element,choice.element.hasAttribute('class'));choice.element.classList.add('yt-if-menu-hidden');
    }
    for (const wrapper of new Set(wand.map(x=>x.wrapper))) {
      const children = wand.filter(x=>x.wrapper===wrapper);
      const hasUnknownContent=[...wrapper.children].some(e=>!e.matches('script,style,hr')&&!children.some(x=>x.element===e));
      if (wrapper.classList.contains('extension_container') && children.length && !hasUnknownContent && children.every(x=>hidden.has(x.element))) {
        wrapper.classList.add('yt-if-wand-empty'); emptyWrappers.add(wrapper);
      }
    }
  }
  function refresh() {
    if (dead || refreshing) return;
    refreshing = true;
    try {
      for (const [root,observer] of watched) if (!root.isConnected) { observer.disconnect(); watched.delete(root); }
      for (const [slot,observer] of slotWatchers) if (!slot.isConnected) { observer.disconnect(); slotWatchers.delete(slot); }
      wand = readWand(); extensions = readExtensions();
      if(get().enabled && get().foldExtensions)rememberExtensionOrder(extensions,get,update);
      extensions=sortExtensions(extensions,get().extensionOrder);
      applyWand(); extensionLayout.apply(extensions);
      // Discard mutation records generated synchronously by our own regrouping.
      for (const observer of watched.values()) observer.takeRecords();
      for (const observer of slotWatchers.values()) observer.takeRecords();
    } finally {
      refreshing = false;
    }
  }
  function schedule() {
    if (queued || dead || refreshing) return;
    queued = true;
    const run = () => { queued = false; rafId = 0; if (!dead) refresh(); };
    if (typeof globalThis.requestAnimationFrame === 'function') {
      rafId = globalThis.requestAnimationFrame(run);
    } else {
      queueMicrotask(run);
    }
  }
  function click(e) {
    if (e.target.closest?.('#extensionsMenuButton')) { schedule(); return; }
    if (e.target.closest?.('#extensions-settings-button > .drawer-toggle')) {
      const drawer = document.getElementById('rm_extensions_block');
      if (!drawer?.classList?.contains('openDrawer')) schedule();
    }
  }
  document.addEventListener('click',click,true);
  offs.push(host.on('APP_READY',refresh));
  refresh();
  return {refresh,wandChoices:()=>wand,extensionChoices:()=>extensions,destroy(){
    dead=true;
    if (rafId && typeof globalThis.cancelAnimationFrame === 'function') globalThis.cancelAnimationFrame(rafId);
    rafId = 0; queued = false;
    document.removeEventListener('click',click,true); offs.forEach(off=>off());
    for(const observer of watched.values())observer.disconnect(); watched.clear();
    for(const observer of slotWatchers.values())observer.disconnect(); slotWatchers.clear();
    restoreWand(); extensionLayout.destroy();
  }};
}
