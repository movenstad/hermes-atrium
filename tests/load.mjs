// Runs desktop/plugin.js outside Hermes, with stand-ins for what it imports.
import fs from 'node:fs'

// Hermes's own colour maths, from apps/desktop/src/themes/color.ts and apps/shared/src/color.ts (MIT).
// Keep the results the same: `look` measures colours made with it. Like Hermes's, it throws on anything but a string.
const parse = input => {
  const text = input.trim(), hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text)?.[1]
  if (hex) return hex.match(hex.length === 3 ? /./g : /../g).map(v => parseInt(v.padEnd(2, v), 16) / 255)
  return /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i.exec(text)?.slice(1).map(v => Math.min(255, v) / 255)
}
export const hexToOklch = hex => {
  const rgb = parse(hex)
  if (!rgb) return null
  const [r, g, b] = rgb.map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const x = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, y = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return { l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, c: Math.hypot(x, y), h: (Math.atan2(y, x) * 180 / Math.PI + 360) % 360 }
}
const linear = ({ l: light, c, h }) => {
  const x = c * Math.cos(h * Math.PI / 180), y = c * Math.sin(h * Math.PI / 180)
  const l = (light + 0.3963377774 * x + 0.2158037573 * y) ** 3
  const m = (light - 0.1055613458 * x - 0.0638541728 * y) ** 3
  const s = (light - 0.0894841775 * x - 1.291485548 * y) ** 3
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
}
const fits = color => linear(color).every(c => c >= -0.001 && c <= 1.001)
// A colour the screen cannot show gives up strength until it can, and keeps its lightness.
export const oklchToHex = color => {
  let lo = 0, hi = color.c
  if (fits(color)) lo = hi
  else for (let i = 0; i < 24; i++) {
    const c = (lo + hi) / 2
    if (fits({ ...color, c })) lo = c
    else hi = c
  }
  return '#' + linear({ ...color, c: lo }).map(c => c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)
    .map(c => Math.max(0, Math.min(255, Math.round(c * 255))).toString(16).padStart(2, '0')).join('')
}

// A rough copy of Hermes's: the accent moves until it can be read on the side panel, and darkColors first
// move by the difference between the theme's own two accents, which washes them out in Atrium's looks.
const retintTheme = (whole, accent) => {
  if (typeof accent !== 'string' || !/^#[0-9a-f]{6}$/i.test(accent)) return whole
  const { colors, darkColors, ...theme } = whole
  const seed = hexToOklch(accent), own = c => hexToOklch(c.primary).l
  const fit = (c, l) => {
    const side = hexToOklch(c.sidebarBackground).l
    return { ...c, primary: oklchToHex({ ...seed, l: side < 0.5 ? Math.max(l, side + 0.3) : Math.min(l, side - 0.4) }) }
  }
  return { ...theme, colors: fit(colors, seed.l), ...darkColors && { darkColors: fit(darkColors, Math.min(1, seed.l + own(darkColors) - own(colors))) } }
}

// Atrium has been on before, unless `stored` says otherwise. `protocol` is http: in a browser tab, and `refuse` makes
// Hermes know none of the themes.
export const load = async ({ stored = { switched: true }, root = '/plugins', theme = 'hermes-atrium', mode = 'dark', picked = null, protocol = 'file:', refuse = false } = {}) => {
  const out = { themes: {}, stored: { ...stored }, requested: [], redraws: 0 }, watched = new Set(), stops = []
  const sdk = {
    THEMES_AREA: 'themes', Button: 'Button', ColorSwatches: 'ColorSwatches', ListRow: 'ListRow', SegmentedControl: 'SegmentedControl',
    hexToOklch, oklchToHex, retintTheme,
    // As in Hermes, an open page is drawn again only when a value it read through useValue is set.
    atom: v => { const a = { get: () => v, set: n => { v = n; if (watched.has(a)) out.redraws++ } }; return a },
    useValue: a => { watched.add(a); return a.get() }, useTheme: () => ({ themeName: theme, renderedMode: mode }),
    // As in Hermes, it answers whether the theme is known, and an unknown one changes nothing.
    requestTheme: name => {
      if (refuse || !out.themes[name]) return false
      out.requested.push(name)
      out.requestedCSS = out.themes[name].customCSS
      return true
    }
  }
  const jsx = (type, props) => ({ type, props })
  const code = fs.readFileSync(new URL('../desktop/plugin.js', import.meta.url), 'utf8')
    .replace("from '@hermes/plugin-sdk'", '= sdk').replace("from 'react/jsx-runtime'", '= runtime')
    .replace(/^import (?=\{)/gm, 'const ').replace('export default', 'return')
  const window = { location: { protocol }, hermesDesktop: { desktopPluginsRoot: async () => root } }
  const plugin = new Function('sdk', 'runtime', 'window', code)(sdk, { jsx, jsxs: jsx }, window)
  plugin.register({
    storage: { get: (k, d) => out.stored[k] ?? d, set: (k, v) => { out.stored[k] = v } },
    os: { pickOpenPath: async () => picked },
    onDispose: stop => stops.push(stop),
    registerMany: list => list.forEach(c => { out.themes[c.id] = c.data }),
    registerSettingsPage: page => { out.page = page }
  })
  out.stop = () => stops.forEach(stop => stop())
  await new Promise(done => setTimeout(done))
  // The settings page as { row title: { description, action, below } }, drawn from the current state.
  out.rows = () => {
    const { type, props } = out.page.render()
    return Object.fromEntries(type(props).props.children.flat().filter(Boolean).map(row => [row.props.title, row.props]))
  }
  return out
}
