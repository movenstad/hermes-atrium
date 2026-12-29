// Draws every look over Hermes's real style sheets, saves pictures in .work/shots, and
// fails when text gets hard to read. Usage: npm run look -- <path to a hermes-agent checkout>
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'
import { load } from './load.mjs'

const here = import.meta.dirname
const src = path.resolve(process.argv[2] ?? '', 'apps/desktop/src')
if (!fs.existsSync(`${src}/styles.css`)) throw new Error('Give the path to a hermes-agent checkout.')
const shots = `${here}/.work/shots`
fs.mkdirSync(shots, { recursive: true })
// The plugin expects its files in <root>/hermes-atrium, as Hermes installs them.
fs.rmSync(`${here}/.work/hermes-atrium`, { force: true })
fs.symlinkSync(path.resolve(here, '../desktop'), `${here}/.work/hermes-atrium`)

const sheets = [
  'styles.css',
  ...['raw', 'color', 'type', 'space', 'shape', 'motion', 'layers', 'bridge', 'sidebar'].map(n => `app/redesign/tokens/${n}.css`),
  'app/redesign/portal-shell.css', 'app/redesign/portal-artwork.css',
  'app/chat/sidebar/portal/portal-sidebar.css', 'app/redesign/portal-composer.css', 'app/chat/stage.css', 'app/discovery/discovery.css'
].map(f => `${src}/${f}`).filter(f => fs.existsSync(f))

// What themes/context.tsx puts on <html> for a theme.
const seeds = c => Object.entries({
  '--theme-foreground': c.foreground, '--theme-primary': c.primary, '--theme-secondary': c.secondary,
  '--theme-accent-soft': c.accent, '--theme-midground': c.ring, '--theme-background-seed': c.background,
  '--theme-sidebar-seed': c.sidebarBackground, '--theme-card-seed': c.card, '--theme-elevated-seed': c.popover,
  '--theme-bubble-seed': c.userBubble, '--dt-primary-foreground': c.primaryForeground, '--dt-border': c.border
}).map(([k, v]) => `${k}:${v}`).join(';')

const reply = `<div><b class=text>How it works</b><p class=text>Each look is a normal Hermes theme. Hermes paints the picture behind
  its own panels, and the theme sets how solid those panels are.</p><p class="text faint">12:41 · 3 files changed</p></div>`

const page = (theme, mode, glass, fresh) => {
  const c = mode === 'dark' ? theme.darkColors : theme.colors
  return `<!doctype html><html data-hermes-theme=${theme.name} data-shell=portal data-custom-skin data-artwork-dark=wing data-artwork-light=ascend data-sessions-docked
  class=${mode} ${glass && `data-hermes-glass data-hermes-glass-scope=${glass}`} style="${seeds(c)}"><head>
  ${sheets.map(f => `<link rel=stylesheet href="file://${f}">`).join('')}<style>${theme.customCSS}</style><style>
  html, body { margin: 0; height: 100%; font: 14px/1.55 system-ui } body { color: var(--ui-text-primary) }
  [data-contrib-shell] { display: flex; height: 100vh; width: 100vw }
  .rail { width: 60px; padding: 14px 0 } .rail i { display: block; width: 28px; height: 28px; border-radius: 7px; margin: 10px auto; background: var(--portal-rail-fill-selected) }
  .rail i:first-child { background: var(--portal-surface-brand) }
  [data-slot=layout-cover] { flex: 1; display: flex; overflow: clip; border-radius: 15px; border: 1px solid var(--portal-stroke-hairline) }
  [data-zone-pane=sessions] { width: 250px } .portal-sidebar { display: block !important; padding: 14px; box-sizing: border-box; height: 100% }
  .row { padding: 7px 10px; border-radius: 7px } .selected { background: var(--portal-surface-selected) }
  .stage, .chat { flex: 1; display: flex; flex-direction: column } .col { width: 660px; margin: 0 auto; flex: 1; padding-top: 24px }
  .mine { margin-left: auto; width: fit-content; padding: 9px 14px; border-radius: 12px; background: var(--ui-chat-bubble-background, ${c.userBubble}) }
  .faint { color: var(--ui-text-quaternary); font-size: 12px }
  .composer { width: 660px; margin: 0 auto 26px; box-sizing: border-box; padding: 18px; border-radius: 14px; background: var(--portal-composer-fill); border: 1px solid var(--portal-stroke-hairline); color: var(--portal-text-tertiary) }
  .blank :is(.text, .row, .mine, .rail i) { opacity: 0 }
  </style></head><body><div data-contrib-shell><div class=rail data-slot=global-nav><i></i><i></i><i></i><i></i></div>
  <div data-slot=layout-cover><div data-tree-group data-zone-pane=sessions><div class=portal-sidebar><p class="text faint">TODAY</p>
  <div class="row selected">Theme rebuild</div><div class=row>Backup check</div><div class=row>Course report</div></div></div>
  <div class=stage data-tree-group data-zone-pane=chat><div class=chat data-chat-surface ${fresh ? 'data-chat-landing=true' : ''}>
  ${fresh ? '<div style="flex:1"></div>' : `<div class=col><div class=mine>What changes?</div>${reply}${reply}</div>`}
  <div class=composer>Message Hermes</div>${fresh ? '<div style="flex:1"></div>' : ''}</div></div></div></div></body></html>`
}

