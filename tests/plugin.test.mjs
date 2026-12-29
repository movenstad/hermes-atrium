import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { hexToOklch, load } from './load.mjs'

const names = ['hermes-atrium-bognor', 'hermes-atrium-nocturne', 'hermes-atrium-seashore', 'hermes-atrium-dresden', 'hermes-atrium-stalheim',
  'hermes-atrium', 'hermes-atrium-calm-sea', 'hermes-atrium-passing-storm', 'hermes-atrium-watzmann', 'hermes-atrium-hills']
// A card is a button with its picture and lines of text.
const cards = p => p.rows().Look.below.props.children.map(({ type, props: { children: [image, ...lines], ...props } }) =>
  ({ type, ...props, image: image.props.style.background, text: lines.map(line => line.props.children) }))
const labels = ['Bognor', 'Nocturne', 'Seashore', 'Dresden', 'Stalheim', 'Backwater', 'Calm Sea', 'Passing Storm', 'Watzmann', 'Hills']
const faces = p => cards(p).map(({ image, text }) => ({ image, text }))
// The picture and position on each card, and what they should be: those in the look's theme, with the thumbnail for a painting.
const shown = p => cards(p).map(({ image }) => image.slice(0, image.lastIndexOf(' ')))
const painted = p => names.map(name => p.themes[name].customCSS.match(/(url\("[^"]+"\) \S+ \S+ \/ cover) no-repeat/)[1].replace('/assets/', '/assets/thumbnails/'))
const marked = p => cards(p).flatMap((card, i) => card['aria-pressed'] ? names[i] : [])
const buttons = p => p.rows().Picture.action.props.children.filter(Boolean).map(b => b.props.onClick)
// The colours each look ships with, dark and light, in the order of `slots`.
const slots = ['background', 'sidebarBackground', 'card', 'userBubble', 'border', 'primary', 'foreground', 'secondaryForeground', 'mutedForeground']
const shipped = {
  'hermes-atrium': ['#282828 #1d2021 #3c3836 #504945 #665c54 #fe8019 #fbf1c7 #ebdbb2 #bdae93', '#fbf1c7 #f9f5d7 #f2e5bc #ebdbb2 #bdae93 #af3a03 #282828 #3c3836 #5a524c'],
  'hermes-atrium-watzmann': ['#0d1117 #0d1117 #161b22 #21262d #3d444d #f0883e #f0f6fc #d1d9e0 #aab4bf', '#ffffff #f6f8fa #f6f8fa #eaeef2 #d0d7de #a04100 #1f2328 #31373d #464e57'],
  'hermes-atrium-stalheim': ['#2f2b22 #17150f #3d382c #4c4636 #7a6f55 #d9b45a #f6f1e4 #e6dcc6 #bfb193', '#f7f3e8 #fbf8f0 #efe9da #e6dfcb #cfc5a8 #735408 #24211a #37322a #4b4437'],
  'hermes-atrium-dresden': ['#0d1117 #0d1117 #151b23 #1c232d #2a313c #e3b341 #e6edf3 #ccd6e0 #a2adba', '#eef2f7 #f6f8fb #e4eaf2 #dae2ec #c2ccd9 #7a5000 #161d27 #2a3441 #414c59'],
  'hermes-atrium-nocturne': ['#141a1b #0f1415 #1c2425 #253031 #374445 #9cc3bd #e6ecea #cbd5d2 #a3b0ad', '#dfe5e3 #d5dcda #cfd7d4 #c3cdca #a5b2ae #1f5a54 #1a2221 #2d3736 #3e4947'],
  'hermes-atrium-bognor': ['#0f1822 #0b121a #172430 #20303f #33475a #8fb8dc #e6eef5 #c9d6e2 #9fb0c0', '#dde4eb #d3dbe3 #ccd5de #bfcad5 #a0afbd #1f4f7a #18212a #2b3640 #3c4854'],
  'hermes-atrium-seashore': ['#131415 #0e0f10 #1c1d1f #27292b #3a3d40 #c9c3a8 #ececea #d2d2cf #a9aaa8', '#e2e2e0 #d8d8d6 #d2d2cf #c6c6c3 #a9a9a5 #5a5330 #1f1f1e #333331 #454542'],
  'hermes-atrium-calm-sea': ['#1e1c19 #171513 #282520 #332f29 #4a453c #86b8b8 #ece7dd #d4cec2 #aea798', '#e9e4da #e0dacf #dbd4c7 #d0c8b9 #b5ab98 #1f5a61 #23211d #38352f #4a463e'],
  'hermes-atrium-passing-storm': ['#181d1b #121614 #212825 #2b3430 #3f4a45 #d3a878 #e7ece8 #ccd5cf #a4b0a9', '#e2e8e3 #d8dfda #d2dad4 #c6d0c9 #a8b5ad #754318 #1c2421 #303935 #414b46'],
  'hermes-atrium-hills': ['#1a1a20 #131318 #24242c #2f2f39 #44444f #b3aede #e9e8ef #d0cfda #a8a7b5', '#e5e4ea #dbdae2 #d5d4dd #c9c8d3 #adacba #4d4486 #201f27 #35343d #46454f']
}
const colours = theme => [theme.darkColors, theme.colors].map(c => slots.map(slot => c[slot]).join(' '))
const set = (p, row, value) => p.rows()[row].action.props.onChange(value)
// A colour row is the swatch grid and, under it, the user's own colour.
const grid = (p, row) => p.rows()[row].action.props.children[0].props
const own = (p, row) => p.rows()[row].action.props.children[1].props.children.find(c => c.type === 'input').props
const clickSwatch = (p, row, name) => grid(p, row).onChange(grid(p, row).swatches.find(hex => grid(p, row).swatchLabel(hex) === name))
const chooseOwn = (p, row, value) => own(p, row).onChange({ target: { value } })
const accentOf = theme => [theme.darkColors.primary, theme.colors.primary]
const six = ['red', 'green', 'yellow', 'blue', 'magenta', 'cyan'], bright = six.map(name => `bright${name[0].toUpperCase()}${name.slice(1)}`)
const sixOf = terminal => [...six, ...bright].map(slot => terminal[slot]).join(' ')
// Each mode's terminal colours with the look's own colours.
const terminals = theme => [[theme.darkTerminal, theme.darkColors], [theme.terminal, theme.colors]]
const contrast = (...pair) => {
  const [low, high] = pair.map(hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .map(([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05).sort((a, b) => a - b)
  return high / low
}
// How far apart two colours look, in OKLab.
const apart = (...pair) => {
  const [a, b] = pair.map(hexToOklch).map(({ l, c, h }) => [l, c * Math.cos(h * Math.PI / 180), c * Math.sin(h * Math.PI / 180)])
  return Math.hypot(...a.map((v, i) => v - b[i]))
}

test('registers ten complete themes, each with a shipped picture', async () => {
  const { themes } = await load({ root: 'C:\\Users\\me\\desktop-plugins' })
  assert.deepEqual(Object.keys(themes), names)
  for (const theme of Object.values(themes)) {
    for (const colors of [theme.colors, theme.darkColors])
      for (const [key, value] of Object.entries(colors)) assert.match(value, /^#[0-9a-f]{6}$/, key)
    assert.ok(!theme.customCSS.includes('undefined'))
    const file = theme.customCSS.match(/url\("file:\/\/\/C:\/Users\/me\/desktop-plugins\/hermes-atrium\/assets\/([^"]+)"\)/)[1]
    assert.ok(fs.existsSync(new URL(`../desktop/assets/${file}`, import.meta.url)), file)
  }
})

test('a chosen picture is stored and painted for its own look only', async () => {
  const p = await load({ picked: 'D:\\My "pics"\\a#1 100%.jpg' })
  await buttons(p)[0]()
  assert.ok(p.themes['hermes-atrium'].customCSS.includes('url("file:///D:/My%20%22pics%22/a%231%20100%25.jpg") 50% 50% /'))
  assert.ok(p.themes['hermes-atrium-dresden'].customCSS.includes('moonlight.jpg'))
  assert.deepEqual(p.stored.looks, { 'hermes-atrium': { picture: 'D:\\My "pics"\\a#1 100%.jpg' } })
  buttons(p)[1]()
  assert.ok(p.themes['hermes-atrium'].customCSS.includes('the-backwater.jpg") 46% 45% /'))
})

test("Hermes's own artwork position never moves the picture, on pages and with Window Glass", async () => {
  // The whole rule, since a place missing from its selectors moves the picture there.
  const placed = css => css.match(/ :is\(\[data-overlay-surface\]\[data-page-surface\], \[data-slot='page-toolbar'\], \[data-slot='discovery-splash-layer'\]\),\n\S+ :is\(\[data-tree-group\], \[data-overlay-surface\]\[data-page-surface\]\)::after \{\s*background-position: ([^;]+);/)?.[1]
  const p = await load({ theme: 'hermes-atrium' })
  for (const name of names) {
    const [, at] = p.themes[name].customCSS.match(/"\) (\S+ \S+) \/ cover/)
    assert.equal(placed(p.themes[name].customCSS), at, name)
  }
  set(p, 'Picture position', '100% 100%')
  assert.equal(placed(p.themes['hermes-atrium'].customCSS), '100% 100%')
})

// Every selector in a style sheet. A comma splits only outside brackets, and rules inside @media count too.
const selectors = css => css.replace(/\/\*[^]*?\*\//g, '').match(/[^{};]+(?=\{)/g).map(s => s.trim()).filter(s => !s.startsWith('@')).flatMap(list => {
  let depth = 0
  return [...list].map(c => { depth += (c === '(') - (c === ')'); return c === ',' && !depth ? ';' : c }).join('').split(';').map(s => s.trim())
})

test("every rule names Atrium's own themes and uses no class from Hermes but .dark", async () => {
  const scope = "[data-hermes-theme^='hermes-atrium']:root"
  // Once as shipped and once with every setting that reaches the CSS changed.
  const changed = { veil: '77', at: '0% 0%', picture: '/home/me/cat.jpg', dim: 'off' }
  const both = [await load(), await load({ stored: { looks: Object.fromEntries(names.map(name => [name, changed])) } })]
  for (const { name, customCSS } of both.flatMap(p => Object.values(p.themes))) {
    assert.ok(name.startsWith('hermes-atrium'), name)
    const all = selectors(customCSS)
    assert.ok(all.length > 10, name)
    for (const selector of all) {
      assert.ok(selector.startsWith(scope), `${name}: ${selector}`)
      // Light and dark are a class on the root, and the only one allowed.
      const [root, ...inside] = selector.split(' ')
      const rest = [root.replace(/:not\(\.dark\)$|\.dark$/, ''), ...inside].join(' ').replace(/'[^']*'/g, '')
      assert.doesNotMatch(rest, /\.|\[class/, `${name}: ${selector}`)
    }
  }
})

test('cancelling the dialog changes nothing', async () => {
  const p = await load()
  await buttons(p)[0]()
  assert.deepEqual(p.stored, { started: true })
})

test('nothing but a file on this computer is ever painted', async () => {
  for (const bad of ['https://example.com/a.jpg', '//server/a.jpg', '\\\\server\\a.jpg', 'a.jpg', 'file:///a.jpg']) {
    const { themes } = await load({ stored: { looks: { 'hermes-atrium': { picture: bad } } } })
    assert.ok(themes['hermes-atrium'].customCSS.includes('the-backwater.jpg'), bad)
  }
})

test('visibility, position and accent reach the theme and are kept together', async () => {
  const p = await load()
  const { value, options } = p.rows()['Picture visibility'].action.props
  assert.equal(options.find(o => o.id === value).label, 'Low')
  assert.ok(p.themes['hermes-atrium'].customCSS.includes(`stage-veil: color-mix(in srgb, var(--theme-background-seed) ${value}%`))
  set(p, 'Picture visibility', '77')
  set(p, 'Picture position', '0% 0%')
  clickSwatch(p, 'Accent', 'Blue')
  assert.deepEqual(p.stored.looks, { 'hermes-atrium': { veil: '77', at: '0% 0%', accent: '#3b82f6' } })
  const again = (await load({ stored: p.stored })).themes
  assert.match(again['hermes-atrium'].customCSS, /stage-veil: color-mix\(in srgb, var\(--theme-background-seed\) 77%/)
  assert.match(again['hermes-atrium'].customCSS, /"\) 0% 0% \/ cover/)
  assert.equal(again['hermes-atrium'].darkColors.primary, '#3b82f6')
  assert.ok(!again['hermes-atrium-dresden'].customCSS.includes('77%'))
  grid(p, 'Accent').onChange(null)
  assert.deepEqual(accentOf(p.themes['hermes-atrium']), ['#fe8019', '#af3a03'])
})

test('a panel colour tints its own look in both modes and keeps the lightness of text, of dark panels and the accent', async () => {
  const p = await load()
  for (const name of names) assert.deepEqual(colours(p.themes[name]), shipped[name], name)
  const panels = { Grey: '#777777', Brown: '#7e5a42', Olive: '#68653c', Green: '#476e54', Blue: '#4c6585', Plum: '#775774' }
  assert.deepEqual(grid(p, 'Panel colour').swatches.map(grid(p, 'Panel colour').swatchLabel), Object.keys(panels))
  for (const look of names) for (const [swatch, panel] of Object.entries(panels)) {
    const { themes } = await load({ stored: { looks: { [look]: { panel } } } })
    for (const other of names) if (other !== look) assert.deepEqual(colours(themes[other]), shipped[other])
    colours(themes[look]).forEach((mode, i) => mode.split(' ').forEach((hex, slot) => {
      const was = shipped[look][i].split(' ')[slot], what = `${look} ${swatch} ${slots[slot]} ${was} ${hex}`
      assert.match(hex, /^#[0-9a-f]{6}$/, what)
      // Light panels and edges go down together, which has its own test.
      if (i === 0 || slot > 4) assert.ok(Math.abs(hexToOklch(hex).l - hexToOklch(was).l) < 0.004, what)
      if (slots[slot] === 'primary') assert.equal(hex, was, what)
      // Plum is far from every look. The other swatches can match a colour that is there already.
      else if (swatch === 'Plum') assert.notEqual(hex, was, what)
    }))
  }
})

test('a panel colour can be seen in light mode, and the panels keep their distance from each other', async () => {
  const light = hex => hexToOklch(hex).l
  for (const look of names) {
    const before = (await load()).themes[look].colors, { colors } = (await load({ stored: { looks: { [look]: { panel: '#476e54' } } } })).themes[look]
    for (const panel of ['background', 'sidebarBackground', 'card']) assert.ok(hexToOklch(colors[panel]).c > 0.015, `${look} ${panel} ${colors[panel]}`)
    // Panels that are already darker than that stay where they are.
    const lightest = c => Math.max(light(c.background), light(c.sidebarBackground))
    assert.ok(Math.abs(lightest(colors) - Math.min(0.95, lightest(before))) < 0.004, look)
    for (const other of ['sidebarBackground', 'card', 'border'])
      assert.ok(Math.abs(light(colors.background) - light(colors[other]) - light(before.background) + light(before[other])) < 0.006, `${look} ${other}`)
  }
})

test('panel colour and accent are kept together, and clearing one keeps the other', async () => {
  const p = await load()
  clickSwatch(p, 'Panel colour', 'Green')
  // Worked out with Hermes's own colour functions, so a wrong hue, strength or stand-in shows here.
  const green = ['#1f2c23 #17231b #2d3e32 #3b5142 #4b6553 #fe8019 #e7f4eb #d0e1d5 #a2b6a7', '#dff0e4 #e4f3e8 #d1e6d7 #c5dfcd #97b39f #af3a03 #212b24 #2f3d33 #47594c']
  assert.deepEqual(colours(p.themes['hermes-atrium']), green)
  clickSwatch(p, 'Accent', 'Blue')
  assert.deepEqual(p.stored.looks, { 'hermes-atrium': { panel: '#476e54', accent: '#3b82f6' } })
  const both = colours(p.themes['hermes-atrium'])
  assert.deepEqual(both.map(mode => mode.split(' ')[1]), ['#17231b', '#e4f3e8'])
  assert.deepEqual(colours((await load({ stored: p.stored })).themes['hermes-atrium']), both)
  grid(p, 'Accent').onChange(null)
  assert.deepEqual(colours(p.themes['hermes-atrium']), green)
  clickSwatch(p, 'Accent', 'Blue')
  grid(p, 'Panel colour').onChange(null)
  assert.deepEqual(p.stored.looks, { 'hermes-atrium': { panel: null, accent: '#3b82f6' } })
  assert.equal(p.themes['hermes-atrium'].colors.background, '#fbf1c7')
  assert.equal(p.themes['hermes-atrium'].darkColors.primary, '#3b82f6')
})

test('an accent is not washed out in dark mode', async () => {
  for (const look of names) {
    const { themes } = await load({ stored: { looks: { [look]: { accent: '#e0762f' } } } })
    assert.equal(themes[look].darkColors.primary, '#e0762f', look)
  }
})

test('an accent is made readable on the conversation, not only on the side panel', async () => {
  const { themes } = await load({ stored: { looks: { 'hermes-atrium-stalheim': { accent: '#101010' } } } })
  const { darkColors } = themes['hermes-atrium-stalheim'], light = hex => hexToOklch(hex).l
  assert.ok(light(darkColors.primary) - light(darkColors.background) > 0.29)
  assert.equal(darkColors.sidebarBackground, '#17150f')
})

test('every swatch shows the colour the look gets from it, in the mode on screen', async () => {
  const rows = { Accent: 'primary', 'Panel colour': 'border' }
  for (const theme of names) for (const mode of ['dark', 'light']) for (const [row, slot] of Object.entries(rows)) {
    const now = p => p.themes[theme][mode === 'dark' ? 'darkColors' : 'colors'][slot]
    // The other colour is set too, because each changes what the other gives.
    const p = await load({ theme, mode, stored: { looks: { [theme]: row === 'Accent' ? { panel: '#0000ff' } : { accent: '#d9468f' } } } }), { swatches } = grid(p, row)
    assert.equal(grid(p, row).value, null)
    assert.equal(new Set(swatches).size, swatches.length, `${theme} ${mode} ${row}`)
    for (const shown of swatches) {
      grid(p, row).onChange(shown)
      assert.equal(now(p), shown, `${theme} ${mode} ${row}`)
      assert.equal(grid(p, row).value, shown)
    }
    chooseOwn(p, row, '#12c4a0')
    assert.equal(p.rows()[row].action.props.children[1].props.children[0].props.style.backgroundColor, now(p))
  }
})

test("the user's own colour is stored as picked and offered again", async () => {
  const p = await load()
  // The picker opens on the colour in use.
  assert.equal(own(p, 'Accent').value, '#fe8019')
  assert.equal(own(p, 'Panel colour').value, '#665c54')
  assert.notEqual(own(p, 'Accent')['aria-label'], own(p, 'Panel colour')['aria-label'])
  chooseOwn(p, 'Panel colour', '#0000ff')
  chooseOwn(p, 'Accent', '#12c4a0')
  assert.deepEqual(p.stored.looks, { 'hermes-atrium': { panel: '#0000ff', accent: '#12c4a0' } })
  const again = await load({ stored: p.stored })
  assert.equal(own(again, 'Panel colour').value, '#0000ff')
  assert.equal(own(again, 'Accent').value, '#12c4a0')
  assert.equal(again.themes['hermes-atrium'].darkColors.primary, '#12c4a0')
  grid(again, 'Panel colour').onChange(null)
  assert.equal(own(again, 'Panel colour').value, '#665c54')
})

test("a saved panel colour that cannot be read gives the look's own colours", async () => {
  for (const bad of ['', null, 'teal', '#12', 5, true, {}, [], { toString: 1, valueOf: 1 }]) {
    const { themes } = await load({ stored: { looks: { 'hermes-atrium': { panel: bad } } } })
    assert.deepEqual(colours(themes['hermes-atrium']), shipped['hermes-atrium'], JSON.stringify(bad))
    assert.equal(own(await load({ stored: { looks: { 'hermes-atrium': { panel: bad } } } }), 'Panel colour').value, '#665c54')
  }
})

test('a saved accent that cannot be read gives the look its own, and the picker a colour it can show', async () => {
  for (const bad of ['', null, 'teal', 'rgb(1,2,3)', 5, true, {}, [], { toString: 1, valueOf: 1 }]) {
    const p = await load({ stored: { looks: { 'hermes-atrium': { accent: bad, panel: 'rgb(1,2,3)' } } } })
    assert.deepEqual(accentOf(p.themes['hermes-atrium']), ['#fe8019', '#af3a03'], JSON.stringify(bad))
    assert.equal(own(p, 'Accent').value, '#fe8019')
    assert.match(own(p, 'Panel colour').value, /^#[0-9a-f]{6}$/)
  }
})

test('a change keeps an accent set in chat and leaves the copy Hermes made for it', async () => {
  const p = await load({ theme: 'hermes-atrium-dresden-accent-ff00aa' })
  assert.equal(own(p, 'Accent').value, '#ff00aa')
  set(p, 'Picture visibility', '88')
  assert.deepEqual(p.stored.looks, { 'hermes-atrium-dresden': { accent: '#ff00aa', veil: '88' } })
  assert.deepEqual(p.requested, ['hermes-atrium-dresden'])
  const panel = await load({ theme: 'hermes-atrium-dresden-accent-ff00aa' })
  clickSwatch(panel, 'Panel colour', 'Plum')
  assert.deepEqual(panel.stored.looks, { 'hermes-atrium-dresden': { accent: '#ff00aa', panel: '#775774' } })
  assert.equal(panel.themes['hermes-atrium-dresden'].darkColors.primary, '#ff00aa')
  assert.deepEqual(panel.requested, ['hermes-atrium-dresden'])
})

test("with one of Hermes's own themes on, the page only offers the looks", async () => {
  const p = await load({ theme: 'nous' })
  assert.deepEqual(Object.keys(p.rows()), ['Look'])
  assert.deepEqual(marked(p), [])
  cards(p).forEach(card => card.onClick())
  assert.deepEqual(p.requested, names)
  assert.deepEqual(p.stored, { started: true })
})

test('the gallery shows every look with its painting, from night to day', async () => {
  const p = await load()
  assert.deepEqual(cards(p).map(card => card.text), [
    ['Bognor', 'Nocturne: Blue and Silver, Bognor', 'James McNeill Whistler, 1870s'],
    ['Nocturne', 'Nocturne in Blue and Silver', 'James McNeill Whistler, 1870s'],
    ['Seashore', 'Sea Shore in Moonlight', 'Caspar David Friedrich, 1835-36'],
    ['Dresden', 'View of Dresden by Moonlight', 'Johan Christian Dahl, 1839'],
    ['Stalheim', 'Stalheim', 'Johan Christian Dahl, 1842'],
    ['Backwater', 'The Backwater', 'Charles William Wyllie, 1903'],
    ['Calm Sea', 'Calm Sea', 'Gustave Courbet, 1866'],
    ['Passing Storm', 'Passing Off of the Storm', 'John Frederick Kensett, 1872'],
    ['Watzmann', 'The Watzmann', 'Johan Christian Dahl, 1825'],
    ['Hills', 'Landscape', 'Vilhelm Hammershøi, 1900']
  ])
  for (const [i, { type, image }] of cards(p).entries()) {
    assert.equal(type, 'button')
    // The thumbnail is of the painting the theme shows, at the same position.
    const [, file, at] = p.themes[names[i]].customCSS.match(/assets\/([^"]+)"\) (\S+ \S+) \/ cover/)
    assert.ok(image.startsWith(`url("file:///plugins/hermes-atrium/assets/thumbnails/${file}") ${at} / cover #`), image)
    assert.ok(fs.statSync(new URL(`../desktop/assets/thumbnails/${file}`, import.meta.url)).size < 60_000, file)
  }
})

test('a card turns its look on, and the card in use does nothing', async () => {
  for (const [i, look] of names.entries()) for (const theme of [look, `${look}-accent-ff00aa`]) {
    const p = await load({ theme })
    assert.deepEqual(marked(p), [look])
    cards(p)[i].onClick()
    assert.deepEqual(p.requested, [], 'an accent set in chat is kept')
    cards(p).forEach(card => card.onClick())
    assert.deepEqual(p.requested, names.filter(name => name !== look))
    assert.deepEqual(p.stored, { started: true })
  }
})

test("every card shows the user's own picture as its look does, in both modes", async () => {
  const files = ['a.jpg', 'b.jpeg', 'c.png', 'd.webp', 'e.avif', 'f/g.JPG', 'my "best" one.jpg', '100% #1.png', "it's (new).jpg", 'blåbær.jpg']
  const urls = ['a.jpg', 'b.jpeg', 'c.png', 'd.webp', 'e.avif', 'f/g.JPG', 'my%20%22best%22%20one.jpg', '100%25%20%231.png', "it's%20(new).jpg", 'bl%C3%A5b%C3%A6r.jpg']
  const steps = ['', '0% 0%', '50% 50%', '100% 100%']
  const looks = Object.fromEntries(names.map((name, i) => [name, { picture: `/home/me/${files[i]}`, at: steps[i % 4] }]))
  for (const mode of ['dark', 'light']) {
    const p = await load({ mode, stored: { looks } })
    assert.deepEqual(shown(p), painted(p))
    assert.deepEqual(shown(p), urls.map((url, i) => `url("file:///home/me/${url}") ${steps[i % 4] || '50% 50%'} / cover`))
    assert.deepEqual(cards(p).map(card => card.text), labels.map(label => [label, 'Your picture']))
    names.forEach((name, i) => assert.ok(cards(p)[i].image.endsWith(` / cover ${shipped[name][mode === 'dark' ? 0 : 1].slice(0, 7)}`), name))
  }
})

test('choosing a picture and going back changes the card in use on an open page, and no other', async () => {
  const p = await load({ picked: 'D:\\cat.jpg' }), before = faces(p), i = names.indexOf('hermes-atrium')
  const others = () => faces(p).filter((_, other) => other !== i)
  const rest = others()
  await buttons(p)[0]()
  assert.equal(p.redraws, 1)
  assert.deepEqual(faces(p)[i], { image: 'url("file:///D:/cat.jpg") 50% 50% / cover #282828', text: ['Backwater', 'Your picture'] })
  assert.deepEqual(others(), rest)
  buttons(p)[1]()
  assert.equal(p.redraws, 2)
  assert.deepEqual(faces(p)[i], before[i])
})

test('a card follows Picture position as the window does, for a painting and for an own picture', async () => {
  for (const theme of names) for (const picture of ['', '/home/me/cat.jpg']) {
    const p = await load({ theme, stored: { looks: { [theme]: { picture } } } }), before = shown(p), i = names.indexOf(theme)
    for (const { id } of p.rows()['Picture position'].action.props.options) {
      set(p, 'Picture position', id)
      assert.deepEqual(shown(p), painted(p))
      assert.deepEqual(shown(p), before.with(i, id ? before[i].replace(/\S+ \S+ \/ cover$/, `${id} / cover`) : before[i]), `${theme} ${picture} ${id}`)
    }
  }
})

test("dimming in dark mode can be turned off for the user's own picture, and never for a painting", async () => {
  const title = 'Dim picture in dark mode', dimmed = [30, 40, 0, 9, 26, 31, 45, 45, 0, 45]
  // The strength of the dimming in dark mode and in light mode.
  const scrims = css => [...css.matchAll(/--theme-sidebar-seed\) r g b \/ (\d+)%/g)].map(found => +found[1])
  for (const [i, theme] of names.entries()) {
    const p = await load({ theme, picked: '/home/me/cat.jpg' }), now = () => scrims(p.themes[theme].customCSS)
    assert.deepEqual(now(), [dimmed[i], 0], theme)
    assert.ok(!p.rows()[title], theme)
    await buttons(p)[0]()
    assert.deepEqual(now(), [dimmed[i], 0], theme)
    // Some looks do not dim, so there is nothing to turn off.
    assert.equal(Boolean(p.rows()[title]), dimmed[i] > 0, theme)
    if (!dimmed[i]) continue
    const { value, options } = p.rows()[title].action.props
    assert.equal(options.find(o => o.id === value).label, 'On')
    const others = names.filter(name => name !== theme).map(name => p.themes[name].customCSS)
    set(p, title, 'off')
    assert.deepEqual(now(), [0, 0], theme)
    assert.deepEqual(names.filter(name => name !== theme).map(name => p.themes[name].customCSS), others)
    assert.deepEqual(p.stored.looks, { [theme]: { picture: '/home/me/cat.jpg', dim: 'off' } })
    assert.deepEqual(scrims((await load({ stored: p.stored })).themes[theme].customCSS), [0, 0], theme)
    buttons(p)[1]()
    assert.deepEqual(now(), [dimmed[i], 0], theme)
    assert.ok(!p.rows()[title], theme)
  }
  // A refused picture shows the painting, so it is dimmed as the painting is.
  const refused = await load({ stored: { looks: { 'hermes-atrium': { picture: 'https://example.com/a.jpg', dim: 'off' } } } })
  assert.deepEqual(scrims(refused.themes['hermes-atrium'].customCSS), [31, 0])
  assert.ok(!refused.rows()[title])
})

test('a saved picture that is refused leaves the painting and its text on the card', async () => {
  const plain = faces(await load())
  for (const picture of ['https://example.com/a.jpg', '//server/a.jpg', '\\\\server\\a.jpg', 'a.jpg', 'file:///a.jpg']) {
    const p = await load({ stored: { looks: Object.fromEntries(names.map(name => [name, { picture }])) } })
    assert.deepEqual(faces(p), plain, picture)
  }
})

// Half of a surrogate pair cannot be written in a URL. Values that are not text can only come from damaged storage.
const halves = ['C:\\pics\\a\ud800.jpg', '/home/me/\udc00.jpg', '/home/me/\udf0a\ud83c.jpg']
const unreadable = [...halves, 5, true, {}, [], ['/home/me/cat.jpg'], { toString: 1, valueOf: 1 }]

test('a saved picture that cannot be read leaves every look as it was, and can be cleared', async () => {
  const plain = await load()
  for (const look of ['hermes-atrium', 'hermes-atrium-hills']) for (const picture of unreadable) {
    const p = await load({ theme: look, stored: { looks: { [look]: { picture } } } }), what = `${look} ${JSON.stringify(picture)}`
    assert.deepEqual(p.themes, plain.themes, what)
    assert.deepEqual(faces(p), faces(plain), what)
    // React cannot draw an object, and one on the page would take the whole page with it.
    assert.equal(typeof p.rows().Picture.description, 'string', what)
    buttons(p)[1]()
    assert.deepEqual(p.stored.looks, { [look]: { picture: '' } }, what)
  }
})

test('choosing a file with a broken name keeps the painting and a page that works', async () => {
  for (const picked of halves) {
    const p = await load({ picked }), themes = { ...p.themes }, before = faces(p)
    await buttons(p)[0]()
    assert.deepEqual(p.themes, themes)
    assert.deepEqual(faces(p), before)
    buttons(p)[1]()
    assert.deepEqual(p.stored.looks, { 'hermes-atrium': { picture: '' } })
  }
})

test('a file name with an emoji is painted', async () => {
  const p = await load({ picked: '/home/me/\u{1f30a}.jpg' })
  await buttons(p)[0]()
  assert.ok(p.themes['hermes-atrium'].customCSS.includes('url("file:///home/me/%F0%9F%8C%8A.jpg") 50% 50% /'))
  assert.deepEqual(shown(p), painted(p))
})

test("own pictures show with a chat accent, with one of Hermes's own themes and before the paintings are found", async () => {
  const stored = { looks: { 'hermes-atrium': { picture: '/home/me/cat.jpg' } }, started: true }, i = names.indexOf('hermes-atrium')
  for (const options of [{ theme: 'hermes-atrium-accent-ff00aa' }, { theme: 'nous' }, { root: new Promise(() => {}) }]) {
    const p = await load({ stored, ...options })
    assert.deepEqual(faces(p)[i], { image: 'url("file:///home/me/cat.jpg") 50% 50% / cover #282828', text: ['Backwater', 'Your picture'] })
    // Only another theme's card asks for the look, so that a chat accent is kept.
    cards(p)[i].onClick()
    assert.deepEqual(p.requested, options.theme === 'nous' ? ['hermes-atrium'] : [])
  }
})

test("cards have the look's own colour until the thumbnails are found, also on an open page", async () => {
  let found
  for (const [mode, colour] of [['dark', '#282828'], ['light', '#fbf1c7']]) {
    const p = await load({ mode, root: new Promise(done => { found = done }) }), card = () => cards(p)[names.indexOf('hermes-atrium')]
    assert.equal(card().image, ` 46% 45% / cover ${colour}`)
    assert.equal(card().text[0], 'Backwater')
    assert.equal(p.redraws, 0)
    found('/plugins')
    await new Promise(done => setTimeout(done))
    assert.equal(p.redraws, 1)
    assert.match(card().image, /thumbnails.*the-backwater\.jpg/)
  }
})

test('every look has terminal colours that can be read and told apart, whatever panel colour and accent are picked', async () => {
  const strongest = ['#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff'], p = await load()
  const panels = [undefined, ...strongest]
  for (const swatch of grid(p, 'Panel colour').swatches) {
    grid(p, 'Panel colour').onChange(swatch)
    panels.push(p.stored.looks['hermes-atrium'].panel)
  }
  for (const panel of panels) for (const accent of [undefined, '#000000', '#ffffff', '#777777', '#ff0000', '#0000ff', '#ffff00']) {
    const { themes } = await load({ stored: { looks: Object.fromEntries(names.map(name => [name, { panel, accent }])) } })
    for (const look of names) for (const [terminal, colors] of terminals(themes[look])) {
      const what = `${look} on ${colors.background}, panel ${panel}, accent ${accent}`
      assert.deepEqual(Object.keys(terminal).sort(), ['black', 'brightBlack', 'brightWhite', 'cursor', 'foreground', 'selectionBackground', 'white', ...six, ...bright].sort())
      for (const [slot, value] of Object.entries(terminal)) assert.match(value, slot === 'selectionBackground' ? /^#[0-9a-f]{6}40$/ : /^#[0-9a-f]{6}$/, `${what} ${slot}`)
      // Hermes makes Gruvbox's own colours readable itself.
      for (const slot of ['foreground', 'white', 'brightBlack', 'brightWhite', ...look === 'hermes-atrium' ? [] : [...six, ...bright]])
        assert.ok(contrast(terminal[slot], colors.background) >= 4.5, `${what} ${slot} ${terminal[slot]}`)
      // The closest two of Gruvbox's own are at 0.079.
      six.forEach((slot, i) => {
        assert.ok(contrast(terminal[bright[i]], colors.background) > contrast(terminal[slot], colors.background), `${what} ${slot}`)
        for (const set of [six, bright]) for (const other of set.slice(i + 1))
          assert.ok(apart(terminal[set[i]], terminal[other]) > 0.075, `${what} ${set[i]} and ${other}`)
      })
    }
  }
})

test('terminal text, cursor and selection follow the panel colour and the accent, in both modes', async () => {
  const p = await load()
  const follows = () => terminals(p.themes['hermes-atrium-hills']).map(([t, c]) => {
    assert.deepEqual([t.foreground, t.brightWhite, t.white, t.brightBlack, t.black, t.cursor, t.selectionBackground],
      [c.foreground, c.foreground, c.secondaryForeground, c.mutedForeground, c.border, c.primary, `${c.primary}40`])
    return t
  })
  const before = follows()
  p.themes = (await load({ stored: { looks: { 'hermes-atrium-hills': { panel: '#476e54', accent: '#d6453d' } } } })).themes
  follows().forEach((t, i) => { for (const slot of ['foreground', 'white', 'brightBlack', 'black', 'cursor']) assert.notEqual(t[slot], before[i][slot], slot) })
})

test('each terminal colour has the hue of its name', async () => {
  const hues = [25, 145, 85, 255, 330, 200], { themes } = await load()
  for (const look of names) if (look !== 'hermes-atrium') for (const [terminal] of terminals(themes[look]))
    for (const set of [six, bright]) set.forEach((slot, i) => assert.ok(Math.abs(hexToOklch(terminal[slot]).h - hues[i]) < 5, `${look} ${slot} ${terminal[slot]}`))
})

test("a terminal is as strong as its look's accent, within limits", async () => {
  // Green, since a screen shows no stronger blue than this at that lightness.
  const strength = theme => hexToOklch(theme.darkTerminal.green).c, { themes } = await load()
  assert.ok(Math.abs(strength(themes['hermes-atrium-nocturne']) - 0.1) < 0.004)
  assert.ok(Math.abs(strength(themes['hermes-atrium-watzmann']) - 0.14) < 0.004)
})

test('Backwater has the terminal colours of Gruvbox, whatever its settings', async () => {
  const normal = '#cc241d #98971a #d79921 #458588 #b16286 #689d6a'
  for (const settings of [{}, { panel: '#476e54', accent: '#3b82f6' }]) {
    const { themes } = await load({ stored: { looks: { 'hermes-atrium': settings } } })
    assert.equal(sixOf(themes['hermes-atrium'].darkTerminal), `${normal} #fb4934 #b8bb26 #fabd2f #83a598 #d3869b #8ec07c`)
    assert.equal(sixOf(themes['hermes-atrium'].terminal), `${normal} #9d0006 #79740e #b57614 #076678 #8f3f71 #427b58`)
  }
})

test('a damaged colour setting leaves the terminal as it was', async () => {
  const look = 'hermes-atrium-hills', own = terminals((await load()).themes[look])
  for (const bad of ['', null, 'teal', '#12', 5, true, {}, [], { toString: 1, valueOf: 1 }])
    assert.deepEqual(terminals((await load({ stored: { looks: { [look]: { panel: bad, accent: bad } } } })).themes[look]), own, JSON.stringify(bad))
})

test('the first start asks for Calm Sea once, with its painting, and later starts leave the theme alone', async () => {
  const p = await load({ stored: {}, theme: 'nous' })
  assert.deepEqual(p.requested, ['hermes-atrium-calm-sea'])
  assert.match(p.requestedCSS, /assets\/gustave-courbet-calm-sea\.jpg/)
  assert.deepEqual(p.stored, { started: true })
  // Off and on again, a restart and an update are all a new start with the same storage.
  for (const theme of ['nous', 'hermes-atrium-hills']) {
    const again = await load({ stored: p.stored, theme })
    assert.deepEqual(again.requested, [])
    assert.deepEqual(again.stored, { started: true })
  }
})

test('someone who has saved Atrium settings already keeps their theme', async () => {
  const looks = { 'hermes-atrium-hills': { veil: '88' } }, p = await load({ stored: { looks }, theme: 'nous' })
  assert.deepEqual(p.requested, [])
  assert.deepEqual(p.stored, { looks, started: true })
})

test('no switch without the painting, and the next start tries again', async () => {
  const none = await load({ stored: {}, root: Promise.reject(new Error('no folder')) })
  // A browser tab gets the folder on the server, and a web page cannot show files.
  const tab = await load({ stored: {}, protocol: 'https:' })
  // Atrium paints nothing from a network share, so not its own paintings either.
  const share = await load({ stored: {}, root: '\\\\server\\hermes\\desktop-plugins' })
  const unknown = await load({ stored: {}, refuse: true })
  for (const p of [none, tab, share, unknown]) {
    assert.deepEqual(p.requested, [])
    assert.deepEqual(p.stored, {})
    assert.deepEqual((await load({ stored: p.stored })).requested, ['hermes-atrium-calm-sea'])
  }
})

test('turning Atrium off before its folder is found means no late switch', async () => {
  let found
  const p = await load({ stored: {}, root: new Promise(done => { found = done }) })
  p.stop()
  found('/plugins')
  await new Promise(done => setTimeout(done))
  assert.deepEqual(p.requested, [])
  assert.deepEqual(p.stored, {})
})