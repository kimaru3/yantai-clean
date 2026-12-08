import { node } from '../shared/ui.js';
import { createClassOwner, wantClass } from './owned-classes.js';
import { createStyleOwner, wantStyle } from './owned-styles.js';
import { extensionRank } from './extension-order.js';

export const extensionStyles = `
.extensions_block.yt-if-extension-layout,#rm_extensions_block.yt-if-extension-layout{
  display:flex!important;flex-direction:column!important;align-items:stretch!important;
}
.yt-if-extension-layout>.yt-if-extension-column{
  display:flex!important;flex-direction:column!important;align-items:stretch!important;
  flex:0 0 auto!important;width:100%!important;max-width:100%!important;min-width:0!important;margin-inline:0!important;
}
.yt-if-extension-layout>.yt-if-extension-column-empty{display:none!important}
.yt-if-extension-layout .yt-if-extension-row{
  flex:0 0 auto!important;width:100%!important;max-width:100%!important;min-width:0!important;margin-inline:0!important;
}
.yt-if-extension-group{width:100%!important;max-width:100%!important;min-width:0!important;}
.yt-if-extension-body{
  display:flex!important;flex-direction:column!important;align-items:stretch!important;
  width:100%!important;max-width:100%!important;min-width:0!important;
}
.yt-if-extension-body[hidden]{display:none!important}
.yt-if-extension-layout>.yt-if-extension-prefix,.yt-if-extension-layout>.yt-if-extension-suffix{width:100%!important}
.yt-if-extension-hidden,.yt-if-extension-vacant{display:none!important}
.yt-if-extras-row #extensions_connect{width:auto!important;white-space:nowrap!important;min-width:3.5em;}

/* Keep the native regex editor inside a narrow phone viewport. The title and
   action row must stay intact; wrapping that row makes each native card grow
   vertically and separates its controls on mobile. */
@media (max-width:600px), (pointer:coarse) and (max-width:1200px){
  .yt-if-extension-layout,
  .yt-if-extension-layout > .yt-if-extension-column,
  .yt-if-extension-layout > .yt-if-extension-prefix,
  .yt-if-extension-layout > .yt-if-extension-suffix,
  .yt-if-extension-layout .yt-if-extension-row{
    width:100%!important;max-width:100%!important;min-width:0!important;
  }
  .yt-if-extension-layout #regex_container,
  .yt-if-extension-layout #regex_container .inline-drawer-content,
  .yt-if-extension-layout #regex_container .flex-container{
    width:100%!important;max-width:100%!important;min-width:0!important;box-sizing:border-box!important;
  }
  .yt-if-extension-layout #regex_container .checkbox.flex-container{
    width:auto!important;max-width:none!important;flex:0 0 auto!important;
  }
  /* Keep a real containing block so the mobile drawer stays within the
     viewport; the script-list reset below prevents collapsed rows from
     inheriting the drawer's expanded height. */
  .yt-if-extension-layout #regex_container{
    display:block!important;overflow-x:hidden!important;
  }
  .yt-if-extension-layout #regex_container .flex-container:not(.regex-script-label):not(.regex_script_buttons):not(.flexnowrap):not(.regex-script-container):where(:not(.flexFlowColumn):not(.bai-bai-regex-group-body):not(.bai-bai-regex-group-title):not(.regex_bulk_operations):not(.checkbox):not([hidden]):not(.displayNone):not([style*="display: none"]):not([style*="display:none"])){
    display:flex!important;flex-wrap:wrap!important;align-items:stretch!important;gap:6px!important;
  }
  .yt-if-extension-layout #regex_container .regex-script-container{
    display:flex!important;flex-flow:column nowrap!important;align-items:stretch!important;
    align-content:flex-start!important;gap:6px!important;height:auto!important;min-height:0!important;
  }
  .yt-if-extension-layout #regex_container .bai-bai-regex-vue-list,
  .yt-if-extension-layout #regex_container .bai-bai-regex-groups,
  .yt-if-extension-layout #regex_container .bai-bai-regex-group,
  .yt-if-extension-layout #regex_container .bai-bai-regex-group-list{
    flex-flow:column nowrap!important;height:auto!important;min-height:0!important;
  }
  .yt-if-extension-layout #regex_container .bai-bai-regex-group{
    flex:0 0 auto!important;
  }
  .yt-if-extension-layout #regex_container .bai-bai-regex-group-header{
    display:flex!important;flex:0 0 auto!important;height:auto!important;min-height:0!important;
    flex-wrap:nowrap!important;align-items:center!important;
  }
  .yt-if-extension-layout #regex_container .bai-bai-regex-group-title.flex-container,
  .yt-if-extension-layout #regex_container .bai-bai-regex-group-title{
    width:auto!important;flex:1 1 0%!important;min-width:0!important;
    flex-wrap:nowrap!important;align-items:baseline!important;overflow:hidden!important;
  }
  .yt-if-extension-layout #regex_container .bai-bai-regex-group-name{
    min-width:0!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important;
  }
  .yt-if-extension-layout #regex_container .bai-bai-regex-group-header > .menu_button,
  .yt-if-extension-layout #regex_container .bai-bai-regex-group-toggle{
    flex:0 0 auto!important;
  }
  .yt-if-extension-layout #regex_container .bai-bai-regex-group-framed > .bai-bai-regex-group-body{
    display:grid!important;
  }
  .yt-if-extension-layout #regex_container .bai-bai-regex-group-collapsed > .bai-bai-regex-group-body{
    display:grid!important;grid-template-rows:0fr!important;height:auto!important;min-height:0!important;
  }
  .yt-if-extension-layout #regex_container .bai-bai-regex-group-collapsed .bai-bai-regex-group-body-inner,
  .yt-if-extension-layout #regex_container .bai-bai-regex-group-collapsed .bai-bai-regex-group-list{
    min-height:0!important;height:0!important;overflow:hidden!important;
  }
  .yt-if-extension-layout #regex_container .regex-script-label:where(:not(.pcm-ng-hidden):not([hidden])){
    display:flex!important;flex:0 0 auto!important;height:auto!important;min-height:0!important;
    flex-wrap:nowrap!important;align-items:center!important;gap:0!important;
  }
  .yt-if-extension-layout #regex_container .regex-script-label > .drag-handle,
  .yt-if-extension-layout #regex_container .regex-script-label > .menu-handle{
    flex:0 0 auto!important;
  }
  .yt-if-extension-layout #regex_container .regex-script-label > .regex_script_name{
    flex:1 1 0%!important;min-width:0!important;overflow:hidden!important;
    text-overflow:ellipsis!important;white-space:nowrap!important;
  }
  .yt-if-extension-layout #regex_container .regex-script-label > .flex-container:last-child,
  .yt-if-extension-layout #regex_container .regex-script-label .regex_script_buttons{
    width:auto!important;max-width:100%!important;min-width:0!important;flex:0 1 auto!important;
    flex-wrap:nowrap!important;align-items:center!important;gap:0!important;
  }
  /* Let the title truncate while controls keep their intrinsic width. */
  .yt-if-extension-layout #regex_container .regex-script-label > .flex-container:last-child{
    flex:0 0 auto!important;flex-wrap:nowrap!important;gap:5px!important;
  }
  .yt-if-extension-layout #regex_container .regex_script_buttons{
    flex:0 0 auto!important;gap:5px!important;
  }
  .yt-if-extension-layout #regex_container .regex-script-label > .flex-container:last-child > .regex_script_buttons{
    flex:0 0 max-content!important;width:max-content!important;min-width:max-content!important;max-width:none!important;
  }
  .yt-if-extension-layout #regex_container .regex-script-label > .flex-container:last-child > .menu_button,
  .yt-if-extension-layout #regex_container .regex_script_buttons > .menu_button{
    flex:0 0 auto!important;
  }
  .yt-if-extension-layout #regex_container .flex-container > *{
    min-width:0!important;max-width:100%!important;box-sizing:border-box!important;
  }
  .yt-if-extension-layout #regex_container input,
  .yt-if-extension-layout #regex_container select,
  .yt-if-extension-layout #regex_container textarea{
    max-width:100%!important;min-width:0!important;box-sizing:border-box!important;
  }
  .yt-if-extension-layout .inline-drawer-header{
    min-width:0!important;overflow-wrap:anywhere;min-height:40px!important;padding:8px 10px!important;
  }
  .yt-if-extension-layout .inline-drawer-content{
    min-width:0!important;max-width:100%!important;overflow-x:hidden;padding-inline:10px!important;
  }
  .yt-if-extension-layout > .yt-if-extension-column > .yt-if-extension-row,
  .yt-if-extension-layout .yt-if-extension-body > .yt-if-extension-row{margin-block:3px!important;}
}
`;

