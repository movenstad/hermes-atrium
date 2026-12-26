import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { load } from './load.mjs'

const names = ['hermes-atrium', 'hermes-atrium-watzmann', 'hermes-atrium-stalheim', 'hermes-atrium-dresden']
const buttons = row => row.props.action.props.children.filter(Boolean)

test('registers four complete themes, each with a shipped picture', async () => {
  const { themes } = await load({ root: 'C:\\Users\\me\\desktop-plugins' })
  assert.deepEqual(Object.keys(themes), names)
  for (const theme of Object.values(themes)) {
    for (const colors of [theme.colors, theme.darkColors])
      for (const [key, value] of Object.entries(colors)) assert.match(value, /^#[0-9a-f]{6}$/, key)
    const file = theme.customCSS.match(/url\("file:\/\/\/C:\/Users\/me\/desktop-plugins\/hermes-atrium\/assets\/([^"]+)"\)/)[1]
    assert.ok(fs.existsSync(new URL(`../desktop/assets/${file}`, import.meta.url)), file)
  }
})

test('a chosen picture is stored and painted for its own look only', async () => {
  const p = await load({ picked: 'D:\\My "pics"\\a#1 100%.jpg' })
  await buttons(p.row())[0].props.onClick()
  assert.ok(p.themes['hermes-atrium'].customCSS.includes('url("file:///D:/My%20%22pics%22/a%231%20100%25.jpg")'))
  assert.ok(p.themes['hermes-atrium-dresden'].customCSS.includes('moonlight.jpg'))
  assert.deepEqual(p.stored.pictures, { 'hermes-atrium': 'D:\\My "pics"\\a#1 100%.jpg' })
  assert.deepEqual(p.requested, [])
  buttons(p.row())[1].props.onClick()
  assert.ok(p.themes['hermes-atrium'].customCSS.includes('the-backwater.jpg'))
})

test('a new picture replaces the copy Hermes keeps for a chat accent', async () => {
  const p = await load({ theme: 'hermes-atrium-dresden-accent-ff00aa', picked: '/home/me/a.jpg' })
  await buttons(p.row())[0].props.onClick()
  assert.ok(p.themes['hermes-atrium-dresden'].customCSS.includes('file:///home/me/a.jpg'))
  assert.deepEqual(p.requested, ['hermes-atrium-dresden'])
})

test('cancelling the dialog changes nothing', async () => {
  const p = await load()
  await buttons(p.row())[0].props.onClick()
  assert.deepEqual(p.stored, {})
})

test('nothing but a file on this computer is ever painted', async () => {
  for (const bad of ['https://example.com/a.jpg', '//server/a.jpg', '\\\\server\\a.jpg', 'a.jpg', 'file:///a.jpg']) {
    const { themes } = await load({ stored: { pictures: { 'hermes-atrium': bad } } })
    assert.ok(themes['hermes-atrium'].customCSS.includes('the-backwater.jpg'), bad)
  }
})

test('the settings row shows only while an Atrium look is on', async () => {
  assert.equal((await load({ theme: 'nous' })).row(), null)
})