// The contrast an ink keeps against all but the worst 0.1% of the pixels behind it.
const contrast = async (tab, selector, ink) => {
  await tab.evaluate(() => document.body.classList.add('blank'))
  const png = (await tab.locator(selector).first().screenshot()).toString('base64')
  await tab.evaluate(() => document.body.classList.remove('blank'))
  return tab.evaluate(async ([data, name]) => {
    const image = new Image()
    image.src = `data:image/png;base64,${data}`
    await image.decode()
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height })
    const g = canvas.getContext('2d', { willReadFrequently: true })
    g.drawImage(image, 0, 0)
    const px = g.getImageData(0, 0, canvas.width, canvas.height).data
    const probe = document.body.appendChild(document.createElement('i'))
    probe.style.color = `var(${name})`
    g.clearRect(0, 0, 1, 1)
    g.fillStyle = getComputedStyle(probe).color
    g.fillRect(0, 0, 1, 1)
    probe.remove()
    const [r, gr, b, alpha] = g.getImageData(0, 0, 1, 1).data, a = alpha / 255
    const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    const lum = (x, y, z) => 0.2126 * lin(x) + 0.7152 * lin(y) + 0.0722 * lin(z)
    const all = []
    for (let i = 0; i < px.length; i += 4) {
      const over = (f, k) => f * a + px[i + k] * (1 - a)
      const pair = [lum(over(r, 0), over(gr, 1), over(b, 2)), lum(px[i], px[i + 1], px[i + 2])].sort((m, n) => n - m)
      all.push((pair[0] + 0.05) / (pair[1] + 0.05))
    }
    return +all.sort((m, n) => m - n)[Math.floor(all.length * 0.001)].toFixed(2)
  }, [png, ink])
}