const IGNORED_TAGS = new Set(['SCRIPT', 'STYLE', 'LINK', 'TEMPLATE']);

function isIgnoredElement(element) {
  return !element || IGNORED_TAGS.has(String(element.tagName || '').toUpperCase());
}

function isVacantContainer(element) {
  return Boolean(
    element?.classList?.contains?.('extension_container') &&
    !element.children?.length &&
    !String(element.textContent || '').trim(),
  );
}

// Reorder/insert only nodes that are out of place so mounted panels, open drawers
// and framework views (e.g. regex groups, Vue/React lists) are never detached.
function syncChildren(container, desired) {
  if (!container) return;
  const desiredSet = new Set(desired);
  const current = [...container.children].filter(child => desiredSet.has(child));
  if (current.length === desired.length && current.every((child, i) => child === desired[i])) return;
  let anchor = null;
  for (let i = desired.length - 1; i >= 0; i -= 1) {
    const target = desired[i];
    if (!target) continue;
    if (anchor === null) {
      if (target.parentNode !== container) container.appendChild(target);
    } else {
      let alreadyBefore = false;
      if (target.parentNode === container) {
        let cursor = target.nextElementSibling;
        while (cursor && !desiredSet.has(cursor)) cursor = cursor.nextElementSibling;
        alreadyBefore = cursor === anchor;
      }
      if (!alreadyBefore) container.insertBefore(target, anchor);
    }
    anchor = target;
  }
}

