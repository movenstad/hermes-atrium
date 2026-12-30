/**
 * Hermes Atrium: ten Hermes themes with a painting behind the window.
 *
 * Each look is an ordinary Hermes theme. Its customCSS fills Hermes's own artwork
 * layer with the painting and sets how solid Hermes's own panels are over it.
 * One page under Settings, Plugins changes what goes into that theme.
 */
import { atom, Button, ColorSwatches, hexToOklch, ListRow, oklchToHex, requestTheme, retintTheme, SegmentedControl, THEMES_AREA, useTheme, useValue } from '@hermes/plugin-sdk'
import { jsx, jsxs } from 'react/jsx-runtime'

// A palette is ground, sidebar, card, bubble, edge, accent, text, soft text, quiet text.
// The looks go from night to day, and Hermes lists them in this order. `title` is the painting's, `by` its painter and year.
// `scrim` is a tint of the sidebar colour over the whole painting, in percent.
// `ansi` is optional: the terminal's own red, green, yellow, blue, magenta and cyan, then the bright ones.
const LOOKS = {
  'hermes-atrium-bognor': {
    label: 'Atrium Bognor', about: 'Nocturne, Bognor: sails on a deep blue evening sea',
    title: 'Nocturne: Blue and Silver, Bognor', by: 'James McNeill Whistler, 1870s',
    file: 'james-mcneill-whistler-nocturne-bognor.jpg', at: '50% 50%',
    dark: { scrim: 30, colors: ['#0f1822', '#0b121a', '#172430', '#20303f', '#33475a', '#8fb8dc', '#e6eef5', '#c9d6e2', '#9fb0c0'] },
    light: { scrim: 0, colors: ['#dde4eb', '#d3dbe3', '#ccd5de', '#bfcad5', '#a0afbd', '#1f4f7a', '#18212a', '#2b3640', '#3c4854'] }
  },
  'hermes-atrium-nocturne': {
    label: 'Atrium Nocturne', about: 'Nocturne in Blue and Silver: grey-green fog on the river',
    title: 'Nocturne in Blue and Silver', by: 'James McNeill Whistler, 1870s',
    file: 'james-mcneill-whistler-nocturne-in-blue-and-silver.jpg', at: '50% 50%',
    dark: { scrim: 40, colors: ['#141a1b', '#0f1415', '#1c2425', '#253031', '#374445', '#9cc3bd', '#e6ecea', '#cbd5d2', '#a3b0ad'] },
    light: { scrim: 0, colors: ['#dfe5e3', '#d5dcda', '#cfd7d4', '#c3cdca', '#a5b2ae', '#1f5a54', '#1a2221', '#2d3736', '#3e4947'] }
  },
  'hermes-atrium-seashore': {
    label: 'Atrium Seashore', about: 'Sea Shore in Moonlight: a near-black shore',
    title: 'Sea Shore in Moonlight', by: 'Caspar David Friedrich, 1835-36',
    file: 'caspar-david-friedrich-sea-shore-in-moonlight.jpg', at: '50% 50%',
    dark: { scrim: 0, colors: ['#131415', '#0e0f10', '#1c1d1f', '#27292b', '#3a3d40', '#c9c3a8', '#ececea', '#d2d2cf', '#a9aaa8'] },
    light: { scrim: 0, colors: ['#e2e2e0', '#d8d8d6', '#d2d2cf', '#c6c6c3', '#a9a9a5', '#5a5330', '#1f1f1e', '#333331', '#454542'] }
  },
  'hermes-atrium-dresden': {
    label: 'Atrium Dresden', about: 'Dresden by Moonlight: night blue and lantern amber',
    title: 'View of Dresden by Moonlight', by: 'Johan Christian Dahl, 1839',
    file: 'johan-christian-dahl-view-of-dresden-by-moonlight.jpg', at: '50% 100%',
    dark: { scrim: 9, colors: ['#0d1117', '#0d1117', '#151b23', '#1c232d', '#2a313c', '#e3b341', '#e6edf3', '#ccd6e0', '#a2adba'] },
    light: { scrim: 0, colors: ['#eef2f7', '#f6f8fb', '#e4eaf2', '#dae2ec', '#c2ccd9', '#7a5000', '#161d27', '#2a3441', '#414c59'] }
  },
  'hermes-atrium-stalheim': {
    label: 'Atrium Stalheim', about: 'Stalheim: storm and meadow in olive and gold',
    title: 'Stalheim', by: 'Johan Christian Dahl, 1842',
    file: 'johan-christian-dahl-stalheim.jpg', at: '50% 20%',
    dark: { scrim: 26, colors: ['#2f2b22', '#17150f', '#3d382c', '#4c4636', '#7a6f55', '#d9b45a', '#f6f1e4', '#e6dcc6', '#bfb193'] },
    light: { scrim: 0, colors: ['#f7f3e8', '#fbf8f0', '#efe9da', '#e6dfcb', '#cfc5a8', '#735408', '#24211a', '#37322a', '#4b4437'] }
  },
  // This id is the theme name existing installs have stored.
  'hermes-atrium': {
    label: 'Atrium Backwater', about: 'The Backwater in Gruvbox colours',
    title: 'The Backwater', by: 'Charles William Wyllie, 1903',
    file: 'charles-william-wyllie-the-backwater.jpg', at: '46% 45%',
    dark: { scrim: 31, colors: ['#282828', '#1d2021', '#3c3836', '#504945', '#665c54', '#fe8019', '#fbf1c7', '#ebdbb2', '#bdae93'],
      ansi: ['#cc241d', '#98971a', '#d79921', '#458588', '#b16286', '#689d6a', '#fb4934', '#b8bb26', '#fabd2f', '#83a598', '#d3869b', '#8ec07c'] },
    light: { scrim: 0, colors: ['#fbf1c7', '#f9f5d7', '#f2e5bc', '#ebdbb2', '#bdae93', '#af3a03', '#282828', '#3c3836', '#5a524c'],
      ansi: ['#cc241d', '#98971a', '#d79921', '#458588', '#b16286', '#689d6a', '#9d0006', '#79740e', '#b57614', '#076678', '#8f3f71', '#427b58'] }
  },
  'hermes-atrium-calm-sea': {
    label: 'Atrium Calm Sea', about: 'Calm Sea: warm grey sky over a strip of sea',
    title: 'Calm Sea', by: 'Gustave Courbet, 1866',
    file: 'gustave-courbet-calm-sea.jpg', at: '50% 100%',
    dark: { scrim: 45, colors: ['#1e1c19', '#171513', '#282520', '#332f29', '#4a453c', '#86b8b8', '#ece7dd', '#d4cec2', '#aea798'] },
    light: { scrim: 0, colors: ['#e9e4da', '#e0dacf', '#dbd4c7', '#d0c8b9', '#b5ab98', '#1f5a61', '#23211d', '#38352f', '#4a463e'] }
  },
  'hermes-atrium-passing-storm': {
    label: 'Atrium Passing Storm', about: 'Passing Off of the Storm: still water in grey-green',
    title: 'Passing Off of the Storm', by: 'John Frederick Kensett, 1872',
    file: 'john-frederick-kensett-passing-off-of-the-storm.jpg', at: '50% 60%',
    dark: { scrim: 45, colors: ['#181d1b', '#121614', '#212825', '#2b3430', '#3f4a45', '#d3a878', '#e7ece8', '#ccd5cf', '#a4b0a9'] },
    light: { scrim: 0, colors: ['#e2e8e3', '#d8dfda', '#d2dad4', '#c6d0c9', '#a8b5ad', '#754318', '#1c2421', '#303935', '#414b46'] }
  },
  'hermes-atrium-watzmann': {
    label: 'Atrium Watzmann', about: 'The Watzmann: alpine snow and midnight blue',
    title: 'The Watzmann', by: 'Johan Christian Dahl, 1825',
    file: 'johan-christian-dahl-the-watzmann.jpg', at: '50% 0%',
    dark: { scrim: 0, colors: ['#0d1117', '#0d1117', '#161b22', '#21262d', '#3d444d', '#f0883e', '#f0f6fc', '#d1d9e0', '#aab4bf'] },
    light: { scrim: 0, colors: ['#ffffff', '#f6f8fa', '#f6f8fa', '#eaeef2', '#d0d7de', '#a04100', '#1f2328', '#31373d', '#464e57'] }
  },
  'hermes-atrium-hills': {
    label: 'Atrium Hills', about: 'Landscape: low hills under a pale violet sky',
    title: 'Landscape', by: 'Vilhelm Hammershøi, 1900',
    file: 'vilhelm-hammershoi-landscape.jpg', at: '50% 100%',
    dark: { scrim: 45, colors: ['#1a1a20', '#131318', '#24242c', '#2f2f39', '#44444f', '#b3aede', '#e9e8ef', '#d0cfda', '#a8a7b5'] },
    light: { scrim: 0, colors: ['#e5e4ea', '#dbdae2', '#d5d4dd', '#c9c8d3', '#adacba', '#4d4486', '#201f27', '#35343d', '#46454f'] }
  }
}

