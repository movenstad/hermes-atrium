// Runs desktop/plugin.js outside Hermes, with stand-ins for what it imports.
import fs from 'node:fs'

export const load = async ({ stored = {}, root = '/plugins', theme = 'hermes-atrium', picked = null } = {}) => {
  const out = { themes: {}, stored: { ...stored }, rows: [], requested: [] }
  const sdk = {
    APPEARANCE_AREAS: { extra: 'appearance' }, THEMES_AREA: 'themes', Button: 'Button', ListRow: 'ListRow',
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
  const register = c => { c.area === 'themes' ? (out.themes[c.id] = c.data) : out.rows.push(c) }
  plugin.register({
    storage: { get: (k, d) => out.stored[k] ?? d, set: (k, v) => { out.stored[k] = v } },
    os: { pickOpenPath: async () => picked },
    onDispose() {}, register, registerMany: list => list.forEach(register)
  })
  await new Promise(done => setTimeout(done))
  out.row = () => { const { type, props } = out.rows[0].render(); return type(props) }
  return out
}