// Consolidate both columns into one real flex column plus a real collapsible body
// without display:contents, avoiding WebKit/TauriTavern reflow flicker while keeping
// every original DOM node's home parent and order recorded for lossless restore.
export function createExtensionLayout(get,update) {
  const classes=createClassOwner(),styles=createStyleOwner();
  const origins=new WeakMap(),tracked=new Set(),knownExtras=new Set();
  let group=null,lastChoices=[],originSeq=0;

  function rememberNode(element, parentOverride) {
    if (!element || element === group?.box || element === group?.body || isIgnoredElement(element)) return;
    const parent = parentOverride || element.parentElement;
    if (!parent || parent === group?.body) return;
    if (!origins.has(element)) {
      origins.set(element, { parent, seq: ++originSeq });
      tracked.add(element);
    }
  }

  function snapshotParent(parent, skip = null) {
    if (!parent?.children) return;
    for (const child of [...parent.children]) {
      if (skip && skip.has(child)) continue;
      rememberNode(child, parent);
    }
  }

  function restoreNodes(nodes) {
    const byParent = new Map();
    for (const element of nodes) {
      const origin = origins.get(element);
      if (!origin?.parent?.isConnected) continue;
      if (!element.isConnected) continue;
      if (!byParent.has(origin.parent)) byParent.set(origin.parent, []);
      byParent.get(origin.parent).push({ element, seq: origin.seq });
    }
    for (const [parent, list] of byParent) {
      list.sort((a, b) => a.seq - b.seq);
      const allForParent = [...tracked]
        .filter(el => el.isConnected && origins.get(el)?.parent === parent)
        .filter(el => el.parentElement === parent || list.some(item => item.element === el))
        .sort((a, b) => (origins.get(a)?.seq || 0) - (origins.get(b)?.seq || 0));
      syncChildren(parent, allForParent);
    }
  }

  function restoreAll() {
    restoreNodes(tracked);
    group?.box.remove();
    group = null;
    classes.clear();
    styles.clear();
  }

  function ensureGroup(root) {
    if (group?.box.parentElement === root) return group;
    if (group) {
      // Preserve children already inside body before reattaching box.
      root.prepend(group.box);
      return group;
    }
    const box = node('div', undefined, 'yt-if-extension-group inline-drawer');
    box.id = 'yt-if-more-extensions';
    const header = node('div', undefined, 'inline-drawer-toggle inline-drawer-header yt-if-extension-header');
    header.role = 'button';
    header.tabIndex = 0;
    const label = node('b'), icon = node('div');
    header.append(label, icon);
    const body = node('div', undefined, 'yt-if-extension-body');
    body.id = 'yt-if-more-extensions-body';
    body.hidden = true;
    box.append(header, body);
    root.prepend(box);
    header.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      update({ extensionsExpanded: !get().extensionsExpanded }, false);
      syncGroupVisibility();
    });
    header.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        header.click();
      }
    });
    group = { box, header, label, icon, body };
    return group;
  }

  function syncGroupVisibility() {
    if (!group) return;
    const expanded = !!get().extensionsExpanded;
    if (group.body.hidden !== !expanded) group.body.hidden = !expanded;
    const expandedStr = String(expanded);
    if (group.header.getAttribute('aria-expanded') !== expandedStr) {
      group.header.setAttribute('aria-expanded', expandedStr);
    }
    const iconClass = 'fa-solid inline-drawer-icon fa-circle-chevron-' + (expanded ? 'up up' : 'down down');
    if (group.icon.className !== iconClass) group.icon.className = iconClass;
  }

  function extrasRows(parent, roots) {
    const body = group?.body || null;
    function direct(target) {
      let cur = target;
      while (cur && cur.parentElement !== parent && (!body || cur.parentElement !== body)) {
        cur = cur.parentElement;
      }
      if (!cur || roots.includes(cur) || cur === group?.box) return null;
      return cur;
    }
    const url = document.getElementById('extensions_url'), status = document.getElementById('extensions_status');
    const connection = direct(url), heading = direct(status);
    if (!connection || !heading) {
      return [...knownExtras]
        .filter(e => e.isConnected)
        .sort((a, b) => (origins.get(a)?.seq || 0) - (origins.get(b)?.seq || 0));
    }
    const rows = new Set([connection, heading]);
    for (const id of ['extensions_api_key', 'extensions_connect', 'extensions_autoconnect']) {
      const row = direct(document.getElementById(id));
      if (row) rows.add(row);
    }
    const divider = heading.parentElement === parent ? heading.previousElementSibling : null;
    if (divider?.tagName === 'HR' && !roots.includes(divider)) rows.add(divider);
    for (const row of knownExtras) if (row.isConnected) rows.add(row);
    for (const row of rows) {
      rememberNode(row, origins.get(row)?.parent || parent);
      knownExtras.add(row);
    }
    return [...rows]
      .filter(e => e.isConnected)
      .sort((a, b) => (origins.get(a)?.seq || 0) - (origins.get(b)?.seq || 0));
  }

  function apply(choices) {
    lastChoices = choices;
    const s = get(), wanted = new Map(), geometry = new Map();
    const roots = ['extensions_settings', 'extensions_settings2']
      .map(id => document.getElementById(id))
      .filter(Boolean);
    const parent = roots[0]?.parentElement;
    const recognized = parent?.matches?.('.extensions_block,#rm_extensions_block') && roots.every(root => root.parentElement === parent);
    if (!s.enabled || !s.foldExtensions || !recognized) {
      restoreAll();
      return;
    }

    const primary = roots[0];
    const secondary = roots[1] || null;
    const rootSet = new Set(roots);
    snapshotParent(parent, rootSet);
    for (const root of roots) snapshotParent(root, new Set(group ? [group.box] : []));

    const extras = s.foldExtras ? extrasRows(parent, roots) : [];
    if (!s.foldExtras && knownExtras.size) {
      restoreNodes(knownExtras);
    }
    const extraSet = new Set(extras);

    const validChoices = choices.filter(c => c.element?.isConnected && !extraSet.has(c.element));
    const entries = new Map(validChoices.map(c => [c.element, c]));
    const selected = validChoices.filter(c => s.foldedExtensions.includes(c.key));
    const selectedSet = new Set(selected.map(c => c.element));

    // Collect every non-vacant, non-ignored panel item from both columns & our body.
    const pool = [];
    const seen = new Set();
    const collectFrom = container => {
      if (!container?.children) return;
      for (const element of [...container.children]) {
        if (!element || seen.has(element) || element === group?.box || isIgnoredElement(element)) continue;
        if (extraSet.has(element)) continue;
        seen.add(element);
        if (isVacantContainer(element)) {
          wantClass(wanted, element, 'yt-if-extension-vacant');
          continue;
        }
        pool.push(element);
      }
    };
    for (const root of roots) collectFrom(root);
    if (group?.body) collectFrom(group.body);

    const visibleItems = pool
      .filter(el => !selectedSet.has(el))
      .sort((a, b) => {
        const fallbackA = { element: a, key: 'id:' + a.id, label: a.querySelector?.('.inline-drawer-header')?.textContent?.trim() || '' };
        const fallbackB = { element: b, key: 'id:' + b.id, label: b.querySelector?.('.inline-drawer-header')?.textContent?.trim() || '' };
        const rankDiff = extensionRank(entries.get(a) || fallbackA, s.extensionOrder) - extensionRank(entries.get(b) || fallbackB, s.extensionOrder);
        if (rankDiff) return rankDiff;
        return (origins.get(a)?.seq || 0) - (origins.get(b)?.seq || 0);
      });

    const count = selected.length + (extras.length ? 1 : 0);
    if (count) {
      const current = ensureGroup(primary);
      const copy = '更多扩展设置（' + count + '）';
      if (current.label.textContent !== copy) current.label.textContent = copy;
      const ids = selected.map(c => c.element.id).filter(Boolean);
      if (extras.length) ids.push('extensions_status', 'extensions_url');
      if (ids.length) current.header.setAttribute('aria-controls', ids.join(' '));
      else current.header.removeAttribute('aria-controls');
      syncGroupVisibility();
      syncChildren(current.body, [...selected.map(c => c.element), ...extras]);
    } else if (group) {
      // Move any leftover children out before removing the container.
      syncChildren(primary, visibleItems);
      if (knownExtras.size) restoreNodes(knownExtras);
      if (group.body.children.length) restoreNodes([...group.body.children]);
      group.box.remove();
      group = null;
    }

    const desiredPrimary = group ? [group.box, ...visibleItems] : visibleItems;
    syncChildren(primary, desiredPrimary);

    // Apply layout classes and minimal container-level inline geometry (no display:contents,
    // no per-row inline style writes that could fight WebView layout or third-party styles).
    wantClass(wanted, parent, 'yt-if-extension-layout');
    wantStyle(geometry, parent, { display: 'flex', 'flex-direction': 'column', 'align-items': 'stretch' });

    let pastColumns = false;
    for (const child of parent.children) {
      if (rootSet.has(child)) { pastColumns = true; continue; }
      if (isIgnoredElement(child)) continue;
      wantClass(wanted, child, pastColumns ? 'yt-if-extension-suffix' : 'yt-if-extension-prefix');
    }

    wantClass(wanted, primary, 'yt-if-extension-column');
    wantStyle(geometry, primary, {
      display: 'flex',
      'flex-direction': 'column',
      'align-items': 'stretch',
      flex: '0 0 auto',
      width: '100%',
      'max-width': '100%',
      'min-width': '0px',
    });

    if (secondary) {
      wantClass(wanted, secondary, 'yt-if-extension-column');
      const hasRemainingVisible = [...secondary.children].some(el => !isIgnoredElement(el) && !isVacantContainer(el));
      if (!hasRemainingVisible) {
        wantClass(wanted, secondary, 'yt-if-extension-column-empty');
        wantStyle(geometry, secondary, { display: 'none' });
      } else {
        wantStyle(geometry, secondary, {
          display: 'flex',
          'flex-direction': 'column',
          'align-items': 'stretch',
          flex: '0 0 auto',
          width: '100%',
          'max-width': '100%',
          'min-width': '0px',
        });
      }
    }

    if (group) wantClass(wanted, group.box, 'yt-if-extension-row');
    for (const element of visibleItems) wantClass(wanted, element, 'yt-if-extension-row');
    for (const choice of selected) {
      wantClass(wanted, choice.element, 'yt-if-extension-row');
      wantClass(wanted, choice.element, 'yt-if-extension-folded');
    }
    for (const element of extras) {
      wantClass(wanted, element, 'yt-if-extras-row');
    }

    classes.sync(wanted);
    styles.sync(geometry);
  }

  return {
    apply,
    getBody: () => group?.body || null,
    destroy() {
      restoreAll();
      tracked.clear();
      knownExtras.clear();
      lastChoices = [];
    },
  };
}
