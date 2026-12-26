/**
 * Hermes Atrium: four Hermes themes with a painting behind the window.
 *
 * Each look is an ordinary Hermes theme. Its customCSS fills Hermes's own artwork
 * layer with the painting and sets how solid Hermes's own panels are over it.
 * One page under Settings, Plugins changes what goes into that theme.
 */
import { atom, Button, ColorSwatches, hexToOklch, ListRow, oklchToHex, requestTheme, retintTheme, SegmentedControl, THEMES_AREA, useTheme, useValue } from '@hermes/plugin-sdk'
import { jsx, jsxs } from 'react/jsx-runtime'

// A palette is ground, sidebar, card, bubble, edge, accent, text, soft text, quiet text.
// `scrim` is a tint of the sidebar colour over the whole painting, in percent.
const LOOKS = {
  // This id is the theme name existing installs have stored.
  'hermes-atrium': {
    label: 'Atrium Gruvbox', about: 'The Backwater in Gruvbox colours',
    file: 'charles-william-wyllie-the-backwater.jpg', at: '46% 45%',
    dark: { scrim: 31, colors: ['#282828', '#1d2021', '#3c3836', '#504945', '#665c54', '#fe8019', '#fbf1c7', '#ebdbb2', '#bdae93'] },
    light: { scrim: 0, colors: ['#fbf1c7', '#f9f5d7', '#f2e5bc', '#ebdbb2', '#bdae93', '#af3a03', '#282828', '#3c3836', '#5a524c'] }
  },
  'hermes-atrium-watzmann': {
    label: 'Atrium Watzmann', about: 'Alpine snow and midnight blue',
    file: 'johan-christian-dahl-the-watzmann.jpg', at: '50% 0%',
    dark: { scrim: 0, colors: ['#0d1117', '#0d1117', '#161b22', '#21262d', '#3d444d', '#f0883e', '#f0f6fc', '#d1d9e0', '#aab4bf'] },
    light: { scrim: 0, colors: ['#ffffff', '#f6f8fa', '#f6f8fa', '#eaeef2', '#d0d7de', '#a04100', '#1f2328', '#31373d', '#464e57'] }
  },
  'hermes-atrium-stalheim': {
    label: 'Atrium Stalheim', about: 'Storm and meadow in olive and gold',
    file: 'johan-christian-dahl-stalheim.jpg', at: '50% 20%',
    dark: { scrim: 26, colors: ['#2f2b22', '#17150f', '#3d382c', '#4c4636', '#7a6f55', '#d9b45a', '#f6f1e4', '#e6dcc6', '#bfb193'] },
    light: { scrim: 0, colors: ['#f7f3e8', '#fbf8f0', '#efe9da', '#e6dfcb', '#cfc5a8', '#735408', '#24211a', '#37322a', '#4b4437'] }
  },
  'hermes-atrium-dresden': {
    label: 'Atrium Dresden', about: 'Moonlight and lantern amber',
    file: 'johan-christian-dahl-view-of-dresden-by-moonlight.jpg', at: '50% 100%',
    dark: { scrim: 9, colors: ['#0d1117', '#0d1117', '#151b23', '#1c232d', '#2a313c', '#e3b341', '#e6edf3', '#ccd6e0', '#a2adba'] },
    light: { scrim: 0, colors: ['#eef2f7', '#f6f8fb', '#e4eaf2', '#dae2ec', '#c2ccd9', '#7a5000', '#161d27', '#2a3441', '#414c59'] }
  }
}

// Each choice is a key in a look's saved settings. The first option is the default.
// `veil` is how much of the look's own colour covers the painting where there is text, in percent.
// Text in the text colours stays readable at every step over any picture at all, so nothing has to look at the picture.
const CHOICES = [
  { key: 'veil', title: 'Picture visibility', description: 'How much of the picture shows behind conversations and panels.',
    options: [{ id: '94', label: 'Low' }, { id: '88', label: 'Medium' }, { id: '77', label: 'High' }] },
  { key: 'at', title: 'Picture position', description: 'Which part stays in view when the window has another shape.',
    options: [{ id: '', label: 'Auto' }, { id: '0% 0%', label: 'Top left' }, { id: '50% 50%', label: 'Centre' }, { id: '100% 100%', label: 'Bottom right' }] }
]

const ACCENTS = {
  '#d6453d': 'Red', '#e0762f': 'Orange', '#d9a514': 'Yellow', '#4f9e5e': 'Green', '#1f9e9a': 'Teal', '#3b82f6': 'Blue',
  '#5b6ee1': 'Indigo', '#8b5cf6': 'Violet', '#b04fc4': 'Purple', '#d9468f': 'Pink', '#a0673c': 'Brown', '#7a8794': 'Slate'
}

const PANELS = { '#777777': 'Grey', '#7e5a42': 'Brown', '#68653c': 'Olive', '#476e54': 'Green', '#4c6585': 'Blue', '#775774': 'Plum' }

// How much of the panel colour's strength each palette colour takes, in palette order. The accent takes none.
const TINT = [0.4, 0.35, 0.5, 0.6, 0.7, 0, 0.3, 0.4, 0.5]