const checks = {
  body: ['.stage', '--ui-text-primary', 7], faint: ['.col', '--ui-text-quaternary', 4.5],
  sidebar: ['.portal-sidebar', '--ui-text-quaternary', 4.5], rail: ['.rail', '--portal-rail-ink', 4.5]
}
// The hardest picture there is: hard edges between pure black and pure white.
const checker = `${here}/.work/checker.svg`
fs.writeFileSync(checker, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 10"><path fill="#fff" d="M0 0h16v10H0z"/>
  <path d="${Array.from({ length: 80 }, (_, i) => `M${(i % 8) * 2 + (i >> 3) % 2} ${i >> 3}h1v1h-1z`).join('')}"/></svg>`)
const browser = await chromium.launch(process.env.HERMES_CHROMIUM ? { executablePath: process.env.HERMES_CHROMIUM } : { channel: 'chrome' })
const tab = await browser.newPage({ viewport: { width: 1280, height: 800 } })
const draw = async (theme, mode, glass, fresh, name) => {
  fs.writeFileSync(`${here}/.work/page.html`, page(theme, mode, glass, fresh))
  await tab.goto(`file://${here}/.work/page.html`)
  await tab.screenshot({ path: `${shots}/${name}.png` })
}
const inUse = 'hermes-atrium', plain = await load({ theme: inUse })
const ids = Object.keys(plain.themes)
// Everywhere Hermes draws its artwork, the picture has to show, and in the place the window has it. Which parts draw it depends on Window Glass.
const always = [['[data-slot=discovery-splash-layer]'], ['[data-slot=aui_sticky-prompt-edge]'], ['[data-slot=composer-dock]', '::before']]
const painters = {
  '': [...always, ['[data-contrib-shell]'], ['[data-page-surface]'], ['[data-slot=page-toolbar]']],
  sidebar: [...always, ['[data-page-surface]', '::after'], ['[data-zone-pane=chat]', '::after'], ['[data-zone-pane=files]', '::after']],
  // Drawn with a new chat. A conversation keeps its cover here.
  window: [['[data-page-surface]'], ['[data-zone-pane=chat]']]
}
const parts = {
  '[data-contrib-shell]': `<div data-overlay-surface data-page-surface><div data-slot=page-toolbar></div></div>
    <div data-tree-group data-zone-pane=files></div><div class=discovery-splash-layer data-slot=discovery-splash-layer></div><div data-slot=layout-tree></div>`,
  // Hermes places the composer with Tailwind classes, which are not in its style sheets.
  '[data-chat-surface]': `<style>.dock { position: absolute; bottom: 0; left: 50%; translate: -50% }</style>
    <div class=dock data-slot=composer-dock data-redesigned-composer></div><div data-slot=aui_sticky-prompt-edge></div>`
}
for (const [glass, list] of Object.entries(painters)) {
  const name = `artwork${glass && `-${glass}-glass`}`
  await draw(plain.themes[inUse], 'dark', glass, glass === 'window', name)
  const wrong = await tab.evaluate(([list, parts]) => {
    for (const [parent, html] of Object.entries(parts)) document.querySelector(parent).insertAdjacentHTML('beforeend', html)
    const [, at] = document.querySelector('style').textContent.match(/"\) (\S+ \S+) \/ cover/)
    // The browser fits a fixed picture to the nearest box with a transform instead of the window.
    const boxed = el => el && (getComputedStyle(el).translate !== 'none' || getComputedStyle(el).transform !== 'none' || boxed(el.parentElement))
    const found = list.filter(([name, part]) => {
      const el = document.querySelector(name), style = getComputedStyle(el, part)
      // Older versions of Hermes do not have every layer.
      return style.content !== 'none' && (!style.backgroundImage.includes('file:') || !style.backgroundPosition.includes(at) || boxed(el))
    }).map(pair => pair.join(''))
    const frame = document.querySelector('[data-slot=layout-tree]')
    const covered = ['::before', '::after'].some(part => getComputedStyle(frame, part).content !== 'none')
    return covered || getComputedStyle(frame).overflow !== 'clip' ? [...found, 'frame corners'] : found
  }, [list, parts])
  if (wrong.length) process.exitCode = 1
  console.log(name.padEnd(48), wrong.length ? `WRONG ${wrong.join(', ')}` : 'ok')
}
// A new chat shows the bare picture, so nothing may be painted under its composer. That strip is only on screen in a low window.
await draw(plain.themes[inUse], 'light', '', true, 'artwork-new-chat')
const strip = await tab.evaluate(html => {
  document.querySelector('[data-chat-surface]').insertAdjacentHTML('beforeend', html)
  const { backgroundImage, backgroundColor } = getComputedStyle(document.querySelector('[data-slot=composer-dock]'), '::before')
  return `${backgroundImage} ${backgroundColor}`
}, parts['[data-chat-surface]'])
if (strip !== 'none rgba(0, 0, 0, 0)') process.exitCode = 1
console.log('artwork-new-chat'.padEnd(48), strip === 'none rgba(0, 0, 0, 0)' ? 'ok' : `WRONG ${strip}`)
// The strongest colours a user can choose, and every swatch, read back as the settings page saves it.
const panels = { 'full-red': '#ff0000', 'full-yellow': '#ffff00', 'full-green': '#00ff00', 'full-cyan': '#00ffff', 'full-blue': '#0000ff', 'full-magenta': '#ff00ff' }
const { swatches, swatchLabel, onChange } = plain.rows()['Panel colour'].action.props.children[0].props
for (const swatch of swatches) {
  onChange(swatch)
  panels[swatchLabel(swatch)] = plain.stored.looks[inUse].panel
}
const inspect = async (theme, mode, name, picture) => {
  await draw(theme, mode, '', true, `${name}-new-chat`)
  for (const glass of ['', 'window']) {
    await draw(theme, mode, glass, false, name + (glass && '-glass'))
    const found = []
    for (const [what, [selector, ink, goal]] of Object.entries(checks)) {
      const got = await contrast(tab, selector, ink), least = picture ? 4.5 : goal
      if (got < least) process.exitCode = 1
      found.push(`${what} ${got}${got < least ? ' TOO LOW' : ''}`)
    }
    console.log((name + (glass && '-glass')).padEnd(48), found.join('  '))
  }
}
// Dimming is off for the checkerboard, since its white is hardest then. A painting ignores this setting.
for (const veil of ['94', '88', '77']) for (const picture of ['', checker]) {
  const looks = Object.fromEntries(ids.map(id => [id, { veil, picture, dim: 'off' }]))
  const { themes } = await load({ root: `${here}/.work`, stored: { looks } })
  for (const [id, theme] of Object.entries(themes)) for (const mode of ['dark', 'light'])
    await inspect(theme, mode, `${id}-${mode}-${veil}${picture && '-checker'}`, picture)
}
// Panel colours at the hardest step only: High visibility over the checkerboard.
for (const [panelName, panel] of Object.entries(panels)) {
  const looks = Object.fromEntries(ids.map(id => [id, { veil: '77', picture: checker, dim: 'off', panel }]))
  const { themes } = await load({ root: `${here}/.work`, stored: { looks } })
  for (const [id, theme] of Object.entries(themes)) for (const mode of ['dark', 'light'])
    await inspect(theme, mode, `${id}-${mode}-77-${panelName}-checker`, checker)
}
await browser.close()
