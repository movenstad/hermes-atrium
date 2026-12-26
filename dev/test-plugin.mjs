// Run plugin.js in real Chromium and assert what the Custom presets actually do.
//
//   npm --prefix dev install     # once, for playwright-core
//   node dev/test-plugin.mjs
//
// The plugin is loaded with stubbed SDK modules (real DOM nodes, so the settings
// tree renders) and a fake desktop file bridge, which is the only way to test a
// runtime plugin: it has no test entry point and its storage and file paths all
// come from the host.
//
// What this proves, and why each one is here rather than eyeballed:
//   - each Custom slot paints its own picture and its own ground, so a preset
//     cannot quietly fall back to the shipped painting;
//   - the gallery names and previews the right look;
//   - a knob move persists the marker plus the palette, to the record and to the
//     theme file, and does not leak into another slot;
//   - Reset returns a slot to its own preset, and moves its upload to the trash;
//   - an upload is never lost: not by a failed save, a move from local storage, a
//     file that cannot be read, or a while on an older Atrium;
//   - an install from the previous build adopts the presets but keeps real edits;
//   - the classic layout pauses the plugin without storing anything, and the
//     redesigned one brings the same look back;
//   - Atrium follows the theme and the mode from the SDK's theme hook: a preview
//     changes nothing, a pick pauses it, and an accent set in chat stays until a
//     look or a colour changes;
//   - the command palette opens the settings, and the left menu has no row;
//   - stopping the plugin, a load that fails partway and a reload leave no timer,
//     listener, style or attribute behind;
//   - the copy check and the Theme file button follow what really happened;
//   - every word Atrium shows goes through Hermes's translations, follows a
//     language switch and falls back to English;
//   - the source neither searches nor observes the app's page.
import { chromium } from 'playwright-core'
import fs from 'node:fs/promises'
import path from 'node:path'
import { buildFakeInstall, findChrome, serve } from './lib/preset.mjs'

const HERE = import.meta.dirname
// Everything the run generates (stubs, harness page, screenshots, last result)
// goes here, so the tool's own folder stays two source files and a lib.
const WORK = path.join(HERE, '.work')
const WINDOW = { width: 1600, height: 1000 }

// The SDK stub returns REAL elements. A stub returning null or a plain object
// looks fine and then every appendChild of a settings page throws, because the
// plugin's tree never became nodes and every control assertion fails for the
// wrong reason.
const SDK = `
export const atom = (init) => {
  let v = init; const subs = new Set()
  return { get: () => v, set: (n) => { const o = v; v = n; for (const f of subs) f(n, o) }, subscribe: (f) => { subs.add(f); return () => subs.delete(f) } }
}
export const useValue = (a) => a.get()
// A focused session, so the chat mark follows host state as it does in the app.
export const host = { state: { focusedSessionId: atom('run-1'), focusedStoredSessionId: atom(null) }, navigate: path => { window.__route = path } }
// Builds the address the way Hermes 1.0.0 does (contrib/settings-pages.ts).
export const pluginSettingsHref = (plugin, page) => '/settings?' + new URLSearchParams({ tab: 'plugins', plugin, ...(page ? { ppage: page } : {}) })
// The area names, as Hermes 1.0.0 exports them.
export const CHAT_EMPTY_AREA = 'chat.empty', PALETTE_AREA = 'palette', SIDEBAR_NAV_AREA = 'sidebar.nav', THEMES_AREA = 'themes', TRANSCRIPT_DIRECTIVE_AREA = 'transcript.directives'
export const STATUSBAR_AREAS = { left: 'statusBar.left', right: 'statusBar.right' }
export const TITLEBAR_AREAS = { center: 'titleBar.center', left: 'titleBar.left', right: 'titleBar.right' }
const el = (tag) => (props) => {
  const p = props || {}
  const node = document.createElement(tag)
  for (const [k, v] of Object.entries(p)) {
    if (k === 'ref' && v) { if (typeof v === 'function') queueMicrotask(() => v(node)); else v.current = node }
    if (k === 'children' || k === 'key' || k === 'ref') continue
    if (k === 'className') node.className = v
    else if (k === 'style' && v && typeof v === 'object') Object.assign(node.style, v)
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v)
    else if (v !== undefined && v !== null && v !== false) { try { node.setAttribute(k, v === true ? '' : String(v)) } catch {} }
  }
  const add = (kid) => {
    if (kid === null || kid === undefined || kid === false || kid === true) return
    if (Array.isArray(kid)) return kid.forEach(add)
    node.appendChild(typeof kid === 'object' && kid.nodeType ? kid : document.createTextNode(String(kid)))
  }
  add(p.children)
  return node
}
export const Codicon = el('span'), SelectContent = el('div'), SelectItem = el('div'),
  SelectTrigger = el('div'), SelectValue = el('span')
// The settings components take the properties of the real ones in Hermes 1.0.0 and
// throw on any other: app/settings/primitives.tsx (ListRow, ToggleRow) and
// components/ui/{button,input,segmented-control,confirm-dialog}.tsx. Button and
// Input hand what they do not know to the element, so only their own are listed.
const only = (name, props, known) => {
  for (const key of Object.keys(props)) if (!known.split(' ').includes(key)) throw new Error(name + ' has no property ' + key)
  return props
}
const oneOf = (name, value, known) => { if (value !== undefined && !known.split(' ').includes(value)) throw new Error(name + ' has no ' + value) }
export const Button = ({ variant, size, asChild, loading, ...props }) => {
  oneOf('Button', variant, 'default destructive destructiveOutline outline secondary chip ghost grip floating link text textStrong')
  oneOf('Button', size, 'default xs sm lg touch inline micro icon icon-xs icon-compact icon-sm icon-lg grip icon-titlebar')
  return el('button')(props)
}
export const Input = ({ size, prefix, suffix, containerClassName, ...props }) => el('input')({ autoComplete: 'off', spellCheck: false, ...props })
export const ListRow = props => {
  const { title, description, hint, action, below, id, className } = only('ListRow', props, 'title description hint action below data-tour id wide className')
  return el('div')({ id, className, 'data-slot': 'settings-row', children: [
    el('span')({ children: title }), description && el('div')({ children: description }), hint && el('div')({ children: hint }), action, below] })
}
export const ToggleRow = props => {
  const { checked, label, onChange, disabled, info, ...row } = only('ToggleRow', props, 'checked below data-tour description disabled hint id info label onChange wide')
  return ListRow({ ...row, title: label, action: el('button')({ role: 'switch', 'aria-label': label, 'aria-checked': String(checked), disabled, onClick: () => onChange(!checked) }) })
}
export const SegmentedControl = props => {
  const { options, value, onChange, className, disabled, sizing } = only('SegmentedControl', props, 'options value onChange className disabled sizing')
  oneOf('SegmentedControl', sizing, 'equal content')
  return el('div')({ className, 'data-slot': 'segmented-control', children: options.map(({ id, label }) =>
    el('button')({ type: 'button', 'aria-pressed': String(value === id), disabled, onClick: () => onChange(id), children: label })) })
}
// The redesign's dialog: a destructive one starts on Cancel, and Enter answers the
// focused button. Without dismissOnConfirm the real one stays up a moment longer.
export const ConfirmDialog = props => {
  const { open, onClose, onConfirm, title, description, children, confirmLabel, cancelLabel, destructive, dismissOnConfirm } =
    only('ConfirmDialog', props, 'open onClose onConfirm title description children confirmLabel busyLabel doneLabel cancelLabel destructive dismissOnConfirm secondaryAction')
  if (!open) return null
  const cancel = el('button')({ onClick: onClose, children: cancelLabel ?? 'Cancel' })
  const confirm = el('button')({ children: confirmLabel ?? 'Confirm', onClick: async () => { await onConfirm(); if (dismissOnConfirm) onClose(); else setTimeout(onClose, 600) } })
  const dialog = el('div')({ role: 'dialog', onKeyDown: event => { if (event.key === 'Escape') onClose() }, children: [el('h2')({ children: title }), el('p')({ children: description }), children, cancel, confirm] })
  queueMicrotask(() => (window.__portal && destructive ? cancel : confirm).focus())
  return dialog
}
// The last select drawn keeps its handler, so a test can pick a value.
export const Select = props => { window.__select = props.onValueChange; return el('div')(props) }
export const requestTheme = name => { (window.__themeRequests ||= []).push(name) }, setAccentOverride = () => {}
// The app's theme hook. Like the real one it holds the theme in use, which a
// preview does not change.
export const useTheme = () => ({ themeName: window.__themeName, resolvedMode: window.__resolvedMode })
// Which layout the app draws. open() sets it.
export const usePortalShell = () => window.__portal
// The reactive way to read a plugin's text. Only what is drawn follows a switch.
export const usePluginI18n = id => (key, ...args) => window.__i18n.translate(id, key, args)
`

// Components are called directly by the JSX stub, so an effect runs at once and
// its cleanup is kept for the test to call: that is a mount and an unmount.
const REACT = `
export const useRef = current => ({ current })
export const useEffect = (fn) => { const off = fn(); (window.__effects ||= []).push(off) }
`

const JSX = `
// A real-DOM renderer for the plugin's jsx() calls. \`dangerouslySetInnerHTML\` is
// implemented because the plugin uses it for its own static SVG mark
// (ATRIUM_MARK_SVG, a module constant, no user input); a stub that skipped it
// would render an empty settings header and prove nothing about the tree.
const el = (tag) => (props) => {
  const p = props || {}
  const node = document.createElement(tag)
  for (const [k, v] of Object.entries(p)) {
    if (k === 'ref' && v) { if (typeof v === 'function') queueMicrotask(() => v(node)); else v.current = node }
    if (k === 'children' || k === 'key' || k === 'ref') continue
    if (k === 'className') node.className = v
    else if (k === 'style' && v && typeof v === 'object') Object.assign(node.style, v)
    else if (k === 'dangerouslySetInnerHTML' && v && v.__html) node.innerHTML = v.__html
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v)
    else if (v !== undefined && v !== null && v !== false) { try { node.setAttribute(k, v === true ? '' : String(v)) } catch {} }
  }
  const add = (kid) => {
    if (kid === null || kid === undefined || kid === false || kid === true) return
    if (Array.isArray(kid)) return kid.forEach(add)
    node.appendChild(typeof kid === 'object' && kid.nodeType ? kid : document.createTextNode(String(kid)))
  }
  add(p.children)
  return node
}
export const jsx = (tag, props) => (typeof tag === 'string' ? el(tag)(props) : (typeof tag === 'function' ? tag(props) : el(tag)(props)))
export const jsxs = jsx
export const Fragment = (props) => {
  const f = document.createDocumentFragment()
  const add = (k) => {
    if (k === null || k === undefined || k === false || k === true) return
    if (Array.isArray(k)) return k.forEach(add)
    f.appendChild(typeof k === 'object' && k.nodeType ? k : document.createTextNode(String(k)))
  }
  add(props && props.children)
  return f
}
`

// What may show without marks in the made-up language: names, file names and
// numbers. Cancel is Hermes's own.
const NAMES = '^(Hermes Atrium|Gruvbox|Watzmann|Stalheim|Dresden|Cancel|[\\w-]+\\.(json|jpg)( · 4096 x 2428)?|[\\d.]+(%|:1| rem))$'

// The host's own chain stands in as a few translucent grounds; what matters is
// that the plugin's sheet is installed over a page that looks like the app.
const page = (assetNames) => `<!doctype html><html class="dark" data-hermes-theme="hermes-atrium"><head><meta charset="utf-8"><style>
:root.dark { --ui-bg-tertiary: rgba(30,32,40,.6); --ui-widget-surface-background: rgba(30,32,40,.6); }
html, body { margin: 0; height: 100%; }
[data-slot='aui_assistant-message-content'] { max-width: 736px; margin: 120px auto; min-height: 300px; color: #eee; font: 15px/1.6 system-ui; }
[data-slot='sidebar'] { position: fixed; left: 0; top: 0; bottom: 0; width: 240px; }
</style></head><body>
<div data-slot="sidebar"></div>
<div data-slot="aui_assistant-message-content">A reply sitting in the reading column, long enough to occupy a few lines and to be measured against the picture behind it.</div>
<script type="module">
// Everything still running on the page, whoever started it: a bare setTimeout is
// a leak exactly because the plugin context never hears of it. Playwright puts
// listeners on the page too, so only those the plugin asked for are counted.
const live = window.__live = { timers: new Map(), listeners: [] }
const { setTimeout: startTimeout, setInterval: startInterval, clearTimeout: stopTimer } = window
window.setTimeout = (fn, ms) => { const id = startTimeout(() => { live.timers.delete(id); fn() }, ms); live.timers.set(id, 'timeout'); return id }
window.setInterval = (fn, ms) => { const id = startInterval(fn, ms); live.timers.set(id, 'interval'); return id }
window.clearTimeout = window.clearInterval = id => { live.timers.delete(id); stopTimer(id) }
for (const target of [window, document]) {
  const add = target.addEventListener.bind(target), remove = target.removeEventListener.bind(target)
  const capture = options => Boolean(typeof options === 'object' ? options?.capture : options)
  target.addEventListener = (type, fn, options) => { if (new Error().stack.includes('/plugin.js')) live.listeners.push({ type, fn, capture: capture(options) }); add(type, fn, options) }
  target.removeEventListener = (type, fn, options) => {
    live.listeners = live.listeners.filter(l => !(l.type === type && l.fn === fn && l.capture === capture(options)))
    remove(type, fn, options)
  }
}
const PREFIX = 'hermes.plugin.hermes-atrium.'
// A plugin's text, resolved as Hermes 1.0.0 does (i18n/plugin-i18n.ts and
// translateFrom in i18n/runtime.ts): the language in use, then the plugin's
// English, then the key. \`once\` counts the reads that do not follow a switch.
const i18n = window.__i18n = {
  locale: 'en', bundles: new Map(), listeners: new Set(), once: 0, shown: new Set(), bare: [],
  translate: (id, key, args) => {
    for (const locale of [i18n.locale, 'en']) {
      const value = key.split('.').reduce((at, part) => at?.[part], i18n.bundles.get(id)?.[locale])
      if (typeof value === 'string') return value
      if (typeof value === 'function') return value(...args)
    }
    return key
  }
}
window.__setLocale = locale => { if (locale !== i18n.locale) { i18n.locale = locale; i18n.listeners.forEach(run => run()) } }
// A made-up language with every message in marks, made from the plugin's English.
// It notes which messages were read, and words put into one without marks of
// their own. sessionStorage.leftOut names a message it does not have.
const NAME = new RegExp(${JSON.stringify(NAMES)})
const marked = (tree, path = '') => {
  const out = {}
  for (const [name, value] of Object.entries(tree)) {
    const key = path + name
    if (key === sessionStorage.getItem('leftOut')) continue
    if (typeof value === 'object') { out[name] = marked(value, key + '.'); continue }
    Object.defineProperty(out, name, { enumerable: true, get: () => {
      i18n.shown.add(key)
      if (typeof value === 'string') return '«' + value + '»'
      return (...args) => {
        i18n.bare.push(...args.filter(arg => typeof arg === 'string' && !arg.includes('«') && !NAME.test(arg)))
        return '«' + value(...args) + '»'
      }
    } })
  }
  return out
}
// A test can leave theme files on this fake disk for the next load.
const files = new Map(JSON.parse(sessionStorage.getItem('files') || '[]'))
window.__bridge = { calls: [], files }
// The theme the app painted at boot, before any plugin loaded.
window.__themeName = document.documentElement.dataset.hermesTheme = sessionStorage.getItem('bootTheme') || 'hermes-atrium'
window.__resolvedMode = 'dark'
// A test can make one bridge call slow.
const disk = async name => { if (sessionStorage.getItem('slow') === name) await new Promise(r => startTimeout(r, 400)) }
window.hermesDesktop = {
  desktopPluginsRoot: async () => sessionStorage.getItem('root') || '/fake/home/.hermes/desktop-plugins',
  readDir: async (dir) => {
    window.__bridge.calls.push(['readDir', dir])
    await disk('readDir')
    const base = dir.replace(/\\\\/g, '/')
    if (base.endsWith('/desktop-plugins')) return { entries: [{ name: 'hermes-atrium', path: base + '/hermes-atrium', isDirectory: true }] }
    if (base.endsWith('/hermes-atrium')) return { entries: [
      { name: 'plugin.js', path: base + '/plugin.js', isDirectory: false },
      { name: 'assets', path: base + '/assets', isDirectory: true }] }
    if (base.endsWith('/hermes-atrium/assets')) {
      return { entries: ${JSON.stringify(assetNames)}.map(n => ({ name: n, path: base + '/' + n, isDirectory: false })) }
    }
    return { entries: [] }
  },
  readFileText: async (p) => { window.__bridge.calls.push(['readFileText', p]); await disk('readFileText'); return files.has(p) ? { ok: true, text: files.get(p) } : { ok: false, text: '' } },
  writeTextFile: async (p, t) => { window.__bridge.calls.push(['writeTextFile', p]); await window.__save?.(); files.set(p, t); return { ok: true } },
  revealPath: async (p) => { window.__bridge.calls.push(['revealPath', p]); return true }
}
// The plugin context, with the lifetime rules of createPluginContext and
// createPluginLifetime in Hermes 1.0.0: everything taken out through it is undone
// when the plugin stops, and what is taken out after that is not.
const failAt = sessionStorage.getItem('failAt')
const createCtx = disposers => {
  const track = dispose => { disposers.push(dispose); return dispose }
  const cleanups = new Set()
  const scoped = cleanup => {
    if (!cleanups.tracked) { cleanups.tracked = true; track(() => { cleanups.forEach(run => run()); cleanups.clear() }) }
    cleanups.add(cleanup)
    return () => { cleanups.delete(cleanup); cleanup() }
  }
  return {
    storage: {
      get: (k, d) => { const raw = localStorage.getItem(PREFIX + k); return raw === null ? d : JSON.parse(raw) },
      set: (k, v) => { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)) } catch {} },
      remove: (k) => localStorage.removeItem(PREFIX + k)
    },
    register: (c) => {
      if (c.id === failAt) throw new Error('made to fail at ' + failAt)
      // One entry for each id in an area: a second one takes its place.
      window.__contribs = (window.__contribs || []).filter(x => x.area !== c.area || x.id !== c.id).concat(c)
      if (c.area === 'themes') (window.__themes ||= []).push(c)
      return track(() => { window.__contribs = window.__contribs.filter(x => x !== c) })
    },
    registerSettingsPage: (p) => {
      if (failAt === 'settings') throw new Error('made to fail at settings')
      window.__settings = p
      return track(() => { window.__settings = null })
    },
    onDispose: fn => { track(fn) },
    i18n: {
      register: bundles => {
        i18n.bundles.set('hermes-atrium', { ...bundles, xx: marked(bundles.en) })
        return track(() => i18n.bundles.delete('hermes-atrium'))
      },
      onLocaleChange: fn => { i18n.listeners.add(fn); return track(() => i18n.listeners.delete(fn)) },
      t: (key, ...args) => { i18n.once += 1; return i18n.translate('hermes-atrium', key, args) }
    },
    setTimeout: (fn, ms) => {
      const clear = () => clearTimeout(id)
      const id = setTimeout(() => { cleanups.delete(clear); fn() }, ms)
      return scoped(clear)
    },
    setInterval: (fn, ms) => { const id = setInterval(fn, ms); return scoped(() => clearInterval(id)) },
    addEventListener: (target, type, fn, options) => {
      target.addEventListener(type, fn, options)
      return scoped(() => target.removeEventListener(type, fn, options))
    },
    files: Object.fromEntries(['readText', 'writeText', 'trash'].map(op => [op, (folder, path, text) => window.__folder(op, folder + '/' + path, text)])),
    os: {
      writeClipboard: async text => { (window.__copied ||= []).push(text); return window.__clipboard !== false },
      revealPath: async p => { window.__bridge.calls.push(['os.revealPath', p]); return true }
    }
  }
}
// Loading and stopping, as the app's runtime loader does it: a load that throws is
// rolled back, and a cleanup that throws does not hold up the others.
let loads = 0
window.__load = async () => {
  const { default: plugin } = await import('/plugin.js?load=' + (loads += 1))
  const disposers = []
  window.__stop = () => disposers.splice(0).forEach(dispose => { try { dispose() } catch (e) { console.error('disposer failed: ' + e) } })
  try { plugin.register(createCtx(disposers)) } catch (e) { window.__loadError = String(e); window.__stop() }
}
await window.__load()
// Draws the settings page asked for, or all of them, each in its own section. The
// stand-ins draw once, so a test calls this again to see a change.
window.__mountSettings = only => {
  if (!window.__settings) return false
  document.querySelectorAll('#atrium-settings').forEach(n => n.remove())
  const host = document.createElement('div')
  host.id = 'atrium-settings'
  for (const { id, render } of [{ id: 'looks', render: window.__settings.render }, ...(window.__settings.children || [])]) {
    if (only && only !== id) continue
    const part = document.createElement('section')
    part.dataset.page = id
    part.appendChild(render())
    host.appendChild(part)
  }
  document.body.appendChild(host)
  return true
}
window.__registered = true
</script></body></html>`