// Near white has no room for a tint, so a light look's panels and edges first go down together, until the lightest is here.
const LIGHTEST = 0.95

// Text and dark panels keep their own lightness, so text stays about as readable as in the look itself.
const tint = (colors, panel) => {
  // hexToOklch throws on anything but a string, and a saved value can be damaged.
  const to = typeof panel === 'string' && hexToOklch(panel)
  if (!to) return colors
  const light = colors.map(hex => hexToOklch(hex).l), down = Math.max(0, light[0] - LIGHTEST, light[1] - LIGHTEST)
  return colors.map((hex, i) => TINT[i] ? oklchToHex({ l: light[i] - (i < 5 ? down : 0), c: to.c * TINT[i], h: to.h }) : hex)
}

const palette = ([ground, side, card, bubble, edge, accent, text, soft, quiet], danger) => ({
  background: ground, foreground: text, card, cardForeground: text, popover: card, popoverForeground: text,
  muted: card, mutedForeground: quiet, primary: accent, primaryForeground: side, secondary: bubble, secondaryForeground: soft,
  accent: bubble, accentForeground: text, border: edge, input: edge, ring: accent,
  destructive: danger, destructiveForeground: side, sidebarBackground: side, sidebarBorder: edge,
  userBubble: bubble, userBubbleBorder: edge
})

// A look's colours for both modes. Hermes gets one palette at a time, as it does for an accent set in chat. Given both,
// it lightens the dark accent by the look's own light to dark difference, which makes it nearly white here.
// It makes an accent readable on the side panel. Links sit on the conversation, so that colour takes its place meanwhile.
const paint = (look, { panel, accent }) => {
  const fit = colors => accent
    ? { ...retintTheme({ colors: { ...colors, sidebarBackground: colors.background } }, accent).colors, sidebarBackground: colors.sidebarBackground }
    : colors
  return {
    colors: fit(palette(tint(look.light.colors, panel), '#b3293d')),
    darkColors: fit(palette(tint(look.dark.colors, panel), '#f0949e'))
  }
}

// A file on this computer as a CSS url, or '' for a network share or a relative path.
const cssFile = path => {
  const p = path.replace(/\\/g, '/')
  if (!/^(?:[a-z]:)?\/(?!\/)/i.test(p)) return ''
  return `url("file://${p.startsWith('/') ? '' : '/'}${encodeURI(p).replace(/[#?"]/g, encodeURIComponent)}")`
}

// Hermes gives a plugin's theme an empty artwork layer. The repeated :root outranks the rule that empties it.
const css = (look, picture, at, veil) => {
  const on = mode => `:root:root:root:root[data-shell='portal']${mode}`
  const set = (mode, { scrim }) => `${on(mode)} {
  --artwork-paint: linear-gradient(rgb(from var(--theme-sidebar-seed) r g b / ${scrim}%)), ${picture} ${at} / cover no-repeat fixed, linear-gradient(var(--portal-surface-canvas));
  --artwork-blend: normal;
  --portal-surface-stage-veil: color-mix(in srgb, var(--theme-background-seed) ${veil}%, transparent);
  --portal-surface-stage-veil-conversation: var(--portal-surface-stage-veil);
  --portal-sidebar-panel-background: color-mix(in srgb, var(--theme-sidebar-seed) ${veil}%, transparent);
}`
  return `${set('.dark', look.dark)}
${set(':not(.dark)', look.light)}
/* Hermes's fainter inks are too pale with a painting under the panel. */
${on('')} {
  --atr-faint: color-mix(in srgb, var(--ui-base) ${veil < 88 ? 82 : 72}%, transparent);
  --portal-text-tertiary: var(--atr-faint);
  --portal-text-quaternary: var(--atr-faint);
  --portal-text-chrome: var(--atr-faint);
  --portal-rail-ink: var(--atr-faint);
}
${on(':not([data-portal-accent])')} {
  --portal-raw-accent: var(--theme-primary);
  --portal-raw-accent-on: var(--dt-primary-foreground);
  --portal-raw-accent-ink-light: var(--theme-primary);
  --portal-raw-accent-ink-dark: var(--theme-primary);
}
/* A new chat has little to read, so it shows the painting. */
${on('')} :is([data-chat-landing='true'], [data-tree-group]:not([data-zone-page]):has([data-chat-landing='true'])) {
  --artwork-veil: transparent;
}
/* The menu rail and the status bar have no panel of their own in Hermes. */
${on('')} :is([data-slot='global-nav'], [data-slot='portal-status-bar']) {
  background-color: var(--portal-sidebar-panel-background);
}
/* Window Glass takes the artwork away to show the desktop. Paint it where the desktop would be. */
${on('[data-hermes-glass]')} body {
  background: linear-gradient(var(--portal-sidebar-panel-background)), var(--artwork-paint);
}`
}

