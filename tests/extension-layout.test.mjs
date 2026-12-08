import test from 'node:test';
import assert from 'node:assert/strict';
import { extensionStyles, createExtensionLayout } from '../src/extension-layout.js';
import { createStyleOwner, wantStyle } from '../src/owned-styles.js';
import { createInventory } from '../src/inventory.js';

function createMockDOM() {
  class MockClassList {
    constructor(el) { this._el = el; this._set = new Set(); }
    _syncAttr() { this._el._hasClassAttr = this._set.size > 0; }
    add(...names) { for (const n of names) if (n) this._set.add(n); this._syncAttr(); }
    remove(...names) { for (const n of names) this._set.delete(n); }
    contains(name) { return this._set.has(name); }
    toggle(name, force) {
      const next = force === undefined ? !this._set.has(name) : !!force;
      if (next) this.add(name); else this.remove(name);
      return next;
    }
    get length() { return this._set.size; }
    [Symbol.iterator]() { return this._set[Symbol.iterator](); }
  }

  class MockStyle {
    constructor(el) { this._el = el; this._map = new Map(); this.setCalls = 0; }
    setProperty(name, value, priority = '') {
      this.setCalls += 1;
      this._el._hasStyleAttr = true;
      // Simulate real browser CSSOM normalization: '0' -> '0px' for length properties.
      const normalized = (name === 'min-width' || name === 'margin-inline') && String(value) === '0' ? '0px' : String(value);
      this._map.set(name, { value: normalized, priority: String(priority || '') });
    }
    removeProperty(name) { this._map.delete(name); }
    getPropertyValue(name) { return this._map.get(name)?.value || ''; }
    getPropertyPriority(name) { return this._map.get(name)?.priority || ''; }
    get length() { return this._map.size; }
  }

  const domStats = { moves: 0 };

  class MockElement {
    constructor(tagName, id = '', className = '') {
      this.nodeType = 1;
      this.tagName = String(tagName || 'DIV').toUpperCase();
      this.id = id;
      this.children = [];
      this.parentNode = null;
      this.attrs = new Map();
      this.listeners = new Map();
      this.hidden = false;
      this._text = '';
      this._hasClassAttr = false;
      this._hasStyleAttr = false;
      this.classList = new MockClassList(this);
      this.style = new MockStyle(this);
      if (className) this.className = className;
    }
    get parentElement() { return this.parentNode; }
    get isConnected() {
      let cur = this;
      while (cur) { if (cur === doc.body) return true; cur = cur.parentNode; }
      return false;
    }
    get className() { return [...this.classList].join(' '); }
    set className(val) {
      this.classList._set = new Set(String(val || '').split(/\s+/).filter(Boolean));
      this._hasClassAttr = true;
    }
    get textContent() {
      if (this.children.length) return this._text + this.children.map(c => c.textContent).join('');
      return this._text;
    }
    set textContent(val) {
      this._text = String(val ?? '');
      this.children.forEach(c => { c.parentNode = null; });
      this.children = [];
    }
    get nextElementSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.children.indexOf(this);
      return idx >= 0 ? this.parentNode.children[idx + 1] || null : null;
    }
    get previousElementSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.children.indexOf(this);
      return idx > 0 ? this.parentNode.children[idx - 1] || null : null;
    }
    append(...nodes) { for (const n of nodes) this.appendChild(n); }
    prepend(...nodes) {
      const first = this.children[0] || null;
      for (const n of nodes) this.insertBefore(n, first);
    }
    appendChild(child) { return this.insertBefore(child, null); }
    insertBefore(child, ref) {
      domStats.moves += 1;
      if (child.parentNode) {
        const oldIdx = child.parentNode.children.indexOf(child);
        if (oldIdx >= 0) child.parentNode.children.splice(oldIdx, 1);
      }
      child.parentNode = this;
      const refIdx = ref ? this.children.indexOf(ref) : -1;
      if (refIdx >= 0) this.children.splice(refIdx, 0, child);
      else this.children.push(child);
      return child;
    }
    remove() {
      if (!this.parentNode) return;
      const idx = this.parentNode.children.indexOf(this);
      if (idx >= 0) this.parentNode.children.splice(idx, 1);
      this.parentNode = null;
    }
    hasAttribute(name) {
      if (name === 'class') return this._hasClassAttr;
      if (name === 'style') return this._hasStyleAttr;
      return this.attrs.has(name);
    }
    getAttribute(name) { return this.attrs.get(name) ?? null; }
    setAttribute(name, val) { this.attrs.set(name, String(val)); }
    removeAttribute(name) {
      if (name === 'class') { this._hasClassAttr = false; this.classList._set.clear(); return; }
      if (name === 'style') { this._hasStyleAttr = false; this.style._map.clear(); return; }
      this.attrs.delete(name);
    }
    addEventListener(type, fn) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      this.listeners.get(type).push(fn);
    }
    removeEventListener(type, fn) {
      const list = this.listeners.get(type);
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    }
    click() {
      let stopped = false, immediateStopped = false, prevented = false;
      const event = {
        target: this,
        preventDefault() { prevented = true; },
        stopPropagation() { stopped = true; },
        stopImmediatePropagation() { stopped = true; immediateStopped = true; },
        get defaultPrevented() { return prevented; },
        get propagationStopped() { return stopped; },
      };
      for (const fn of [...(this.listeners.get('click') || [])]) {
        if (immediateStopped) break;
        fn(event);
      }
      return event;
    }
    matches(selector) {
      return selector.split(',').some(raw => {
        const s = raw.trim();
        if (!s) return false;
        if (s.startsWith('#')) return this.id === s.slice(1);
        if (s.startsWith('.')) return this.classList.contains(s.slice(1));
        if (s === '[data-i18n]') return this.attrs.has('data-i18n');
        return this.tagName.toLowerCase() === s.toLowerCase();
      });
    }
    closest(selector) {
      let cur = this;
      while (cur) { if (cur.matches(selector)) return cur; cur = cur.parentNode; }
      return null;
    }
    contains(target) {
      let cur = target;
      while (cur) { if (cur === this) return true; cur = cur.parentNode; }
      return false;
    }
    querySelectorAll(selector) {
      const out = [];
      const walk = node => {
        for (const child of node.children) {
          if (child.matches(selector)) out.push(child);
          walk(child);
        }
      };
      walk(this);
      return out;
    }
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  }

  const doc = {
    body: new MockElement('body'),
    listeners: new Map(),
    createElement(tag) { return new MockElement(tag); },
    getElementById(id) {
      const walk = node => {
        if (node.id === id) return node;
        for (const child of node.children) {
          const hit = walk(child);
          if (hit) return hit;
        }
        return null;
      };
      return walk(this.body);
    },
    addEventListener(type, fn) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      this.listeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const list = this.listeners.get(type);
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    },
  };

  const observers = [];
  class MockMutationObserver {
    constructor(cb) { this.cb = cb; this.calls = []; this.disconnected = false; observers.push(this); }
    observe(target, options) { this.calls.push({ target, options }); }
    disconnect() { this.disconnected = true; }
    takeRecords() { return []; }
    trigger(addedNodes = [], removedNodes = []) {
      if (this.disconnected) return;
      this.cb([{ addedNodes, removedNodes }]);
    }
  }

  return { doc, MockElement, MockMutationObserver, observers, domStats };
}

