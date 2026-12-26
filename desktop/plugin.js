/**
 * Hermes Atrium: four Hermes themes with a painting behind the window.
 *
 * Each look is an ordinary Hermes theme, picked in Settings, Appearance. Its
 * customCSS fills Hermes's own artwork layer with the painting and sets how
 * solid Hermes's own panels are over it. Hermes does the rest.
 */
import { APPEARANCE_AREAS, atom, Button, ListRow, requestTheme, THEMES_AREA, useTheme, useValue } from '@hermes/plugin-sdk'
import { jsx, jsxs } from 'react/jsx-runtime'

// A palette is ground, sidebar, card, bubble, edge, accent, text, soft text, quiet text.
// `veil` is how much of the ground covers the painting behind a conversation, in percent.
const LOOKS = {
  // This id is the theme name existing installs have stored.
  'hermes-atrium': {
    label: 'Atrium Gruvbox', about: 'The Backwater in Gruvbox colours',
    file: 'charles-william-wyllie-the-backwater.jpg', at: '46% 45%',
    dark: { veil: 88, scrim: 31, colors: ['#282828', '#1d2021', '#3c3836', '#504945', '#665c54', '#fe8019', '#fbf1c7', '#ebdbb2', '#bdae93'] },
    light: { veil: 88, scrim: 0, colors: ['#fbf1c7', '#f9f5d7', '#f2e5bc', '#ebdbb2', '#bdae93', '#af3a03', '#282828', '#3c3836', '#5a524c'] }
  },
  'hermes-atrium-watzmann': {
    label: 'Atrium Watzmann', about: 'Alpine snow and midnight blue',
    file: 'johan-christian-dahl-the-watzmann.jpg', at: '50% 0%',
    dark: { veil: 88, scrim: 0, colors: ['#0d1117', '#0d1117', '#161b22', '#21262d', '#3d444d', '#f0883e', '#f0f6fc', '#d1d9e0', '#aab4bf'] },
    light: { veil: 88, scrim: 0, colors: ['#ffffff', '#f6f8fa', '#f6f8fa', '#eaeef2', '#d0d7de', '#a04100', '#1f2328', '#31373d', '#464e57'] }
  },
  'hermes-atrium-stalheim': {
    label: 'Atrium Stalheim', about: 'Storm and meadow in olive and gold',
    file: 'johan-christian-dahl-stalheim.jpg', at: '50% 20%',
    dark: { veil: 88, scrim: 26, colors: ['#2f2b22', '#17150f', '#3d382c', '#4c4636', '#7a6f55', '#d9b45a', '#f6f1e4', '#e6dcc6', '#bfb193'] },
    light: { veil: 88, scrim: 0, colors: ['#f7f3e8', '#fbf8f0', '#efe9da', '#e6dfcb', '#cfc5a8', '#735408', '#24211a', '#37322a', '#4b4437'] }
  },
  'hermes-atrium-dresden': {
    label: 'Atrium Dresden', about: 'Moonlight and lantern amber',
    file: 'johan-christian-dahl-view-of-dresden-by-moonlight.jpg', at: '50% 100%',
    dark: { veil: 88, scrim: 9, colors: ['#0d1117', '#0d1117', '#151b23', '#1c232d', '#2a313c', '#e3b341', '#e6edf3', '#ccd6e0', '#a2adba'] },
    light: { veil: 88, scrim: 0, colors: ['#eef2f7', '#f6f8fb', '#e4eaf2', '#dae2ec', '#c2ccd9', '#7a5000', '#161d27', '#2a3441', '#414c59'] }
  }
}

const palette = ([ground, side, card, bubble, edge, accent, text, soft, quiet], danger) => ({
  background: ground, foreground: text, card, cardForeground: text, popover: card, popoverForeground: text,
  muted: card, mutedForeground: quiet, primary: accent, primaryForeground: side, secondary: bubble, secondaryForeground: soft,
  accent: bubble, accentForeground: text, border: edge, input: edge, ring: accent,
  destructive: danger, destructiveForeground: side, sidebarBackground: side, sidebarBorder: edge,
  userBubble: bubble, userBubbleBorder: edge
})