const results = []
const check = (name, pass, detail) => {
  results.push({ name, pass, detail })
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  - ' + detail : ''}`)
}

async function main() {
  const { dir, assets } = await buildFakeInstall()
  await fs.rm(WORK, { recursive: true, force: true })
  await fs.mkdir(WORK, { recursive: true })
  await fs.writeFile(path.join(WORK, 'sdk.js'), SDK)
  await fs.writeFile(path.join(WORK, 'jsx.js'), JSX)
  await fs.writeFile(path.join(WORK, 'react.js'), REACT)
  const assetNames = await fs.readdir(assets)
  await fs.writeFile(path.join(WORK, 'index.html'), page(assetNames))

  const { server, origin } = await serve({
    '/': path.join(WORK, 'index.html'),
    '/index.html': path.join(WORK, 'index.html'),
    '/sdk.js': path.join(WORK, 'sdk.js'),
    '/jsx.js': path.join(WORK, 'jsx.js'),
    '/react.js': path.join(WORK, 'react.js'),
    '/plugin.js': path.join(dir, 'plugin.js'),
    // The page is http, so it may not load file:// urls. The plugin's own sheet
    // is rewritten to these routes in the screenshot pass at the end.
    ...Object.fromEntries(assetNames.map(n => [`/assets/${n}`, path.join(assets, n)]))
  })

  const browser = await chromium.launch({ executablePath: await findChrome(), args: ['--no-sandbox'] })
  const view = await browser.newPage({ viewport: WINDOW })
  const logs = []
  view.on('console', m => logs.push(`[${m.type()}] ${m.text()}`))
  view.on('pageerror', e => logs.push(`[pageerror] ${e.message}`))
  // The plugin's data folder. It lives out here, so it outlasts a reload like the
  // real one. The answers and the size limit are those of plugin-files-ops.ts in
  // Hermes 1.0.0. A test sets `fail` to an operation or to 'short' (a write that
  // loses its end), and `hold` to a promise the next operations wait for.
  const folder = { files: new Map(), trashed: new Map(), calls: [], fail: '', hold: null }
  await view.exposeFunction('__folder', async (op, name, text) => {
    folder.calls.push(`${op} ${name}`)
    await folder.hold
    const refuse = error => ({ ok: false, error, message: error })
    if (folder.fail === op) return refuse('io-error')
    if (op === 'writeText') {
      if (Buffer.byteLength(text) > 4 * 1024 * 1024) return refuse('too-large')
      folder.files.set(name, folder.fail === 'short' ? text.slice(0, -100) : text)
      return { ok: true, path: name, size: text.length, mtimeMs: 0 }
    }
    if (!folder.files.has(name)) return refuse('not-found')
    if (op === 'readText') return { ok: true, text: folder.files.get(name), size: folder.files.get(name).length, mtimeMs: 0 }
    folder.trashed.set(name, folder.files.get(name))
    folder.files.delete(name)
    return { ok: true }
  })
  // What the app does with its layout: marks the page and mounts the title bar
  // slot, whose entry reports the layout to the plugin.
  const appShell = portal => view.evaluate(on => {
    if (on) document.documentElement.dataset.shell = 'portal'
    else delete document.documentElement.dataset.shell
    window.__portal = on
    window.__contribs.find(c => c.area === 'titleBar.center').render()
  }, portal)
  // The redesigned layout unless a test asks for none, a window that never reports.
  const open = async ({ report = true } = {}) => {
    await view.goto(`${origin}/index.html?v=${Date.now()}`)
    await view.waitForFunction(() => window.__registered === true, null, { timeout: 20000 }).catch(() => {})
    if (report) await appShell(true)
    await view.waitForTimeout(1200)
  }
  // What the app does when its theme or its mode changes: the title bar entry
  // hears it from the hook first, then the app paints its page.
  const hermes = async ({ theme, mode, ground }) => {
    await view.evaluate(next => {
      const root = document.documentElement
      if (next.theme) window.__themeName = next.theme
      if (next.mode) window.__resolvedMode = next.mode
      window.__contribs.find(c => c.area === 'titleBar.center').render()
      root.classList.toggle('dark', window.__resolvedMode === 'dark')
      root.dataset.hermesTheme = window.__themeName
      if (next.ground) document.body.style.backgroundColor = next.ground
    }, { theme, mode, ground })
    await view.waitForTimeout(400)
  }
  // Looking through the theme list paints a theme that is not in use.
  const preview = async name => {
    await view.evaluate(n => { document.documentElement.dataset.hermesTheme = n; window.__contribs.find(c => c.area === 'titleBar.center').render() }, name)
    await view.waitForTimeout(400)
  }
  const setLook = look => view.evaluate(l => localStorage.setItem('hermes.plugin.hermes-atrium.look', JSON.stringify(l)), look)
  const readRecord = key => view.evaluate(k => {
    const raw = localStorage.getItem('hermes.plugin.hermes-atrium.' + k)
    return raw === null ? null : JSON.parse(raw)
  }, key)

  await open()

  check('plugin registers', await view.evaluate(() => window.__registered === true))
  check('settings page contributed', await view.evaluate(() => !!window.__settings))
  // Runs every palette entry the way the palette does, and says where it led.
  const runCommands = () => view.evaluate(() => window.__contribs.filter(c => c.area === 'palette').map(c => {
    window.__route = ''
    c.data.run()
    return `${c.data.label} -> ${window.__route}`
  }).join(' | '))
  const OPENS_SETTINGS = 'Open Atrium settings -> /settings?tab=plugins&plugin=hermes-atrium'
  const commands = await runCommands()
  check('one palette command opens the settings page', commands === OPENS_SETTINGS, commands)
  check('nothing is registered in the left menu', await view.evaluate(() => !window.__contribs.some(c => c.area === 'sidebar.nav')))
  check('painting resolved', logs.some(l => l.includes('[hermes-atrium] painting:')), logs.find(l => l.includes('painting:')) || 'no line')
  check('no page errors', !logs.some(l => l.startsWith('[pageerror]')), logs.filter(l => l.startsWith('[pageerror]')).join(' | '))
  const sheet = await view.evaluate(() => [
    document.getElementById('atr-chrome-base')?.textContent.length || 0,
    document.getElementById('atr-chrome-details')?.textContent.length || 0
  ])
  check('both sheet sections installed', sheet[0] > 1000 && sheet[1] > 1000, `${sheet[0]} / ${sheet[1]} chars`)

  // Every Custom slot paints its own picture and its own ground.
  for (const [look, file, ground] of [
    ['custom', 'johan-christian-dahl-the-watzmann.jpg', '#0d1117'],
    ['custom2', 'johan-christian-dahl-stalheim.jpg', '#2f2b22'],
    ['custom3', 'johan-christian-dahl-view-of-dresden-by-moonlight.jpg', '#0d1117']
  ]) {
    await setLook(look)
    await open()
    const state = await view.evaluate(() => {
      const base = document.getElementById('atr-chrome-base')?.textContent || ''
      const bg = base.slice(base.indexOf('html::before'))
      const pic = /url\("(file:[^"]+)"\);/.exec(bg)
      const g = /--theme-neutral-chrome: rgba\((\d+), (\d+), (\d+)/.exec(base)
      return { pic: pic ? decodeURI(pic[1]) : null, ground: g ? '#' + [g[1], g[2], g[3]].map(v => Number(v).toString(16).padStart(2, '0')).join('') : null }
    })
    check(`${look} paints ${file}`, !!state.pic && state.pic.endsWith('/assets/' + file), state.pic ? state.pic.split('/').pop() : 'no url')
    check(`${look} keeps its own ground`, state.ground === ground, String(state.ground))
    if (state.pic) {
      // The fake root is a temp dir; the bytes come from there, not from the
      // fake home the plugin was told about.
      const disk = decodeURIComponent(state.pic.replace('file://', '')).replace(/.*hermes-atrium/, path.join(dir, '..', 'hermes-atrium'))
      try {
        const bytes = await fs.readFile(disk)
        check(`${look} picture is a real JPEG`, bytes[0] === 0xff && bytes[1] === 0xd8 && bytes.length > 100000, `${bytes.length} bytes`)
      } catch (e) { check(`${look} picture is a real JPEG`, false, String(e.message)) }
    }
  }

  // ── light and dark ──────────────────────────────────────────────────────
  // The look on screen (Custom 3 here) hands the app both of its sets from the
  // first moment, so the app never paints one mode with another look's colours.
  const published = () => view.evaluate(() => {
    const themes = window.__themes || []
    const of = c => c ? { light: c.data.colors.background, dark: c.data.darkColors?.background } : null
    return { first: of(themes[0]), count: themes.length }
  })
  const first = await published()
  check('the first theme published is the look on screen, in both modes',
    first.first?.light === 'rgba(238, 242, 247, 0.88)' && first.first?.dark === 'rgba(13, 17, 23, 0.88)', JSON.stringify(first))

  await view.evaluate(() => {
    const probe = document.createElement('div')
    probe.id = 'atr-mode-probe'
    probe.innerHTML = '<div data-slot="aui_thread-content"><div data-slot="code-card">card</div></div>'
      + '<div data-slot="aui_user-message-root"><p>prose <code>inline</code></p><pre><code>block</code></pre></div>'
    document.body.appendChild(probe)
  })
  const paintedState = () => view.evaluate(() => {
    const css = [...document.querySelectorAll('style')].map(s => s.textContent).join('\n')
    const style = selector => { const el = document.querySelector('#atr-mode-probe ' + selector); return el ? getComputedStyle(el) : {} }
    return {
      ground: /--theme-neutral-chrome: rgba\((\d+, \d+, \d+)/.exec(css)?.[1] || null,
      card: style('[data-slot="code-card"]').backgroundColor,
      halo: style('p').textShadow,
      inline: style('p code').backgroundColor,
      lift: /\.shiki \{ filter: brightness\(([\d.]+)\)/.exec(css)?.[1] || null
    }
  })
  const appMode = async mode => {
    await hermes({ mode })
    return paintedState()
  }
  const inDark = await appMode('dark')
  check('dark mode paints the dark set', inDark.ground === '13, 17, 23' && inDark.card === 'rgb(13, 17, 23)' && inDark.halo !== 'none', JSON.stringify(inDark))
  check('syntax colours are lifted', Number(inDark.lift) > 1, String(inDark.lift))
  const inLight = await appMode('light')
  check('light mode paints the light set', inLight.ground === '238, 242, 247' && inLight.card === 'rgb(246, 248, 251)' && inLight.halo === 'none', JSON.stringify(inLight))
  check('light mode puts inline code on the light ground', inLight.inline.startsWith('rgba(246, 248, 251'), inLight.inline)
  // Light mode lays nothing over the picture of an empty chat: every gradient on
  // its layer is fully clear, with no grain or top shade. Behind a conversation
  // Reading focus tones it toward the light set and never dims it, so dark ink
  // has a pale ground: darkening it there left dark text on a dark picture.
  const tint = await view.evaluate(() => {
    const css = [...document.querySelectorAll('style')].map(s => s.textContent).join(String.fromCharCode(10))
    const layers = [...css.matchAll(/(?:^|\s)html::before \{[^}]*\}/g)].map(m => m[0])
    const alphas = layers.flatMap(layer => [...layer.matchAll(/rgba\(\d+, \d+, \d+, ([\d.]+)\)/g)].map(m => Number(m[1])))
    const chat = /(?:^|\s)html::after \{[^}]*\}/.exec(css)?.[0] || ''
    return {
      layers: layers.length, alphas: alphas.length, strongest: Math.max(0, ...alphas),
      grain: layers.some(layer => layer.includes('feTurbulence')),
      chat,
      darkens: chat.includes('rgba(13, 17, 23,'),
      dims: [...css.matchAll(/brightness\(([\d.]+)\)/g)].some(m => Number(m[1]) < 1 && !/\.shiki/.test(css.slice(Math.max(0, m.index - 40), m.index))),
      shade: /html:root body::after/.test(css),
      emptyInk: /html:not\(\.dark\) \[data-slot='aui_intro'\][^{]*\{\s*color: (#[0-9a-f]{6})/i.exec(css)?.[1] || null
    }
  })
  check('light mode lays no tint over an empty chat\'s picture',
    tint.layers >= 1 && tint.alphas > 0 && tint.strongest === 0 && !tint.grain && !tint.shade, JSON.stringify(tint))
  check('a light conversation tones the picture light, not dark', tint.chat.length > 0 && !tint.darkens && !tint.dims, `${tint.darkens} ${tint.dims} ${tint.chat.slice(0, 300)}`)
  check('words on the bare picture stay light in light mode', tint.emptyInk === '#e6edf3', String(tint.emptyInk))

  // A switch made while the window is hidden gets its reply panel once shown.
  const replyPanel = () => view.evaluate(() => document.getElementById('atr-reply-ground')?.textContent || '')
  await appMode('dark')
  const panelDark = await replyPanel()
  await view.evaluate(() => Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__hidden === true }))
  await view.evaluate(() => { window.__hidden = true })
  await appMode('light')
  const panelHidden = await replyPanel()
  await view.evaluate(() => { window.__hidden = false; document.dispatchEvent(new Event('visibilitychange')) })
  await view.waitForTimeout(300)
  const panelShown = await replyPanel()
  check('a hidden window solves its reply panel once shown', panelDark !== '' && panelHidden === panelDark && panelShown !== panelDark, `${panelDark.length} ${panelHidden === panelDark} ${panelShown !== panelDark}`)

  // A knob moved in light mode changes the light set and leaves the dark one.
  await view.evaluate(() => window.__mountSettings())
  await view.waitForTimeout(200)
  const note = await view.evaluate(() => document.getElementById('atrium-settings').textContent.includes('You are editing Custom 3 in light mode'))
  check('settings say which set is being edited', note)
  await view.evaluate(() => {
    const box = document.querySelector('#atrium-settings input[type=color][aria-label="Links"]')
    box.value = '#123456'
    box.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await view.waitForTimeout(400)
  const edited = await readRecord('skin3')
  const editedFile = await view.evaluate(() => {
    const p = [...window.__bridge.files.keys()].find(k => k.endsWith('hermes-atrium-theme-3.json'))
    return p ? JSON.parse(window.__bridge.files.get(p)) : null
  })
  check('a light edit lands in the light set only', edited?.light?.link === '#123456' && edited?.link === '#8cc8ff', `${edited?.light?.link} / ${edited?.link}`)
  check('the theme file carries both sets', editedFile?.light?.link === '#123456' && editedFile?.link === '#8cc8ff', `${editedFile?.light?.link} / ${editedFile?.link}`)
  await open()
  check('a light edit survives a restart', (await readRecord('skin3'))?.light?.link === '#123456')

  // The mode comes from the title bar entry. The page's class, which a preview
  // of a theme in the other mode moves too, has no say.
  await view.evaluate(() => {
    const probe = document.createElement('div')
    probe.id = 'atr-mode-probe'
    probe.innerHTML = '<div data-slot="aui_thread-content"><div data-slot="code-card">card</div></div>'
      + '<div data-slot="aui_user-message-root"><p>prose <code>inline</code></p></div>'
    document.body.appendChild(probe)
  })
  check('the title bar entry reports a switch to light', (await appMode('light')).ground === '238, 242, 247')
  await view.evaluate(() => { document.documentElement.classList.add('dark'); document.documentElement.dataset.hermesTheme = 'hermes-atrium' })
  await view.waitForTimeout(400)
  const classOnly = await paintedState()
  check("the page's class does not decide the mode", classOnly.ground === '238, 242, 247', String(classOnly.ground))
  await view.evaluate(() => {
    document.getElementById('atr-mode-probe')?.remove()
    localStorage.removeItem('hermes.plugin.hermes-atrium.skin3')
  })

  // Light edits are kept even where the dark values are still the shipped ones.
  await view.evaluate(() => {
    localStorage.setItem('hermes.plugin.hermes-atrium.gruvboxSkin', JSON.stringify({ ground: '#282828', light: { link: '#111111' } }))
    localStorage.setItem('hermes.plugin.hermes-atrium.look', JSON.stringify('gruvbox'))
  })
  await open()
  const kept = await view.evaluate(() => {
    const theme = window.__themes?.[0]?.data
    return { light: theme?.colors.background, dark: theme?.darkColors.background }
  })
  check('Gruvbox publishes its light and dark sets', kept.light === 'rgba(251, 241, 199, 0.88)' && kept.dark === 'rgba(40, 40, 40, 0.88)', JSON.stringify(kept))
  await appMode('light')
  const linkRule = await view.evaluate(() => [...document.querySelectorAll('style')].some(s => s.textContent.includes('color: #111111 !important')))
  check('a light edit on shipped Gruvbox values is kept', linkRule)
  await view.evaluate(() => { document.documentElement.classList.add('dark'); localStorage.removeItem('hermes.plugin.hermes-atrium.gruvboxSkin') })

  // The gallery names and previews each look.
  await setLook('custom2')
  await open()
  await view.evaluate(() => window.__mountSettings())
  await view.waitForTimeout(200)
  const gallery = await view.evaluate(() => ['Gruvbox', 'Custom 1', 'Custom 2', 'Custom 3'].map(label => {
    const el = document.querySelector(`#atrium-settings [aria-label="${label}"]`)
    const swatch = el ? el.querySelector('span[aria-hidden]') : null
    return { label, present: !!el, text: el ? el.textContent : '', style: swatch ? swatch.getAttribute('style') || '' : '' }
  }))
  for (const g of gallery) check(`gallery tile ${g.label}`, g.present, g.text.replace(/\s+/g, ' ').slice(0, 70))
  check('Custom 1 names Watzmann', gallery[1].text.includes('Watzmann'), gallery[1].text.slice(0, 40))
  check('Custom 2 names Stalheim', gallery[2].text.includes('Stalheim'), gallery[2].text.slice(0, 40))
  check('Custom 3 names Dresden', gallery[3].text.includes('Dresden'), gallery[3].text.slice(0, 40))
  check('Custom 2 tile previews johan-christian-dahl-stalheim.jpg', gallery[2].style.includes('johan-christian-dahl-stalheim.jpg'), gallery[2].style.slice(0, 100))

  // A knob writes the marker and the palette to the record and the theme file.
  const moved = await view.evaluate(() => {
    const row = document.querySelector('#atrium-settings input[type=range][aria-label="Sessions panel and cards"]')
    if (!row) return false
    row.value = '0.95'
    row.dispatchEvent(new Event('change', { bubbles: true }))
    return true
  })
  check('found the Cards opacity control', moved)
  await view.waitForTimeout(400)
  const rec = await readRecord('skin2')
  check('record keeps the preset marker', rec?.image === 'assets/johan-christian-dahl-stalheim.jpg', String(rec?.image))
  check('record took the knob', Number(rec?.card) === 0.95, String(rec?.card))
  check('record keeps its own palette', rec?.ground === '#2f2b22' && rec?.accent === '#d9b45a', `${rec?.ground} ${rec?.accent}`)
  // The page's dependent and retired controls.
  const controls = await view.evaluate(() => {
    const root = document.getElementById('atrium-settings')
    const range = label => root.querySelector(`input[type=range][aria-label="${label}"]`)
    return {
      blur: Boolean(range('Blur in chats') || range('Glass blur') || range('Colour in chats') || range('Brightness in chats')),
      tint: root.textContent.includes('Tint the accent'),
      chatPane: root.textContent.includes('Chat pane opacity')
    }
  })
  check('the look blur controls are folded into Reading focus', !controls.blur, JSON.stringify(controls))
  check('retired controls are gone', !controls.tint && !controls.chatPane)
  // A web address typed into the picture box is refused, not painted.
  await view.evaluate(() => {
    const box = document.querySelector('#atrium-settings input[aria-label="Picture path"]')
    box.value = 'https://example.com/x.jpg'
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
  })
  await view.waitForTimeout(200)
  const afterUrl = await readRecord('skin2')
  check('a web address is refused as a picture', afterUrl?.image === 'assets/johan-christian-dahl-stalheim.jpg', String(afterUrl?.image))
  check('a preset picture stores no picture key',await view.evaluate(() => localStorage.getItem('hermes.plugin.hermes-atrium.skinImage2')) === null)
  const fileText = await view.evaluate(() => {
    const p = [...window.__bridge.files.keys()].find(k => k.endsWith('hermes-atrium-theme-2.json'))
    return p ? window.__bridge.files.get(p) : null
  })
  check('theme file written for the look', !!fileText)
  if (fileText) {
    let parsed = null
    try { parsed = JSON.parse(fileText) } catch {}
    check('theme file carries the preset', parsed?.ground === '#2f2b22' && parsed?.image === 'assets/johan-christian-dahl-stalheim.jpg', parsed ? `${parsed.ground} ${parsed.image}` : 'unparsable')
  }

  // Reset asks in a dialog that names the look. Backing out changes nothing.
  const press = (label, inside = '') => view.evaluate(([l, part]) => {
    const b = [...document.querySelectorAll(`#atrium-settings ${part} button`)].find(n => n.textContent.trim() === l)
    b?.click()
    return Boolean(b)
  }, [label, inside])
  const dialog = async () => {
    await view.evaluate(() => window.__mountSettings())
    await view.waitForTimeout(50)
    return view.evaluate(() => { const d = document.querySelector('#atrium-settings [role=dialog]'); return d && { text: d.textContent, focus: document.activeElement.textContent } })
  }
  const everything = () => view.evaluate(() => JSON.stringify([Object.entries(localStorage).sort(), [...window.__bridge.files]]))
  const beforeReset = await everything()
  check('there is no dialog until Reset is pressed', (await dialog()) === null)
  check('found the Reset button', await press('Reset…'))
  const asked = await dialog()
  check('Reset asks first, names the look and starts on Cancel',
    asked?.text.includes('Reset Custom 2?') && asked.text.includes('in light and dark mode') && !asked.text.includes('uploaded') && asked.focus === 'Cancel', JSON.stringify(asked))
  await press('Cancel', '[role=dialog]')
  check('Cancel closes the dialog and changes nothing', (await dialog()) === null && (await everything()) === beforeReset)
  await press('Reset…')
  await dialog()
  await view.keyboard.press('Escape')
  check('and so does Escape', (await dialog()) === null && (await everything()) === beforeReset)
  await press('Reset…')
  await dialog()
  await view.keyboard.press('Enter')
  check('and so does a stray Enter', (await dialog()) === null && (await everything()) === beforeReset)
  // Leaving the page closes the dialog too.
  await press('Reset…')
  await view.evaluate(() => { window.__effects = []; window.__mountSettings('looks') })
  await view.evaluate(() => window.__effects.forEach(off => off?.()))
  check('leaving the page closes the dialog', (await dialog()) === null && (await everything()) === beforeReset)
  const resetLook = async () => {
    await dialog()
    await press('Reset…')
    await dialog()
    return press('Reset look', '[role=dialog]')
  }
  // It resets the look it was opened for, also when another is selected by then.
  await press('Reset…')
  await view.evaluate(() => window.__contribs.find(c => c.area === 'statusBar.right').render())
  await view.evaluate(() => window.__select('custom3'))
  const other = await dialog()
  const third = await readRecord('skin3')
  const paintedThird = await view.evaluate(() => document.getElementById('atr-chrome-base').textContent)
  await press('Reset look', '[role=dialog]')
  await view.waitForTimeout(300)
  check('the dialog resets the look it was opened for',
    other?.text.includes('Reset Custom 2?') && Number((await readRecord('skin2'))?.card) === 0.84 && JSON.stringify(await readRecord('skin3')) === JSON.stringify(third)
    && (await readRecord('look')) === 'custom3' && (await view.evaluate(() => document.getElementById('atr-chrome-base').textContent)) === paintedThird, JSON.stringify(other))
  await view.evaluate(() => window.__select('custom2'))
  await view.evaluate(() => {
    window.__mountSettings()
    const row = document.querySelector('#atrium-settings input[type=range][aria-label="Sessions panel and cards"]')
    row.value = '0.95'
    row.dispatchEvent(new Event('change', { bubbles: true }))
  })
  check('Reset is confirmed in the dialog', Number((await readRecord('skin2'))?.card) === 0.95 && await resetLook())
  await view.waitForTimeout(500)
  const afterReset = await view.evaluate(() => {
    const base = document.getElementById('atr-chrome-base')?.textContent || ''
    const bg = base.slice(base.indexOf('html::before'))
    const pic = /url\("(file:[^"]+)"\);/.exec(bg)
    const raw = localStorage.getItem('hermes.plugin.hermes-atrium.skin2')
    return { rec: raw ? JSON.parse(raw) : null, pic: pic ? decodeURI(pic[1]).split('/').pop() : null }
  })
  check('Reset restores the preset picture', afterReset.rec?.image === 'assets/johan-christian-dahl-stalheim.jpg' && afterReset.pic === 'johan-christian-dahl-stalheim.jpg', `${afterReset.rec?.image} / ${afterReset.pic}`)
  check('Reset restores the preset opacity', Number(afterReset.rec?.card) === 0.84, String(afterReset.rec?.card))

  // An upload from an older Atrium overrides the marker, and Reset removes it.
  await view.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64
    const g = c.getContext('2d'); g.fillStyle = '#3355ff'; g.fillRect(0, 0, 64, 64)
    const rec = JSON.parse(localStorage.getItem('hermes.plugin.hermes-atrium.skin2') || '{}')
    delete rec.image
    // Exactly the shape writeLookSkin produces for a real picture.
    localStorage.setItem('hermes.plugin.hermes-atrium.skinImage2', JSON.stringify(c.toDataURL('image/png')))
    localStorage.setItem('hermes.plugin.hermes-atrium.skin2', JSON.stringify(rec))
  })
  await open()
  const uploaded = await view.evaluate(() => {
    const base = document.getElementById('atr-chrome-base')?.textContent || ''
    const bg = base.slice(base.indexOf('html::before'))
    return /url\("(data:image\/[a-z]+;base64,[^"]{20,40})/.exec(bg)?.[1] || null
  })
  check('an uploaded picture wins over the marker', !!uploaded && uploaded.startsWith('data:image'), String(uploaded).slice(0, 30))
  await dialog()
  await press('Reset…')
  const warned = await dialog()
  check('the dialog says that the uploaded picture goes too', warned?.text.includes('uploaded picture is moved to the trash'), JSON.stringify(warned))
  await press('Reset look', '[role=dialog]')
  await view.waitForTimeout(600)
  const cleared = await view.evaluate(() => ({
    key: localStorage.getItem('hermes.plugin.hermes-atrium.skinImage2'),
    rec: JSON.parse(localStorage.getItem('hermes.plugin.hermes-atrium.skin2') || 'null')
  }))
  check('Reset leaves no picture in local storage', cleared.key === null || cleared.key === JSON.stringify(''), String(cleared.key).slice(0, 20))
  check('Reset moves the uploaded picture to the trash', !folder.files.size && folder.trashed.get('data/custom2.txt')?.startsWith('data:image/png'), [...folder.files.keys(), ...folder.trashed.keys()].join(' '))
  check('Reset returns to the preset marker', cleared.rec?.image === 'assets/johan-christian-dahl-stalheim.jpg', String(cleared.rec?.image))

  // Reading focus. An uploaded picture is same-origin, so the blurred copy can
  // be made here (the shipped file:// pictures cannot be read from this http
  // page, and would only prove the live-filter fallback).
  const keptSkin2 = await view.evaluate(() => localStorage.getItem('hermes.plugin.hermes-atrium.skin2'))
  await view.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 160
    const g = c.getContext('2d')
    for (let x = 0; x < 256; x += 16) { g.fillStyle = x % 32 ? '#f4e9c0' : '#203040'; g.fillRect(x, 0, 16, 160) }
    const rec = JSON.parse(localStorage.getItem('hermes.plugin.hermes-atrium.skin2') || '{}')
    delete rec.image
    localStorage.setItem('hermes.plugin.hermes-atrium.skinImage2', JSON.stringify(c.toDataURL('image/png')))
    localStorage.setItem('hermes.plugin.hermes-atrium.skin2', JSON.stringify(rec))
    localStorage.removeItem('hermes.plugin.hermes-atrium.readingFocus')
  })
  await open()
  const focusState = () => view.evaluate(() => {
    const base = document.getElementById('atr-chrome-base')?.textContent || ''
    const at = base.indexOf('html::after {')
    const layer = at < 0 ? '' : base.slice(at, base.indexOf('}', at))
    const chat = base.indexOf("html[data-atr-chat='1']::after {")
    const reply = document.getElementById('atr-reply-ground')?.textContent || ''
    return {
      stored: localStorage.getItem('hermes.plugin.hermes-atrium.readingFocus'),
      layer: Boolean(layer),
      baked: /url\("data:image\/jpeg;base64,/.test(layer),
      live: chat >= 0 && base.slice(chat, base.indexOf('}', chat)).includes('backdrop-filter'),
      band: base.includes("[data-slot='aui_thread-viewport'] {\n  background-image: linear-gradient(90deg"),
      alpha: Number(/--atr-reply-ground: rgba\([^)]*, ([\d.]+)\)/.exec(reply)?.[1] ?? NaN),
      opacity: getComputedStyle(document.documentElement, '::after').opacity
    }
  })
  const soft = await focusState()
  check('Reading focus is on by default', soft.stored === null && soft.layer && soft.opacity === '1', JSON.stringify(soft))
  check('Reading focus paints a blurred copy, not a live filter', soft.baked && !soft.live, `baked ${soft.baked} live ${soft.live}`)
  check('Medium, the default, has no band', !soft.band)
  await view.evaluate(() => window.__mountSettings())
  const pickFocus = label => view.evaluate(l => {
    const b = [...document.querySelectorAll('#atrium-settings [aria-label="Reading focus"] button')].find(x => x.textContent.trim() === l)
    if (!b) return false
    b.click(); return true
  }, label)
  check('found the Reading focus control', await pickFocus('Strong'))
  await view.waitForTimeout(500)
  const strong = await focusState()
  check('Strong persists and darkens behind the column', strong.stored === JSON.stringify('strong') && strong.band && strong.baked, JSON.stringify(strong))
  await pickFocus('Solid')
  await view.waitForTimeout(500)
  const solid = await focusState()
  check('Solid makes reply panels opaque', solid.alpha === 1, String(solid.alpha))
  check('Solid leaves the stored panel dials alone', (await readRecord('panel'))?.solid !== 1, JSON.stringify(await readRecord('panel')))
  await pickFocus('Off')
  await view.waitForTimeout(500)
  const off = await focusState()
  // An empty session (a new session tab) keeps the picture sharp, but only
  // once its empty slot has stayed up, so a loading chat does not flash.
  const emptyMark = () => view.evaluate(() => {
    const c = (window.__contribs || []).find(x => x.area === 'chat.empty')
    if (!c) return null
    window.__effects = []
    c.data.render({ sessionId: 'run-1' })
    return window.__effects.length
  })
  const chatMark = () => view.evaluate(() => document.documentElement.dataset.atrChat || '')
  check('an empty-chat contribution is registered', (await emptyMark()) === 1)
  check('an empty session is not sharp at once', (await chatMark()) === '1')
  await view.waitForTimeout(700)
  check('an empty session keeps the picture sharp', (await chatMark()) === '')
  await view.evaluate(() => window.__effects.forEach(off => off()))
  check('the first message brings the chat layer back', (await chatMark()) === '1')
  await emptyMark()
  await view.waitForTimeout(50)
  await view.evaluate(() => window.__effects.forEach(off => off()))
  await view.waitForTimeout(600)
  check('a chat that loads quickly never flashes sharp', (await chatMark()) === '1')
  check('Off removes the layer and gives the panels back', !off.layer && off.alpha < 1, JSON.stringify(off))
  await view.evaluate(k => {
    if (k === null) localStorage.removeItem('hermes.plugin.hermes-atrium.skin2')
    else localStorage.setItem('hermes.plugin.hermes-atrium.skin2', k)
    localStorage.removeItem('hermes.plugin.hermes-atrium.skinImage2')
    localStorage.removeItem('hermes.plugin.hermes-atrium.uploads')
    localStorage.removeItem('hermes.plugin.hermes-atrium.readingFocus')
  }, keptSkin2)
  folder.files.clear()

  // The upgrade path: an install from the previous build.
  const prevDefault = {
    image: 'file:///fake/home/.hermes/desktop-plugins/hermes-atrium/assets/charles-william-wyllie-the-backwater.jpg',
    fit: 'cover', posX: 46, posY: 45, scrim: 0.31, blur: 0, saturate: 1.3, brightness: 0.9,
    chrome: 0.74, sidebar: 0, card: 0.78, bubble: 0.78, page: 0.86,
    ground: '#16261e', deeper: '#0c1612', cardTint: '#1d3328', bubbleTint: '#2b4636',
    edge: '#4f7360', accent: '#fe8019', ink: '#fbf1c7', ink2: '#ebdbb2',
    quiet: '#bdae93', ink3: '#d5c4a1', ink4: '#a89984', link: '#83a598', code: '#d3869b', quote: '#8ec07c'
  }
  const prevEdited = { ...prevDefault, ground: '#101820', accent: '#ff8800', scrim: 0.5 }
  await view.evaluate(([a, b]) => {
    localStorage.setItem('hermes.plugin.hermes-atrium.skin2', JSON.stringify(a))
    localStorage.setItem('hermes.plugin.hermes-atrium.skin3', JSON.stringify(b))
    localStorage.setItem('hermes.plugin.hermes-atrium.look', JSON.stringify('custom2'))
  }, [prevDefault, prevEdited])
  await open()
  const upgraded = await view.evaluate(() => {
    const base = document.getElementById('atr-chrome-base')?.textContent || ''
    const bg = base.slice(base.indexOf('html::before'))
    const pic = /url\("(file:[^"]+)"\);/.exec(bg)
    return {
      r2: JSON.parse(localStorage.getItem('hermes.plugin.hermes-atrium.skin2') || 'null'),
      r3: JSON.parse(localStorage.getItem('hermes.plugin.hermes-atrium.skin3') || 'null'),
      pic: pic ? decodeURI(pic[1]).split('/').pop() : null
    }
  })
  check('upgrade adopts the preset in an untouched slot', upgraded.r2?.ground === '#2f2b22' && upgraded.r2?.image === 'assets/johan-christian-dahl-stalheim.jpg', `${upgraded.r2?.ground} ${upgraded.r2?.image}`)
  check('upgrade paints the preset picture', upgraded.pic === 'johan-christian-dahl-stalheim.jpg', String(upgraded.pic))
  check('upgrade keeps a real edit', upgraded.r3?.ground === '#101820' && upgraded.r3?.accent === '#ff8800', `${upgraded.r3?.ground} ${upgraded.r3?.accent}`)
  check('an upgraded untouched slot gains its light set', upgraded.r2?.light?.ground === '#f7f3e8', String(upgraded.r2?.light?.ground))
  check('upgrade keeps the edited slot\'s own picture', String(upgraded.r3?.image || '').endsWith('charles-william-wyllie-the-backwater.jpg'), String(upgraded.r3?.image))

  // The Canva presets earlier builds seeded are retired. A slot still holding
  // one untouched adopts its Dahl preset; an edited slot keeps its palette but
  // its retired picture marker moves to the slot's current painting.
  const oldWatersky = {
    image: 'assets/watersky.jpg', fit: 'cover', posX: 50, posY: 46,
    scrim: 0.34, card: 0.90, bubble: 0.82, page: 0.92,
    ground: '#1b3350', deeper: '#0a182e', cardTint: '#24445f', bubbleTint: '#2e567a',
    edge: '#5480a8', accent: '#7fc6fa',
    ink: '#f6fbff', ink2: '#dbe8f6', ink3: '#c4d6e9', quiet: '#a9bed4', ink4: '#8fa5bb',
    link: '#96d2f9', code: '#f6cc9e', quote: '#9ee3d8'
  }
  await view.evaluate(([a, b]) => {
    localStorage.setItem('hermes.plugin.hermes-atrium.skin', JSON.stringify(a))
    localStorage.setItem('hermes.plugin.hermes-atrium.skin3', JSON.stringify(b))
    localStorage.setItem('hermes.plugin.hermes-atrium.skinImage3', JSON.stringify(''))
    localStorage.setItem('hermes.plugin.hermes-atrium.look', JSON.stringify('custom'))
  }, [oldWatersky, { ...oldWatersky, image: 'assets/nightsky.jpg', accent: '#ff8800' }])
  await open()
  const retired = await view.evaluate(() => {
    const base = document.getElementById('atr-chrome-base')?.textContent || ''
    const bg = base.slice(base.indexOf('html::before'))
    const pic = /url\("(file:[^"]+)"\);/.exec(bg)
    return {
      r1: JSON.parse(localStorage.getItem('hermes.plugin.hermes-atrium.skin') || 'null'),
      pic: pic ? decodeURI(pic[1]).split('/').pop() : null
    }
  })
  check('a retired preset upgrades to its Dahl preset', retired.r1?.ground === '#0d1117' && retired.r1?.image === 'assets/johan-christian-dahl-the-watzmann.jpg', `${retired.r1?.ground} ${retired.r1?.image}`)
  check('the upgraded slot paints its painting', retired.pic === 'johan-christian-dahl-the-watzmann.jpg', String(retired.pic))
  await setLook('custom3')
  await open()
  const retiredEdit = await view.evaluate(() => {
    const base = document.getElementById('atr-chrome-base')?.textContent || ''
    const bg = base.slice(base.indexOf('html::before'))
    const pic = /url\("(file:[^"]+)"\);/.exec(bg)
    return { r3: JSON.parse(localStorage.getItem('hermes.plugin.hermes-atrium.skin3') || 'null'), pic: pic ? decodeURI(pic[1]).split('/').pop() : null }
  })
  check('an edited retired slot keeps its edit', retiredEdit.r3?.accent === '#ff8800', String(retiredEdit.r3?.accent))
  check('a retired picture marker moves to the slot painting', retiredEdit.pic === 'johan-christian-dahl-view-of-dresden-by-moonlight.jpg', String(retiredEdit.pic))

  // The first Dahl palettes are retired too: an untouched slot takes the new one.
  const firstDahl = {
    image: 'assets/johan-christian-dahl-view-of-dresden-by-moonlight.jpg', fit: 'cover', posX: 50, posY: 100,
    scrim: 0.09, card: 0.55, bubble: 0.80, page: 0.80,
    ground: '#14191f', deeper: '#0c1016', cardTint: '#14191f', bubbleTint: '#14191f',
    edge: '#14191f', accent: '#e8b26a',
    ink: '#eef2f7', ink2: '#d3dae4', ink3: '#bcc5d2', quiet: '#a8b3c2', ink4: '#8e9aab',
    link: '#8fbbe6', code: '#e9a87e', quote: '#98c7b8'
  }
  await view.evaluate(rec => localStorage.setItem('hermes.plugin.hermes-atrium.skin3', JSON.stringify(rec)), firstDahl)
  await open()
  const repainted = await readRecord('skin3')
  check('an untouched first Dahl palette takes the new one', repainted?.ground === '#0d1117' && Number(repainted?.card) === 0.82, `${repainted?.ground} ${repainted?.card}`)

  // Gruvbox moves from the old green surfaces to gruvbox's own greys, but only
  // where a surface was still at the old default.
  await view.evaluate(rec => {
    localStorage.setItem('hermes.plugin.hermes-atrium.gruvboxSkin', JSON.stringify(rec))
    localStorage.setItem('hermes.plugin.hermes-atrium.look', JSON.stringify('gruvbox'))
  }, { ...prevDefault, posX: 30, edge: '#123456' })
  await open()
  const gruv = await view.evaluate(() => {
    const base = document.getElementById('atr-chrome-base')?.textContent || ''
    const g = /--theme-neutral-chrome: rgba\((\d+), (\d+), (\d+)/.exec(base)
    return {
      rec: JSON.parse(localStorage.getItem('hermes.plugin.hermes-atrium.gruvboxSkin') || 'null'),
      painted: g ? '#' + [g[1], g[2], g[3]].map(v => Number(v).toString(16).padStart(2, '0')).join('') : null
    }
  })
  check('Gruvbox upgrade takes the real gruvbox ground', gruv.rec?.ground === '#282828' && gruv.rec?.deeper === '#1d2021' && gruv.painted === '#282828', `${gruv.rec?.ground} ${gruv.rec?.deeper} painted ${gruv.painted}`)
  await view.evaluate(() => { window.__mountSettings() })
  const gruvFile = await view.evaluate(() => [...document.querySelectorAll('#atrium-settings button')].find(x => x.textContent.trim() === 'Show file')?.closest('[data-slot=settings-row]').textContent || '')
  check('Gruvbox has a theme file of its own', gruvFile.includes('hermes-atrium-theme-gruvbox.json'), gruvFile)
  check('Gruvbox upgrade keeps a chosen surface and other knobs', gruv.rec?.edge === '#123456' && Number(gruv.rec?.posX) === 30, `${gruv.rec?.edge} posX ${gruv.rec?.posX}`)

  // A side panel opened on a narrow window belongs to the app: the pointer
  // leaving it must not close it. It still masks the chat behind it.
  await view.setViewportSize({ width: 600, height: 800 })
  {
    await open()
    await view.evaluate(() => {
      window.__paneEvents = []
      window.addEventListener('hermes:pane-toggle-reveal', e => window.__paneEvents.push(e.detail))
      const host = document.createElement('style')
      host.textContent = '.narrow-panel { position: fixed; inset: 0 auto 0 0; width: 240px; z-index: 40; background: rgba(30, 32, 40, 0.4); }'
      document.head.prepend(host)
      const panel = document.createElement('div')
      panel.className = 'narrow-panel'
      panel.dataset.narrowOverlay = 'sessions'
      document.body.appendChild(panel)
    })
    await view.mouse.move(100, 400)
    await view.mouse.move(500, 400, { steps: 5 })
    await view.waitForTimeout(500)
    const panel = await view.evaluate(() => ({
      events: window.__paneEvents,
      ground: getComputedStyle(document.querySelector('[data-narrow-overlay]')).backgroundColor
    }))
    check('a narrow side panel stays open when the pointer leaves it', panel.events.length === 0, JSON.stringify(panel.events))
    check('a narrow side panel keeps a solid ground', /^rgb\(/.test(panel.ground), panel.ground)
  }
  await view.setViewportSize(WINDOW)

  // Hermes's own painters for the panels, as 1.0.0 and 1.1.0 write them. The
  // tokens Atrium sets are only right if the host's rules can use them, and
  // Window Glass has rules of its own that clear the panels.
  const PORTAL = ":root[data-shell='portal']"
  const hostPainters = cardFill => `
    ${PORTAL} { --artwork-panel-noise: linear-gradient(transparent); --artwork-veil: var(--portal-surface-stage-veil); }
    .portal-sidebar { background: var(--artwork-panel-noise), var(--portal-sidebar-panel-background); }
    .portal-sidebar [data-slot='agent-heading'] {
      --portal-agent-card-fill: var(--portal-sidebar-agent-fill); --portal-agent-card-hover: transparent;
      --portal-agent-card-ground: linear-gradient(var(--portal-agent-card-hover), var(--portal-agent-card-hover)), ${cardFill}, var(--portal-sidebar-background);
      background: var(--portal-agent-card-ground); }
    ${PORTAL} [data-tree-group]:not([data-zone-pane='sessions'], [data-zone-pane='files']) { background: linear-gradient(var(--artwork-veil)); }
    ${PORTAL} [data-tree-group][data-zone-pane='files'] { background: linear-gradient(var(--portal-sidebar-panel-background)); }
    ${PORTAL}[data-hermes-glass] [data-tree-group] .portal-sidebar { background: var(--artwork-panel-noise); }
    ${PORTAL}[data-hermes-glass]:not([data-hermes-glass-scope='sidebar']) [data-tree-group] { background: none; }`
  for (const [host, cardFill] of [
    ['1.0.0', 'linear-gradient(var(--portal-agent-card-fill), var(--portal-agent-card-fill))'],
    ['1.1.0', 'var(--portal-agent-card-fill)']
  ]) {
    await open()
    const painted = await view.evaluate(css => {
      const root = document.documentElement
      const style = document.createElement('style')
      style.textContent = css
      document.head.prepend(style)
      document.body.insertAdjacentHTML('beforeend', `
        <div data-tree-group="a" data-zone-pane="sessions"><aside class="portal-sidebar"><div data-slot="agent-heading"></div></aside></div>
        <div data-tree-group="b" data-zone-pane="workspace"></div>
        <div data-tree-group="c" data-zone-pane="files"></div>`)
      const read = () => Object.fromEntries(Object.entries({
        sidebar: '.portal-sidebar', card: ".portal-sidebar [data-slot='agent-heading']",
        stage: "[data-zone-pane='workspace']", files: "[data-zone-pane='files']"
      }).map(([name, selector]) => {
        const s = getComputedStyle(document.querySelector(selector))
        // Only what paints: a clear layer or colour is the same as none.
        return [name, (`${s.backgroundColor} ${s.backgroundImage}`.match(/(rgba?|color)\([^)]+\)/g) || []).filter(c => !/[,/] 0\)$/.test(c)).join(' ')]
      }))
      const off = read()
      root.dataset.hermesGlass = ''
      const whole = read()
      root.dataset.hermesGlassScope = 'sidebar'
      return { off, whole, sidebar: read() }
    }, hostPainters(cardFill))
    check(`Hermes ${host}: an agent card has a fill`, painted.off.card.includes('0.04'), painted.off.card || 'nothing')
    for (const area of ['whole', 'sidebar']) {
      const lost = Object.keys(painted.off).filter(k => !painted.off[k] || painted[area][k] !== painted.off[k])
      check(`Hermes ${host}: Window Glass (${area}) keeps Atrium's panels`, !lost.length, lost.map(k => `${k}: ${painted[area][k] || 'nothing'}`).join(' | '))
    }
  }

  // ── the settings pages ───────────────────────────────────────────────────
  // Every control, the page it is on and what it stores: `record.key` for a value
  // of the look, the key alone for a setting of its own.
  const CONTROLS = {
    looks: { Background: 'sky', 'Hermes Atrium styling': 'chrome', 'App animations': 'motion',
      'Picture path': 'skin2.image', Contain: 'skin2.fit', 'Horizontal position': 'skin2.posX', 'Vertical position': 'skin2.posY', 'Picture wash': 'skin2.scrim' },
    colours: {
      'Sessions panel and cards': 'skin2.card', 'Your messages': 'skin2.bubble', Pages: 'skin2.page', 'Menu rail': 'skin2.rail',
      Ground: 'skin2.ground', Shade: 'skin2.deeper', Card: 'skin2.cardTint', 'Your messages (colour)': 'skin2.bubbleTint', Edges: 'skin2.edge', Accent: 'skin2.accent',
      Text: 'skin2.ink', 'Secondary text': 'skin2.ink2', 'Meta text': 'skin2.ink3', Labels: 'skin2.quiet', 'Faintest text': 'skin2.ink4',
      Links: 'skin2.link', 'Inline code': 'skin2.code', Quotes: 'skin2.quote'
    },
    conversation: {
      Strong: 'readingFocus',
      Solidity: 'panel.solid', 'Maximum opacity': 'panel.max', 'Panel tone': 'panel.tone', 'Edge definition': 'panel.edge', 'Inner padding': 'panel.pad',
      // Last, because it takes the five above with it.
      'Reply panels': 'replyGround'
    }
  }
  const cleanStart = async () => {
    await view.evaluate(() => {
      localStorage.clear()
      window.__bridge.files.clear()
      localStorage.setItem('hermes.plugin.hermes-atrium.look', JSON.stringify('custom2'))
    })
    await open()
    await appMode('dark')
  }
  await cleanStart()
  // Works a control on its page and names the stored values that changed.
  const work = (page, name) => view.evaluate(([page, name]) => {
    const read = () => {
      const out = {}
      for (const [key, text] of Object.entries(localStorage)) {
        const id = key.replace('hermes.plugin.hermes-atrium.', '')
        const add = (name, value) => {
          if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) add(name + '.' + k, v)
          else out[name] = JSON.stringify(value)
        }
        add(id, JSON.parse(text))
      }
      return out
    }
    window.__mountSettings()
    const label = name.replace(' (colour)', '')
    const all = [...document.querySelectorAll('#atrium-settings [data-page] :is(input, button)')].filter(n =>
      (n.getAttribute('aria-label') || n.textContent.trim()) === label && (n.type === 'color') === (name !== label || (n.type === 'color' && !document.querySelector(`#atrium-settings input[type=range][aria-label="${label}"]`))))
    const pages = all.map(n => n.closest('[data-page]').dataset.page)
    if (all.length !== 1) return { pages }
    const node = all[0]
    const before = read()
    if (node.type === 'color') { node.value = '#123456'; node.dispatchEvent(new Event('change', { bubbles: true })) }
    else if (node.type === 'range') { node.value = String(Number(node.value) === Number(node.max) ? node.min : node.max); node.dispatchEvent(new Event('change', { bubbles: true })) }
    else if (node.tagName === 'INPUT') { node.value = '/fake/home/Pictures/mine.jpg'; node.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })) }
    else node.click()
    const after = read()
    return { pages, changed: Object.keys(after).filter(k => after[k] !== before[k]) }
  }, [page, name])
  // Store both records first, so a control's own change is the only one seen.
  for (const [page, name] of [['colours', 'Pages'], ['conversation', 'Inner padding'], ['looks', 'App animations'], ['looks', 'App animations']]) await work(page, name)
  for (const [page, controls] of Object.entries(CONTROLS)) for (const [name, key] of Object.entries(controls)) {
    const got = await work(page, name)
    // A picture of the user's own is kept under its own key, beside the record.
    const changed = (got.changed || []).filter(k => !(key === 'skin2.image' && k === 'skinImage2'))
    check(`${name} is on the ${page} page only and stores ${key}`, got.pages.join() === page && (changed.join() === key || (key === 'skin2.image' && got.changed.includes('skinImage2'))), JSON.stringify(got))
  }
  // In light mode the colours, the opacities and the wash go to the light set.
  await cleanStart()
  await work('colours', 'Pages')
  await appMode('light')
  const wrongSet = []
  for (const [name, key] of [['Picture wash', 'skin2.scrim'], ...Object.entries(CONTROLS.colours)]) {
    const got = await work(name === 'Picture wash' ? 'looks' : 'colours', name)
    if (got.changed?.join() !== key.replace('skin2.', 'skin2.light.')) wrongSet.push(name + ' -> ' + got.changed)
  }
  check('in light mode every colour and opacity goes to the light set only', !wrongSet.length, wrongSet.join(' | '))
  await cleanStart()
  await work('conversation', 'Solidity')
  await work('conversation', 'Inner padding')
  const dialsMoved = await readRecord('panel')
  await work('conversation', 'Reset panel')
  check('Reset panel returns the dials to the shipped values', dialsMoved.solid === 1 && dialsMoved.pad === 1.6
    && JSON.stringify(await readRecord('panel')) === JSON.stringify({ solid: 0.85, max: 0.97, tone: 0.55, edge: 1.35, pad: 0.7 }), JSON.stringify(await readRecord('panel')))
  // A refused address is told on the page, and is gone when the page is.
  const refusal = () => view.evaluate(() => { window.__effects = []; window.__mountSettings('looks'); return document.querySelector('#atrium-settings [role=alert]')?.textContent || '' })
  await refusal()
  await view.evaluate(() => {
    const box = document.querySelector('#atrium-settings input[aria-label="Picture path"]')
    box.value = 'https://example.com/x.jpg'
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
  })
  const refused = await refusal()
  await view.evaluate(() => window.__effects.forEach(off => off?.()))
  check('a refused address is told, until you leave the page', refused.includes('Web addresses and network shares are not used') && (await refusal()) === '', refused)
  // Nothing on a page without a name, and nothing the table above leaves out.
  await cleanStart()
  await view.evaluate(() => window.__mountSettings())
  const listed = await view.evaluate(() => [...document.querySelectorAll('#atrium-settings [data-page] input:not([type=file])')].map(n => [n.closest('[data-page]').dataset.page, n.getAttribute('aria-label'), n.type]))
  check('every input has a name and is in the list', listed.length === 27 && listed.every(([page, label]) => CONTROLS[page][label]), `${listed.length} ${JSON.stringify(listed)}`)

  // The way between the pages. Hermes draws no menu for them in the redesign.
  const route = (from, label) => view.evaluate(([from, label]) => {
    window.__route = null
    window.__mountSettings(from)
    const group = document.querySelector('#atrium-settings [aria-label="Hermes Atrium settings pages"]')
    const on = [...group.querySelectorAll('button')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.textContent).join()
    ;[...group.querySelectorAll('button')].find(b => b.textContent === label).click()
    return `${on} -> ${window.__route}`
  }, [from, label])
  const base = '/settings?tab=plugins&plugin=hermes-atrium'
  for (const [from, label, want] of [
    ['looks', 'Colours & opacity', `Look & picture -> ${base}&ppage=colours`],
    ['colours', 'Conversation', `Colours & opacity -> ${base}&ppage=conversation`], ['conversation', 'Look & picture', `Conversation -> ${base}`]
  ]) {
    const got = await route(from, label)
    check(`the ${from} page leads to ${label}`, got === want, got)
  }
  // Hermes draws the page anew, so the button that was pressed is gone and the
  // keyboard would be back at the start of the window.
  const focused = page => view.evaluate(async page => {
    document.activeElement?.blur()
    window.__mountSettings(page)
    await new Promise(resolve => setTimeout(resolve, 20))
    return document.activeElement.getAttribute('aria-label') || document.activeElement.tagName
  }, page)
  await route('looks', 'Colours & opacity')
  check('the keyboard stays at the switcher after a page switch', (await focused('colours')) === 'Hermes Atrium settings pages')
  check('and a page opened any other way takes no focus', (await focused('colours')) === 'BODY')
  check('the addresses name pages that are registered', await view.evaluate(() => window.__settings.children.map(c => c.id).join()) === 'colours,conversation')

  // Each page says what it edits.
  const pageState = page => view.evaluate(page => {
    window.__mountSettings(page)
    const root = document.querySelector('#atrium-settings [data-page]')
    return { note: root.querySelector('[role=note]')?.textContent || '', inputs: root.querySelectorAll('input').length, titles: [...root.querySelectorAll('section > div:first-child')].map(n => n.textContent),
      switches: [...root.querySelectorAll('[role=switch]')].map(n => n.getAttribute('aria-label')).join(), focus: Boolean(root.querySelector('[aria-label="Reading focus"]')), looks: root.querySelectorAll('[aria-label="Hermes Atrium looks"] button').length }
  }, page)
  check('the first page names the look whose picture it edits', (await pageState('looks')).titles.includes('Picture for Custom 2'))
  check('the colours page names the look and the mode', (await pageState('colours')).note.startsWith('You are editing Custom 2 in dark mode.'))
  const chatPage = await pageState('conversation')
  check('the conversation page names the look and says its settings are shared', chatPage.note === 'The selected look is Custom 2. These settings apply to every look.' && chatPage.focus, JSON.stringify(chatPage))
  // Reply panels are painted under Hermes's own appearance too, so their switch
  // stays. Everything else there would do nothing.
  await view.evaluate(() => { window.__contribs.find(c => c.area === 'statusBar.right').render(); window.__select('hermes') })
  await view.waitForTimeout(300)
  const coloursAway = await pageState('colours')
  check("under Hermes's appearance the colours page only explains", coloursAway.note.startsWith('Hermes appearance is active') && !coloursAway.inputs && !coloursAway.switches, JSON.stringify(coloursAway))
  const chatAway = await pageState('conversation')
  check('and the conversation page keeps Reply panels', chatAway.note.includes('Reply panels work here too') && chatAway.switches === 'Reply panels' && !chatAway.focus, JSON.stringify(chatAway))
  const looksAway = await pageState('looks')
  check('and the first page offers the looks, without the picture', looksAway.looks === 4 && looksAway.switches === 'App animations' && !looksAway.inputs, JSON.stringify(looksAway))
  check('the status bar entry says Hermes once', await view.evaluate(() => Boolean(window.__contribs.find(c => c.area === 'statusBar.right').render().querySelector?.('[aria-label="Hermes Atrium appearance"]'))))

  // ── the classic layout pauses Atrium ─────────────────────────────────────
  const painted = () => view.evaluate(() => Object.fromEntries([...document.querySelectorAll('style[id^=atr-]')].map(s => [s.id, s.textContent])))
  const stored = () => view.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))
  const themeAsks = () => view.evaluate(() => (window.__themeRequests || []).length)
  const KEPT = 'atr-icon-style atr-snippet-style'
  const ids = sheets => Object.keys(sheets).sort().join(' ')
  await view.evaluate(() => {
    localStorage.clear()
    localStorage.setItem('hermes.plugin.hermes-atrium.look', JSON.stringify('custom2'))
    localStorage.setItem('hermes.plugin.hermes-atrium.margins', 'true')
  })
  await open({ report: false })
  check('nothing is painted before the layout is known', ids(await painted()) === KEPT && (await themeAsks()) === 0, ids(await painted()))
  check('the retired margins key is removed', (await readRecord('margins')) === null)
  await appShell(true)
  await view.waitForTimeout(400)
  const before = await painted()
  check('the redesigned layout is painted once it reports', Object.keys(before).length === 8 && (await themeAsks()) === 0, ids(before))
  const asksBefore = await themeAsks()
  const storedBefore = await stored()
  await appShell(false)
  await view.waitForTimeout(400)
  check('the classic layout keeps only the card and icon styles', ids(await painted()) === KEPT, ids(await painted()))
  check('the classic layout keeps the palette command', (await runCommands()) === OPENS_SETTINGS)
  check('pausing stores nothing and asks for no theme', (await stored()) === storedBefore && (await themeAsks()) === asksBefore)
  await appMode('light')
  await appMode('dark')
  check('a mode switch paints nothing while paused', ids(await painted()) === KEPT, ids(await painted()))
  await view.evaluate(() => window.__mountSettings())
  const pausedPage = await view.evaluate(() => {
    const root = document.getElementById('atrium-settings')
    return { notes: [...root.querySelectorAll('[data-page]')].map(s => s.querySelector('[role=note]')?.textContent || ''),
      tiles: root.querySelectorAll('[data-page=looks] [aria-label="Hermes Atrium looks"] button').length, controls: root.querySelectorAll('input, button, summary').length }
  })
  check('every settings page says why Atrium is paused, and only the gallery is left',
    pausedPage.notes.length === 3 && pausedPage.notes.every(n => n.includes('Settings, Appearance, Redesigned interface')) && pausedPage.tiles === 4 && pausedPage.controls === 4, JSON.stringify(pausedPage))
  await view.evaluate(() => document.querySelector('#atrium-settings [aria-label="Custom 3"]').click())
  await view.waitForTimeout(300)
  check('a look picked while paused sets the theme and paints nothing', ids(await painted()) === KEPT && (await themeAsks()) === asksBefore + 1
    && await view.evaluate(() => window.__contribs.filter(c => c.area === 'themes').at(-1).data.darkColors.background === 'rgba(13, 17, 23, 0.88)'))
  await view.evaluate(() => document.querySelector('#atrium-settings [aria-label="Custom 2"]').click())
  await appShell(true)
  await view.waitForTimeout(400)
  const after = await painted()
  check('the redesigned layout brings the same look back without a reload', Object.keys(before).every(id => after[id] === before[id]) && ids(after) === ids(before),
    Object.keys(before).filter(id => after[id] !== before[id]).join(' '))

  // Settings covers the title bar in the classic layout, so nothing reports from
  // there while the switch is flipped. The status bar stays, and its chip does.
  await view.evaluate(() => { window.__portal = false; window.__contribs.find(c => c.area === 'statusBar.right').render() })
  await view.waitForTimeout(300)
  check('switching to classic from Settings pauses at once', ids(await painted()) === KEPT, ids(await painted()))

  // ── following Hermes's theme ─────────────────────────────────────────────
  const isPainted = async () => 'atr-chrome-base' in await painted()
  // A theme in use before Atrium's own has been on is not a pick: it can be the
  // default or the profile's configured theme, and that one can change by itself.
  for (const [when, classic] of [['before the first report', false], ['in the classic layout', true]]) {
    await view.evaluate(() => { localStorage.clear(); sessionStorage.setItem('bootTheme', 'nous') })
    await open({ report: false })
    if (classic) await appShell(false)
    await hermes({ theme: 'nous' })
    await hermes({ theme: 'configured' })
    await appShell(true)
    await view.waitForTimeout(400)
    check(`a fresh install starts when Hermes has another theme ${when}`,
      (await themeAsks()) > 0 && await isPainted() && (await readRecord('away')) !== true && (await readRecord('hermesTheme')) === null,
      `asks ${await themeAsks()}, away ${await readRecord('away')}, remembered ${await readRecord('hermesTheme')}`)
  }
  await hermes({ theme: 'hermes-atrium' })
  await appShell(false)
  await hermes({ theme: 'ember' })
  await appShell(true)
  await view.waitForTimeout(300)
  check('another theme picked while paused still parks Atrium', (await readRecord('away')) === true && !(await isPainted()))

  await view.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('hermes.plugin.hermes-atrium.look', JSON.stringify('custom2')) })
  await open()
  const unpreviewed = await stored()
  await preview('ember')
  check('a preview neither pauses Atrium nor stores anything', await isPainted() && (await stored()) === unpreviewed)
  await hermes({ theme: 'ember' })
  check('a real pick pauses Atrium and is remembered', !(await isPainted()) && (await readRecord('away')) === true && (await readRecord('hermesTheme')) === 'ember')
  await hermes({ theme: 'slate' })
  await preview('mono')
  check('the next pick is remembered while paused, a preview is not', (await readRecord('hermesTheme')) === 'slate', String(await readRecord('hermesTheme')))
  // The reply panels stay while paused, over the app's own ground. The app paints
  // that after the entry has reported, so the tone must be read after it too.
  const panelOver = async ground => { await hermes({ theme: `on-${ground}`, ground }); return (await painted())['atr-reply-ground'] }
  const overBlack = await panelOver('rgb(0, 0, 0)'), overWhite = await panelOver('rgb(255, 255, 255)')
  await view.evaluate(() => { document.body.style.backgroundColor = '' })
  check('a paused reply panel is solved for the theme just picked', Boolean(overBlack) && overBlack === await panelOver('rgb(0, 0, 0)') && overBlack !== overWhite)
  await hermes({ theme: 'slate' })
  await view.evaluate(() => sessionStorage.setItem('bootTheme', 'slate'))
  await open()
  check('Atrium stays paused after a restart and asks for nothing', !(await isPainted()) && (await themeAsks()) === 0 && (await readRecord('away')) === true)
  await hermes({ theme: 'hermes-atrium' })
  check('picking Atrium again brings back the last look', await isPainted() && (await readRecord('away')) === false && (await paintedState()).ground === '47, 43, 34', String((await paintedState()).ground))
  await view.evaluate(() => { window.__contribs.find(c => c.area === 'statusBar.right').render(); window.__select('hermes') })
  check('"Hermes appearance" returns to the last theme picked', await view.evaluate(() => window.__themeRequests.at(-1)) === 'slate' && !(await isPainted()), String(await view.evaluate(() => window.__themeRequests.at(-1))))

  // In the classic layout Settings takes the title bar away, and themes are picked
  // in Settings. Only the status bar entry can hear a pick there.
  const pickInSettings = async (theme, mode = 'dark') => {
    await view.evaluate(([name, m]) => {
      window.__themeName = name
      window.__resolvedMode = m
      window.__contribs.find(c => c.area === 'statusBar.right').render()
    }, [theme, mode])
    await view.waitForTimeout(400)
  }
  const lastAsk = () => view.evaluate(() => (window.__themeRequests || []).at(-1))
  const classicSettings = async boot => {
    await view.evaluate(theme => {
      localStorage.clear()
      localStorage.setItem('hermes.plugin.hermes-atrium.look', JSON.stringify('custom2'))
      localStorage.setItem('hermes.plugin.hermes-atrium.hermesTheme', JSON.stringify('slate'))
      sessionStorage.setItem('bootTheme', theme)
    }, boot)
    await open()
    await appShell(false)
    await view.evaluate(() => window.__mountSettings())
  }
  await classicSettings('hermes-atrium')
  await pickInSettings('hermes-atrium')
  await view.evaluate(() => window.__select('hermes'))
  await pickInSettings('slate')
  await pickInSettings('hermes-atrium')
  await appShell(true)
  await view.waitForTimeout(400)
  check('classic Settings: picking Atrium again wakes it', await isPainted() && (await readRecord('away')) === false, `away ${await readRecord('away')}`)
  await classicSettings('hermes-atrium')
  await pickInSettings('ember')
  await view.evaluate(() => document.querySelector('#atrium-settings [aria-label="Custom 3"]').click())
  await pickInSettings('hermes-atrium')
  await view.evaluate(() => window.__select('hermes'))
  check('classic Settings: "Hermes appearance" returns to a theme picked there', (await lastAsk()) === 'ember', String(await lastAsk()))
  await classicSettings('hermes-atrium-accent-8a2be2')
  await pickInSettings('ember')
  await view.evaluate(() => window.__bridge.files.set('/fake/home/.hermes/hermes-atrium-theme-2.json', JSON.stringify({ link: '#222222' })))
  await view.waitForTimeout(2600)
  check('classic Settings: a theme file edit does not undo a pick', (await readRecord('skin2'))?.link === '#222222' && (await lastAsk()) === undefined && (await readRecord('away')) === true, `asked for ${await lastAsk()}, away ${await readRecord('away')}`)

  // ── an accent set in chat ────────────────────────────────────────────────
  // Hermes saves it as a copy of the theme, named after the colour, and any
  // request for the theme drops the copy.
  const accent = () => view.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--atr-accent').trim())
  const setInput = (label, value) => view.evaluate(([l, v]) => {
    const box = document.querySelector(`#atrium-settings input[aria-label="${l}"]`)
    box.value = v
    box.dispatchEvent(new Event('change', { bubbles: true }))
  }, [label, value])
  const COPY = 'hermes-atrium-accent-8a2be2'
  await view.evaluate(copy => { localStorage.clear(); localStorage.setItem('hermes.plugin.hermes-atrium.look', JSON.stringify('custom2')); sessionStorage.setItem('bootTheme', copy) }, COPY)
  await open()
  check('a start keeps the accent set in chat', (await themeAsks()) === 0 && await isPainted() && (await accent()) === '#8a2be2', `asks ${await themeAsks()}, ${await accent()}`)
  await hermes({ mode: 'light' })
  check('a mode change keeps it', (await themeAsks()) === 0 && (await accent()) === '#8a2be2', `asks ${await themeAsks()}, ${await accent()}`)
  await hermes({ mode: 'dark' })
  await view.evaluate(() => window.__mountSettings())
  await setInput('Sessions panel and cards', '0.95')
  await view.waitForTimeout(400)
  const accentRecord = await readRecord('skin2')
  const accentFile = await view.evaluate(() => JSON.parse(window.__bridge.files.get('/fake/home/.hermes/hermes-atrium-theme-2.json')))
  check('an opacity change keeps it', (await themeAsks()) === 0 && (await accent()) === '#8a2be2' && Number(accentRecord?.card) === 0.95, `asks ${await themeAsks()}, ${await accent()}`)
  check("the look and its file keep the look's own accent", accentRecord?.accent === '#d9b45a' && accentFile?.accent === '#d9b45a', `${accentRecord?.accent} ${accentFile?.accent}`)
  await setInput('Links', '#123456')
  check('a colour change asks for the theme once', (await themeAsks()) === 1, `asks ${await themeAsks()}`)
  await hermes({ theme: 'hermes-atrium' })
  check("the look's own accent is back after it", (await accent()) === '#d9b45a', await accent())
  await setInput('Links', '#654321')
  check('a colour change without an accent copy asks for nothing', (await themeAsks()) === 1, `asks ${await themeAsks()}`)
  await hermes({ theme: COPY })
  check('an accent set while running shows at once', (await accent()) === '#8a2be2' && (await themeAsks()) === 1, await accent())
  await view.evaluate(() => document.querySelector('#atrium-settings [aria-label="Custom 3"]').click())
  await hermes({ theme: 'hermes-atrium' })
  check('a look change asks for the theme once', (await themeAsks()) === 2 && (await accent()) === '#e3b341', `asks ${await themeAsks()}, ${await accent()}`)
  await view.evaluate(() => document.querySelector('#atrium-settings [aria-label="Gruvbox"]').click())
  await hermes({ theme: COPY })
  check('an accent set after a look change stays', (await themeAsks()) === 3 && (await accent()) === '#8a2be2', `asks ${await themeAsks()}, ${await accent()}`)
  // A theme file edited while the app was closed moves the colours before the
  // entry has said which theme is on.
  await view.evaluate(() => {
    localStorage.setItem('hermes.plugin.hermes-atrium.look', JSON.stringify('custom2'))
    sessionStorage.setItem('files', JSON.stringify([['/fake/home/.hermes/hermes-atrium-theme-2.json', JSON.stringify({ ground: '#101010' })]]))
  })
  await open({ report: false })
  await appShell(true)
  await view.waitForTimeout(300)
  check('colours edited in the file before the start drop the accent copy', (await themeAsks()) === 1, `asks ${await themeAsks()}`)
  await view.evaluate(() => { localStorage.clear(); sessionStorage.clear() })

  // The Sidebar column knob is retired. A slot where it was the only edit is
  // still the user's: neither its record nor its theme file, both of which lose
  // the key when they are written, may be taken for untouched on a later start.
  const sidebarOnly = { ...prevDefault, sidebar: 0.5 }
  const themeFile = '/fake/home/.hermes/hermes-atrium-theme-2.json'
  await view.evaluate(([record, file]) => {
    localStorage.setItem('hermes.plugin.hermes-atrium.skin2', JSON.stringify(record))
    sessionStorage.setItem('files', JSON.stringify([[file, JSON.stringify(record)]]))
  }, [sidebarOnly, themeFile])
  logs.length = 0
  await open()
  const oldFile = await readRecord('skin2')
  check('an old theme file with the retired key loads without a warning', oldFile?.ground === '#16261e' && !logs.some(l => /^\[(warning|error)\] \[hermes-atrium\]/.test(l)), logs.filter(l => l.includes('[hermes-atrium]')).join(' | '))
  check('the retired sidebar value is dropped from the record', oldFile && !('sidebar' in oldFile), JSON.stringify(oldFile))
  await view.evaluate(([record, file]) => {
    const { sidebar, ...rest } = record
    sessionStorage.setItem('files', JSON.stringify([[file, JSON.stringify(rest)]]))
  }, [sidebarOnly, themeFile])
  await open()
  check('a look whose only edit was the sidebar column stays yours', (await readRecord('skin2'))?.ground === '#16261e', (await readRecord('skin2'))?.ground)
  await view.evaluate(() => sessionStorage.clear())
  await open()
  check('it stays yours without a theme file too', (await readRecord('skin2'))?.ground === '#16261e', (await readRecord('skin2'))?.ground)

  // ── stopping, failing and reloading ──────────────────────────────────────
  // What the plugin has on the page or running right now.
  const traces = () => view.evaluate(() => [
    ...[...document.querySelectorAll('[id^=atr-]:not(#atrium-settings *)')].map(el => '#' + el.id),
    ...document.documentElement.getAttributeNames().filter(name => name.startsWith('data-atr-')),
    ...[...window.__live.timers.values()], ...window.__live.listeners.map(l => 'on ' + l.type),
    ...(window.__contribs || []).map(c => 'area ' + c.area)
  ])
  await view.evaluate(() => {
    localStorage.clear()
    localStorage.setItem('hermes.plugin.hermes-atrium.look', JSON.stringify('custom2'))
    localStorage.setItem('hermes.plugin.hermes-atrium.motion', 'false')
  })
  logs.length = 0
  await open()
  const running = await traces()
  // Stop it with every short wait still pending.
  await view.evaluate(() => {
    window.__mountSettings()
    document.dispatchEvent(new Event('scroll'))
    window.__contribs.find(c => c.area === 'chat.empty').data.render({ sessionId: 'run-1' })
  })
  const waiting = await traces()
  check('a running plugin has one repeating timer, two listeners and two short waits',
    running.filter(t => t === 'interval').length === 1 && running.filter(t => t.startsWith('on ')).length === 2
    && waiting.filter(t => t === 'timeout').length === 2 && ['data-atr-chat', 'data-atr-motion', 'data-atr-scrolling'].every(a => waiting.includes(a)), waiting.join(' | '))
  // The title bar entry can still hold its report when the plugin stops.
  await view.evaluate(() => {
    const entry = window.__contribs.find(c => c.area === 'titleBar.center')
    window.__stop()
    for (const portal of [false, true]) { window.__portal = portal; entry.render() }
  })
  const stopped = await traces()
  check('stopping leaves nothing behind', !stopped.length && !logs.some(l => l.includes('disposer failed')), stopped.concat(logs.filter(l => l.includes('disposer failed'))).join(' | '))
  await view.evaluate(() => window.__load())
  await appShell(true)
  await view.waitForTimeout(1200)
  const reloaded = await traces()
  check('a reload runs the same as the first load', reloaded.sort().join() === running.sort().join(), reloaded.join(' | '))

  for (const failAt of ['snippet', 'settings']) {
    await view.evaluate(at => sessionStorage.setItem('failAt', at), failAt)
    logs.length = 0
    await open({ report: false })
    const left = await traces()
    check(`a load that fails at ${failAt} leaves nothing behind`,
      (await view.evaluate(() => window.__loadError))?.includes(failAt) && !left.length && !logs.some(l => l.includes('disposer failed')),
      left.concat(logs.filter(l => l.includes('disposer failed'))).join(' | '))
  }
  // Files still being read when the plugin stops must not paint or register.
  await view.evaluate(() => {
    sessionStorage.clear()
    sessionStorage.setItem('files', JSON.stringify([['/fake/home/.hermes/hermes-atrium-theme-2.json', JSON.stringify({ ground: '#101010' })]]))
  })
  for (const slow of ['readDir', 'readFileText']) {
    await view.evaluate(name => sessionStorage.setItem('slow', name), slow)
    await view.goto(`${origin}/index.html?v=${Date.now()}`)
    await view.waitForFunction(name => window.__registered && window.__bridge.calls.some(c => c[0] === name), slow)
    await appShell(true)
    await view.evaluate(() => window.__stop())
    await view.waitForTimeout(2200)
    const late = await traces()
    check(`stopping during a slow ${slow} leaves nothing behind`, !late.length, late.join(' | '))
  }
  await view.evaluate(() => { localStorage.clear(); sessionStorage.clear() })

  // ── the copy button and Theme file ───────────────────────────────────────
  await open()
  const copyCard = async works => {
    await view.evaluate(ok => {
      window.__clipboard = ok
      document.querySelector('.atr-snip')?.remove()
      const card = window.__contribs.find(c => c.area === 'transcript.directives').data.render({ attrs: { title: 'Host', value: 'example' } })
      document.body.appendChild(card)
      card.querySelector('button').click()
    }, works)
    await view.waitForTimeout(100)
    return view.evaluate(() => document.querySelector('.atr-snip button').hasAttribute('data-done'))
  }
  check('a failed copy shows no check mark', (await copyCard(false)) === false)
  check('a copy that worked shows one', (await copyCard(true)) === true && await view.evaluate(() => window.__copied?.at(-1)) === 'Host — example')
  await view.waitForTimeout(1300)
  check('the check mark goes away again', await view.evaluate(() => !document.querySelector('.atr-snip button').hasAttribute('data-done')))

  await view.evaluate(() => window.__mountSettings())
  const pressThemeFile = save => view.evaluate(kind => {
    window.__bridge.files.clear()
    window.__bridge.calls.length = 0
    window.__save = kind === 'failed' ? () => Promise.reject(new Error('disk full')) : () => new Promise(r => setTimeout(r, 600))
    if (kind === 'none') delete window.hermesDesktop.writeTextFile
    ;[...document.querySelectorAll('#atrium-settings button')].find(x => x.textContent.trim() === 'Show file').click()
  }, save)
  const reveals = () => view.evaluate(() => window.__bridge.calls.filter(c => /revealPath/.test(c[0])).map(c => c.join(' ')))
  await pressThemeFile('slow')
  await view.waitForTimeout(400)
  const early = await reveals()
  await view.waitForTimeout(500)
  check('Theme file shows the folder once a slow save is done',
    !early.length && (await reveals()).join() === 'os.revealPath /fake/home/.hermes/hermes-atrium-theme-gruvbox.json', `${early.join()} then ${(await reveals()).join()}`)
  // Hermes in a browser reads files but has no call to write them.
  for (const [save, when] of [['failed', 'the save failed'], ['none', 'there is no way to save']]) {
    logs.length = 0
    await pressThemeFile(save)
    await view.waitForTimeout(500)
    check(`Theme file stays put and warns once when ${when}`,
      !(await reveals()).length && logs.filter(l => l.startsWith('[warning] [hermes-atrium]')).length === 1, `${(await reveals()).join()} ${logs.join(' | ')}`)
  }
  for (const slow of ['read', 'save']) {
    await open()
    await view.evaluate(() => window.__mountSettings())
    if (slow === 'read') await view.evaluate(() => sessionStorage.setItem('slow', 'readFileText'))
    await pressThemeFile('slow')
    await view.waitForTimeout(100)
    await view.evaluate(() => { window.__stop(); window.__bridge.calls.length = 0 })
    await view.waitForTimeout(1200)
    const after = await view.evaluate(() => window.__bridge.calls.map(c => c.join(' ')))
    check(`stopping during Theme file's ${slow} ends it there`, !after.length, after.join(' | '))
    await view.evaluate(() => sessionStorage.clear())
  }
  await view.evaluate(() => localStorage.clear())

  // ── uploaded pictures ────────────────────────────────────────────────────
  // They live in the plugin's data folder, one file per look, and nothing of
  // them stays in the store Hermes keeps its own state in.
  const fresh = async (seed = {}) => {
    Object.assign(folder, { files: new Map(), trashed: new Map(), calls: [], fail: '', hold: null })
    await view.evaluate(values => {
      localStorage.clear()
      sessionStorage.clear()
      for (const [name, value] of Object.entries(values)) localStorage.setItem('hermes.plugin.hermes-atrium.' + name, JSON.stringify(value))
    }, { look: 'custom2', ...seed })
  }
  // A picture of its own colour, or noise, which does not compress: `side`
  // pixels of it make a data URL of a known size.
  const picture = (color, side = 0) => view.evaluate(([c, n]) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = n || 48
    const g = canvas.getContext('2d')
    g.fillStyle = c
    g.fillRect(0, 0, canvas.width, canvas.height)
    if (n) {
      const image = g.getImageData(0, 0, n, n)
      for (let i = 0; i < image.data.length; i += 1) if (i % 4 !== 3) image.data[i] = Math.random() * 256
      g.putImageData(image, 0, 0)
    }
    return canvas.toDataURL('image/png')
  }, [color, side])
  const settings = async () => {
    await view.evaluate(() => { window.__mountSettings() })
  }
  const choose = async url => {
    await settings()
    await view.setInputFiles('#atrium-settings input[type=file]', { name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from(url.split(',')[1], 'base64') })
  }
  const typePath = async text => {
    await settings()
    await view.evaluate(value => {
      const box = document.querySelector('#atrium-settings input[aria-label="Picture path"]')
      box.value = value
      box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    }, text)
  }
  const pickLook = label => view.evaluate(l => document.querySelector(`#atrium-settings [aria-label="${l}"]`).click(), label)
  const shownPicture = () => view.evaluate(() => {
    const base = document.getElementById('atr-chrome-base')?.textContent || ''
    return decodeURI([...base.slice(base.indexOf('html::before')).matchAll(/url\("([^"]+)"\);/g)][0]?.[1] || '')
  })
  const alerts = async () => { await settings(); return view.evaluate(() => [...document.querySelectorAll('#atrium-settings [role=alert]')].map(n => n.textContent).join(' | ')) }
  const until = async (what, ms = 8000) => { for (let t = 0; t < ms; t += 50) { if (await what()) return true; await view.waitForTimeout(50) } return false }
  const largest = () => view.evaluate(() => Math.max(...Object.values(localStorage).map(v => v.length)))
  // The picture in the file a look's mark names.
  const uploadOf = async (name = 'custom2') => folder.files.get('data/' + (await readRecord('uploads'))?.[name])
  const saved = name => until(async () => Boolean(await uploadOf(name)))
  const MARK = { uploads: { custom2: 'custom2.txt' } }
  const STALHEIM = '/assets/johan-christian-dahl-stalheim.jpg'
  const brief = text => String(text).slice(0, 40)
  const FILE = 'data/custom2.txt'
  const red = await picture('#cc2211'), blue = await picture('#1133cc'), green = await picture('#22aa33')
  // More than an older Atrium kept, and more than one file can hold.
  const large = await picture('#000', 850), tooLarge = await picture('#000', 1400)
  // Every picture the sheet has asked for since the page began to load.
  await view.addInitScript(() => {
    window.__asked = []
    new MutationObserver(() => {
      const base = document.getElementById('atr-chrome-base')?.textContent || ''
      const url = [...base.slice(base.indexOf('html::before')).matchAll(/url\("([^"]+)"\);/g)][0]?.[1]
      if (url && url !== window.__asked.at(-1)) window.__asked.push(url)
    }).observe(document, { childList: true, subtree: true, characterData: true })
  })

  await fresh()
  await open()
  await choose(red)
  check('an upload is saved in the data folder', await saved('custom2') && folder.files.get(FILE) === red, [...folder.files.keys()].join(' '))
  check('and not in local storage', (await largest()) < 2000 && !(await readRecord('skinImage2')), String(await largest()))
  check('and shows', (await shownPicture()) === red, brief(await shownPicture()))
  const writes = () => folder.calls.filter(c => c.startsWith('writeText')).length
  const writesBefore = writes()
  await view.evaluate(() => { const r = document.querySelector('#atrium-settings input[type=range][aria-label="Sessions panel and cards"]'); r.value = '0.9'; r.dispatchEvent(new Event('change', { bubbles: true })) })
  await view.waitForTimeout(300)
  check('moving a slider does not write the picture again', writes() === writesBefore && Number((await readRecord('skin2'))?.card) === 0.9, `${writesBefore} then ${writes()}`)
  let release
  folder.hold = new Promise(done => { release = done })
  await view.goto(`${origin}/index.html?v=${Date.now()}`)
  await view.waitForFunction(() => window.__registered === true)
  await appShell(true)
  await view.waitForTimeout(700)
  const waitingAsked = await view.evaluate(() => window.__asked)
  const waitingGround = await view.evaluate(() => getComputedStyle(document.documentElement, '::before').backgroundColor)
  release()
  folder.hold = null
  check('an upload survives a restart', await until(async () => (await shownPicture()) === red), brief(await shownPicture()))
  check('no other picture is painted before it', waitingAsked.join() === 'data:,' && (await view.evaluate(() => window.__asked)).join() === ['data:,', red].join(), waitingAsked.map(brief).join(' | '))
  const deeper = (await readRecord('skin2')).deeper
  check("until then the look's ground shows", waitingGround === `rgb(${[1, 3, 5].map(i => parseInt(deeper.slice(i, i + 2), 16)).join(', ')})`, `${waitingGround} ${deeper}`)
  check('a restart writes nothing', folder.calls.filter(c => c.startsWith('writeText')).length === writesBefore)

  // Each look has a file of its own.
  await settings()
  await pickLook('Custom 3')
  await choose(blue)
  await saved('custom3')
  await settings()
  await pickLook('Custom 2')
  check('each look keeps its own upload', folder.files.get(FILE) === red && folder.files.get('data/custom3.txt') === blue && (await shownPicture()) === red, [...folder.files.keys()].join(' '))
  folder.calls.length = 0
  await open()
  check('at a start the look on screen is read first', folder.calls[0] === 'readText ' + FILE && folder.calls.includes('readText data/custom3.txt'), folder.calls.join(' | '))
  await settings()
  await pickLook('Custom 3')
  folder.calls.length = 0
  await open()
  check('whichever look that is', folder.calls[0] === 'readText data/custom3.txt' && folder.calls.includes('readText ' + FILE), folder.calls.join(' | '))
  await settings()
  await pickLook('Custom 2')

  // Removing it: Reset, a shipped picture or a path.
  await settings()
  await resetLook()
  check('Reset moves the file to the trash and brings the preset back',
    await until(() => folder.trashed.get(FILE) === red) && !folder.files.has(FILE) && (await shownPicture()).endsWith(STALHEIM) && !(await readRecord('uploads')).custom2, brief(await shownPicture()))
  await open()
  check('it stays gone after a restart, and the other look keeps its own', (await shownPicture()).endsWith(STALHEIM) && folder.files.get('data/custom3.txt') === blue)
  // The way back from the trash that the README gives.
  await typePath(red)
  check('the text of a trashed file, pasted in the path box, is the picture again', await saved('custom2') && folder.files.get(FILE) === red && (await shownPicture()) === red && (await largest()) < 3000)
  for (const [what, typed, ends] of [['a path', '/fake/home/Pictures/mine.jpg', '/Pictures/mine.jpg'], ['a shipped picture', 'assets/johan-christian-dahl-the-watzmann.jpg', '/assets/johan-christian-dahl-the-watzmann.jpg']]) {
    await fresh()
    await open()
    await choose(red)
    await saved('custom2')
    await typePath(typed)
    const gone = await until(() => folder.trashed.has(FILE))
    const now = await shownPicture()
    await open()
    check(`choosing ${what} instead moves the file to the trash`, gone && !folder.files.size && now.endsWith(ends) && (await shownPicture()).endsWith(ends), `${brief(now)} then ${brief(await shownPicture())}`)
  }
  await typePath('uploaded')
  check('"uploaded" typed in the path box changes nothing', (await shownPicture()).endsWith('the-watzmann.jpg'), brief(await shownPicture()))

  // Size.
  await fresh()
  await open()
  await choose(large)
  check('an upload larger than the old limit is kept as it is', large.length > 1_250_000 && large.length <= 4_000_000 && await saved('custom2') && folder.files.get(FILE) === large, String(large.length))
  await choose(tooLarge)
  check('one over the new limit is fitted', tooLarge.length > 4_000_000 && await until(async () => (await uploadOf())?.startsWith('data:image/jpeg')) && (await uploadOf())?.length <= 4_000_000 && (await uploadOf())?.length > 1_250_000, `${tooLarge.length} to ${(await uploadOf())?.length}`)
  check('a new upload leaves one file, with the one before it in the trash', await until(() => folder.files.size === 1) && folder.trashed.get(FILE) === large, [...folder.files.keys()].join(' '))

  // The look it was chosen on, whatever is on screen when it is ready.
  await fresh()
  await open()
  await choose(tooLarge)
  await pickLook('Custom 3')
  check('switching looks during an upload leaves it on the first one',
    await saved('custom2') && !folder.files.has('data/custom3.txt') && (await shownPicture()).endsWith('dresden-by-moonlight.jpg') && (await readRecord('look')) === 'custom3', `${[...folder.files.keys()].join(' ')} ${brief(await shownPicture())}`)
  await settings()
  await pickLook('Custom 2')
  check('and it shows on that look', (await shownPicture()).startsWith('data:image/jpeg'), brief(await shownPicture()))
  // All in one go, so the large one is still being fitted when the next choice
  // is made.
  const chooseLargeThen = async (next, arg) => {
    await settings()
    await view.evaluate(async ([urls, next, arg]) => {
      const input = document.querySelector('#atrium-settings input[type=file]')
      const files = await Promise.all(urls.map(async url => new File([await (await fetch(url)).blob()], 'photo.png', { type: 'image/png' })))
      const send = file => {
        const list = new DataTransfer()
        list.items.add(file)
        input.files = list.files
        input.dispatchEvent(new Event('change', { bubbles: true }))
      }
      send(files[0])
      if (next === 'upload') send(files[1])
      if (next === 'path') {
        const box = document.querySelector('#atrium-settings input[aria-label="Picture path"]')
        box.value = arg
        box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
      }
      if (next === 'reset') {
        const click = label => [...document.querySelectorAll('#atrium-settings button')].find(x => x.textContent.trim() === label).click()
        click('Reset…')
        window.__mountSettings()
        click('Reset look')
      }
      if (next === 'slider') {
        const r = document.querySelector(`#atrium-settings input[type=range][aria-label="${arg}"]`)
        r.value = '0.9'
        r.dispatchEvent(new Event('change', { bubbles: true }))
      }
    }, [[tooLarge, green], next, arg])
    await view.waitForTimeout(3000)
  }
  await chooseLargeThen('upload')
  check('of two uploads the one chosen last stays', (await shownPicture()) === green && (await uploadOf()) === green, brief(await shownPicture()))
  await chooseLargeThen('path', '/fake/home/Pictures/mine.jpg')
  check('a path chosen while an upload is being fitted stays', (await shownPicture()).endsWith('/Pictures/mine.jpg') && !folder.files.size, brief(await shownPicture()))
  await chooseLargeThen('reset')
  check('and so does a Reset', (await shownPicture()).endsWith(STALHEIM) && !folder.files.size, brief(await shownPicture()))
  await chooseLargeThen('slider', 'Sessions panel and cards')
  check('but a moved slider does not cancel the upload', (await shownPicture()).startsWith('data:image/jpeg') && Number((await readRecord('skin2'))?.card) === 0.9, brief(await shownPicture()))

  // A picture that cannot be saved is said so, and what was there stays.
  await fresh()
  await open()
  await choose(red)
  await saved('custom2')
  const failSave = async fail => {
    folder.fail = fail
    await choose(blue)
    const told = await until(async () => /could not be saved/.test(await alerts()))
    folder.fail = ''
    return told
  }
  for (const fail of ['writeText', 'short', 'readText']) {
    check(`a failed save (${fail}) is told in the settings, with the picture on screen`, await failSave(fail) && (await shownPicture()) === blue, await alerts() || 'no message')
    check(`the earlier file stays as it was, alone (${fail})`, await until(() => folder.files.size === 1) && (await uploadOf()) === red, [...folder.files].map(([k, v]) => `${k} ${v.length}`).join(' '))
    await open()
    check(`and is back after a restart (${fail})`, (await shownPicture()) === red && !(await alerts()), brief(await shownPicture()))
  }
  await failSave('writeText')
  await choose(blue)
  check('choosing the same picture again saves it and clears the message', await until(async () => (await uploadOf()) === blue && !(await alerts())), await alerts())
  for (const [what, seed, ends] of [
    ['a path', { skinImage2: 'file:///fake/home/Pictures/mine-and-long-enough.jpg' }, 'mine-and-long-enough.jpg'],
    ['another shipped picture', { skin2: { card: 0.9, image: 'assets/johan-christian-dahl-the-watzmann.jpg' } }, 'the-watzmann.jpg']
  ]) {
    await fresh(seed)
    await open()
    folder.fail = 'writeText'
    await choose(blue)
    await view.waitForTimeout(300)
    await open()
    check(`after a failed save the look is back on ${what}`, (await shownPicture()).endsWith(ends), brief(await shownPicture()))
  }

  // A file that cannot be read is not a file that is gone.
  await fresh(MARK)
  await open()
  check('a missing file gives the preset picture', (await shownPicture()).endsWith(STALHEIM), brief(await shownPicture()))
  await fresh(MARK)
  folder.files.set(FILE, red)
  folder.fail = 'readText'
  await open()
  check('a file that cannot be read is told in the settings', /could not be read/.test(await alerts()), await alerts())
  await view.evaluate(() => { const r = document.querySelector('#atrium-settings input[type=range][aria-label="Sessions panel and cards"]'); r.value = '0.9'; r.dispatchEvent(new Event('change', { bubbles: true })) })
  await view.waitForTimeout(300)
  folder.fail = ''
  await open()
  check('and it is kept for the next start', folder.files.size === 1 && folder.files.get(FILE) === red && !folder.trashed.size && (await shownPicture()) === red, brief(await shownPicture()))

  await fresh(MARK)
  folder.files.set(FILE, 'not a picture')
  await open()
  check('nor is a file that holds something else thrown away', /could not be read/.test(await alerts()) && folder.files.has(FILE) && !folder.trashed.size, await alerts())

  // Moving what an older Atrium kept in local storage.
  const old = { skinImage2: red, skinImage3: blue }
  await fresh({ ...old, ...MARK })
  folder.files.set(FILE, green)
  await open()
  check('pictures in local storage are moved to the folder, also over an older file',
    await until(async () => (await uploadOf()) === red && (await uploadOf('custom3')) === blue && folder.files.size === 2) && folder.trashed.get(FILE) === green && !(await readRecord('skinImage2')) && !(await readRecord('skinImage3')) && (await largest()) < 2000)
  check('the same picture shows, before and after', (await shownPicture()) === red && (await view.evaluate(() => window.__asked)).join() === red)
  await open()
  check('and after the next start', (await shownPicture()) === red && !(await alerts()))
  for (const fail of ['writeText', 'short', 'readText']) {
    await fresh(old)
    folder.fail = fail
    await open()
    check(`a move that fails (${fail}) leaves the old value and the picture`, (await readRecord('skinImage2')) === red && (await shownPicture()) === red && !(await alerts()), await alerts())
    folder.fail = ''
    await open()
    check(`and works at the next start (${fail})`, await saved('custom2') && !(await readRecord('skinImage2')) && (await shownPicture()) === red)
  }
  // The store can be full of those pictures, so the note of the move only fits
  // once they are gone.
  await fresh(old)
  await view.evaluate(() => { let n = 5_300_000; while (n > 0) try { localStorage.setItem('fill', (localStorage.getItem('fill') || '') + 'x'.repeat(n)) } catch { n = Math.floor(n / 2) } })
  await open()
  check('a full store is no obstacle', await saved('custom2') && await saved('custom3') && !(await readRecord('skinImage2')))
  // A slot whose colours were never touched takes a new preset's, not its picture.
  await fresh({ skin2: prevDefault, skinImage2: red })
  await open()
  await saved('custom2')
  await open()
  check('an upgrade that swaps the preset keeps the upload', (await shownPicture()) === red && (await readRecord('skin2'))?.ground === '#2f2b22', brief(await shownPicture()))

  // Back to an older Atrium and forward again. That build leaves `uploads` and
  // the folder alone, writes a whole record for every look with a theme file,
  // and puts the shipped painting's path under Gruvbox's picture key.
  const painting = 'file:///fake/home/.hermes/desktop-plugins/hermes-atrium/assets/charles-william-wyllie-the-backwater.jpg'
  // Once a slider is moved there, the look's theme file names its own preset's
  // picture, because that build knows of no other.
  const leaveThemeFile = (name, data) => view.evaluate(([file, text]) => sessionStorage.setItem('files', JSON.stringify([[file, text]])), [`/fake/home/.hermes/${name}`, JSON.stringify(data)])
  const stalheim = 'assets/johan-christian-dahl-stalheim.jpg'
  for (const [look, name, seed, file, named] of [
    ['custom2', 'skin2', { skin2: { card: 0.9, image: stalheim } }, 'hermes-atrium-theme-2.json', stalheim],
    ['gruvbox', 'gruvboxSkin', { gruvboxSkin: { card: 0.9 }, gruvboxSkinImage: painting }, 'hermes-atrium-theme-gruvbox.json', painting.replace('file:///fake/home', '~')]
  ]) for (const slider of [false, true]) {
    await fresh({ look, uploads: { [look]: `${look}.txt` }, ...seed })
    folder.files.set(`data/${look}.txt`, red)
    if (slider) await leaveThemeFile(file, { image: named, card: 0.8 })
    await open()
    check(`the file is used again after a while on an older Atrium (${look}${slider ? ', slider moved there' : ''})`,
      (await shownPicture()) === red && !folder.trashed.size && Number((await readRecord(name))?.card ?? 0.9) === (slider ? 0.8 : 0.9), `${brief(await shownPicture())} ${(await readRecord(name))?.card}`)
    await open()
    check('and at the start after that', (await shownPicture()) === red && !folder.trashed.size, brief(await shownPicture()))
  }
  // Gruvbox still has that path under its key. It must not come back later.
  await typePath('assets/johan-christian-dahl-the-watzmann.jpg')
  await view.evaluate(() => sessionStorage.setItem('files', '[]'))
  await open()
  check('a picture chosen after that stays', (await shownPicture()).endsWith('the-watzmann.jpg'), brief(await shownPicture()))
  for (const [what, seed, ends] of [
    ['path', { skinImage2: 'file:///fake/home/Pictures/mine-and-long-enough.jpg' }, 'mine-and-long-enough.jpg'],
    ['shipped picture', { skin2: { card: 0.9, image: 'assets/johan-christian-dahl-the-watzmann.jpg' } }, 'the-watzmann.jpg'],
    ["path to Gruvbox's painting", { skin2: { card: 0.9 }, skinImage2: painting }, 'the-backwater.jpg']
  ]) {
    await fresh({ ...MARK, ...seed })
    folder.files.set(FILE, red)
    await open()
    check(`but a ${what} chosen there wins`, (await shownPicture()).endsWith(ends), brief(await shownPicture()))
  }
  await resetLook()
  await view.evaluate(() => sessionStorage.setItem('files', '[]'))
  await open()
  check('and Reset after that brings the preset back for good', (await shownPicture()).endsWith(STALHEIM), brief(await shownPicture()))

  // The theme file: "uploaded" keeps the upload, a path replaces it.
  const themeOf2 = image => leaveThemeFile('hermes-atrium-theme-2.json', { image, card: 0.9 })
  await fresh(MARK)
  folder.files.set(FILE, red)
  await themeOf2('uploaded')
  await open()
  check('a theme file that says "uploaded" keeps the upload', (await shownPicture()) === red && folder.files.get(FILE) === red && Number((await readRecord('skin2'))?.card) === 0.9)
  // One an earlier build wrote and nobody edited takes the new preset's colours.
  await leaveThemeFile('hermes-atrium-theme-2.json', { ...prevDefault, image: 'uploaded' })
  await open()
  check('an untouched theme file from an earlier build keeps it too', (await shownPicture()) === red && folder.files.get(FILE) === red && !folder.trashed.size, brief(await shownPicture()))
  await themeOf2('/fake/home/Pictures/mine.jpg')
  await open()
  check('one that names a path replaces it', (await shownPicture()).endsWith('mine.jpg') && folder.trashed.get(FILE) === red)

  // Naming the look's own preset while Hermes runs is a choice of yours.
  await fresh(MARK)
  folder.files.set(FILE, red)
  await open()
  await view.evaluate(image => window.__bridge.files.set('/fake/home/.hermes/hermes-atrium-theme-2.json', JSON.stringify({ image, card: 0.9 })), stalheim)
  check('and so does one edited to name the preset picture', await until(async () => (await shownPicture()).endsWith(STALHEIM)) && await until(() => folder.trashed.get(FILE) === red), brief(await shownPicture()))

  // A picture is the only thing edited in the file. Everything else in it is what
  // the look came with, or is left out, so the file as a whole looks untouched.
  const THEME = { gruvbox: 'hermes-atrium-theme-gruvbox.json', custom2: 'hermes-atrium-theme-2.json' }
  const RECORD = { gruvbox: ['gruvboxSkin', '#282828'], custom2: ['skin2', '#2f2b22'] }
  const mine = '/fake/home/Pictures/mine.jpg', watzmann = 'assets/johan-christian-dahl-the-watzmann.jpg'
  const editFile = (look, data) => view.evaluate(([file, text]) => window.__bridge.files.set(file, text), [`/fake/home/.hermes/${THEME[look]}`, JSON.stringify(data)])
  const shows = async (look, image) => (await shownPicture()).endsWith(image) && (await readRecord(RECORD[look][0]))?.ground === RECORD[look][1]
  const state = async look => `${brief((await shownPicture()).split('/').pop())} ${(await readRecord(RECORD[look][0]))?.ground}`
  for (const [look, keys, image] of [['gruvbox', 'every key', mine], ['gruvbox', 'no other key', mine], ['gruvbox', 'no other key', watzmann], ['custom2', 'every key', mine], ['custom2', 'no other key', mine]]) {
    const name = `${look}, ${keys}, ${image.split('/').pop()}`
    await fresh({ look })
    await open()
    await resetLook()   // writes the look's whole file
    const whole = await view.evaluate(file => JSON.parse(window.__bridge.files.get(file)), `/fake/home/.hermes/${THEME[look]}`)
    const edited = keys === 'every key' ? { ...whole, image } : { image }
    await editFile(look, edited)
    check(`a picture named in the theme file is used while Hermes runs (${name})`, await until(() => shows(look, image)), await state(look))
    await fresh({ look })
    await leaveThemeFile(THEME[look], edited)
    await open()
    check('and at a start', await shows(look, image), await state(look))
    await open()
    check('and at the start after that', await shows(look, image), await state(look))
  }
  // Back to the picture the look came with, which is a choice while Hermes runs.
  const oldPainting = painting.replace('file:///fake/home', '~')
  for (const [look, image] of [['gruvbox', oldPainting], ['gruvbox', 'assets/charles-william-wyllie-the-backwater.jpg'], ['custom2', stalheim]]) {
    await fresh({ look })
    await leaveThemeFile(THEME[look], { image: mine })
    await open()
    await editFile(look, { image })
    check(`the look's own picture named in the file comes back (${look}, ${image})`, await until(() => shows(look, image.split('/').pop())), await state(look))
  }
  await fresh(MARK)
  folder.files.set(FILE, red)
  await leaveThemeFile(THEME.custom2, { image: mine })
  await open()
  check('a picture that is the only key replaces an upload', await shows('custom2', mine) && await until(() => folder.trashed.get(FILE) === red), await state('custom2'))
  // What an older Atrium wrote by itself is no choice, and neither is an address.
  for (const image of [oldPainting, oldPainting.replace('charles-william-wyllie-the-', ''), 'assets/charles-william-wyllie-the-backwater.jpg', 'assets/goldensky.jpg', 'https://example.com/x.jpg']) {
    await fresh()
    await leaveThemeFile(THEME.custom2, { ...prevDefault, image })
    await open()
    check(`an older theme file still gives the look its preset (${image.split('/').pop()})`, await shows('custom2', STALHEIM), await state('custom2'))
  }
  for (const [look, image] of [['gruvbox', oldPainting], ['custom2', oldPainting], ['custom2', stalheim]]) {
    await fresh({ look, uploads: { [look]: `${look}.txt` } })
    folder.files.set(`data/${look}.txt`, red)
    await leaveThemeFile(THEME[look], { ...prevDefault, image })
    await open()
    check(`and keeps its upload (${look}, ${image.split('/').pop()})`, (await shownPicture()) === red && !folder.trashed.size, await state(look))
    await fresh({ look, [look === 'gruvbox' ? 'gruvboxSkinImage' : 'skinImage2']: 'file://' + mine })
    await leaveThemeFile(THEME[look], { ...prevDefault, image })
    await open()
    check(`or the path it had (${look}, ${image.split('/').pop()})`, await shows(look, mine), await state(look))
  }
  // Nor does it become one when something else in that file is edited, or when the
  // file is first read by the poll or by a pick, before the start gets to it.
  for (const [look, image] of [['gruvbox', oldPainting], ['custom2', stalheim]]) {
    const upload = async () => {
      await fresh({ look, uploads: { [look]: `${look}.txt` } })
      folder.files.set(`data/${look}.txt`, red)
      await leaveThemeFile(THEME[look], { image })
    }
    const kept = async () => (await shownPicture()) === red && !folder.trashed.size
    for (const [what, edit] of [['light', { light: { link: '#123456' } }], ['dark', { link: '#123456' }]]) {
      await upload()
      await open()
      await editFile(look, { image, ...edit })
      check(`a ${what} colour edited in an older file keeps the upload (${look})`,
        await until(async () => { const r = await readRecord(RECORD[look][0]); return (what === 'light' ? r?.light : r)?.link === '#123456' }) && await kept(), await state(look))
    }
    await fresh({ look })
    await leaveThemeFile(THEME[look], { image })
    await open()
    await choose(red)
    await saved(look)
    await editFile(look, { image })
    check(`the file changed back after an upload brings the look's own picture back (${look})`,
      await until(() => shows(look, image.split('/').pop())) && await until(() => folder.trashed.size), await state(look))
    await upload()
    await view.evaluate(() => sessionStorage.setItem('slow', 'readDir'))
    await view.goto(`${origin}/index.html?v=${Date.now()}`)
    await view.waitForFunction(() => window.__registered === true)
    await appShell(true)
    await settings()
    await pickLook({ gruvbox: 'Gruvbox', custom2: 'Custom 2' }[look])
    await view.waitForTimeout(2000)
    check(`a look picked before its older file was read keeps the upload (${look})`, await kept(), await state(look))
  }
  // On a Custom look the shipped painting alone is never a choice, so it takes nothing away.
  await fresh(MARK)
  folder.files.set(FILE, red)
  await open()
  await editFile('custom2', { image: oldPainting })
  await view.waitForTimeout(2600)
  check('the shipped painting named alone on a Custom look leaves the upload', (await shownPicture()) === red && !folder.trashed.size, await state('custom2'))
  // A folder of your own that is called assets is not the plugin's.
  await fresh()
  await leaveThemeFile(THEME.custom2, { image: '/fake/home/Pictures/assets/backwater.jpg' })
  await open()
  check('a picture of yours in a folder named assets is used', await shows('custom2', '/Pictures/assets/backwater.jpg'), await state('custom2'))

  // The painting is written by its short name, as the settings show it. The full
  // path goes stale when the folder moves.
  const shortPainting = 'assets/charles-william-wyllie-the-backwater.jpg'
  const bridgeFile = path => view.evaluate(file => { const text = window.__bridge.files.get(file); return text ? JSON.parse(text) : null }, path)
  await fresh({ look: 'gruvbox' })
  await open()
  await resetLook()
  const gruvboxFile = await bridgeFile(`/fake/home/.hermes/${THEME.gruvbox}`)
  check("Gruvbox's theme file names its picture by the short name", gruvboxFile?.image === shortPainting, String(gruvboxFile?.image))
  // An older Atrium reads that name into its record and writes it back, and does
  // not know of an upload made since.
  for (const [what, seed, file] of [['file', {}, { image: shortPainting, card: 0.9 }], ['record', { gruvboxSkin: { image: shortPainting, card: 0.9 } }, null]]) {
    await fresh({ look: 'gruvbox', uploads: { gruvbox: 'gruvbox.txt' }, ...seed })
    folder.files.set('data/gruvbox.txt', red)
    if (file) await leaveThemeFile(THEME.gruvbox, file)
    await open()
    check(`the short name in an older ${what} keeps the upload`, (await shownPicture()) === red && !folder.trashed.size, await state('gruvbox'))
  }

  // Windows. The path is put in the file as text, the way it is pasted.
  const winHome = String.raw`C:\Users\me`, winRoot = winHome + String.raw`\AppData\Local\hermes\desktop-plugins`
  const winFile = root => root.replace('desktop-plugins', THEME.gruvbox)
  const onWindows = async (image, { root = winRoot, live = false } = {}) => {
    const text = `{\n  "image": "${image}",\n  "card": 0.9\n}`
    await fresh({ look: 'gruvbox' })
    await view.evaluate(([root, files]) => { sessionStorage.setItem('root', root); sessionStorage.setItem('files', JSON.stringify(files)) }, [root, live ? [] : [[winFile(root), text]]])
    await open()
    if (live) await view.evaluate(([file, text]) => window.__bridge.files.set(file, text), [winFile(root), text])
    if (live) await until(async () => (await readRecord('gruvboxSkin'))?.card === 0.9)
    return shownPicture()
  }
  const winPicture = 'file:///C:/Users/me/Pictures/new/bar.png'
  for (const image of [
    String.raw`C:\Users\me\Pictures\new\bar.png`, String.raw`C:\\Users\\me\\Pictures\\new\\bar.png`, 'C:/Users/me/Pictures/new/bar.png',
    '~/Pictures/new/bar.png', String.raw`~\Pictures\new\bar.png`, String.raw`~\\Pictures\\new\\bar.png`
  ]) {
    const got = await onWindows(image)
    check(`a Windows path in the theme file works (${image})`, got === winPicture, got)
  }
  const pastedLive = await onWindows(String.raw`C:\Users\me\Pictures\new\bar.png`, { live: true })
  check('and while Hermes runs', pastedLive === winPicture, pastedLive)
  // Every backslash here starts a valid escape, so the file reads without an error.
  const escapes = await onWindows(String.raw`D:\new\bar.png`)
  check('a pasted path is not read as escapes', escapes === 'file:///D:/new/bar.png', JSON.stringify(escapes))
  const unicode = await onWindows(String.raw`C:/Pictures/bl\u00e5.png`)
  check('an escape in a path with forward slashes still counts', decodeURI(unicode) === 'file:///C:/Pictures/blå.png', unicode)
  const dotHermes = await onWindows('~/Pictures/new/bar.png', { root: winHome + String.raw`\.hermes\desktop-plugins` })
  check('~ works with a .hermes folder on Windows', dotHermes === winPicture, dotHermes)
  const escaped = await onWindows(String.raw`~\/Pictures\/bl\u00e5.png`)
  check('escaped forward slashes still count', decodeURI(escaped) === 'file:///C:/Users/me/Pictures/blå.png', escaped)
  // With Hermes in a folder of its own, an earlier Atrium wrote the painting like this.
  const ownFolder = await onWindows('~/hermes-atrium/' + shortPainting, { root: '/opt/hermes/desktop-plugins' })
  check('the painting in an older file is found when Hermes has its own folder', ownFolder === 'file:///opt/hermes/desktop-plugins/hermes-atrium/' + shortPainting, ownFolder)
  await onWindows('C:/Users/me/Pictures/new/bar.png')
  await settings()
  await typePath(String.raw`~\Pictures\typed.png`)
  const winWritten = await bridgeFile(winFile(winRoot))
  check('the picture box takes ~ on Windows, and the file gets a path an older Atrium can read', (await shownPicture()) === 'file:///C:/Users/me/Pictures/typed.png' && winWritten?.image === 'C:/Users/me/Pictures/typed.png', `${await shownPicture()} ${winWritten?.image}`)
  await view.evaluate(() => sessionStorage.removeItem('root'))

  // ── what a picture may be ────────────────────────────────────────────────
  // Theme files are shared, and the value ends up in the style sheet. Whatever is
  // not a picture on this computer is refused: nothing is asked of another host,
  // no style rule comes or goes, and the look keeps its picture.
  const abroad = []
  view.on('request', request => { if (/evil\.example|nas\.example/.test(request.url())) abroad.push(request.url()) })
  const CSS = '\n");}\nhtml::before { background-image: url("https://evil.example/leak.png") !important; }\nx { y: url("'
  const REFUSED = [
    ['a file URL with CSS after it', 'file:///x' + CSS], ['a data URL with CSS after it', 'data:image/png;base64,AA' + CSS],
    ['a backslash at the end', 'file:///x\\'], ['a file URL with a host', 'file://nas.example/s/a.png'],
    ['a share', '\\\\nas.example\\s\\a.png'], ['a share, slashes mixed', '/\\nas.example\\s\\a.png']
  ]
  // Other ways to write the same. One check decides for every way in, so the box will do.
  const DISGUISED = [
    '//nas.example/s/a.png', '\\/nas.example/s/a.png', 'file:////nas.example/s/a.png', 'file:\\\\nas.example\\s\\a.png', 'FILE://nas.example/s/a.png',
    'file:///%2Fnas.example/s/a.png', 'file:///%5Cnas.example/s/a.png', 'file:///a/..//nas.example/s/a.png', '/a/..//nas.example/s/a.png', '/.//nas.example/s/a.png',
    '~/../../..//nas.example/s/a.png', 'file:nas.example/a.png', 'https:\\\\nas.example/a.png', 'nas.example/a.png', 'assets/../nas.example/a.png',
    'data:image/svg+xml,<svg/>', 'data:image/png;base64,AA"', 'DATA:image/png;base64,AAAA', 'file:///100%.png', '/a\ud800.png', '/a\tb.png',
    'file:///a/..%2F%2Fnas.example/s/a.png', 'file:///a/..%5c%5cnas.example/s/a.png', 'file:///mnt/x.png?50%', 'file:///mnt/x.png#50%', 'file:///a/%zz/../b.png'
  ]
  const PICTURE = { gruvbox: 'gruvboxSkinImage', custom2: 'skinImage2' }
  const own = 'file:///fake/home/Pictures/mine-and-long-enough.jpg'
  const rules = () => view.evaluate(() => [...document.querySelectorAll('style[id^=atr-]')].filter(s => /^atr-(?:chrome|pane|motion)/.test(s.id)).map(s => s.sheet.cssRules.length).join())
  // The painted picture, the tiles, and what Atrium holds for later.
  const traceless = async () => {
    await settings()
    await view.waitForTimeout(150)
    const left = abroad.splice(0)
    const drawn = await view.evaluate(() => [...document.querySelectorAll('style')].map(s => s.textContent).join() + document.getElementById('atrium-settings').innerHTML)
    return left.length || /(?:evil|nas)\.example/.test(drawn) ? `asked: ${left.join(' ') || 'nothing'}` : ''
  }
  const sheets = {}
  for (const look of ['gruvbox', 'custom2']) {
    await fresh({ look, [PICTURE[look]]: own })
    await open()
    sheets[look] = await rules()
    const good = async (name, picture = own) => {
      const left = await traceless(), now = await rules(), shown = await shownPicture()
      check(name, !left && now === sheets[look] && shown === picture, `${left} rules ${now} of ${sheets[look]}, ${brief(shown)}`)
    }
    let card = 0.9
    for (const [what, image] of REFUSED) {
      card = Number((card + 0.01).toFixed(2))
      await editFile(look, { image, card })
      const took = await until(async () => Number((await readRecord(RECORD[look][0]))?.card) === card)
      check(`the rest of the file still applies (${look}, ${what})`, took)
      await good(`a theme file cannot name ${what} while Hermes runs (${look})`)
    }
    // The box drops line breaks, and what is left of a file URL is an odd but local name.
    for (const [what, image] of [...REFUSED.slice(1), ...(look === 'gruvbox' ? DISGUISED : []).map(v => [JSON.stringify(v), v])]) {
      await typePath('')   // clears the message
      const before = await alerts()
      await typePath(image)
      check(`the picture box says why it refuses ${what} (${look})`, before === '' && (await alerts()).includes('network shares'), await alerts())
      await good('and does not take it')
    }
    for (const [what, image] of REFUSED) {
      await fresh({ look, [PICTURE[look]]: own })
      await leaveThemeFile(THEME[look], { image, card: 0.9 })
      await open()
      await good(`a theme file cannot name ${what} at a start (${look})`)
      // In the store since an earlier version. Like a web address there, it gives
      // way to the shipped painting, and is gone from the store.
      const long = image.replace('nas.example', 'nas.example/a/longer/path/to/it').replace('file:///x', 'file:///x/a/much/longer/path/to/it/x')
      for (const seed of [{ [PICTURE[look]]: long }, { [RECORD[look][0]]: { card: 0.9, image: long } }]) {
        await fresh({ look, ...seed })
        await open()
        await good(`nor can a stored ${PICTURE[look] in seed ? 'picture' : 'record'} be ${what} (${look})`, painting)
        check('and it does not stay in the store', !(await view.evaluate(() => /(?:evil|nas)\.example|\/\/\/x\//.test(Object.values(localStorage).join()))))
      }
    }
    // It is no choice either, so it does not take an upload away.
    for (const seed of [{ [PICTURE[look]]: '\\\\nas.example\\share\\pictures\\mine.png' }, { [RECORD[look][0]]: { card: 0.9, image: '\\\\nas.example\\a.png' } }]) {
      await fresh({ look, uploads: { [look]: `${look}.txt` }, ...seed })
      folder.files.set(`data/${look}.txt`, red)
      await open()
      await good(`a refused stored value leaves the upload (${look})`, red)
      check('and its file', folder.files.get(`data/${look}.txt`) === red && !folder.trashed.size)
    }
  }
  // Not even beside another shipped picture in the record.
  await fresh({ ...MARK, skin2: { card: 0.9, image: watzmann }, skinImage2: '\\\\nas.example\\share\\pictures\\mine.png' })
  folder.files.set(FILE, red)
  await open()
  check('a refused stored value beside a shipped picture leaves the upload', (await shownPicture()) === red && folder.files.get(FILE) === red && !folder.trashed.size, brief(await shownPicture()))
  // A stored path is painted as it is, so it is read as a URL here too. The looks
  // that are not on screen show theirs in the gallery.
  const later = '/a/..//nas.example/share/pictures/mine.png'
  for (const [where, seed] of [['picture', { skinImage2: later }], ['record', { skin2: { card: 0.9, image: later } }], ['look off screen', { look: 'gruvbox', skinImage2: later, skin3: { card: 0.9, image: '\\\\nas.example\\a.png' } }]]) {
    await fresh(seed)
    await open()
    const left = await traceless()
    check(`a stored path that becomes a share as a URL is refused (${where})`, !left && !(await view.evaluate(() => /nas\.example/.test(Object.values(localStorage).join()))), left)
  }
  await fresh(MARK)
  folder.files.set(FILE, 'data:image/png;base64,AA' + CSS)
  await open()
  check('an upload file that holds more than a picture is not painted', !(await traceless()) && (await rules()) === sheets.custom2 && (await alerts()).includes('could not be read') && !folder.trashed.size, await rules())
  for (const [what, image] of REFUSED) {
    await fresh({ look: 'gruvbox' })
    await view.evaluate(([root, file, text]) => { sessionStorage.setItem('root', root); sessionStorage.setItem('files', JSON.stringify([[file, text]])) }, [winRoot, winFile(winRoot), JSON.stringify({ image, card: 0.9 })])
    await open()
    check(`on Windows a theme file cannot name ${what}`, !(await traceless()) && (await rules()) === sheets.gruvbox && (await shownPicture()).endsWith('the-backwater.jpg') && Number((await readRecord('gruvboxSkin'))?.card) === 0.9, await shownPicture())
  }
  for (const live of [false, true]) {
    const pasted = await onWindows(String.raw`\\nas.example\share\x.png`, { live })
    check(`a share pasted with its single backslashes leaves the rest of the file readable (${live ? 'while Hermes runs' : 'at a start'})`, pasted.endsWith('the-backwater.jpg') && !(await traceless()) && Number((await readRecord('gruvboxSkin'))?.card) === 0.9, pasted)
  }
  // A home folder that is itself on a share makes ~ one too.
  await fresh({ look: 'gruvbox' })
  await view.evaluate(root => sessionStorage.setItem('root', root), String.raw`\\nas.example\me\AppData\Local\hermes\desktop-plugins`)
  await open()
  await typePath('~/Pictures/x.png')
  check('~ is refused when it leads to a share', (await alerts()).includes('network shares'), await shownPicture())

  // And what has to go on working: typed, after a restart, and in a theme file.
  const odd = `Å "sommer" (1) [b] it's.jpg`
  for (const [image, want, root] of [
    [String.raw`H:\Pictures\x.jpg`, 'file:///H:/Pictures/x.jpg', winRoot],
    ['~/Pictures/' + odd, 'file:///C:/Users/me/Pictures/' + odd, winRoot], ['~/Pictures/' + odd, 'file:///fake/home/Pictures/' + odd],
    ['/mnt/' + odd, 'file:///mnt/' + odd], ['file:///mnt/' + odd, 'file:///mnt/' + odd], [red, red], [red.replace(';', ';name=a%20b.png;'), decodeURI(red.replace(';', ';name=a%20b.png;'))]
  ]) {
    // Read from the page, where the picture has been through the CSS parser.
    const painted = () => view.evaluate(() => {
      const url = [...getComputedStyle(document.documentElement, '::before').backgroundImage.matchAll(/url\("((?:[^"\\]|\\.)*)"\)/g)].at(-1)?.[1] || ''
      return decodeURI(url.replace(/\\(.)/g, '$1'))
    })
    const name = `${brief(image)}${root ? ', Windows' : ''}`
    await fresh({ look: 'gruvbox' })
    if (root) await view.evaluate(r => sessionStorage.setItem('root', r), root)
    await open()
    await typePath(image)
    check(`the picture box takes ${name}`, (await painted()) === want && (await rules()) === sheets.gruvbox && (await alerts()) === '', brief(await painted()))
    await view.waitForTimeout(100)
    await view.evaluate(() => sessionStorage.setItem('files', JSON.stringify([...window.__bridge.files])))
    await open()
    check('and has it after a restart', await until(async () => (await painted()) === want), brief(await painted()))
    await fresh({ look: 'gruvbox' })
    const at = root ? winFile(root) : `/fake/home/.hermes/${THEME.gruvbox}`
    await view.evaluate(([r, file, text]) => { if (r) sessionStorage.setItem('root', r); sessionStorage.setItem('files', JSON.stringify([[file, text]])) }, [root, at, JSON.stringify({ image, card: 0.9 })])
    await open()
    check('and a theme file can name it', (await painted()) === want && (await rules()) === sheets.gruvbox, brief(await painted()))
  }
  await view.evaluate(() => sessionStorage.clear())

  // A file that could not be moved to the trash goes with the next Reset.
  await fresh()
  await open()
  await choose(red)
  await saved('custom2')
  folder.fail = 'trash'
  await resetLook()
  await until(() => folder.calls.some(c => c.startsWith('trash')))
  folder.fail = ''
  await open()
  await resetLook()
  check('Reset tries again to move a file to the trash', await until(() => folder.trashed.get(FILE) === red) && !folder.files.size)

  // Another choice while the file is still being written.
  for (const [what, act, ends] of [['Reset', resetLook, STALHEIM], ['a path', () => typePath('/fake/home/Pictures/mine.jpg'), '/Pictures/mine.jpg']]) {
    await fresh()
    await open()
    folder.hold = new Promise(done => { release = done })
    await choose(red)
    await until(() => folder.calls.includes('writeText ' + FILE))
    await act()
    release()
    folder.hold = null
    check(`${what} during a slow save leaves no file`, await until(() => folder.trashed.has(FILE)) && !folder.files.size && !(await readRecord('uploads'))?.custom2 && (await shownPicture()).endsWith(ends))
  }

  // A stop in any of the waits: nothing is painted, stored or started after it.
  for (const [when, prepare, waitFor] of [
    ['a read', async () => { await fresh(MARK); folder.files.set(FILE, red) }, 'readText ' + FILE],
    ['a move', () => fresh(old), 'writeText ' + FILE]
  ]) {
    await prepare()
    folder.hold = new Promise(done => { release = done })
    await view.goto(`${origin}/index.html?v=${Date.now()}`)
    await view.waitForFunction(() => window.__registered === true)
    await appShell(true)
    await until(() => folder.calls.includes(waitFor))
    await view.evaluate(() => window.__stop())
    const storedThen = await stored()
    release()
    folder.hold = null
    await view.waitForTimeout(400)
    const late = await traces()
    check(`stopping during ${when} ends it there`, !late.length && (await stored()) === storedThen && folder.calls.length === 1, late.concat(folder.calls).join(' | '))
  }
  await view.evaluate(() => window.__load())
  await appShell(true)
  check('and a reload picks the move up again', await saved('custom2') && await saved('custom3') && (await shownPicture()) === red && !(await readRecord('skinImage2')))
  await fresh()

  // ── text and languages ───────────────────────────────────────────────────
  // Everything Atrium says, in every state that words something differently.
  const words = () => view.evaluate(() => {
    const said = {}
    const once = window.__i18n.once
    const read = (where, root) => {
      const list = said[where] = []
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT)
      while (walk.nextNode()) {
        const node = walk.currentNode
        if (node.nodeType === 3) list.push(node.data.trim())
        else for (const name of ['aria-label', 'aria-description', 'aria-roledescription', 'aria-valuetext', 'title', 'placeholder', 'alt']) if (node.hasAttribute(name)) list.push(node.getAttribute(name))
      }
      said[where] = list.filter(Boolean)
    }
    window.__mountSettings()
    for (const part of document.querySelectorAll('#atrium-settings [data-page]')) read(part.dataset.page, part)
    const wrap = node => { const box = document.createElement('div'); box.append(node); return box }
    const entry = area => window.__contribs.find(c => c.area === area)
    read('status bar', wrap(entry('statusBar.right').render()))
    read('card', wrap(entry('transcript.directives').data.render({ attrs: { title: 'Gruvbox', value: '1.00%', note: 'Dresden', source: 'a.json' } })))
    if (window.__i18n.once !== once) said.stale = ['read once while drawing']
    const { label, keywords } = entry('palette').data
    said.palette = [label, keywords.slice(1).join(' ')]
    said.titles = [window.__settings.title, ...window.__settings.children.map(c => c.title)]
    said.theme = [entry('themes').data.label, entry('themes').data.description]
    return said
  })
  const tour = async locale => {
    const said = {}
    const shown = new Set(), bare = []
    const speak = () => view.evaluate(l => window.__setLocale(l), locale)
    const stop = async name => {
      said[name] = await words()
      const seen = await view.evaluate(() => ({ shown: [...window.__i18n.shown], bare: window.__i18n.bare }))
      seen.shown.forEach(key => shown.add(key))
      bare.push(...seen.bare)
    }
    const at = async (name, seed, act) => { await fresh(seed); await open(); await speak(); await act?.(); await stop(name) }
    const askReset = async () => {
      await settings()
      await view.evaluate(() => [...document.querySelectorAll('#atrium-settings [data-page=looks] [data-slot=settings-row] button')].at(-1).click())
    }
    await at('dark')
    await hermes({ mode: 'light' })
    await stop('light')
    await at('gruvbox', { look: 'gruvbox' })
    for (const readingFocus of ['off', 'soft', 'strong', 'solid']) await at(readingFocus, { readingFocus })
    await at('dials at 0, no styling', { panel: { tone: 0 }, chrome: false })
    await at('reset', {}, askReset)
    await at('uploaded', {}, async () => { await choose(red); await saved('custom2') })
    await askReset()
    await stop('uploaded, reset')
    await at('web address', {}, async () => {
      await settings()
      await view.evaluate(() => {
        const box = document.querySelector('#atrium-settings [data-page=looks] input[type=text]')
        box.value = 'https://example.com/x.jpg'
        box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
      })
    })
    await at('not saved', {}, async () => { folder.fail = 'writeText'; await choose(red); await until(async () => (await alerts()) !== '') })
    await fresh(MARK)
    folder.files.set(FILE, red)
    folder.fail = 'readText'
    await open()
    await until(async () => (await alerts()) !== '')
    await speak()
    await stop('not read')
    folder.fail = ''
    await at('hermes', {}, () => view.evaluate(() => { window.__contribs.find(c => c.area === 'statusBar.right').render(); window.__select('hermes') }))
    await at('classic', {}, () => appShell(false))
    return { said, shown, bare }
  }
  const english = await tour('en')
  await fs.writeFile(path.join(WORK, 'text.json'), JSON.stringify(english.said, null, 1))
  const foreign = await tour('xx')
  const flat = said => Object.entries(said).flatMap(([state, parts]) => Object.entries(parts).flatMap(([part, list]) => list.map(text => [`${state}, ${part}`, text])))
  const name = new RegExp(NAMES)
  // One message, from its first mark to its last: words between two do not count.
  const whole = text => {
    let depth = 0
    return text.startsWith('«') && [...text].every((c, i) => { depth += c === '«' ? 1 : c === '»' ? -1 : 0; return depth > 0 || i === text.length - 1 }) && depth === 0
  }
  const unmarked = flat(foreign.said).filter(([, text]) => !whole(text) && !name.test(text))
  check('every word shown comes from the translations', flat(foreign.said).length > 1000 && !unmarked.length, `${flat(foreign.said).length} texts. ${[...new Set(unmarked.map(u => u.join(': ')))].slice(0, 8).join(' | ')}`)
  check('and so does every word put into a sentence', !foreign.bare.length, [...new Set(foreign.bare)].join(' | '))
  const messages = await view.evaluate(() => {
    const keys = (tree, path = '') => Object.entries(tree).flatMap(([key, value]) => typeof value === 'object' ? keys(value, `${path}${key}.`) : [path + key])
    return keys(window.__i18n.bundles.get('hermes-atrium')?.en || {})
  })
  check('every message is shown somewhere', messages.length > 0 && messages.every(key => foreign.shown.has(key)), messages.filter(key => !foreign.shown.has(key)).join(' '))
  check('without its marks the made-up language is the English text', JSON.stringify(foreign.said).replace(/[«»]/g, '') === JSON.stringify(english.said))

  // The language changes while Atrium runs, with an accent set in chat. The page is
  // drawn again to read it: these stand-ins do not redraw by themselves.
  await fresh()
  await view.evaluate(copy => { sessionStorage.setItem('bootTheme', copy); sessionStorage.setItem('leftOut', 'palette.open') }, COPY)
  await open()
  await settings()
  const inEnglish = await words()
  const colours = () => view.evaluate(() => { const { colors, darkColors } = window.__contribs.find(c => c.area === 'themes').data; return JSON.stringify([colors, darkColors]) })
  const coloursBefore = await colours()
  await view.evaluate(() => window.__setLocale('xx'))
  const switched = await words()
  check('a page drawn again, the page titles and the theme follow a language switch',
    ['looks', 'titles', 'theme'].every(part => inEnglish[part].every(text => !text.includes('«')) && switched[part].some(text => text.startsWith('«'))), JSON.stringify([switched.titles, switched.theme]))
  check('and the palette entry, which shows English for a message left out', switched.palette[0] === inEnglish.palette[0] && switched.palette[1] === `«${inEnglish.palette[1]}»`, switched.palette.join(' | '))
  check('a language switch publishes the same colours', (await colours()) === coloursBefore)
  check('a language switch asks for no theme, so an accent set in chat stays', (await themeAsks()) === 0 && (await accent()) === '#8a2be2', `asks ${await themeAsks()}, ${await accent()}`)
  await view.evaluate(() => window.__setLocale('en'))
  check('and English comes back', JSON.stringify(await words()) === JSON.stringify(inEnglish))
  await fresh()

  // The catalog refuses code that searches or observes the app's page. Optional
  // calls are read as plain ones, so a disguised form counts the same. One use
  // is allowed: the scroll listener's check for the chat.
  const source = (await fs.readFile(path.join(dir, 'plugin.js'), 'utf8')).replace(/^\s*\/\/.*$/gm, '').replace(/\?\.(?=[(\[])/g, '').replaceAll('?.', '.')
  const reads = source.split('\n').filter(l => /querySelector|getElementsBy|elements?FromPoint|createTreeWalker|\.evaluate\(|\.closest\(|\.matches\(|parentElement|activeElement|\.children\b|\bnew \w*Observer|\.observe\(|dataset\.hermes/.test(l)).map(l => l.trim())
  const allowed = [
    "if (target.nodeType === 1 && target.closest('[data-chat-surface]')) return"
  ]
  check('the source neither searches nor observes the app\'s page', reads.join('\n') === allowed.join('\n'), reads.filter(l => !allowed.includes(l)).join(' | ').slice(0, 300))

  // Screenshots from clean storage, for a human eye. The page is http and the
  // sheet names file:// urls, so those are pointed at the server for the shot
  // only; this changes nothing the assertions above read.
  await view.evaluate(() => localStorage.clear())
  const shots = path.join(WORK, 'shots')
  await fs.mkdir(shots, { recursive: true })
  for (const look of ['gruvbox', 'custom', 'custom2', 'custom3']) {
    await setLook(look)
    await open()
    await view.evaluate(origin => {
      for (const s of document.querySelectorAll('style')) {
        if (s.textContent && s.textContent.includes('file://')) {
          s.textContent = s.textContent.replace(/file:\/\/\/fake\/home\/\.hermes\/desktop-plugins\/hermes-atrium\//g, origin + '/')
        }
      }
    }, origin)
    await view.waitForTimeout(900)
    await view.screenshot({ path: path.join(shots, `${look}.png`) })
  }
  console.log(`\nshots: ${path.relative(process.cwd(), shots)}/`)

  await browser.close()
  server.close()
  const failed = results.filter(r => !r.pass)
  console.log(`\n${results.length - failed.length}/${results.length} passed`)
  await fs.writeFile(path.join(WORK, 'last-run.json'), JSON.stringify(results, null, 2))
  process.exit(failed.length ? 1 : 0)
}

main().catch(error => { console.error('harness error:', error); process.exit(2) })