function makeDrawerPanel(doc, { id = '', className = 'extension_container', title = 'Test', nestedTitle = '' } = {}) {
  const wrap = doc.createElement('div');
  if (id) wrap.id = id;
  if (className) wrap.className = className;
  const drawer = doc.createElement('div');
  drawer.className = 'inline-drawer';
  const header = doc.createElement('div');
  header.className = 'inline-drawer-toggle inline-drawer-header';
  const b = doc.createElement('b');
  b.textContent = title;
  header.append(b);
  const content = doc.createElement('div');
  content.className = 'inline-drawer-content';
  if (nestedTitle) {
    const subDrawer = doc.createElement('div');
    subDrawer.className = 'inline-drawer';
    const subHeader = doc.createElement('div');
    subHeader.className = 'inline-drawer-toggle inline-drawer-header';
    const subB = doc.createElement('b');
    subB.textContent = nestedTitle;
    subHeader.append(subB);
    subDrawer.append(subHeader);
    content.append(subDrawer);
  }
  drawer.append(header, content);
  wrap.append(drawer);
  return { wrap, header, titleNode: b, content };
}

test('keeps native regex title and actions together on narrow screens and preserves regex grouping plugins', () => {
  assert.match(extensionStyles, /@media \(max-width:600px\)/);
  assert.match(extensionStyles, /#regex_container \.flex-container\{[\s\S]*?width:100%!important/);
  assert.match(extensionStyles, /\.checkbox\.flex-container\{[\s\S]*?width:auto!important[\s\S]*?flex:0 0 auto!important/);
  assert.match(extensionStyles, /\.flex-container:not\(\.regex-script-label\):not\(\.regex_script_buttons\):not\(\.flexnowrap\):not\(\.regex-script-container\):where\(:not\(\.flexFlowColumn\):not\(\.bai-bai-regex-group-body\):not\(\.bai-bai-regex-group-title\):not\(\.regex_bulk_operations\):not\(\.checkbox\)/);
  assert.match(extensionStyles, /\.regex-script-container\{[\s\S]*?flex-flow:column nowrap!important[\s\S]*?height:auto!important/);
  assert.match(extensionStyles, /\.bai-bai-regex-group-title\{[\s\S]*?flex:1 1 0%!important[\s\S]*?min-width:0!important/);
  assert.match(extensionStyles, /\.bai-bai-regex-group-collapsed > \.bai-bai-regex-group-body\{[\s\S]*?display:grid!important;grid-template-rows:0fr!important/);
  assert.match(extensionStyles, /\.regex-script-label:where\(:not\(\.pcm-ng-hidden\):not\(\[hidden\]\)\)\{[\s\S]*?flex-wrap:nowrap!important/);
  assert.match(extensionStyles, /\.regex_script_buttons\{[\s\S]*?flex-wrap:nowrap!important/);
  assert.match(extensionStyles, /#regex_container\{[\s\S]*?display:block!important;overflow-x:hidden!important/);
  assert.match(extensionStyles, /\.regex-script-label > \.flex-container:last-child > \.regex_script_buttons\{[\s\S]*?width:max-content!important/);
  assert.match(extensionStyles, /#regex_container input,[\s\S]*?#regex_container textarea/);
});

test('never uses display:contents in extensionStyles to prevent TauriTavern WebView flicker', () => {
  assert.doesNotMatch(extensionStyles, /display\s*:\s*contents/i);
});

test('owned-styles stays idempotent when browser normalizes 0 to 0px', () => {
  const { doc } = createMockDOM();
  const el = doc.createElement('div');
  const owner = createStyleOwner();
  const wanted = new Map();
  wantStyle(wanted, el, { 'min-width': '0', 'margin-inline': '0', width: '100%' });

  owner.sync(wanted);
  const firstCalls = el.style.setCalls;
  assert.equal(firstCalls, 3);

  owner.sync(wanted);
  owner.sync(wanted);
  assert.equal(el.style.setCalls, firstCalls, 'subsequent syncs must not rewrite normalized styles');

  owner.clear();
  assert.equal(el.style.length, 0);
});

test('inventory and extension layout consolidate without display:contents or subtree:true and survive dynamic re-renders without flashing', async () => {
  const { doc, MockMutationObserver, observers, domStats } = createMockDOM();
  const prevDoc = globalThis.document;
  const prevMO = globalThis.MutationObserver;
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCancelRaf = globalThis.cancelAnimationFrame;

  globalThis.document = doc;
  globalThis.MutationObserver = MockMutationObserver;
  globalThis.requestAnimationFrame = fn => { queueMicrotask(fn); return 1; };
  globalThis.cancelAnimationFrame = () => {};

  try {
    const rmDrawer = doc.createElement('div');
    rmDrawer.id = 'rm_extensions_block';
    const extBlock = doc.createElement('div');
    extBlock.className = 'extensions_block flex-container';
    const topBar = doc.createElement('div');
    topBar.className = 'wide100p';
    const col1 = doc.createElement('div');
    col1.id = 'extensions_settings';
    const col2 = doc.createElement('div');
    col2.id = 'extensions_settings2';

    const assets = makeDrawerPanel(doc, { id: 'assets_container', title: '资源' });
    const vacant = doc.createElement('div');
    vacant.id = 'tts_container';
    vacant.className = 'extension_container';
    const customDynamic = makeDrawerPanel(doc, { id: '', className: 'third-party-ext', title: '动态扩展', nestedTitle: '子面板 1' });
    col1.append(assets.wrap, vacant, customDynamic.wrap);

    const regex = makeDrawerPanel(doc, { id: 'regex_container', title: '正则' });
    const dupA = makeDrawerPanel(doc, { id: '', className: 'dup-ext', title: '同名扩展' });
    const dupB = makeDrawerPanel(doc, { id: '', className: 'dup-ext', title: '同名扩展' });
    col2.append(regex.wrap, dupA.wrap, dupB.wrap);

    const hr = doc.createElement('hr');
    const statusRow = doc.createElement('div');
    const statusNode = doc.createElement('h4');
    statusNode.id = 'extensions_status';
    statusRow.append(statusNode);
    const urlRow = doc.createElement('div');
    const urlNode = doc.createElement('input');
    urlNode.id = 'extensions_url';
    urlRow.append(urlNode);

    extBlock.append(topBar, col1, col2, hr, statusRow, urlRow);
    rmDrawer.append(extBlock);
    doc.body.append(rmDrawer);

    let state = {
      enabled: true,
      foldExtensions: true,
      foldedExtensions: ['id:assets_container', 'extensions_settings:动态扩展', 'extensions_settings2:同名扩展'],
      extensionsExpanded: false,
      foldExtras: true,
      extensionOrder: [],
      hiddenWand: [],
    };
    const get = () => state;
    const update = patch => { state = { ...state, ...patch }; };
    const host = { on: () => () => {} };

    const inv = createInventory(get, update, host);

    // 1. No observer may ever use subtree:true.
    for (const obs of observers) {
      for (const call of obs.calls) {
        assert.notEqual(call.options?.subtree, true, 'must never attach subtree:true observer');
      }
    }

    // 2. Neither column may use display:contents.
    assert.notEqual(col1.style.getPropertyValue('display'), 'contents');
    assert.notEqual(col2.style.getPropertyValue('display'), 'contents');
    assert.equal(col1.style.getPropertyValue('display'), 'flex');
    assert.equal(col2.style.getPropertyValue('display'), 'none');

    // 3. Folded items + extras live inside real collapsed body; visible items stay in col1.
    const moreBox = doc.getElementById('yt-if-more-extensions');
    const moreBody = doc.getElementById('yt-if-more-extensions-body');
    assert.ok(moreBox && moreBody);
    assert.equal(moreBody.hidden, true);
    assert.ok(moreBody.children.includes(assets.wrap));
    assert.ok(moreBody.children.includes(customDynamic.wrap));
    assert.ok(moreBody.children.includes(dupA.wrap));
    assert.ok(moreBody.children.includes(hr));
    assert.ok(moreBody.children.includes(statusRow));
    assert.ok(moreBody.children.includes(urlRow));
    assert.ok(col1.children.includes(regex.wrap));
    assert.ok(col1.children.includes(dupB.wrap));

    // Duplicate nameless extensions keep distinct stable keys even after one moves into body.
    const keysAfterMove = new Map(inv.extensionChoices().map(c => [c.element, c.key]));
    assert.equal(keysAfterMove.get(dupA.wrap), 'extensions_settings2:同名扩展');
    assert.equal(keysAfterMove.get(dupB.wrap), 'extensions_settings2:同名扩展:2');

    // 4. Subsequent steady-state refresh performs ZERO DOM moves and ZERO style writes.
    const movesBefore = domStats.moves;
    const col1StyleBefore = col1.style.setCalls;
    const blockStyleBefore = extBlock.style.setCalls;
    inv.refresh();
    assert.equal(domStats.moves, movesBefore, 'steady-state refresh must not move DOM nodes');
    assert.equal(col1.style.setCalls, col1StyleBefore, 'steady-state refresh must not rewrite col1 inline styles');
    assert.equal(extBlock.style.setCalls, blockStyleBefore, 'steady-state refresh must not rewrite block inline styles');

    // 5. Dynamic title change or transient empty re-render inside folded nameless extension
    //    must NOT pop it out of the collapsed group (no expand-then-collapse flash).
    customDynamic.titleNode.textContent = '动态扩展 (刷新中 99%)';
    inv.refresh();
    assert.ok(moreBody.children.includes(customDynamic.wrap), 'folded extension must remain folded when title text updates');

    const savedChildren = [...customDynamic.wrap.children];
    customDynamic.wrap.textContent = '';
    inv.refresh();
    assert.ok(moreBody.children.includes(customDynamic.wrap), 'folded extension must not flash open during transient empty re-render');
    customDynamic.wrap.append(...savedChildren);
    inv.refresh();
    assert.ok(moreBody.children.includes(customDynamic.wrap));

    // 6. Clicking header toggles hidden only without bubbling or moving DOM.
    const header = moreBox.querySelector('.yt-if-extension-header');
    const movesPreToggle = domStats.moves;
    const clickEvt = header.click();
    assert.equal(clickEvt.propagationStopped, true);
    assert.equal(state.extensionsExpanded, true);
    assert.equal(moreBody.hidden, false);
    assert.equal(domStats.moves, movesPreToggle);

    // 7. Vacant slot observer picks up late-mounted built-in extension and disconnects itself.
    const slotObs = observers.find(o => o.calls.some(c => c.target === vacant));
    assert.ok(slotObs && !slotObs.disconnected);
    const lateDrawer = makeDrawerPanel(doc, { id: '', className: '', title: '语音合成' });
    vacant.append(lateDrawer.wrap.children[0]);
    slotObs.trigger([vacant.children[0]]);
    await new Promise(r => queueMicrotask(r));
    assert.equal(slotObs.disconnected, true, 'vacant slot observer should disconnect once mounted');
    assert.ok(inv.extensionChoices().some(c => c.key === 'id:tts_container'));

    // 8. Turning off foldExtras restores Extras API back to extensions_block in original order.
    state = { ...state, foldExtras: false };
    inv.refresh();
    assert.equal(hr.parentElement, extBlock);
    assert.equal(statusRow.parentElement, extBlock);
    assert.equal(urlRow.parentElement, extBlock);
    assert.ok(extBlock.children.indexOf(hr) < extBlock.children.indexOf(statusRow));
    assert.ok(extBlock.children.indexOf(statusRow) < extBlock.children.indexOf(urlRow));

    // 9. Disabling/destroying restores every node cleanly to its original column & order.
    inv.destroy();
    assert.equal(doc.getElementById('yt-if-more-extensions'), null);
    assert.deepEqual(col1.children, [assets.wrap, vacant, customDynamic.wrap]);
    assert.deepEqual(col2.children, [regex.wrap, dupA.wrap, dupB.wrap]);
    assert.deepEqual(extBlock.children, [topBar, col1, col2, hr, statusRow, urlRow]);
    assert.equal(col1.style.length, 0);
    assert.equal(col2.style.length, 0);
    assert.equal(extBlock.style.length, 0);
  } finally {
    globalThis.document = prevDoc;
    globalThis.MutationObserver = prevMO;
    globalThis.requestAnimationFrame = prevRaf;
    globalThis.cancelAnimationFrame = prevCancelRaf;
  }
});