// A file on this computer as a CSS url, or '' for a network share or a relative path.
const cssFile = path => {
  const p = path.replace(/\\/g, '/')
  if (!/^(?:[a-z]:)?\/(?!\/)/i.test(p)) return ''
  return `url("file://${p.startsWith('/') ? '' : '/'}${encodeURI(p).replace(/[#?"]/g, encodeURIComponent)}")`
}

// Hermes gives a plugin's theme an empty artwork layer. The repeated :root outranks the rule that empties it.
const css = (look, picture, at) => {
  const on = mode => `:root:root:root:root[data-shell='portal']${mode}`
  const set = (mode, { veil, scrim }) => `${on(mode)} {
  --artwork-paint: linear-gradient(rgb(from var(--theme-sidebar-seed) r g b / ${scrim}%)), ${picture} ${at} / cover no-repeat fixed, linear-gradient(var(--portal-surface-canvas));
  --artwork-blend: normal;
  --portal-surface-stage-veil: color-mix(in srgb, var(--theme-background-seed) ${veil}%, transparent);
  --portal-surface-stage-veil-conversation: var(--portal-surface-stage-veil);
  --portal-sidebar-panel-background: color-mix(in srgb, var(--theme-sidebar-seed) ${veil}%, transparent);
}`
  return `${set('.dark', look.dark)}
${set(':not(.dark)', look.light)}
/* Hermes's faintest inks are too pale on a light panel with a painting under it. */
${on(':not(.dark)')} {
  --portal-text-quaternary: var(--portal-text-tertiary);
  --portal-text-chrome: var(--portal-text-tertiary);
  --portal-rail-ink: var(--portal-text-tertiary);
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
    const own = atom(ctx.storage.get('pictures', {}))
    let assets = '', stopped = false
    ctx.onDispose(() => { stopped = true })

    // Registering an id again replaces it, and Hermes repaints the theme in use.
    const publish = () => {
      ctx.registerMany(Object.entries(LOOKS).map(([name, look]) => {
        const mine = cssFile(own.get()[name] || '')
        const picture = mine || cssFile(assets + look.file) || 'linear-gradient(transparent)'
        return {
          id: name, area: THEMES_AREA,
          data: {
            name, label: look.label, description: look.about,
            colors: palette(look.light.colors, '#b3293d'), darkColors: palette(look.dark.colors, '#f0949e'),
            customCSS: css(look, picture, mine ? '50% 50%' : look.at)
          }
        }
      }))
    }
    const choose = (name, path) => {
      own.set({ ...own.get(), [name]: path })
      ctx.storage.set('pictures', own.get())
      publish()
    }

    const Picture = () => {
      const { themeName } = useTheme(), pictures = useValue(own)
      const name = themeName.replace(/-accent-[0-9a-f]+$/i, '')
      if (!LOOKS[name]) return null
      const use = path => {
        choose(name, path)
        // Hermes keeps a chat accent as a copy of the theme, old picture included. Go back to the look itself.
        if (themeName !== name) requestTheme(name)
      }
      const pick = async () => {
        const path = await ctx.os.pickOpenPath({ title: 'Choose a picture', filters: [{ name: 'Pictures', extensions: ['jpg', 'jpeg', 'png', 'webp', 'avif'] }] })
        if (path && !stopped) use(path)
      }
      return jsx(ListRow, {
        title: `${LOOKS[name].label} picture`,
        description: pictures[name] || 'The painting it ships with',
        action: jsxs('div', { className: 'flex gap-2', children: [
          jsx(Button, { variant: 'secondary', onClick: pick, children: 'Choose picture…' }),
          pictures[name] && jsx(Button, { variant: 'ghost', onClick: () => use(''), children: 'Use the painting' })
        ] })
      })
    }

    publish()
    ctx.register({ id: 'picture', area: APPEARANCE_AREAS.extra, render: () => jsx(Picture, {}) })
    // The SDK has no way to ask where a plugin's own files are.
    window.hermesDesktop?.desktopPluginsRoot?.().then(root => {
      if (stopped) return
      assets = `${root}/hermes-atrium/assets/`
      publish()
    }).catch(error => console.warn('[hermes-atrium] no pictures:', String(error)))
  }
}
