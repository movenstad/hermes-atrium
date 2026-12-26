// Runs desktop/plugin.js outside Hermes, with stand-ins for what it imports.
import fs from 'node:fs'

export const load = async ({ stored = {}, root = '/plugins', theme = 'hermes-atrium', picked = null } = {}) => {
  const out = { themes: {}, stored: { ...stored }, requested: [] }
  const sdk = {
    THEMES_AREA: 'themes', Button: 'Button', ColorSwatches: 'ColorSwatches', ListRow: 'ListRow', SegmentedControl: 'SegmentedControl',
    retintTheme: (data, accent) => ({ ...data, accent }),
    atom: v => ({ get: () => v, set: n => { v = n } }),
    useValue: a => a.get(), useTheme: () => ({ themeName: theme }),
    requestTheme: name => out.requested.push(name)
  }
  const jsx = (type, props) => ({ type, props })
  const code = fs.readFileSync(new URL('../desktop/plugin.js', import.meta.url), 'utf8')
    .replace("from '@hermes/plugin-sdk'", '= sdk').replace("from 'react/jsx-runtime'", '= runtime')
    .replace(/^import (?=\{)/gm, 'const ').replace('export default', 'return')
  const window = { hermesDesktop: { desktopPluginsRoot: async () => root } }
  const plugin = new Function('sdk', 'runtime', 'window', code)(sdk, { jsx, jsxs: jsx }, window)
  plugin.register({
    storage: { get: (k, d) => out.stored[k] ?? d, set: (k, v) => { out.stored[k] = v } },
    os: { pickOpenPath: async () => picked },
    onDispose() {},
    registerMany: list => list.forEach(c => { out.themes[c.id] = c.data }),
    registerSettingsPage: page => { out.page = page }
  })
  await new Promise(done => setTimeout(done))
  // The settings page as { row title: { description, action } }, drawn from the current state.
  out.rows = () => {
    const { type, props } = out.page.render()
    return Object.fromEntries(type(props).props.children.flat().filter(Boolean).map(row => [row.props.title, row.props]))
  }
  return out
}
