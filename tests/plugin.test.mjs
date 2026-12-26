import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { load } from './load.mjs'

const names = ['hermes-atrium', 'hermes-atrium-watzmann', 'hermes-atrium-stalheim', 'hermes-atrium-dresden']
const buttons = p => p.rows().Picture.action.props.children.filter(Boolean).map(b => b.props.onClick)
const set = (p, row, value) => p.rows()[row].action.props.onChange(value)

test('registers four complete themes, each with a shipped picture', async () => {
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

test('cancelling the dialog changes nothing', async () => {
  const p = await load()
  await buttons(p)[0]()
  assert.deepEqual(p.stored, {})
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
  set(p, 'Accent', '#3b82f6')
  assert.deepEqual(p.stored.looks, { 'hermes-atrium': { veil: '77', at: '0% 0%', accent: '#3b82f6' } })
  const again = (await load({ stored: p.stored })).themes
  assert.match(again['hermes-atrium'].customCSS, /stage-veil: color-mix\(in srgb, var\(--theme-background-seed\) 77%/)
  assert.match(again['hermes-atrium'].customCSS, /"\) 0% 0% \/ cover/)
  assert.equal(again['hermes-atrium'].accent, '#3b82f6')
  assert.ok(!again['hermes-atrium-dresden'].customCSS.includes('77%'))
  set(p, 'Accent', null)
  assert.equal(p.themes['hermes-atrium'].accent, undefined)
})

test('a change keeps an accent set in chat and leaves the copy Hermes made for it', async () => {
  const p = await load({ theme: 'hermes-atrium-dresden-accent-ff00aa' })
  assert.equal(p.rows().Look.action.props.value, 'hermes-atrium-dresden')
  assert.equal(p.rows().Accent.action.props.value, '#ff00aa')
  set(p, 'Picture visibility', '88')
  assert.deepEqual(p.stored.looks, { 'hermes-atrium-dresden': { accent: '#ff00aa', veil: '88' } })
  assert.deepEqual(p.requested, ['hermes-atrium-dresden'])
})

test("with one of Hermes's own themes on, the page only offers the looks", async () => {
  const p = await load({ theme: 'nous' })
  assert.deepEqual(Object.keys(p.rows()), ['Look'])
  set(p, 'Look', 'hermes-atrium-stalheim')
  assert.deepEqual(p.requested, ['hermes-atrium-stalheim'])
})