export default {
  id: 'hermes-atrium',
  name: 'Hermes Atrium',
  description: 'Four themes with a painting behind the window, or your own picture.',
  register(ctx) {
    const saved = atom(ctx.storage.get('looks', {}))
    let assets = '', stopped = false
    ctx.onDispose(() => { stopped = true })

    // Registering an id again replaces it, and Hermes repaints the theme in use.
    const publish = () => {
      ctx.registerMany(Object.entries(LOOKS).map(([name, look]) => {
        const settings = saved.get()[name] ?? {}
        const { picture, at, veil = '94' } = settings
        const mine = cssFile(picture || '')
        const image = mine || cssFile(assets + look.file) || 'linear-gradient(transparent)'
        return { id: name, area: THEMES_AREA, data: {
          name, label: look.label, description: look.about, ...paint(look, settings),
          customCSS: css(look, image, at || (mine ? '50% 50%' : look.at), veil)
        } }
      }))
    }

    const Settings = () => {
      const { themeName, renderedMode } = useTheme(), all = useValue(saved)
      // Hermes saves an accent set in chat as a copy of the theme, with the CSS it had then.
      const [name, chatAccent] = themeName.split('-accent-')
      const fromChat = chatAccent && { accent: `#${chatAccent}` }
      const mine = { ...all[name], ...fromChat }
      const change = patch => {
        if (stopped) return
        saved.set({ ...saved.get(), [name]: { ...saved.get()[name], ...fromChat, ...patch } })
        ctx.storage.set('looks', saved.get())
        publish()
        if (chatAccent) requestTheme(name)
      }
      const pick = async () => {
        const picture = await ctx.os.pickOpenPath({ title: 'Choose a picture', filters: [{ name: 'Pictures', extensions: ['jpg', 'jpeg', 'png', 'webp', 'avif'] }] })
        if (picture) change({ picture })
      }
      const segments = (value, options, onChange) => jsx(SegmentedControl, { value, options, onChange })
      const row = (title, description, action) => jsx(ListRow, { title, description, action }, title)
      // Every swatch shows what the look makes of the colour in the mode on screen. `slot` is where that is seen best.
      const colour = (key, slot, title, description, names) => {
        const shown = hex => paint(LOOKS[name], { ...mine, [key]: hex })[renderedMode === 'dark' ? 'darkColors' : 'colors'][slot]
        const byShown = Object.fromEntries(Object.keys(names).map(hex => [shown(hex), hex])), inUse = shown(mine[key])
        return row(title, description, jsxs('div', { children: [
          jsx(ColorSwatches, {
            swatches: Object.keys(byShown), swatchLabel: hex => names[byShown[hex]], value: mine[key] ? inUse : null,
            clearLabel: 'Use the look\'s own', onChange: hex => change({ [key]: hex && byShown[hex] })
          }),
          jsxs('label', {
            className: 'relative flex w-full items-center justify-center gap-1.5 rounded-md py-1 text-xs text-(--ui-text-tertiary) transition hover:bg-(--ui-control-hover-background) hover:text-foreground focus-within:outline-2 focus-within:outline-ring',
            children: [
              jsx('span', { className: 'size-3 rounded-full', style: { backgroundColor: inUse } }), 'Choose your own…',
              jsx('input', {
                type: 'color', 'aria-label': `Choose your own: ${title}`, className: 'absolute inset-0 size-full cursor-pointer opacity-0',
                value: typeof mine[key] === 'string' && /^#[0-9a-f]{6}$/i.test(mine[key]) ? mine[key] : inUse, onChange: event => change({ [key]: event.target.value })
              })
            ]
          })
        ] }))
      }
      const looks = Object.entries(LOOKS).map(([id, { label }]) => ({ id, label: label.replace('Atrium ', '') }))
      return jsxs('div', { children: [
        row('Look', 'Also under Settings, Appearance, with Hermes\'s own themes.', segments(name, looks, requestTheme)),
        LOOKS[name] && [
          row('Picture', mine.picture || 'The painting it ships with', jsxs('div', { className: 'flex gap-2', children: [
            jsx(Button, { variant: 'secondary', onClick: pick, children: 'Choose picture…' }),
            mine.picture && jsx(Button, { variant: 'ghost', onClick: () => change({ picture: '' }), children: 'Use the painting' })
          ] })),
          ...CHOICES.map(({ key, title, description, options }) =>
            row(title, description, segments(mine[key] ?? options[0].id, options, id => change({ [key]: id })))),
          colour('panel', 'border', 'Panel colour', 'Tints panels, edges and text. Very light panels get a little darker to show it. The swatches show the edges.', PANELS),
          colour('accent', 'primary', 'Accent', 'The colour of buttons, links and highlights, made lighter or darker where it would be hard to read.', ACCENTS)
        ]
      ] })
    }

    publish()
    ctx.registerSettingsPage({ id: 'settings', title: 'Atrium', icon: 'paintcan', render: () => jsx(Settings, {}) })
    // The SDK has no way to ask where a plugin's own files are.
    window.hermesDesktop?.desktopPluginsRoot?.().then(root => {
      if (stopped) return
      assets = `${root}/hermes-atrium/assets/`
      publish()
    }).catch(error => console.warn('[hermes-atrium] no pictures:', String(error)))
  }
}