// Each choice is a key in a look's saved settings. The first option is the default.
// `veil` is how much of the look's own colour covers the painting where there is text, in percent.
// Text in the text colours stays readable at every step over any picture at all, so nothing has to look at the picture.
const CHOICES = [
  { key: 'veil', title: 'Picture visibility', description: 'How much of the picture shows behind conversations and panels.',
    options: [{ id: '94', label: 'Low' }, { id: '88', label: 'Medium' }, { id: '77', label: 'High' }] },
  { key: 'at', title: 'Picture position', description: 'Which part stays in view when the window has another shape.',
    options: [{ id: '', label: 'Auto' }, { id: '0% 0%', label: 'Top left' }, { id: '50% 50%', label: 'Centre' }, { id: '100% 100%', label: 'Bottom right' }] },
  // Only offered where it does something: with the user's own picture, in a look with a dark `scrim`.
  { key: 'dim', title: 'Dim picture in dark mode', description: 'Puts some of the look\'s dark colour over your picture, so that a bright one glares less.',
    options: [{ id: 'on', label: 'On' }, { id: 'off', label: 'Off' }] }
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

// The hues of a terminal's six colours, in the order of `ansi`.
const HUES = { red: 25, green: 145, yellow: 85, blue: 255, magenta: 330, cyan: 200 }

// Terminal colours from a finished palette. `normal` and `bright` are the lightness of the six and of their bright versions.
const terminal = (c, ansi, normal, bright) => {
  // As strong as the accent, within limits. Weaker than this, red looks grey.
  const strength = Math.max(0.1, Math.min(0.14, hexToOklch(c.primary).c))
  const made = [normal, bright].flatMap(l => Object.values(HUES).map(h => oklchToHex({ l, c: strength, h })))
  const slots = Object.keys(HUES), all = [...slots, ...slots.map(name => `bright${name[0].toUpperCase()}${name.slice(1)}`)]
  return {
    foreground: c.foreground, cursor: c.primary, selectionBackground: `${c.primary}40`,
    black: c.border, white: c.secondaryForeground, brightBlack: c.mutedForeground, brightWhite: c.foreground,
    ...Object.fromEntries(all.map((slot, i) => [slot, (ansi ?? made)[i]]))
  }
}

// A look's colours for both modes. Hermes gets one palette at a time, as it does for an accent set in chat. Given both,
// it lightens the dark accent by the look's own light to dark difference, which makes it nearly white here.
// It makes an accent readable on the side panel. Links sit on the conversation, so that colour takes its place meanwhile.
const paint = (look, { panel, accent }) => {
  const fit = colors => accent
    ? { ...retintTheme({ colors: { ...colors, sidebarBackground: colors.background } }, accent).colors, sidebarBackground: colors.sidebarBackground }
    : colors
  const colors = fit(palette(tint(look.light.colors, panel), '#b3293d'))
  const darkColors = fit(palette(tint(look.dark.colors, panel), '#f0949e'))
  return {
    colors, darkColors,
    terminal: terminal(colors, look.light.ansi, 0.46, 0.4), darkTerminal: terminal(darkColors, look.dark.ansi, 0.74, 0.81)
  }
}

// A file on this computer as a CSS url, or '' for a network share, a relative path or anything that cannot be a URL.
const cssFile = path => {
  // encodeURI throws on half of a surrogate pair, and a saved value can be damaged.
  if (typeof path !== 'string' || !path.isWellFormed()) return ''
  const p = path.replace(/\\/g, '/')
  if (!/^(?:[a-z]:)?\/(?!\/)/i.test(p)) return ''
  return `url("file://${p.startsWith('/') ? '' : '/'}${encodeURI(p).replace(/[#?"]/g, encodeURIComponent)}")`
}

// A look's theme and its card both ask here, so that they show the same. `folder` has the paintings or their thumbnails.
const pictureOf = (look, { picture, at }, folder) => {
  const own = cssFile(picture || '')
  return { own, image: own || cssFile(folder + look.file), at: at || (own ? '50% 50%' : look.at) }
}

// Hermes puts the theme's name on the root, so every rule starts from it and only applies to Atrium's looks. "Starts with" also covers
// the copy Hermes makes for an accent set in chat.
const SCOPE = "[data-hermes-theme^='hermes-atrium']:root"

// Hermes gives a plugin's theme an empty artwork layer. The repeated :root outranks the rule that empties it.
const css = (look, picture, at, veil, dim) => {
  const on = mode => `${SCOPE}:root:root[data-shell='portal']${mode}`
  const set = (mode, { scrim }) => `${on(mode)} {
  --artwork-paint: linear-gradient(rgb(from var(--theme-sidebar-seed) r g b / ${scrim}%)), ${picture} ${at} / cover no-repeat fixed, linear-gradient(var(--portal-surface-canvas));
  --artwork-blend: normal;
  --portal-surface-stage-veil: color-mix(in srgb, var(--theme-background-seed) ${veil}%, transparent);
  --portal-surface-stage-veil-conversation: var(--portal-surface-stage-veil);
  --portal-sidebar-panel-background: color-mix(in srgb, var(--theme-sidebar-seed) ${veil}%, transparent);
}`
  return `${set('.dark', dim ? look.dark : { scrim: 0 })}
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
}
/* With Window Glass on the whole window, that cover would hide the picture in a new chat and around a page too. */
${on("[data-hermes-glass-scope='window']")} :is([data-overlay-surface][data-page-surface], [data-tree-group]:not([data-zone-page]):has([data-chat-landing='true'])) {
  background: var(--artwork-paint);
}
/* Hermes 1.1.2 moves its own artwork inside pages, splashes and glass panels. The picture belongs to the window, so it stays put. */
${on(':root')} :is([data-overlay-surface][data-page-surface], [data-slot='page-toolbar'], [data-slot='discovery-splash-layer']),
${on(':root')} :is([data-tree-group], [data-overlay-surface][data-page-surface])::after {
  background-position: ${at};
}
/* Hermes 1.1.2 covers the frame's outer corners with a plain colour, which shows on a picture. It does that because clipping them, as
   1.1.1 did and this does, can make a scroll start later. */
@media (min-width: 640px) {
  ${on('')} [data-slot='layout-tree'] { overflow: clip; }
}
${on('')} [data-slot='layout-tree']::before,
${on('')} [data-slot='layout-tree']::after { content: none; }
/* Hermes 1.1.2 gives the strips under the composer and a pinned message a plain colour too. The specificity is low so that Window Glass
   can still clear them. A new chat has no text to hide there, so it gets no strip. */
${SCOPE}[data-shell='portal'] :where([data-chat-surface]:not([data-chat-landing='true'])) [data-slot='composer-dock'][data-redesigned-composer]:not([data-popped-out])::before,
${SCOPE}[data-shell='portal'] [data-slot='aui_sticky-prompt-edge'] {
  background: var(--artwork-stage-noise), linear-gradient(var(--artwork-veil)), var(--artwork-paint);
}
${on('')} [data-chat-landing='true'] [data-slot='composer-dock'][data-redesigned-composer]:not([data-popped-out])::before { background: none; }
/* Hermes centres the composer with a transform, and the browser then shrinks the picture to the composer's size. Margins put it in the same place. */
${on('')} [data-chat-surface]:not([data-chat-landing='true']) [data-slot='composer-dock'][data-redesigned-composer]:not([data-popped-out]) {
  inset-inline: 0;
  margin-inline: auto;
  translate: none;
}`
}

export default {
  id: 'hermes-atrium',
  name: 'Hermes Atrium',
  description: 'Ten themes with a painting behind the window, or your own picture.',
  register(ctx) {
    const saved = atom(ctx.storage.get('looks', {}))
    const assets = atom('')
    let stopped = false
    ctx.onDispose(() => { stopped = true })

    // Registering an id again replaces it, and Hermes repaints the theme in use.
    const publish = () => {
      ctx.registerMany(Object.entries(LOOKS).map(([name, look]) => {
        const settings = saved.get()[name] ?? {}
        const { veil = '94', dim } = settings
        const { own, image, at } = pictureOf(look, settings, assets.get())
        return { id: name, area: THEMES_AREA, data: {
          name, label: look.label, description: look.about, ...paint(look, settings),
          customCSS: css(look, image || 'linear-gradient(transparent)', at, veil, !own || dim !== 'off')
        } }
      }))
    }

    const Settings = () => {
      const { themeName, renderedMode } = useTheme(), all = useValue(saved), folder = useValue(assets)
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
      // The border, surface and text classes are those of Hermes's own theme cards. A plugin cannot add any to its build.
      const card = ([id, look]) => {
        const { own, image, at } = pictureOf(look, all[id] ?? {}, `${folder}thumbnails/`)
        return jsxs('button', {
          type: 'button', 'aria-pressed': id === name,
          className: `flex w-full flex-col rounded-lg border p-2 text-left transition-colors ${id === name
            ? 'border-primary bg-primary/[0.06] ring-2 ring-primary/20' : 'border-(--ui-stroke-tertiary) bg-(--ui-bg-quinary) hover:bg-(--chrome-action-hover)'}`,
          // Asking for the look in use would throw away an accent set in chat.
          onClick: () => id !== name && requestTheme(id),
          children: [
            jsx('span', { className: 'aspect-video w-full rounded-md', style: { background: `${image} ${at} / cover ${look[renderedMode].colors[0]}` } }),
            jsx('span', { className: 'mt-3 px-1 text-[length:var(--conversation-text-font-size)] font-medium', children: look.label.replace('Atrium ', '') }),
            ...(own ? ['Your picture'] : [look.title, look.by]).map(text =>
              jsx('span', { className: 'mt-0.5 px-1 text-[length:var(--conversation-caption-font-size)] leading-(--conversation-caption-line-height) text-(--ui-text-tertiary)', children: text }, text))
          ]
        }, id)
      }
      return jsxs('div', { children: [
        jsx(ListRow, {
          title: 'Look', description: 'Also under Settings, Appearance, with Hermes\'s own themes.', wide: true,
          below: jsx('div', { role: 'group', 'aria-label': 'Look', className: 'mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3', children: Object.entries(LOOKS).map(card) })
        }, 'Look'),
        LOOKS[name] && [
          row('Picture', (typeof mine.picture === 'string' && mine.picture) || 'The painting it ships with', jsxs('div', { className: 'flex gap-2', children: [
            jsx(Button, { variant: 'secondary', onClick: pick, children: 'Choose picture…' }),
            mine.picture && jsx(Button, { variant: 'ghost', onClick: () => change({ picture: '' }), children: 'Use the painting' })
          ] })),
          ...CHOICES.filter(({ key }) => key !== 'dim' || (cssFile(mine.picture) && LOOKS[name].dark.scrim)).map(({ key, title, description, options }) =>
            row(title, description, segments(mine[key] ?? options[0].id, options, id => change({ [key]: id })))),
          colour('panel', 'border', 'Panel colour', 'Tints panels, edges and text. Very light panels get a little darker to show it. The swatches show the edges.', PANELS),
          colour('accent', 'primary', 'Accent', 'The colour of buttons, links and highlights, made lighter or darker where it would be hard to read.', ACCENTS)
        ]
      ] })
    }

    publish()
    ctx.registerSettingsPage({ id: 'settings', title: 'Hermes Atrium', icon: 'paintcan', render: () => jsx(Settings, {}) })
    // The SDK has no way to ask where a plugin's own files are.
    window.hermesDesktop?.desktopPluginsRoot?.().then(root => {
      if (stopped) return
      assets.set(`${root}/hermes-atrium/assets/`)
      publish()
      // The one time Atrium picks a theme itself, and only where its painting can show: not from a network share, and not
      // in a browser tab, where the folder is the server's and a web page cannot show files.
      if (!cssFile(assets.get()) || window.location.protocol !== 'file:' || ctx.storage.get('started', false)) return
      // Someone with saved looks had Atrium before this value existed.
      if (Object.keys(saved.get()).length || requestTheme('hermes-atrium-calm-sea')) ctx.storage.set('started', true)
    }).catch(error => console.warn('[hermes-atrium] no pictures:', String(error)))
  }
}
