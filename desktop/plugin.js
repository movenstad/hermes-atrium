/**
 * Hermes Atrium — a better UI for Hermes Agent, over a painting of your own.
 *
 * Loaded as a RUNTIME plugin from <HERMES_HOME>/desktop-plugins/hermes-atrium/plugin.js:
 * plain ESM, imports rewritten to the app's SDK/react shims, registered through
 * the same contribution areas the built-in UI uses. Nothing here forks the app,
 * so an update cannot revert it.
 *
 * Four looks, one editor: **Gruvbox** is a preset (the shipped painting, palette
 * and opacities) and **Custom 1**, **Custom 2** and **Custom 3** are three
 * independent records of the same knobs, kept as you leave them, each optionally
 * driven by its own hermes-atrium-theme*.json. The three Custom slots are also
 * born as designed looks of their own (Watzmann, Stalheim, Dresden, see
 * LOOK_PRESETS), so a fresh install has four finished appearances rather than
 * one and three blank ones. There is no weather, no feed and
 * no network access of any kind: nothing leaves the computer, ever.
 *
 * Each feature rides the cheapest existing mechanism:
 *   appearance        -> contributed themes (one stable "Hermes Atrium" entry whose
 *                        colours follow the chosen look) + CSS over the app
 *   reply panels      -> five live dials that solve a panel tone against the
 *                        picture behind the reading column (§2)
 *   reading focus     -> a blurred, muted copy of the picture behind a
 *                        conversation, made once on a canvas (§1)
 *   snippet cards     -> a `::snippet{...}` transcript directive (copy)
 *   calmer chat       -> CSS over the app's own surfaces
 *   the redesign      -> Hermes 1.0's layout (`data-shell='portal'`) is
 *                        restyled through its own surface tokens (portalCss,
 *                        §4); in the classic layout Atrium pauses (§8)
 *
 * CONTENTS (search for the tag, e.g. "══ §5"):
 *   §1  TEXT, SETUP, SKIN, PAINTING & MATERIALS
 *   §2  REPLY PANELS (tone solver)
 *   §3  MENU SELECTORS
 *   §4  APP CSS (sheetCss: layout, glass material, every surface)
 *   §5  APP MOTION (interface animation, in its own sheet)
 *   §6  PAINTING, THEMES & ACCENT
 *   §7  SNIPPET CARDS & LOOK CHIP
 *   §8  PLUGIN REGISTRATION (register: settings, theme, timers)
 */

import { atom, Button, CHAT_EMPTY_AREA, Codicon, ConfirmDialog, host, Input, ListRow, PALETTE_AREA, pluginSettingsHref, requestTheme, SegmentedControl, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, STATUSBAR_AREAS, THEMES_AREA, TITLEBAR_AREAS, ToggleRow, TRANSCRIPT_DIRECTIVE_AREA, usePluginI18n, usePortalShell, useTheme, useValue } from '@hermes/plugin-sdk'
import { useEffect, useRef } from 'react'
import { Fragment, jsx, jsxs } from 'react/jsx-runtime'

// ══ §1 TEXT, SETUP, SKIN, PAINTING & MATERIALS ═════════════════════════════

// ── Text ────────────────────────────────────────────────────────────────────
// Every word Atrium shows, in English. Another language is a block with the same
// keys, added to the ctx.i18n.register call in §8. It can leave any key out:
// Hermes shows the English one. A message with a value in it is a function, so a
// translation can put the value where its own word order wants it.
// Not here, because they stay the same in every language: the names Hermes Atrium,
// Gruvbox, Watzmann, Stalheim and Dresden, file names, the theme files and the
// console. The plugin's own description is read by Hermes before register() runs.
const EN = {
  look: { custom: 'Custom 1', custom2: 'Custom 2', custom3: 'Custom 3', hermes: 'Hermes appearance' },
  chip: 'Hermes Atrium appearance',
  copy: 'Copy',
  theme: 'Choose Gruvbox or a Custom look on the Hermes Atrium settings page. Press Ctrl+K (⌘K on a Mac) and choose Open Atrium settings.',
  // `keywords` are words the command is found by, with spaces between them.
  palette: { open: 'Open Atrium settings', keywords: 'theme look background picture wallpaper appearance' },
  pages: { label: 'Hermes Atrium settings pages', looks: 'Look & picture', colours: 'Colours & opacity', conversation: 'Conversation' },
  note: {
    paused: 'Atrium is paused, because it needs the redesigned interface. Turn it on under Settings, Appearance, Redesigned interface, and your picture and settings come back as you left them. Until then a look only sets the theme colours.',
    dark: name => `You are editing ${name} in dark mode. Colours and opacities are set separately for light and dark.`,
    light: name => `You are editing ${name} in light mode. Colours and opacities are set separately for light and dark.`,
    shared: name => `The selected look is ${name}. These settings apply to every look.`,
    away: 'Hermes appearance is active, so these settings have no effect. Choose a look under Look & picture to use them.',
    awayConversation: 'Hermes appearance is active, so Reading focus has no effect. Choose a look under Look & picture to use it. Reply panels work here too.'
  },
  header: {
    about: 'Customizable themes for Hermes. Choose the painting it ships with or a photo of your own: the sidebar, cards and composer turn into tinted glass, and every reply sits on a panel that keeps the text easy to read.',
    now: (look, picture, styling) => `Now: ${look}  ·  ${picture}  ·  ${styling}`,
    nowAway: 'Now: Hermes appearance · Hermes Atrium appearance paused',
    gruvbox: 'Gruvbox preset',
    ownPicture: 'your own picture',
    styled: 'Hermes Atrium styling',
    unstyled: 'Hermes styling'
  },
  gallery: {
    title: 'Looks',
    label: 'Hermes Atrium looks',
    gruvbox: 'The shipped painting & palette',
    away: 'Hermes appearance is active. Choose a look above to resume Hermes Atrium styling.'
  },
  picture: {
    title: name => `Picture for ${name}`,
    show: 'Background',
    showNote: 'Show the painting or picture behind the app. Off keeps the colours and Hermes Atrium styling.',
    image: 'Image',
    imageNote: 'A picture on this computer. Choose one, or type its path and press Enter.',
    choose: 'Choose image…',
    path: 'Picture path',
    pathEmpty: 'path to a picture on this computer',
    pathUploaded: '(uploaded image)',
    refused: 'This is not a full path to a picture on this computer. Web addresses and network shares are not used, because Hermes Atrium makes no network requests.',
    notSaved: 'This picture could not be saved. It shows until Hermes closes, and then the look has its previous picture again. Choose it once more to try again, or type the path of the file instead.',
    notRead: 'Your uploaded picture could not be read. Atrium tries again the next time Hermes starts.',
    fit: 'Fit',
    fitNote: 'Cover fills the window; Contain shows the whole picture.',
    cover: 'Cover',
    contain: 'Contain',
    posX: 'Horizontal position',
    posY: 'Vertical position',
    washDark: 'Darkens the whole picture, so the panels over it stay readable. To soften it behind a conversation, use Reading focus.',
    washLight: 'Washes the whole picture toward the look’s ground. 0 leaves it as painted. To soften it behind a conversation, use Reading focus.'
  },
  styling: {
    title: 'Styling and motion',
    chrome: 'Hermes Atrium styling',
    chromeNote: 'Atrium’s glass panels, cards, colours and type. Off keeps Hermes’s own look and only the picture you chose.',
    motion: 'App animations',
    motionNote: 'Short fades and slides on menus, the history list, the composer, and message actions. Off makes every interaction instant. Also follows your system’s reduced-motion setting.'
  },
  file: {
    title: 'Theme file and reset',
    file: 'Theme file',
    fileNote: (name, file) => `Every colour, opacity and picture setting of ${name} in one file you can edit: ${file}`,
    show: 'Show file'
  },
  reset: {
    title: 'Reset look',
    note: name => `Return ${name} to the picture, colours and opacities it started with, in light and dark. The other looks are untouched.`,
    open: 'Reset…',
    ask: name => `Reset ${name}?`,
    body: name => `${name} goes back to the picture, colours and opacities it started with, in light and dark mode. Your changes to it are lost, in its theme file too.`,
    bodyUploaded: name => `${name} goes back to the picture, colours and opacities it started with, in light and dark mode. Your changes to it are lost, in its theme file too. Your uploaded picture is moved to the trash.`,
    confirm: 'Reset look'
  },
  opacity: { title: 'Opacity', scrim: 'Picture wash', card: 'Sessions panel and cards', bubble: 'Your messages', page: 'Pages', rail: 'Menu rail' },
  // Each colour's name, and in its tooltip what it paints. The labels name what a
  // colour paints because its key, which is stored, was named for an older layout.
  colour: {
    title: 'Colours',
    surfaces: 'Surfaces',
    text: 'Text & accent',
    shades: 'Text shades',
    shadesNote: 'Four steps below Text, from secondary down to the faintest. Hover a swatch to see what it paints.',
    ground: { name: 'Ground', paints: 'The base of panes, the menu rail and status bar, and the reply panels.' },
    deeper: { name: 'Shade', paints: 'The deepest colour. The picture is washed toward it, and menus, code blocks and text on accent buttons use it.' },
    cardTint: { name: 'Card', paints: 'The sessions panel and cards.' },
    bubbleTint: { name: 'Your messages', paints: 'The bubbles behind what you send.' },
    edge: { name: 'Edges', paints: 'Borders, dividers and selected text.' },
    accent: { name: 'Accent', paints: 'Buttons, switches, sliders and highlights.' },
    ink: { name: 'Text', paints: 'Body text and headings.' },
    ink2: { name: 'Secondary text', paints: 'Descriptions, sidebar rows and other second-rank text.' },
    ink3: { name: 'Meta text', paints: 'Timestamps, list bullets, menu headings and shortcuts.' },
    quiet: { name: 'Labels', paints: 'Small labels and muted text.' },
    ink4: { name: 'Faintest text', paints: 'Placeholders and disabled text.' },
    link: { name: 'Links', paints: 'Links in replies.' },
    code: { name: 'Inline code', paints: 'Code inside a sentence.' },
    quote: { name: 'Quotes', paints: 'Block quotes in replies.' }
  },
  // What each level does is said in the row's own note, so the choice does not
  // need a manual.
  focus: {
    title: 'Reading focus',
    off: { name: 'Off', note: 'The picture stays as sharp and bright in a conversation as everywhere else.' },
    soft: { name: 'Soft', note: 'In a conversation, the picture softens a little so text reads over it.' },
    medium: { name: 'Medium', note: 'In a conversation, the picture is blurred and quieter, toned toward the page (darker in dark mode, paler in light).' },
    strong: { name: 'Strong', note: 'In a conversation, the picture is heavily blurred and mostly covered behind the text; the sides keep a little more.' },
    solid: { name: 'Solid', note: 'Close to a solid page, with only a trace of the picture, and every reply on a fully opaque panel. Choosing it turns Reply panels on.' }
  },
  panel: {
    title: 'Reply panels',
    note: 'Give every reply a solid panel of its own, so the text never sits directly on the picture. Off leaves the prose bare.',
    tune: 'Tune panel',
    solid: { name: 'Solidity', note: 'The floor: a panel is never thinner than this.' },
    max: { name: 'Maximum opacity', note: 'The ceiling, used only over a bright backdrop.' },
    tone: { name: 'Panel tone', note: 'How far the panel steps away from the backdrop.' },
    edge: { name: 'Edge definition', note: 'How visible the edge is against the picture.' },
    pad: { name: 'Inner padding', note: 'Room between the text and the edge.' },
    matches: 'matches',
    held: 'Held at 100% while Reading focus is Solid.',
    reset: 'Reset panel'
  }
}
// Text for anything drawn: it follows a language switch. ctx.i18n.t reads once, so
// it is only for what is handed to Hermes in words (publishText in §8).
const useText = () => usePluginI18n('hermes-atrium')

// Stored key strings are permanent: users have data under them. Each look has
// its own record, so every look keeps an independent picture and palette.
// `skin`/`skinImage` are Custom 1's, and they can never move: they are the keys
// the first Custom preset has always written. Custom 2 and 3 are numbered.
const STORE_KEYS = { auto: 'auto', sky: 'sky', chrome: 'chrome', replyGround: 'replyGround', panel: 'panel', look: 'look', motion: 'motion', readingFocus: 'readingFocus', skin: 'skin', skinImage: 'skinImage', skin2: 'skin2', skinImage2: 'skinImage2', skin3: 'skin3', skinImage3: 'skinImage3', gruvboxSkin: 'gruvboxSkin', gruvboxSkinImage: 'gruvboxSkinImage' }

// Keys earlier builds stored and nothing reads any more. They are removed at
// load because the app and every plugin share one local store of about 10 MB,
// and Hermes saves its open tabs and pane layout there. Its writes fail
// silently when the store is full, so a full store means a relaunch forgets
// which sessions were open. The old id is the name this plugin first published
// under (see LEGACY_THEMES); its records held whole pictures as data URLs,
// several megabytes that no build reads. Only keys that build is known to have
// written are removed, never a whole prefix, so a different plugin that happens
// to share the old id keeps its data.
const RETIRED_KEYS = ['pins', 'collapseWork', 'statusDock', 'statusDockOpen', 'statusPin', 'shelf', 'library', 'libraryOpen', 'home', 'homeCard', 'recents', 'liveStarts', 'turnTimes', 'glassBackdrop', 'gruvboxTint', 'tint', 'margins']
const LEGACY_STORE_IDS = ['atrium']
const LEGACY_STORE_KEYS = [...Object.values(STORE_KEYS), ...RETIRED_KEYS, 'away', 'hermesTheme']
// Which looks use an uploaded picture, and the file each one is in. The files are
// in the plugin's data folder (§8). Not in STORE_KEYS, whose names are also
// removed under the old id: that build never wrote this one.
const UPLOADS_KEY = 'uploads'

// ── Gruvbox ──────────────────────────────────────────────────────────────────
// Dressed from gruvbox's own element table, not from "brown and orange". Every
// role below maps onto a named highlight group in morhetz/gruvbox (dark, medium
// contrast), so the app reads the way the colorscheme reads:
//
//   Normal        fg1 on bg0        -> body text on the reading ground
//   Comment       gray, italic      -> folds, timestamps, tertiary labels
//   Visual        bg3               -> selection
//   VertSplit     bg3               -> borders
//   Pmenu         fg1 on bg2        -> user bubble, menus
//   PmenuSel      bg2 on blue, bold -> selected row
//   CursorLine    bg1               -> hover / raised surface
//   CursorLineNr  yellow on bg1     -> focus ring
//   Search        yellow, inversed  -> ring / find
//   IncSearch     orange            -> the thing the eye should land on
//   Title         bold green        -> headings
//   Underlined    blue, underline   -> links
//   Constant      purple            -> numbers, literals, inline code
//   String        green             -> strings
//   Type          yellow            -> types
//   PreProc       aqua              -> quotes / preprocessor
//   Special       orange            -> highlights
//   Statement     red               -> errors, destructive, keywords
//   LineNr        bg4               -> hairlines
//   Folded        gray on bg1, italic
//
// The painting is the ground under all of it: 4096×2428, its own bytes, no
// resize and no re-encode. Panels are gruvbox surfaces at high alpha — tinted
// glass rather than a clear pane — because fg1 on bg0 is a 9.5:1 pair and that
// is the only way prose stays readable over a picture with real highlights.
const GROUND_THEME = 'hermes-atrium-gruvbox'
// Resolved at startup from wherever the plugin is installed (assets/ in a
// clone, or next to plugin.js); see resolvePluginFiles.
let PAINTING_URL = 'data:,'
const PAINTING_FILE = 'charles-william-wyllie-the-backwater.jpg'

// The one colour that is not a skin value: gruvbox's red, kept for destructive
// actions so a delete button reads as a warning in either look. Everything
// else a surface paints now comes from SKIN_DEFAULTS, which is why the old
// palette table (gruvbox.vim's `s:gb`) is gone: it was a second source of truth
// for colours the skin already names, and a Custom look could not reach it.
const DESTRUCTIVE = '#fb4934'
// Gruvbox's faded red, for the same job on a light palette.
const DESTRUCTIVE_PALE = '#9d0006'

// ── The skin, as data ───────────────────────────────────────────────────────
// ONE set of knobs for every look. A look is a named preset of this data: the
// values below are what Gruvbox ships, and each Custom look starts from the same
// place and keeps whatever you change. There is no second material and no
// desktop tint, so a control that exists for one look exists for all of them.
const SKIN_DEFAULTS = {
  image: PAINTING_URL,
  fit: 'cover',
  posX: 46,
  posY: 45,
  scrim: 0.31,
  // A look has no blur of its own any more. Reading focus is the one control
  // for the picture behind a conversation, so two settings no longer fight over
  // the same layer; a record or theme file that still holds `blur`, `saturate`,
  // `brightness` or `sidebar` has them dropped on its next write (readLookSkin
  // keeps only these keys).
  card: 0.78,
  bubble: 0.78,
  // Page panes (a plugin route, the Bots roster, a preview) paint no ground of
  // their own, so the sheet gives them this one. 0.86 is the same weight the
  // app's own full-page views wear, which is why a plugin page and Artifacts
  // read as one window rather than two materials.
  //
  // The value is eyedropper honest: the shipped painting's brightest pixel
  // under the main pane is rgb(201,200,182), and a 0.86 fill still lands the
  // faintest ink tier at 4.46:1 there (4.83:1 over 90% of the pane). Below
  // about 0.90 it is a panel you can see the painting through; above about
  // 0.94 it is a slab. It starts at the tier the host itself uses.
  page: 0.86,
  // The redesign's menu rail and status bar sit on the bare picture, outside
  // the frame. At 0.70 the rail read as a solid slab beside the frame, so it
  // starts as frosted glass that lets the painting through. A pale sky
  // (Watzmann) is where the light ink is weakest; the frost blurs the picture
  // under it, and the slider goes back up for anyone who wants it firmer.
  rail: 0.40,
  // The surfaces are gruvbox's own dark backgrounds (morhetz/gruvbox, medium
  // contrast): bg0 for the reading ground, bg0_h for the sidebar and the
  // deepest fills, bg1 for cards, bg2 for your messages (Pmenu) and bg3 for
  // edges and selection (VertSplit, Visual). Earlier builds shipped a green
  // set here instead; see RETIRED_GRUVBOX_SURFACES.
  ground: '#282828',
  deeper: '#1d2021',
  cardTint: '#3c3836',
  bubbleTint: '#504945',
  edge: '#665c54',
  accent: '#fe8019',
  ink: '#fbf1c7',
  ink2: '#ebdbb2',
  // The prose and label colours were hard-coded gruvbox tokens, which meant a
  // Custom picture still got gruvbox's blue links and purple code. They are
  // skin values now, so every look can be palette-complete.
  //
  // ink3 and ink4 are the two faintest text tiers, and they are named rather
  // than derived: deriving them from ink2 and quiet produced colours a shade
  // off gruvbox's own fg2 and fg4, which repainted every section label and
  // timestamp in the shipped look. A palette that names them can reproduce
  // that look and a Custom one can change them.
  quiet: '#bdae93',
  ink3: '#d5c4a1',
  ink4: '#a89984',
  link: '#83a598',
  code: '#d3869b',
  quote: '#8ec07c'
}
// [key, min, max, step, readout]. The readout is what Settings prints beside the
// slider; setSkin only reads the range. The labels are in EN.opacity.
const pct = v => `${Math.round(v * 100)}%`
const SKIN_SLIDERS = [
  ['scrim', 0, 0.9, 0.01, pct],
  ['card', 0.4, 1, 0.01, pct],
  ['bubble', 0.4, 1, 0.01, pct],
  // The floor is 0.5 rather than 0: a page carries dense small type with no
  // reply panel solving a tone for it, so a clear page would put labels
  // straight back on the picture, which is the bug this surface exists to fix.
  // 1 is a solid sheet for anyone who wants the pages opaque.
  ['page', 0.5, 1, 0.01, pct],
  // Zero is allowed: over a dark painting the rail can be clear glass, and the
  // ink is the user's to judge.
  ['rail', 0, 1, 0.01, pct]
]
// The keys are stored and never change. Their names in Settings are in EN.colour.
const SKIN_COLORS = ['ground', 'deeper', 'cardTint', 'bubbleTint', 'edge', 'accent', 'ink', 'ink2', 'ink3', 'quiet', 'ink4', 'link', 'code', 'quote']
let SKIN = { ...SKIN_DEFAULTS }

// ── Light and dark ──────────────────────────────────────────────────────────
// A look is one picture and two sets of these knobs. The keys at the top of its
// record are the dark set, which is what every earlier build wrote, and `light`
// holds the light one. The picture, its fit and position are shared. Which set is
// on screen follows the app's own Light, Dark or System setting.
const MODE_KEYS = ['scrim', 'card', 'bubble', 'page', 'rail', ...SKIN_COLORS]
const modeValues = source => Object.fromEntries(MODE_KEYS
  .filter(key => source?.[key] !== undefined && source[key] !== null && source[key] !== '')
  .map(key => [key, source[key]]))

// Gruvbox's own light mode (morhetz/gruvbox, medium contrast): bg0 for the
// reading ground, bg0_h for the sidebar and code, bg1 and bg2 for cards and your
// messages, bg3 for edges, the faded colours for text. Where gruvbox's own tone
// falls under AA over a picture, a darker step of it is used. No light set has a
// scrim: an empty chat shows the painting as painted. In a conversation Reading
// focus tones it toward the light ground, a frosted pale pane (toningSet).
const GRUVBOX_LIGHT = {
  scrim: 0, card: 0.86, bubble: 0.86, page: 0.90, rail: 0.46,
  ground: '#fbf1c7', deeper: '#f9f5d7', cardTint: '#f2e5bc', bubbleTint: '#ebdbb2', edge: '#bdae93',
  accent: '#af3a03', ink: '#282828', ink2: '#3c3836', ink3: '#504945', quiet: '#5a524c', ink4: '#5f564f',
  link: '#076678', code: '#8f3f71', quote: '#35664a'
}

// The mode on screen, kept in step with the app in §8.
let UI_MODE = 'dark'
// The accent set in chat, while Hermes shows the copy of our theme that carries
// it (§8). Empty otherwise. It is never written to a look's record.
let chatAccent = ''
// Whether a palette is a light one, judged by the palette itself, so a Custom
// set with its colours the other way round still gets the matching materials.
const isPaleSkin = (set = SKIN) => replyLuminance(hexRgb(set.ground)) > replyLuminance(hexRgb(set.ink))
const destructiveFor = (set = SKIN) => (isPaleSkin(set) ? DESTRUCTIVE_PALE : DESTRUCTIVE)

// ── Reading focus ────────────────────────────────────────────────────────────
// One setting for everyone who finds the picture too busy to read over. It acts
// only while a conversation is open: a fresh draft keeps the picture sharp, and
// opening a chat fades the picture back. It is global rather than a knob of
// each look, because someone who wants calmer reading wants it on every look.
//
// Blur alone leaves the colour and the contrast that make a picture busy, so
// every level also lowers saturation and brightness and lays an even scrim
// over the picture. `band` darkens the picture behind the reading column only,
// so the sides keep their light. `solid` makes every reply panel opaque.
//
// Medium is the default: it is on for everyone, so it has to quiet the picture
// enough to read over while it still reads as a painting. The measure tool
// (dev/measure-palettes.mjs) checks every level.
//
// Strong and Solid are for reading first. At a 0.26 scrim and a 0.3 band the
// painting still showed plainly through the reading column, so they now cover
// most of it: behind the column Strong leaves about a third of the picture
// (0.42 scrim, then a 0.45 band) and Solid about a sixth (0.6, then 0.6), with
// the sides still lighter so the window keeps its picture.
const READING_FOCUS = {
  off: { blur: 0, saturate: 1, brightness: 1, scrim: 0, band: 0, solid: false },
  soft: { blur: 6, saturate: 0.9, brightness: 0.94, scrim: 0.1, band: 0, solid: false },
  medium: { blur: 12, saturate: 0.75, brightness: 0.88, scrim: 0.18, band: 0, solid: false },
  strong: { blur: 28, saturate: 0.45, brightness: 0.72, scrim: 0.42, band: 0.45, solid: false },
  solid: { blur: 36, saturate: 0.35, brightness: 0.64, scrim: 0.6, band: 0.6, solid: true }
}
const READING_FOCUS_LEVELS = ['off', 'soft', 'medium', 'strong', 'solid']
const READING_FOCUS_DEFAULT = 'medium'
// The module-level copy every pure helper reads, kept in step with the setting
// in §8 the same way `panel` is.
let readingFocus = READING_FOCUS_DEFAULT
const setReadingFocus = level => { readingFocus = Object.hasOwn(READING_FOCUS, level) ? level : READING_FOCUS_DEFAULT }
const focusLevel = () => READING_FOCUS[readingFocus] || READING_FOCUS[READING_FOCUS_DEFAULT]

// ── The looks ──────────────────────────────────────────────────────────────
// One list, read by the settings gallery, the status chip, the sheet header and
// the editable files. Gruvbox is the shipped preset; each Custom look is a
// record of the same knobs. `custom` keeps the id, the stored keys and the file
// name the first Custom preset has always had, so an install that upgrades keeps
// its picture and palette without a migration.
const LOOK_IDS = ['gruvbox', 'custom', 'custom2', 'custom3']
const CUSTOM_LOOKS = LOOK_IDS.filter(id => id !== 'gruvbox')
const LOOK_LABELS = { gruvbox: 'Gruvbox', ...EN.look }
// In English, for the console and the sheet. On screen a look is named by lookName.
const lookLabel = id => LOOK_LABELS[id] || LOOK_LABELS.custom
const lookName = (t, id) => (id === 'gruvbox' ? LOOK_LABELS.gruvbox : t(`look.${id}`))
const isCustomLook = id => id !== 'gruvbox'

// ── What a Custom slot is born as ───────────────────────────────────────────
// Each Custom slot starts as a designed look instead of a copy of Gruvbox, and
// stays an ordinary editable record: this table is only the seed a slot is born
// with, and anything you change is stored and wins from then on. A slot that
// already has a record is never touched, so an upgrade keeps the picture and
// palette it had.
//
// The pictures are referenced as `assets/<file>`, a marker resolvePluginFiles
// turns into a file URL once it has found the folder. Two reasons for the
// indirection: the records are built before the desktop bridge has answered, so
// an absolute path cannot exist yet, and a clone that ships plugin.js without
// these pictures then falls back to the shipped painting instead of painting
// nothing.
//
// The palettes are measured rather than picked by eye, against each picture's
// own pixels, through the same compositing the reply-panel solver runs. At the
// shipped panel dials, ink on the solved reply panel clears 11:1 on all three,
// and every faint tier keeps Gruvbox's hierarchy on the chrome ground: its
// ratio, scaled to how the look's own body text compares to Gruvbox's.
// `npm --prefix dev run measure` prints the numbers, code blocks included, and
// fails the run if a change drops below them, so treat this comment as the
// summary and that script as the source.
//
// The three are paintings by Johan Christian Dahl, in the public domain: a light
// look (the Watzmann's snow and pale sky), a middle one (Stalheim's storm over
// sunlit meadow) and a dark one (Dresden by moonlight). Each is positioned to
// show its own subject: the Watzmann from the top edge, so the peaks and sky
// sit behind the window and the dark foreground rocks fall away; Stalheim near
// the top, for the rainbow and the valley; Dresden from the bottom edge, for the
// river, the bridge and the moon's reflection.
//
// The scrims are lighter than Gruvbox's 0.31 so the paintings keep their own
// light; the solved reply panel carries the contrast behind prose.
//
// Watzmann and Dresden share one near-black ground (#0d1117) for the chat and
// the sidebar, with surfaces and text stepping up from it. They differ in warmth:
// Watzmann has brighter text and an orange accent against its pale painting,
// Dresden softer text, a dimmer edge and a lantern amber. Cards stay above 0.8
// on both, because the faint labels on a thinner card fall under AA wherever the
// card sits over snow or moonlight. Dresden's edge is barely lighter than its
// ground, so its reply panels stay near-black instead of lifting over the dark
// picture (see replyPanelTone). Blur stays at 0 like every other look: a still
// picture gains nothing from a full-window compositor pass on every scroll.
const LOOK_PRESETS = {
  custom: {
    name: 'Watzmann',
    description: 'Alpine snow, midnight glass',
    skin: {
      image: 'assets/johan-christian-dahl-the-watzmann.jpg', fit: 'cover', posX: 50, posY: 0,
      scrim: 0, card: 0.86, bubble: 0.80, page: 0.85,
      ground: '#0d1117', deeper: '#0d1117', cardTint: '#161b22', bubbleTint: '#21262d',
      edge: '#3d444d', accent: '#f0883e',
      ink: '#f0f6fc', ink2: '#d1d9e0', ink3: '#bcc5cf', quiet: '#aab4bf', ink4: '#9aa4af',
      link: '#79c0ff', code: '#ffb77c', quote: '#7ee787'
    },
    light: {
      scrim: 0, card: 0.87, bubble: 0.86, page: 0.90,
      ground: '#ffffff', deeper: '#f6f8fa', cardTint: '#f6f8fa', bubbleTint: '#eaeef2',
      edge: '#d0d7de', accent: '#a04100',
      ink: '#1f2328', ink2: '#31373d', ink3: '#3d444d', quiet: '#464e57', ink4: '#515a64',
      link: '#0757b5', code: '#953800', quote: '#116329'
    }
  },
  custom2: {
    name: 'Stalheim',
    description: 'Storm and meadow, olive glass',
    skin: {
      image: 'assets/johan-christian-dahl-stalheim.jpg', fit: 'cover', posX: 50, posY: 20,
      scrim: 0.26, card: 0.84, bubble: 0.80, page: 0.88,
      ground: '#2f2b22', deeper: '#17150f', cardTint: '#3d382c', bubbleTint: '#4c4636',
      edge: '#7a6f55', accent: '#d9b45a',
      ink: '#f6f1e4', ink2: '#e6dcc6', ink3: '#d2c6ab', quiet: '#bfb193', ink4: '#a49a82',
      link: '#a9c3d6', code: '#e3a98a', quote: '#b5c98a'
    },
    light: {
      scrim: 0, card: 0.88, bubble: 0.86, page: 0.92,
      ground: '#f7f3e8', deeper: '#fbf8f0', cardTint: '#efe9da', bubbleTint: '#e6dfcb',
      edge: '#cfc5a8', accent: '#735408',
      ink: '#24211a', ink2: '#37322a', ink3: '#443e32', quiet: '#4b4437', ink4: '#554e3f',
      link: '#1c5078', code: '#833a12', quote: '#3f5714'
    }
  },
  custom3: {
    name: 'Dresden',
    description: 'Moonlit Elbe, near-black glass',
    skin: {
      image: 'assets/johan-christian-dahl-view-of-dresden-by-moonlight.jpg', fit: 'cover', posX: 50, posY: 100,
      scrim: 0.09, card: 0.82, bubble: 0.80, page: 0.80,
      ground: '#0d1117', deeper: '#0d1117', cardTint: '#151b23', bubbleTint: '#1c232d',
      edge: '#2a313c', accent: '#e3b341',
      ink: '#e6edf3', ink2: '#ccd6e0', ink3: '#b3bec9', quiet: '#a2adba', ink4: '#909ba8',
      link: '#8cc8ff', code: '#f2cc60', quote: '#76e3ea'
    },
    light: {
      scrim: 0, card: 0.90, bubble: 0.88, page: 0.92,
      ground: '#eef2f7', deeper: '#f6f8fb', cardTint: '#e4eaf2', bubbleTint: '#dae2ec',
      edge: '#c2ccd9', accent: '#7a5000',
      ink: '#161d27', ink2: '#2a3441', ink3: '#37424f', quiet: '#414c59', ink4: '#4a5561',
      link: '#0a529f', code: '#6f4700', quote: '#0e545f'
    }
  }
}
// The presets earlier builds seeded the slots with: the ones before the Dahl
// paintings, then the first Dahl palettes. Every install that opened a Custom
// slot wrote one of these into its record (the theme file sync seeds it), so
// without this table an upgrade would keep the old palette. A record that still
// holds nothing but one of its slot's retired presets counts as untouched, and a
// record that kept a retired picture marker gets the slot's current picture
// instead of falling back to the shipped painting.
const RETIRED_PRESETS = {
  custom: [{
    name: 'Watersky',
    description: 'Blue concrete, cool glass',
    skin: {
      image: 'assets/watersky.jpg', fit: 'cover', posX: 50, posY: 46,
      scrim: 0.34, card: 0.90, bubble: 0.82, page: 0.92,
      ground: '#1b3350', deeper: '#0a182e', cardTint: '#24445f', bubbleTint: '#2e567a',
      edge: '#5480a8', accent: '#7fc6fa',
      ink: '#f6fbff', ink2: '#dbe8f6', ink3: '#c4d6e9', quiet: '#a9bed4', ink4: '#8fa5bb',
      link: '#96d2f9', code: '#f6cc9e', quote: '#9ee3d8'
    }
  }, {
    name: 'Watzmann, deep blue',
    skin: {
      image: 'assets/johan-christian-dahl-the-watzmann.jpg', fit: 'cover', posX: 50, posY: 0,
      scrim: 0, card: 0.70, bubble: 0.80, page: 0.85,
      ground: '#1c2836', deeper: '#1c2836', cardTint: '#1c2836', bubbleTint: '#1c2836',
      edge: '#7f97b0', accent: '#eaa98f',
      ink: '#f7f9fc', ink2: '#e2e8f0', ink3: '#cdd6e2', quiet: '#b4c0cf', ink4: '#9eabbc',
      link: '#a8cdf0', code: '#f0c2a8', quote: '#b8d4a8'
    }
  }],
  custom2: [{
    name: 'Goldensky',
    description: 'Dusk clouds, warm glass',
    skin: {
      image: 'assets/goldensky.jpg', fit: 'cover', posX: 50, posY: 50,
      scrim: 0.26, card: 0.82, bubble: 0.78, page: 0.87,
      ground: '#2e2022', deeper: '#150d0f', cardTint: '#3e2d2e', bubbleTint: '#4e3737',
      edge: '#75564f', accent: '#eeae8a',
      ink: '#faf1ea', ink2: '#ebdbd1', ink3: '#d9c4b7', quiet: '#c6ad9f', ink4: '#ac998f',
      link: '#c3b6dd', code: '#eabf92', quote: '#d2b0cb'
    }
  }],
  custom3: [{
    name: 'Nightsky',
    description: 'Starfield, indigo glass',
    skin: {
      image: 'assets/nightsky.jpg', fit: 'cover', posX: 50, posY: 32,
      scrim: 0.24, card: 0.82, bubble: 0.78, page: 0.88,
      ground: '#211d3d', deeper: '#0b0a1c', cardTint: '#2c274e', bubbleTint: '#3a3363',
      edge: '#585086', accent: '#f4d08a',
      ink: '#f0edff', ink2: '#d6d0f0', ink3: '#bdb5dd', quiet: '#c0b8db', ink4: '#a49cc0',
      link: '#b0c8fb', code: '#eeaff0', quote: '#93e0d3'
    }
  }, {
    name: 'Dresden, slate',
    skin: {
      image: 'assets/johan-christian-dahl-view-of-dresden-by-moonlight.jpg', fit: 'cover', posX: 50, posY: 100,
      scrim: 0.09, card: 0.55, bubble: 0.80, page: 0.80,
      ground: '#14191f', deeper: '#0c1016', cardTint: '#14191f', bubbleTint: '#14191f',
      edge: '#14191f', accent: '#e8b26a',
      ink: '#eef2f7', ink2: '#d3dae4', ink3: '#bcc5d2', quiet: '#a8b3c2', ink4: '#8e9aab',
      link: '#8fbbe6', code: '#e9a87e', quote: '#98c7b8'
    }
  }]
}
// The record a slot starts from: the shipped knobs, then whatever its preset
// names, and the same for its light set. Spelled out in one place so
// readLookSkin, resetSkin and the previous record all agree on what "before you
// touched it" means.
const presetLight = which => ({ ...GRUVBOX_LIGHT, ...(LOOK_PRESETS[which]?.light || {}) })
const presetSkin = which => ({ ...SKIN_DEFAULTS, ...(LOOK_PRESETS[which]?.skin || {}), light: presetLight(which) })

// The surfaces earlier builds shipped as Gruvbox: a green tinted from the
// painting, not gruvbox's own greys. Records written by those builds still hold
// them. They count as shipped defaults (so an untouched Custom slot is still
// recognised), and in the Gruvbox look a surface still at one of these values is
// moved to the real gruvbox colour, while a surface you changed stays yours.
const RETIRED_GRUVBOX_SURFACES = { ground: '#16261e', deeper: '#0c1612', cardTint: '#1d3328', bubbleTint: '#2b4636', edge: '#4f7360' }
const isRetiredSurface = (key, value) => Boolean(RETIRED_GRUVBOX_SURFACES[key]) && String(value).toLowerCase() === RETIRED_GRUVBOX_SURFACES[key]

// The retired `sidebar` knob (shipped at 0) can be the only thing someone
// changed. Its value is dropped on the next write, so the record keeps `edited`
// in its place, or the next start would swap the look for its preset.
const hasRetiredEdit = record => Boolean(record?.edited) || Number(record?.sidebar ?? 0) !== 0

// Whether a stored Custom record holds nothing but the shipped Gruvbox defaults,
// which is what the previous build wrote the first time any knob moved. Only the
// knobs are judged: `image` lives under its own per-look key, so a picture the
// user chose is not part of this record and cannot be mistaken for an edit here.
// A record whose only difference is the previous build's resolved path for our
// own painting therefore still counts as untouched, and readLookSkin puts the
// preset's picture back.
const isShippedDefaults = (record, which) => !hasRetiredEdit(record) && (Object.keys(SKIN_DEFAULTS).every(key => {
  if (key === 'image') return true
  const a = record[key], b = SKIN_DEFAULTS[key]
  if (a === undefined) return true
  if (typeof b === 'number') return Number(a) === b
  return String(a).toLowerCase() === String(b).toLowerCase() || isRetiredSurface(key, a)
}) || isRetiredPreset(record, which))

// Whether a record holds nothing but a preset an earlier build seeded this slot
// with. Same test as above, against each retired preset's knobs.
const isRetiredPreset = (record, which) => {
  if (!record || typeof record !== 'object') return false
  return (RETIRED_PRESETS[which] || []).some(({ skin: old }) => Object.keys(SKIN_DEFAULTS).every(key => {
    if (key === 'image') return true
    const a = record[key], b = key in old ? old[key] : SKIN_DEFAULTS[key]
    if (a === undefined) return true
    if (typeof b === 'number') return Number(a) === b
    return String(a).toLowerCase() === String(b).toLowerCase()
  }))
}

// A picture marker for a file that no longer ships (`assets/watersky.jpg`)
// becomes the slot's current preset picture. Left alone it would resolve to
// nothing and paint the Gruvbox painting under a palette chosen for another.
// Named one by one: a retired palette can sit over a painting that still ships.
const RETIRED_MARKERS = ['assets/watersky.jpg', 'assets/goldensky.jpg', 'assets/nightsky.jpg']
const currentMarker = (which, image) => RETIRED_MARKERS.includes(String(image || '').replace(/\\/g, '/').toLowerCase())
  ? (LOOK_PRESETS[which]?.skin.image || image)
  : image

// A picture that names a file in the plugin's own assets/ is resolved here, at
// paint time, from whatever the folder scan found. Anything else (an upload, a
// path, a URL) passes through untouched, which is why this is a prefix test and
// not a general path resolver. An unresolved marker returns '' so the caller
// falls back (to the shipped painting, or to a tile's gradient) rather than
// handing the marker string to CSS as if it were a url.
const ASSET_IMAGES = {}   // lower-case file name -> file URL
// An upload is its data URL once the file has been read, and this word until
// then (theme files use it too). It paints nothing, so the look's plain ground
// shows and not another picture first.
const UPLOADED = 'uploaded'
const isPictureData = image => String(image || '').startsWith('data:') && image !== 'data:,'
const isUpload = image => image === UPLOADED || isPictureData(image)
const assetImage = image => {
  const s = String(image || '')
  if (s === UPLOADED) return 'data:,'
  const hit = /^assets[\\/]([^\\/]+)$/i.exec(s)
  if (!hit) return s
  return ASSET_IMAGES[hit[1].toLowerCase()] || ''
}
// What is actually painted: the skin's image, with an unloaded or unresolved
// picture falling back to the painting the folder scan found.
const skinImage = () => assetImage(SKIN.image) || PAINTING_URL

// The skin comes from a hand-edited file and goes into the stylesheet as text, so
// one stray `;` or `}` would break every rule after it. Colours must be hex and
// numbers are clamped to what the sliders allow; anything else keeps its default.
const SKIN_HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
// Windows hands us `C:\Users\...`; a file URL needs `file:///C:/Users/...`.
const fileUrl = p => {
  let s = String(p || '').replace(/\\/g, '/')
  if (!s) return s
  if (!s.startsWith('/')) s = '/' + s
  return 'file://' + encodeURI(s)
}
// The one place that says what a look's picture may be: `uploaded`, a shipped
// `assets/<file>`, a full path on this computer, a file: URL without a host, or
// base64 data. The app fetches what a look paints, and the plugin promises it
// makes no network requests. Two slashes in front, whichever way they lean, name a
// share on the network, so a path is checked again as the URL parser and the
// system will read it: `/a/..//host` and `file:///%2Fhost` are shares too. No real
// path needs an encoded slash, so none is taken.
let checkedData = ''   // the last good upload, so a slider drag does not read megabytes again
const isLocalPicture = v => {
  if (typeof v !== 'string') return false
  if (v === checkedData && v) return true
  if (v.startsWith('data:')) {
    const comma = v.indexOf(','), head = v.slice(0, Math.max(0, comma))
    if (!head.endsWith(';base64') || /[^\w.+/;=%:-]/.test(head) || /[^a-z0-9+/=]/i.test(v.slice(comma + 1))) return false
    checkedData = v
    return true
  }
  if (/[\x00-\x1f\x7f]/.test(v)) return false
  if (v === UPLOADED || /^assets[\\/][^\\/]+$/i.test(v)) return true
  const isUrl = /^file:/i.test(v)
  if (!(isUrl ? /^file:(?:\/\/)?\/(?!\/)[^\\]*$/i : /^(?:(?:[a-z]:|~)[\\/]|\/(?![\\/]))/i).test(v)) return false
  try {
    const url = isUrl ? v : fileUrl(v)
    decodeURI(url)   // the settings page shows it decoded, and a stray % throws there
    return !/%(?:2f|5c)/i.test(url) && !new URL(url).pathname.startsWith('//')
  } catch { return false }
}
// A second guard, for the places that write a picture into CSS: nothing in the
// value can end the string.
const cssUrl = url => `url("${String(url).replace(/["\\\n\r\f]/g, c => `\\${c.charCodeAt(0).toString(16)} `)}")`
// The Menu rail opacity the slider first shipped with, per mode. Records hold
// every knob, so these were saved into every look whether or not the rail
// was touched; skinValues reads them as the current default.
const RETIRED_RAIL = { dark: 0.7, light: 0.56 }
// One of a record's two sets, as the values to paint.
const skinValues = (record, mode) => {
  const light = mode === 'light'
  const out = light ? { ...SKIN_DEFAULTS, ...GRUVBOX_LIGHT } : { ...SKIN_DEFAULTS }
  const next = light ? { ...record, ...record?.light } : record
  for (const key of Object.keys(next || {})) {
    if (!(key in SKIN_DEFAULTS)) continue
    const v = next[key]
    const slider = SKIN_SLIDERS.find(s => s[0] === key)
    if (slider) {
      const n = Number(v)
      // A rail still at the first build's default was never chosen: every
      // record saved since then holds it. It follows the current default.
      if (key === 'rail' && n === RETIRED_RAIL[light ? 'light' : 'dark']) continue
      if (Number.isFinite(n)) out[key] = Math.min(slider[2], Math.max(slider[1], n))
    } else if (SKIN_COLORS.includes(key)) {
      if (typeof v === 'string' && SKIN_HEX.test(v.trim())) out[key] = v.trim()
    } else if (key === 'fit') {
      if (v === 'contain' || v === 'cover') out[key] = v
    } else if (key === 'posX' || key === 'posY') {
      const n = Number(v)
      if (Number.isFinite(n)) out[key] = Math.min(100, Math.max(0, n))
    } else if (key === 'image') {
      if (isLocalPicture(v)) out[key] = v
    }
  }
  return out
}
// The dark set of the look on screen, kept in both modes. It is made to sit on
// the picture, so light mode borrows it for the words on an empty chat.
let DARK_SET = SKIN_DEFAULTS
const setSkin = record => {
  SKIN = skinValues(record, UI_MODE)
  DARK_SET = skinValues(record, 'dark')
}
// Whose scrim and ground tone the picture behind a conversation: the set on
// screen. A light set used to borrow the dark one, which darkened the picture
// under dark ink, so a reply without its panel could not be read at all. Toned
// toward its own ground, a light conversation reads as frosted pale glass and
// its dark ink lands on a light backdrop, as the light set is drawn for.
const toningSet = () => SKIN
const skinNumber = (value, fallback) => (Number.isFinite(Number(value)) ? Number(value) : fallback)
// '#221a16' -> '34, 26, 22' (the app's neutral tokens are bare RGB triples)
const hexTriple = hex => {
  const h = String(hex || '').replace('#', '')
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h.padEnd(6, '0').slice(0, 6)
  return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16) || 0).join(', ')
}
const hexRgb = hex => hexTriple(hex).split(', ').map(Number)

// Every surface Atrium paints reads these, so a look (or a user skin) is one
// set of numbers instead of a hunt through the stylesheet.
const mixHex = (a, b, t) => hexRgb(a).map((v, i) => Math.round(v + (hexRgb(b)[i] - v) * t))
// A darker/lighter variant of a skin colour, for the quiet tiers the skin does
// not name itself. Ordinary colour maths, no palette knowledge.
const hexFade = (hex, toward, t) => '#' + mixHex(hex, toward, t).map(v => v.toString(16).padStart(2, '0')).join('')
// The skin's materials, as the host theme's tokens (menus, dialogs, inputs).
const materialVars = () => {
  const tri = rgb => rgb.join(', ')
  const deep = SKIN.deeper, ground = SKIN.ground, card = SKIN.cardTint, bub = SKIN.bubbleTint
  const g = k => skinNumber(SKIN[k], 0.78)
  // Your messages and the composer are see-through on a dark palette. Light mode
  // leaves the picture unwashed, where that turns them grey under dark text over
  // a dark passage, so a light palette gives them the weight its slider names.
  const pale = isPaleSkin()
  const weight = (dark, light) => Math.min(1, pale ? light : dark).toFixed(3)
  return [
    'html:root {',
    `  --atr-hi: ${hexTriple(SKIN.ink)};`,
    `  --atr-m-solid: rgb(${tri(mixHex(deep, ground, 0.6))});`,
    `  --atr-m-tab: rgba(${hexTriple(bub)}, 0.86);`,
    // The composer used to follow the retired Chat pane opacity slider. 0.78 is
    // the middle of what the four looks set it to, so it keeps its weight.
    `  --atr-m-comp-a: rgba(${hexTriple(bub)}, ${weight(0.78 * 0.62, 0.90)}); --atr-m-comp-b: rgba(${hexTriple(card)}, ${weight(0.78 * 0.70, 0.94)});`,
    `  --atr-m-bub-a: rgba(${hexTriple(bub)}, ${weight(g('bubble') * 0.60, g('bubble'))}); --atr-m-bub-b: rgba(${hexTriple(card)}, ${weight(g('bubble') * 0.68, g('bubble') * 1.05)});`,
    `  --atr-m-sheet: rgba(${tri(mixHex(deep, ground, 0.5))}, ${(g('card') * 0.92).toFixed(3)});`,
    `  --atr-m-on: ${deep};`,
    '  --ui-row-active-background: var(--atr-selected, rgba(var(--atr-hi), 0.10)) !important;',
    '}'
  ]
}

// The skin, as the host theme's tokens (menus, dialogs, inputs). ONE set for
// every look, because every look reads the same skin: Gruvbox is only the name
// of the preset the skin starts from. Deriving these from SKIN is also what
// makes a Custom palette reach the app's own menus, which used to stay gruvbox
// green under any picture.
//
// `sidebarBackground` is transparent on purpose: the sessions panel paints
// itself from the skin (portalCss).
const skinGrounds = (set = SKIN) => {
  const a = (hex, alpha) => `rgba(${hexTriple(hex)}, ${alpha})`
  return {
    background: a(set.ground, 0.88), foreground: set.ink,
    card: a(set.cardTint, 0.96), cardForeground: set.ink,
    muted: a(set.cardTint, 0.80), mutedForeground: set.quiet,
    popover: a(set.deeper, 0.98), popoverForeground: set.ink,
    primary: set.accent, primaryForeground: set.deeper,
    secondary: a(set.cardTint, 0.90), secondaryForeground: set.ink2,
    accent: set.accent, accentForeground: set.deeper,
    border: set.edge, input: a(set.cardTint, 0.95),
    ring: set.accent, destructive: destructiveFor(set), destructiveForeground: set.deeper,
    sidebarBackground: 'transparent', sidebarBorder: set.edge,
    userBubble: a(set.bubbleTint, 0.95), userBubbleBorder: set.edge
  }
}

// The pane material comes from the skin's ground and bubble tints, so every
// Atrium surface (sidebar cards, snippet cards, composer) is one material.
// The ink ramp follows the skin's own two ink levels.
const skinMaterial = () => ({
  tint: hexRgb(SKIN.ground),
  tintHi: hexRgb(SKIN.bubbleTint),
  // Four tiers, and every one of them is a named skin value, so a Custom
  // palette can set its own ramp and the shipped gruvbox one is reproduced
  // exactly. The shape is [text, quiet, faint, quiet]: the shipped look put
  // fg2 in the faint tier and fg1 again in the last, and `ink2` in the fourth
  // slot is what the theme file's readme has always meant by "quiet text".
  ink: [hexRgb(SKIN.ink), hexRgb(SKIN.ink2), hexRgb(SKIN.ink3), hexRgb(SKIN.ink2)],
  night: 0.2,
  accent: SKIN.accent
})

// The painting as the ground. The scrim is what makes the glass tinted rather
// than clear: it drops the picture's peak brightness so the panels above it can
// stay translucent without letting a highlight sit under a line of prose.
const pictureLayers = () => [
  'html::before {',
  "  content: ''; position: fixed; inset: 0; z-index: -1; pointer-events: none;",
  ...pictureBackground(skinImage()),
  '}',
  'body::before { content: none; }'
]
// The picture's declarations, shared with the reading-focus layer (§1, Reading
// focus) so its blurred copy sits under exactly the same scrims, fit and
// position, and the two layers cannot drift apart. `above` are extra layers
// painted over the scrims.
const pictureBackground = (image, above = [], set = SKIN) => {
  const scrim = skinNumber(set.scrim, 0.44)
  // A light palette leaves the picture as painted: no grain, and a scrim only if
  // one is asked for (every light preset has none).
  const grain = !isPaleSkin(set)
  return [
    '  background-image:',
    ...above.map(layer => `    ${layer},`),
    // left: the sidebar's column of small text sits over the dress and the
    // sunlit grass; top/bottom: titlebar and composer edges.
    // fine grain: dark gradients over 8-bit colour step visibly; a faint
    // noise breaks the steps up so the falloff reads as a smooth curve
    ...(grain ? [`    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0.06 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"),`] : []),
    // one soft vignette (eased, many stops) + one even scrim: no ramps that end
    // in a visible line
    `    radial-gradient(125% 115% at 50% 42%, rgba(${hexTriple(SKIN.deeper)}, 0) 0%, rgba(${hexTriple(SKIN.deeper)}, ${(scrim * 0.10).toFixed(3)}) 35%, rgba(${hexTriple(SKIN.deeper)}, ${(scrim * 0.32).toFixed(3)}) 55%, rgba(${hexTriple(SKIN.deeper)}, ${(scrim * 0.62).toFixed(3)}) 72%, rgba(${hexTriple(SKIN.deeper)}, ${(scrim * 0.90).toFixed(3)}) 88%, rgba(${hexTriple(SKIN.deeper)}, ${(scrim * 1.05).toFixed(3)}) 100%),`,
    `    linear-gradient(rgba(${hexTriple(SKIN.deeper)}, ${(scrim * 0.70).toFixed(3)}), rgba(${hexTriple(SKIN.deeper)}, ${(scrim * 0.70).toFixed(3)})),`,
    // The artwork itself, inline. It used to ride a custom property (--atr-pic)
    // so that a swap touched one small <style> instead of re-emitting this
    // sheet. That reason died with the sky: the sheet is now rebuilt whenever a
    // look changes, which is exactly when a picture changes too.
    //
    // Inline is also the only thing that works. Chromium refuses to store a
    // custom property whose value exceeds 2 MiB, and it does so silently: the
    // declaration is dropped, var() falls through to its fallback, and the
    // shipped painting is what you see. Two of the pictures in use (a 2.3 MB
    // PNG and a 3.4 MB JPEG) sat over that line and could never be applied,
    // while every smaller one worked. background-image has no such limit.
    `    ${cssUrl(image)};`,
    `  background-size: ${[...above.map(() => 'cover'), ...(grain ? ['160px 160px'] : []), 'cover', 'cover', SKIN.fit === 'contain' ? 'contain' : 'cover'].join(', ')};`,
    `  background-position: ${[...above.map(() => 'center'), ...(grain ? ['0 0'] : []), 'center', 'center', `${skinNumber(SKIN.posX, 46)}% ${skinNumber(SKIN.posY, 45)}%`].join(', ')};`,
    `  background-repeat: ${[...above.map(() => 'no-repeat'), ...(grain ? ['repeat'] : []), 'no-repeat', 'no-repeat', 'no-repeat'].join(', ')};`,
    `  background-color: ${SKIN.deeper};`
  ]
}

// A picture change invalidates the cached sample grid the reply-panel solver
// reads, and the sheet that paints the background. There is no longer a
// separate style element for the picture: it is part of the sheet itself, so a
// multi-megabyte data URL lives in exactly one place.
const ensurePictureStyle = () => {
  pictureRevision += 1
  document.getElementById('atr-picture')?.remove()
}

// The image changes rarely; decode a small source grid once, then crop it to
// the reading column when the existing material rewrite asks for samples.
let pictureReady = () => {}
let pictureRevision = 0
let pictureSource = null
let pictureSourceUrl = ''
let pictureRequestUrl = ''
const preparePictureBackdrop = url => {
  // Returning to the cached picture must also invalidate a different pending
  // decode, or its late callback replaces the picture we just switched to.
  if (url === pictureSourceUrl) { pictureRequestUrl = url; return }
  if (url === pictureRequestUrl || typeof Image === 'undefined') return
  pictureRequestUrl = url
  const image = new Image()
  image.crossOrigin = 'anonymous'
  image.onload = () => {
    if (pictureRequestUrl !== url) return
    try {
      const canvas = document.createElement('canvas'), scale = Math.min(1, 64 / Math.max(image.naturalWidth, image.naturalHeight))
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      pictureSource = { url, width: image.naturalWidth, height: image.naturalHeight, pixels: ctx.getImageData(0, 0, canvas.width, canvas.height), gridWidth: canvas.width, gridHeight: canvas.height }
      pictureSourceUrl = url
      pictureReady(url)
    } catch {
      pictureSource = { url, failed: true }
      pictureSourceUrl = url
      pictureReady(url)
    }
  }
  image.onerror = () => {
    if (pictureRequestUrl !== url) return
    pictureSource = { url, failed: true }
    pictureSourceUrl = url
    pictureReady(url)
  }
  image.src = url
}

// ── The chat layer (html::after) ─────────────────────────────────────────────
// Reading focus is the one thing that softens the picture behind a
// conversation. A look used to carry a blur of its own on the same layer, but
// the two overlapped (the stronger blur won, so the look's often did nothing),
// and it was the setting nobody could predict. This is the one set of numbers
// both the sheet and the panel solver read. `chrome` is kept in the signature
// so the callers read the same as before; the layer does not depend on it.
const chatGlass = (backdrop, chrome) => {
  const level = backdrop ? focusLevel() : READING_FOCUS.off
  const focus = level.blur > 0 || level.scrim > 0 || level.band > 0 || level.saturate !== 1 || level.brightness !== 1
  return {
    focus,
    blur: focus ? level.blur : 0,
    saturate: focus ? level.saturate : 1,
    // A light set's focus does not darken: its scrim lightens toward the ground,
    // and dimming the picture first would only fight it.
    brightness: focus && !isPaleSkin() ? level.brightness : 1,
    scrim: focus ? level.scrim : 0,
    band: focus ? level.band : 0
  }
}
const focusParams = g => [g.blur, g.saturate.toFixed(3), g.brightness.toFixed(3), toningSet().deeper, SKIN.fit].join('|')

// Reading focus paints a copy of the picture that is blurred once, on a canvas,
// rather than asking for a live backdrop-filter. The live filter is a
// full-window compositor pass on every scroll, and Reading focus is on by default, so it must cost nothing per frame. A
// blurred picture also loses nothing at low resolution, so the copy is small:
// at most FOCUS_PICTURE_MAX on its long side, a JPEG of tens of kilobytes held
// in memory and never stored.
//
// The copy can fail where the canvas refuses to export (a picture the renderer
// treats as cross-origin). The layer then falls back to the live filter, so the
// setting still works, at the old cost.
const FOCUS_PICTURE_MAX = 1280
let focusPicture = { src: '', params: '', url: '' }
let focusRequest = { src: '', params: '' }
let focusPictureReady = () => {}
const focusPictureFor = g => (focusPicture.src === skinImage() && focusPicture.params === focusParams(g) ? focusPicture.url : '')
const blurPicture = (image, g) => {
  const nw = image.naturalWidth, nh = image.naturalHeight
  if (!nw || !nh) return ''
  const scale = Math.min(1, FOCUS_PICTURE_MAX / Math.max(nw, nh))
  const w = Math.max(1, Math.round(nw * scale)), h = Math.max(1, Math.round(nh * scale))
  // The blur is asked for in window pixels; on the canvas it is scaled by how
  // much the fitted picture is enlarged or reduced in this window.
  const vw = Math.max(1, window.innerWidth || 1), vh = Math.max(1, window.innerHeight || 1)
  const fitted = SKIN.fit === 'contain' ? Math.min(vw / nw, vh / nh) : Math.max(vw / nw, vh / nh)
  const radius = g.blur * scale / fitted
  // A canvas blur pulls transparent black in at the edges, which paints a dark
  // frame round the window. The picture's outermost rows and columns are
  // stretched into a margin first, so the edge blurs into itself.
  const m = Math.ceil(radius * 2) + 1
  const pad = document.createElement('canvas')
  pad.width = w + 2 * m
  pad.height = h + 2 * m
  const p = pad.getContext('2d')
  // Transparent pixels show the look's deepest ground, as they do on screen.
  p.fillStyle = toningSet().deeper
  p.fillRect(0, 0, pad.width, pad.height)
  p.drawImage(image, m, m, w, h)
  p.drawImage(pad, m, m, 1, h, 0, m, m, h)
  p.drawImage(pad, m + w - 1, m, 1, h, m + w, m, m, h)
  p.drawImage(pad, 0, m, pad.width, 1, 0, 0, pad.width, m)
  p.drawImage(pad, 0, m + h - 1, pad.width, 1, 0, m + h, pad.width, m)
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const o = out.getContext('2d')
  o.filter = `${radius > 0.3 ? `blur(${radius.toFixed(2)}px) ` : ''}saturate(${g.saturate}) brightness(${g.brightness})`
  o.drawImage(pad, -m, -m)
  return out.toDataURL('image/jpeg', 0.86)
}
const prepareFocusPicture = (url, g) => {
  const params = focusParams(g)
  if (focusPicture.src === url && focusPicture.params === params) return
  if (focusRequest.src === url && focusRequest.params === params) return
  if (typeof Image === 'undefined' || typeof document === 'undefined') return
  const request = { src: url, params }
  focusRequest = request
  const finish = out => {
    if (focusRequest !== request) return
    focusPicture = { src: url, params, url: out }
    focusPictureReady()
  }
  const image = new Image()
  image.crossOrigin = 'anonymous'
  image.onload = () => {
    if (focusRequest !== request) return
    let out = ''
    try { out = blurPicture(image, g) } catch {}
    finish(out)
  }
  image.onerror = () => finish('')
  image.src = url
}

// The layer itself. It exists on every view while Reading focus is on, and is
// only opaque in a conversation, so opening a chat fades the picture back
// rather than cutting to it. The fade rides the motion tokens (§5b), so the
// App animations switch and the system's reduced-motion setting make it
// instant.
const chatLayerCss = g => {
  if (!g.focus) return []
  const set = toningSet()
  const deeper = hexTriple(set.deeper)
  // Reading focus's even scrim, over the blurred copy.
  const above = []
  if (g.scrim > 0) above.push(`linear-gradient(rgba(${deeper}, ${g.scrim}), rgba(${deeper}, ${g.scrim}))`)
  const blurred = focusPictureFor(g)
  const out = [
    'html::after {',
    "  content: ''; position: fixed; inset: 0; z-index: -1; pointer-events: none;",
    '  opacity: 0;',
    // The longest beat, so Motion off and reduced-motion still make it instant.
    '  transition: opacity var(--atr-t-3, 200ms) var(--atr-ease, ease);',
    // The blurred copy, under the same scrims, fit and position as the picture.
    ...(blurred
      ? pictureBackground(blurred, above, set)
      : [`  background-image: ${above.length ? above.join(', ') : 'none'};`]),
    '}',
    "html[data-atr-chat='1']::after {",
    '  opacity: 1;',
    // The copy has not been made yet, or cannot be: filter the picture live.
    ...(blurred ? [] : [`  backdrop-filter: blur(${g.blur}px) saturate(${g.saturate}) brightness(${g.brightness});`]),
    '}'
  ]
  // The band sits on the transcript's own scroll box, which spans the chat
  // pane, so it centres on the pane rather than the window and stays put while
  // the transcript scrolls. It is only a background image: the box's own
  // colour and everything in it are left as the app paints them.
  if (g.band > 0) out.push(
    "html[data-atr-chat='1'] [data-slot='aui_thread-viewport'] {",
    `  background-image: linear-gradient(90deg, rgba(${deeper}, 0) calc(50% - 38rem), rgba(${deeper}, ${g.band}) calc(50% - 25rem), rgba(${deeper}, ${g.band}) calc(50% + 25rem), rgba(${deeper}, 0) calc(50% + 38rem));`,
    '}'
  )
  return out
}

// `all` returns every grid cell instead of their mean: the stage veil is solved
// against the brighter patches too, since bare prose has no panel to even them.
const pictureBackdrop = (bounds, filtered = true, all = false) => {
  const source = pictureSource
  if (!source || source.url !== skinImage() || source.failed) return [[0, 0, 0], [255, 255, 255]]
  const width = Math.max(1, window.innerWidth || 1), height = Math.max(1, window.innerHeight || 1)
  const fallback = { left: (width - Math.min(width, 736)) / (2 * width), top: 0, right: (width + Math.min(width, 736)) / (2 * width), bottom: 1 }
  const region = bounds && ['left', 'top', 'right', 'bottom'].every(key => Number.isFinite(bounds[key])) ? bounds : fallback
  const left = Math.max(0, Math.min(1, region.left)) * width, top = Math.max(0, Math.min(1, region.top)) * height
  const right = Math.max(0, Math.min(1, region.right)) * width, bottom = Math.max(0, Math.min(1, region.bottom)) * height
  if (right <= left || bottom <= top) return [[0, 0, 0], [255, 255, 255]]
  const scale = SKIN.fit === 'contain'
    ? Math.min(width / source.width, height / source.height)
    : Math.max(width / source.width, height / source.height)
  const drawnWidth = source.width * scale, drawnHeight = source.height * scale
  const offsetX = (width - drawnWidth) * skinNumber(SKIN.posX, 46) / 100
  const offsetY = (height - drawnHeight) * skinNumber(SKIN.posY, 45) / 100
  // Reading focus tones a conversation's picture with the set chatLayerCss uses.
  const glass = chatGlass(true, filtered)
  const chat = glass.focus && document.documentElement.dataset.atrChat === '1'
  const set = chat ? toningSet() : SKIN
  const pixels = source.pixels.data, samples = [], deeper = hexRgb(set.deeper)
  const scrim = skinNumber(set.scrim, 0.31)
  const blend = (a, b, t) => [0, 1, 2].map(i => a[i] * (1 - t) + b[i] * t)
  // Reading focus lives on html::after (chatGlass). Its blurred copy carries the
  // saturation and brightness in the picture itself, under the scrims, while
  // the live filter applies them over the scrims; the order is modelled as
  // painted, and the blur itself barely moves the mean this solver reads.
  const baked = chat && Boolean(focusPictureFor(glass))
  const filterRgb = rgb => {
    const luma = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722
    return rgb.map(v => Math.max(0, Math.min(255, (luma + (v - luma) * glass.saturate) * glass.brightness)))
  }
  const applyBackdrop = (rgb, sx, sy) => {
    // Transparent image pixels reveal the CSS background color before either scrim.
    if (rgb.length > 3) rgb = blend(rgb, deeper, 1 - rgb[3] / 255)
    if (baked) rgb = filterRgb(rgb)
    const nx = (sx / width - 0.5) / 1.25, ny = (sy / height - 0.42) / 1.15
    const radius = Math.hypot(nx, ny)
    const stops = [[0, 0], [.35, .10], [.55, .32], [.72, .62], [.88, .90], [1, 1.05]]
    let falloff = stops[stops.length - 1][1]
    for (let i = 1; i < stops.length; i += 1) if (radius <= stops[i][0]) {
      const t = (radius - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])
      falloff = stops[i - 1][1] * (1 - t) + stops[i][1] * t
      break
    }
    // CSS stacks the radial and linear picture scrims before the chat backdrop filter.
    const alpha = 1 - (1 - scrim * falloff) * (1 - scrim * 0.70)
    rgb = blend(rgb, deeper, Math.min(1, alpha))
    if (chat && !baked) rgb = filterRgb(rgb)
    // Reading focus's even scrim, then its band. The band is full strength
    // across the sampled column, which is narrower than the band's flat middle.
    if (chat && glass.scrim > 0) rgb = blend(rgb, deeper, glass.scrim)
    if (chat && glass.band > 0) rgb = blend(rgb, deeper, glass.band)
    return rgb
  }
  const sampleAt = (sx, sy) => {
    const ix = (sx - offsetX) / drawnWidth * source.gridWidth, iy = (sy - offsetY) / drawnHeight * source.gridHeight
    let rgba = [...deeper, 255]
    if (ix >= 0 && iy >= 0 && ix < source.gridWidth && iy < source.gridHeight) {
      const index = (Math.floor(iy) * source.gridWidth + Math.floor(ix)) * 4
      rgba = [pixels[index], pixels[index + 1], pixels[index + 2], pixels[index + 3]]
    }
    return applyBackdrop(rgba, sx, sy)
  }
  // A uniform screen grid estimates the local mean, including `contain`
  // letterbox. Extrema from a whole viewport made night glows at the edge
  // trigger a wash over otherwise readable prose in the reading column.
  for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) {
    samples.push(sampleAt(left + (x + 0.5) * (right - left) / 16, top + (y + 0.5) * (bottom - top) / 16))
  }
  return all ? samples : [replyMean(samples)]
}

// ── Refinement pass ────────────────────────────────────────────────────────
// The audit found ten different corner radii, ten font sizes, three border
// colours that were not ours, and every message group 16px wider than the column
// it sits in. This layer puts the app on one scale: four radii, one border
// colour, one hover, one focus ring, and prose that cannot overflow.
const polishCss = () => [
  // The app's ink tiers were landing on values that read as invisible against
  // this ground: secondary computed to rgb(33 3 25) (1.09:1) and quaternary to
  // 36% ink (1.01:1). Pane-tab labels, timestamps and session subtitles were
  // effectively black on black. `html:root` outranks whatever sets them later.
  'html:root {',
  // !important because the app writes these tokens inline on <html> when it
  // applies a theme, and inline declarations otherwise beat any stylesheet.
  `  --ui-text-primary: ${SKIN.ink} !important;`,
  `  --ui-text-secondary: ${SKIN.ink2} !important;`,
  `  --ui-text-tertiary: ${SKIN.quiet} !important;`,
  `  --ui-text-quaternary: ${SKIN.ink4} !important;`,
  '}',
  // `--atr-` is the app's namespace too: it ships its own --atr-ink-2, which is
  // rgb(33 3 25) — near-black. Every rule of ours that said
  // var(--atr-ink-2, #d5c4a1) got the app's value instead of the fallback, which
  // is why pane-tab labels and timestamps stayed invisible. Reclaim the ramp.
  'html:root {',
  `  --atr-ink-0: ${SKIN.ink} !important;`,
  `  --atr-ink-1: ${SKIN.ink2} !important;`,
  `  --atr-ink-2: ${SKIN.ink2} !important;`,
  `  --atr-ink-3: ${SKIN.ink3} !important;`,
  '}',
  ':root {',
  // One ladder, four steps: chip 4, control/row/well 8, card 12, sheet 16.
  // `--atr-corner-scale` is set by cornerCss where the corners are continuous.
  '  --atr-r-1: calc(4px * var(--atr-corner-scale, 1));',
  '  --atr-r-2: calc(8px * var(--atr-corner-scale, 1));',
  '  --atr-r-3: calc(12px * var(--atr-corner-scale, 1));',
  '  --atr-r-4: calc(16px * var(--atr-corner-scale, 1));',
  '  --atr-r-chip: var(--atr-r-1);',
  '  --atr-r-control: var(--atr-r-2);',
  '  --atr-r-card: var(--atr-r-3);',
  // The app's utility radii are computed from `--radius-scalar`, pinned to .2
  // by its own base sheet: `rounded-xl` was 3.2px, `rounded-lg` 2.4px, while
  // Atrium drew 8-16px surfaces beside them. That is why a command well, a
  // menu and the sheet around them never read as one family. One scalar puts
  // every Tailwind radius on the same scale as the tokens below (before the
  // corner scale):
  //   rounded-sm 6px · rounded-md 7.5px · rounded-lg 9px · rounded-xl 12px
  //   rounded-2xl 18px · rounded-3xl 24px
  '  --radius-scalar: calc(.75 * var(--atr-corner-scale, 1));',
  // No explicit --radius-sm/md/lg overrides: the app's base sheet already
  // derives those from the scalar, and re-declaring them (8/12/6) made
  // rounded-lg tie rounded-xl at 12. The scalar alone gives the scale above;
  // --radius stays as the app's standalone base token.
  '  --radius: calc(12px * var(--atr-corner-scale, 1));',
  // Atrium's two surface aliases: cards/floating lists, and sheets.
  '  --atr-radius: var(--atr-r-3);',
  '  --atr-radius-lg: var(--atr-r-4);',
  // The painting's edge is a green hairline.
  `  --atr-hair: rgba(${hexTriple(SKIN.edge)}, 0.55);`,
  '  --atr-selected: color-mix(in srgb, var(--atr-accent, #fe8019) 14%, transparent);',
  '  --atr-ease: cubic-bezier(0.2, 0, 0, 1);',
  '}',

  // One radius per role inside a message: cards and code are surfaces, chips are
  // inline. The redesign keeps its own control radii, which its rows, chips and
  // segmented controls are drawn around.
  "[data-slot='aui_message'] :is(pre, table),",
  "[data-slot='aui_message'] :is(.rounded-lg, .rounded-xl, .rounded-2xl) {",
  '  border-radius: var(--atr-r-card) !important;',
  '}',
  "[data-slot='aui_message'] :not(pre) > code {",
  '  border-radius: var(--atr-r-chip) !important;',
  '}',

  // One hairline colour everywhere a border is drawn by the app, so dividers
  // stop being three different greys.
  // `[class]` is here to outrank Tailwind's own class-level !important
  // declarations (border-white/5 and friends), which otherwise win on
  // specificity no matter how early this sheet is injected.
  // ...but never on an edge the app meant to be invisible: re-colouring
  // border-transparent drew a box around every nav row in Settings and the sidebar.
  "html body :is(div, span, button, a, li, table, th, td, input, textarea, select, section, header, footer, aside, nav)[class]:not([class*='border-transparent']):not([class*='border-destructive']):not([class*='border-red']) {",
  '  border-color: var(--atr-hair) !important;',
  '}',
  // the accent is for state, not decoration: a focused control keeps its ring
  ':focus-visible {',
  '  border-color: color-mix(in srgb, var(--atr-accent, #fe8019) 55%, transparent) !important;',
  '}',

  // Focus is visible, consistent, and only on keyboard focus.
  ':focus-visible {',
  '  outline: 2px solid color-mix(in srgb, var(--atr-accent, #fe8019) 70%, transparent);',
  '  outline-offset: 2px;',
  '}',

  // One hover, one duration. The app animates some rows and snaps others.
  "button, [role='button'], [role='tab'], [role='option'], [role='menuitem'] {",
  '  transition: background-color 120ms var(--atr-ease), color 120ms var(--atr-ease), border-color 120ms var(--atr-ease);',
  '}',
  "@media (prefers-reduced-motion: reduce) {",
  "  button, [role='button'], [role='tab'], [role='option'] { transition: none !important; }",
  '}',

  // Scrollbars: thin, tinted, no full-width gutter.
  '::-webkit-scrollbar { width: 10px; height: 10px; }',
  '::-webkit-scrollbar-track { background: transparent; }',
  '::-webkit-scrollbar-thumb {',
  '  background: color-mix(in srgb, var(--atr-ink-3, #a89984) 26%, transparent);',
  '  border: 3px solid transparent;',
  '  border-radius: 999px;',
  '  background-clip: content-box;',
  '}',
  '::-webkit-scrollbar-thumb:hover {',
  '  background: color-mix(in srgb, var(--atr-ink-3, #a89984) 44%, transparent);',
  '  background-clip: content-box;',
  '}',

  // ── Prose: rhythm, and nothing overflowing the column ────────────────────
  "[data-slot='aui_thread-content'] :is(p, li, td, th, h1, h2, h3, h4, blockquote) {",
  '  overflow-wrap: anywhere;',
  '}',
  "[data-slot='aui_thread-content'] p { margin-block: 0.7em !important; }",
  "[data-slot='aui_thread-content'] :is(h1, h2, h3, h4) {",
  '  letter-spacing: -0.011em;',
  '  margin-block: 1.15em 0.5em;',
  '  line-height: 1.3;',
  '}',
  "[data-slot='aui_thread-content'] :is(ul, ol) { padding-inline-start: 2.4em; margin-block: 0.6em; }",
  "[data-slot='aui_thread-content'] li { margin-block: 0.22em !important; }",
  "[data-slot='aui_thread-content'] li::marker { color: var(--atr-ink-3, #a89984); }",
  "[data-slot='aui_thread-content'] hr {",
  '  border: 0; border-top: 1px solid var(--atr-hair); margin-block: 1.4em;',
  '}',
  "[data-slot='aui_thread-content'] blockquote {",
  '  border-inline-start: 2px solid var(--atr-hair);',
  '  padding-inline-start: 0.9em;',
  '  margin-inline: 0;',
  '  color: var(--atr-ink-2, #d5c4a1);',
  '}',
  "[data-slot='aui_thread-content'] a {",
  '  text-underline-offset: 2px;',
  '  text-decoration-thickness: 1px;',
  '  text-decoration-color: color-mix(in srgb, currentColor 45%, transparent);',
  '}',
  "[data-slot='aui_thread-content'] a:hover { text-decoration-color: currentColor; }",
  "[data-slot='aui_thread-content'] img { max-width: 100%; border-radius: var(--atr-r-control); }",

  // Code: one padding, one radius, one border, tabular figures in blocks.
  "[data-slot='aui_thread-content'] pre {",
  '  padding: 12px !important;',
  '  border-radius: var(--atr-r-card) !important;',
  '  border: 1px solid var(--atr-hair) !important;',
  '  line-height: 1.55 !important;',
  '  font-variant-numeric: tabular-nums;',
  '}',
  // A code card already has an edge and a fill. react-shiki nests its own pre
  // inside the wrapper pre, and both matched the rule above, so the inner one
  // drew a second border and fill inside the wrapper's padding — the
  // upside-down U-shaped seam around the code. The card is the surface; a pre
  // inside it is content, not a second surface.
  "[data-slot='aui_thread-content'] [data-slot='code-card'] pre {",
  '  border: 0 !important;',
  '  border-radius: 0 !important;',
  '  padding: 2rem 12px 12px !important;',
  '}',
  "[data-slot='aui_thread-content'] [data-slot='code-card'] pre pre {",
  '  padding: 0 !important;',
  '  background: transparent !important;',
  '}',
  "[data-slot='aui_thread-content'] :not(pre) > code {",
  '  padding: 0.12em 0.36em;',
  '  font-size: 0.92em;',
  '}',
  // A code card already has an edge and a fill. react-shiki nests its own
  // <pre class="shiki"> inside the wrapper <pre>, and both matched the rule
  // above, so the inner one drew its own border and fill inside the wrapper's
  // padding — the upside-down U-shaped seam around the code. The card is the
  // surface; a pre inside it is content, not a second surface.
  "[data-slot='aui_thread-content'] [data-slot='code-card'] pre {",
  '  border: 0 !important;',
  '  border-radius: 0 !important;',
  '}',
  "[data-slot='aui_thread-content'] [data-slot='code-card'] pre pre {",
  '  padding: 0 !important;',
  '  background: transparent !important;',
  '}',
  // The code card floats its copy chip over the block's top-right corner (20px
  // tall, 6px down). The block's own padding puts the first line underneath it,
  // so a long line runs behind the chip. Reserve the band the chip sits in.
  "[data-slot='aui_thread-content'] [data-slot='code-card'] pre {",
  '  padding-top: 2rem !important;',
  '}',

  // Tables scroll instead of pushing the column wide.
  "[data-slot='aui_thread-content'] table {",
  '  border-collapse: collapse;',
  '  width: 100%;',
  '  display: block;',
  '  overflow-x: auto;',
  '}',
  "[data-slot='aui_thread-content'] :is(th, td) {",
  '  padding: 6px 10px;',
  '  border-bottom: 1px solid var(--atr-hair);',
  '  text-align: start;',
  '}',
  "[data-slot='aui_thread-content'] th {",
  '  font-weight: 600;',
  '  color: var(--atr-ink-1, #ebdbb2);',
  '}',

  // The 16px overflow: message groups are flex children that refuse to shrink.
  "[data-slot='aui_message-group'], [data-slot='aui_turn-pair'],",
  "[data-slot='aui_message-group'] > *, [data-slot='aui_turn-pair'] > * {",
  '  max-width: 100% !important;',
  '  min-width: 0 !important;',
  '}',

  // No orange or yellow text, anywhere: the app's accent-coloured text
  // utilities, spinners and time stamps all fall back to the ink ramp.
  "html body :is([class*='text-(--ui-accent)'], [class*='text-(--accent)'], [class*='text-primary']:not([class*='text-primary-foreground']), [class*='text-amber'], [class*='text-yellow'], [class*='text-orange'], [class*='text-(--theme-primary)'], .glyph-spinner, .glyph-spinner *) { color: var(--atr-ink-2, #cdc4b4) !important; }",
  "html body time { color: var(--atr-ink-3, #a8a092) !important; }",
  // unread badge and tab dots: no orange
  "[role='tab'][data-tree-tab] [class*='rounded-full'][class*='bg-'] { background: var(--atr-ink-2, #cdc4b4) !important; }",
  // focus: a soft cream ring, never the orange accent; the composer gets none
  "html body :focus-visible { outline: 1.5px solid rgba(var(--atr-hi), 0.38) !important; outline-offset: 2px; border-color: rgba(var(--atr-hi), 0.28) !important; }",
  "html body :is([data-slot='composer-rich-input'], [data-slot^='composer'] textarea, [data-slot^='composer'] [contenteditable='true'], [data-slot^='composer'] input):is(:focus, :focus-visible) { outline: none !important; box-shadow: none !important; border-color: transparent !important; }",
  "html body [data-slot='composer-surface']:focus-within { box-shadow: inset 0 0 0 1px rgba(var(--atr-hi), 0.16), var(--atr-lift, 0 8px 24px rgba(0,0,0,.3)) !important; }",
  // The composer's backing div paints `--composer-fill`, which the app mixes out
  // of --dt-card; in a light host theme that resolves to near-white, so
  // the bar read as a lighter material than the cards beside it. Give it the same
  // glass every other surface wears, in every phase — the night branch below only
  // ever covered the dark hours.
  ":is([data-slot='composer-root'], [data-slot='composer-surface'], [class~='group/composer-surface']) {",
  '  --composer-fill: color-mix(in srgb, var(--atr-tint) 88%, transparent) !important;',
  '}',
  ":is([data-slot='composer-surface'], [class~='group/composer-surface']) > div:first-child,",
  ":is([data-slot='composer-surface'], [class~='group/composer-surface']) [class*='composerInputBacking'] {",
  '  background: color-mix(in srgb, var(--atr-tint) 88%, transparent) !important;',
  '}',
  // The status bar is app chrome at the window's foot; untouched it paints the
  // theme's opaque surface and cuts a pale band across the picture.
  "[data-slot='statusbar'] {",
  '  background: color-mix(in srgb, var(--atr-tint) 74%, transparent) !important;',
  '  backdrop-filter: var(--atr-frost) !important;',
  '}',
  // The composer and your own messages wear the gruvbox glass, the material
  // every other surface wears (--atr-glass): a plain white wash over the
  // painting reads as a different, lighter thing than the cards beside it.
  ...[
    // Inset rings only. A `0 10px 30px` drop shadow here outranked the
    // inset-only lift every other card wears and spread a dark band 30px
    // round the bar, which read as a tinted box behind it.
    "html body div[data-slot='composer-surface'][data-slot][class] { background: linear-gradient(var(--atr-m-comp-a), var(--atr-m-comp-b)) !important; backdrop-filter: blur(18px) saturate(1.25) brightness(1.08) !important; box-shadow: inset 0 1px 0 rgba(var(--atr-hi), 0.07), inset 0 0 0 1px rgba(var(--atr-hi), 0.06) !important; }",
    "html body :is(.composer-human-message, [class*='composer-human-message']):not(.composer-human-message-container) { background: linear-gradient(var(--atr-m-bub-a), var(--atr-m-bub-b)) !important; box-shadow: inset 0 1px 0 rgba(var(--atr-hi), 0.07), inset 0 0 0 1px rgba(var(--atr-hi), 0.06), 0 6px 20px rgba(0, 0, 0, 0.16) !important; border-color: transparent !important; }",
  ],
  // Two text roles still resolved to a colour the theme never chose — the pane
  // tab label and the sidebar timestamps both computed to rgb(33 3 25), which is
  // 1.1:1 on this ground. Named explicitly rather than guessed at the token.
  "[data-slot='pane-tab'] :is(span, div) {",
  '  color: var(--atr-ink-2, #d5c4a1) !important;',
  '}',
  "[data-slot='pane-tab']:is([aria-selected='true'], [data-active='true']) :is(span, div) {",
  '  color: var(--atr-ink-0, #fbf1c7) !important;',
  '}',
  "[data-slot='sidebar'] time, time[tooltip-trigger] {",
  '  color: var(--atr-ink-3, #a89984) !important;',
  '}',

  "[role='tab'][data-tree-tab]:not([data-slot='pane-tab']) :is(span, div) {",
  '  text-overflow: ellipsis;',
  '}',

  // Floating surfaces: menus, dialogs, popovers and tooltips share one radius
  // and one shadow, instead of each carrying its own.
  ":is([role='menu'], [role='dialog'], [role='listbox'], [role='tooltip'], [data-slot*='popover']) {",
  '  border-radius: var(--atr-r-card) !important;',
  '}',
  ":is([role='tooltip']) {",
  '  border-radius: calc(6px * var(--atr-corner-scale, 1)) !important;',
  '  padding: 4px 8px !important;',
  '  font-size: 11px !important;',
  '}',
  ":is([role='menu'], [role='dialog'], [role='listbox']) {",
  '  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.42), 0 2px 6px rgba(0, 0, 0, 0.28) !important;',
  '}',
]

// Adorned fields have one visual owner: the wrapper, never the inner input.
// SearchField currently has no data-slot; its field-sizing utility identifies
// the shared component without tying the fix to radio, placeholder or locale.
const groupedFieldCss = () => {
  const group = ":is([data-slot='input-group'], [data-slot='command-input-wrapper'], :is(span, div):has(> input[role='searchbox']), :is(span, div):has(> input[class*='field-sizing:content']))"
  return [
    // Include the focused states and wrapper class to beat both the global
    // focus rule and dialog/overlay form styling, including !important fills.
    'html body ' + group + '[class] > input[class]:not([type=checkbox]):not([type=radio]):not([type=range]):not(:focus),',
    'html body ' + group + '[class] > input[class]:not([type=checkbox]):not([type=radio]):not([type=range]):is(:focus, :focus-visible) {',
    '  background: transparent !important;',
    '  border: 0 !important;',
    '  border-radius: 0 !important;',
    '  box-shadow: none !important;',
    '  outline: none !important;',
    '}',
    'html body ' + group + '[class]:has(> input:focus-visible) {',
    '  border-radius: var(--atr-r-control, 8px) !important;',
    '  outline: 1.5px solid rgba(var(--atr-hi, 255, 255, 255), 0.38) !important;',
    '  outline-offset: 2px;',
    '  box-shadow: none !important;',
    '}',
    // Keep the single focus boundary visible in Windows high contrast too.
    '@media (forced-colors: active) {',
    '  html body ' + group + '[class]:has(> input:focus-visible) { outline-color: Highlight !important; }',
    '}',
  ]
}

// How much the app's dark syntax colours are brightened inside a code block. Its
// comment grey is the faintest of them, and 1.1 is what keeps it over AA on the
// lightest shipped code ground (Gruvbox's).
const CODE_BLOCK = { lift: 1.1 }

// The dark halo behind prose suits light text only: under dark ink it smudges.
// The app marks a dark palette with `.dark`; `:where` keeps each rule's
// specificity what it was.
const IN_DARK = ':where(html.dark) '
// Whether the look's deepest ground can carry its text, which decides if code
// gets it as a ground. A palette whose sidebar runs against its chat would
// otherwise put dark code on dark.
const codeOnDeeper = () => replyContrast(hexRgb(SKIN.ink), hexRgb(SKIN.deeper)) >= REPLY_TARGET

// The prose layer wears the syntax side of gruvbox: headings are Title (bold
// green), links are Underlined (blue), inline code is Constant (purple) on
// bg0_hard, quotes are PreProc (aqua), hairlines are LineNr (bg4), selection is
// Visual (bg3). This is the half of the colorscheme a chat window actually uses.
const gruvboxTextCss = () => [
  // The soft-focus layer behind a conversation is Reading focus's alone
  // (chatLayerCss); a look no longer adds a blurred layer of its own here.
  `::selection { background: ${SKIN.edge} !important; color: ${SKIN.ink} !important; }`,
  // Title
  ":is([data-slot='aui_assistant-message-content'], [data-slot='aui_user-message-root'], [data-slot='user-message']) :is(h1, h2, h3, h4, h5, h6) {",
  '  color: var(--atr-ink-0, #fbf1c7) !important;',
  '}',
  // Underlined
  ":is([data-slot='aui_assistant-message-content'], [data-slot='aui_user-message-root'], [data-slot='user-message']) a {",
  `  color: ${SKIN.link} !important;`,
  '  text-decoration: underline !important;',
  `  text-decoration-color: rgba(${hexTriple(SKIN.link)}, 0.55) !important;`,
  '}',
  // Constant. Inline only: the code inside a block is the block's own text, and
  // tinting it painted every plain fence in the accent code colour.
  ":is([data-slot='aui_assistant-message-content'], [data-slot='aui_user-message-root'], [data-slot='user-message']) :is(:not(pre) > code, kbd, samp) {",
  `  color: ${SKIN.code} !important;`,
  `  border: 1px solid ${SKIN.edge} !important;`,
  ...(codeOnDeeper() ? [`  background: rgba(${hexTriple(SKIN.deeper)}, 0.78) !important;`] : []),
  '}',
  // String / Special in blocks: the fence keeps bg0_hard, the border is bg2
  ":is([data-slot='aui_assistant-message-content'], [data-slot='aui_user-message-root'], [data-slot='user-message']) pre {",
  `  border: 1px solid ${SKIN.edge} !important;`,
  `  color: ${SKIN.ink2} !important;`,
  ...(codeOnDeeper() ? [`  background: rgba(${hexTriple(SKIN.deeper)}, 0.9) !important;`] : []),
  '}',
  // PreProc
  ":is([data-slot='aui_assistant-message-content'], [data-slot='aui_user-message-root'], [data-slot='user-message']) blockquote {",
  `  border-left: 2px solid ${SKIN.quote} !important;`,
  `  color: ${SKIN.ink3} !important;`,
  '}',
  // LineNr
  ":is([data-slot='aui_assistant-message-content'], [data-slot='aui_user-message-root'], [data-slot='user-message']) hr {",
  `  border-color: ${SKIN.edge} !important;`,
  '}',
  // prose shadow: cheap insurance on the last translucent surface in the stack
  IN_DARK + ":is([data-slot='aui_assistant-message-content'], [data-slot='aui_user-message-root'], [data-slot='user-message'], [data-slot='assistant-message']) :is(p, li, td, th, dd, dt, figcaption) {",
  '  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.55), 0 2px 7px rgba(0, 0, 0, 0.38);',
  '}',
  "[data-slot='aui_intro'] :is(p, h1, h2, h3, [class*='wordmark']), " + IN_DARK + "[data-slot='statusbar'] {",
  '  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.50), 0 2px 7px rgba(0, 0, 0, 0.32);',
  '}',
  // The empty chat's words sit straight on the picture, which light mode leaves
  // untouched, so they keep the light ink and halo they have in dark mode.
  "html:not(.dark) [data-slot='aui_intro'] :is(p, h1, h2, h3, [class*='wordmark'], [class*='wordmark'] *) {",
  `  color: ${DARK_SET.ink} !important;`,
  '}',
  // The line under the wordmark is small, and nothing darkens the picture for it
  // in light mode, so its letters carry a tighter edge of their own.
  "html:not(.dark) [data-slot='aui_intro'] p {",
  '  text-shadow: 0 0 2px rgba(0, 0, 0, 0.95), 0 1px 3px rgba(0, 0, 0, 0.95), 0 0 8px rgba(0, 0, 0, 0.85) !important;',
  '}'
]

// Read by sheetCss, which stays a pure function of the switches. The looks
// differ only in which preset the skin holds, so the sheet needs to know which
// one is on screen for its comment header and nothing else.
let LOOK_MODE = 'gruvbox'
const setLookMode = mode => { LOOK_MODE = LOOK_IDS.includes(mode) ? mode : 'gruvbox' }

// ══ §2 REPLY PANELS (tone solver) ═══════════════════════════════════════

// ── Reply panels ───────────────────────────────────────────────────────────
// WHERE the backdrop is painted matters. A `body::before` layer sits in normal
// paint order and a positioned app shell can cover it. The document's own
// background on `html` is the one layer no app surface can cover, so the
// picture goes there, with the app's deliberately-translucent grounds sitting
// on top of it.
//
// The plugin owns its <style> elements rather than riding the theme's
// `customCSS`: one owner, one lifecycle (removed on unload and when the toggle
// is off), and no dependence on which theme is active.
// ── Reply legibility ───────────────────────────────────────────────────────
// CSS composites encoded sRGB channels; WCAG linearises the result, not the
// inputs. Solving that same pair avoids a guessed day/night opacity threshold.
const clamp01 = x => Math.max(0, Math.min(1, x))
const replyLuminance = rgb => rgb.reduce((sum, v, i) => {
  const s = clamp01(v / 255)
  return sum + (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i]
}, 0)
const replyContrast = (a, b) => {
  const x = replyLuminance(a), y = replyLuminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
const replyComposite = (ground, fill, alpha) => ground.map((v, i) => v + (fill[i] - v) * alpha)
const replyMean = samples => samples.reduce((mean, rgb) => mean.map((v, i) => v + rgb[i] / samples.length), [0, 0, 0])
const REPLY_TARGET = 4.5

// ── Panel tuning ───────────────────────────────────────────────────────────
// The wash used to be a pure legibility fallback: solved for REPLY_TARGET and
// absent (alpha 0) whenever the backdrop already passed AA. These dials make it
// a panel in its own right, exposed in Settings -> Hermes Atrium -> Conversation as
// five live sliders (PANEL_DEFAULTS seeds the stored values, so an existing
// install keeps the shipped look until a control is touched).
//
//   solid  the floor. A panel is never thinner than this, so a reply keeps a
//          readable card under it in every light. Raise for a more solid panel.
//   max    the ceiling the contrast solver may push to over a bright ground.
//   tone   how far the panel's tone steps away from the backdrop's brightness,
//          as a fraction of the way to white/black. A Custom look puts an
//          arbitrary picture behind the shell, so a fixed step can land exactly
//          on the backdrop's own tone and the panel vanishes; the step is
//          therefore measured against the sampled backdrop.
//   edge   the panel edge is held at least this visible (a contrast ratio)
//          against the backdrop it sits on, unless `tone`'s cap is reached.
//   pad    breathing room between the text and the panel's edge, in rem.
const PANEL_DEFAULTS = { solid: 0.85, max: 0.97, tone: 0.55, edge: 1.35, pad: 0.7 }
// Read live: `panelSettings` is an atom defined in §9's registration, and these
// helpers are only ever called from there, so a module-level copy keeps the
// pure functions below self-contained and testable in plain Node.
let panel = { ...PANEL_DEFAULTS }
const REPLY_MIN_ALPHA = () => panel.solid
const REPLY_MAX_ALPHA = () => Math.max(panel.solid, panel.max)
const REPLY_LIFT = () => panel.tone
const REPLY_SEPARATION = () => panel.edge
const REPLY_PAD = () => `${panel.pad}rem`
// The panel's own tone. Start from the pole of the tint/ink ramp that can carry
// the ink, then step away from the backdrop's brightness -- a card, not a
// thicker pane of the same light. The direction is chosen ONCE (whichever way
// the full step separates better), so a higher `edge` can never make the result
// less separated: legibility is a hard filter, separation is what is maximised.
//
// The light step goes toward `lift`, the look's own Edges colour, not toward
// white. Over a dark picture the step is always upward, and toward white it
// turned a near-black look's panels a flat grey that no colour in its palette
// could change. Toward the edge colour the panel stays in the look's own family,
// and a look whose edge is no lighter than its ground keeps its panels dark.
// Ink contrast is still checked at every step, so this never costs legibility.
// `forced` fixes the direction instead of choosing it (the redesign's light
// panel only ever lightens, see renderReplyGround).
const replyPanelTone = (ink, tint, samples, lift = [255, 255, 255], forced = null) => {
  // The opposite pole comes from the existing tint/ink ramp. Custom dark ink
  // needs the light end; reusing the normal dark glass would reduce contrast.
  const dark = replyContrast(ink, tint) >= REPLY_TARGET ? tint : ZF_INK.map(v => v * 0.1)
  // A light palette's own ground is its panel tone, as a dark palette's is, so a
  // cream look keeps cream panels. The near-white pole is for the rest.
  const pale = replyLuminance(tint) > replyLuminance(ink)
  const light = pale && replyContrast(ink, tint) >= REPLY_TARGET ? tint : replyComposite(tint, [255, 255, 255], 0.97)
  const base = replyContrast(ink, dark) >= replyContrast(ink, light) ? dark : light
  const clampRgb = rgb => rgb.map(v => Math.round(Math.min(255, Math.max(0, v))))
  const separation = rgb => Math.min(...samples.map(s => replyContrast(replyComposite(s, rgb, REPLY_MIN_ALPHA()), s)))
  const legible = rgb => replyContrast(ink, rgb) >= REPLY_TARGET
  const cap = Math.min(1, Math.max(0, REPLY_LIFT()))
  const need = REPLY_SEPARATION()
  const stop = clampRgb(base)
  if (!legible(stop)) return replyContrast(ink, stop) >= REPLY_TARGET ? stop : [255, 255, 255]
  // A light panel steps toward white: its Edges colour is darker than its ground.
  const up = pale ? [255, 255, 255] : replyLuminance(lift) > replyLuminance(base) ? lift : base
  // One direction for the whole search: the one whose furthest reach separates
  // best. A near-black ground can only lighten, a near-white one only darken.
  const toward = forced || (separation(clampRgb(replyComposite(base, up, cap)))
    >= separation(clampRgb(replyComposite(base, [0, 0, 0], cap)))
    ? up : [0, 0, 0])
  // Walk out until the edge target is met (or legibility runs out); keep the
  // last passing tone, so the result is the least step that satisfies `edge`.
  let best = { tone: stop, sep: separation(stop) }
  for (let i = 1; i <= 40; i += 1) {
    const rgb = clampRgb(replyComposite(base, toward, (i / 40) * cap))
    if (!legible(rgb)) break
    const sep = separation(rgb)
    if (sep > best.sep) best = { tone: rgb, sep }
    if (sep >= need) break
  }
  return best.tone
}
const replyMaterial = (ink, tint, samples, lift, forced = null) => {
  const before = Math.min(...samples.map(rgb => replyContrast(ink, rgb)))
  const color = replyPanelTone(ink, tint, samples, lift, forced)
  const contrastAt = alpha => Math.min(...samples.map(rgb => replyContrast(ink, replyComposite(rgb, color, alpha))))
  // The least fill that reaches REPLY_TARGET; 0 is "the backdrop already passes".
  let solved = 0
  if (before < REPLY_TARGET) {
    let lo = 0, hi = 1
    for (let i = 0; i < 20; i += 1) {
      const mid = (lo + hi) / 2
      if (contrastAt(mid) >= REPLY_TARGET) hi = mid
      else lo = mid
    }
    // Round upward: serialising CSS must never round a passing pair below AA.
    solved = Math.ceil(hi * 1000000) / 1000000
  }
  const alpha = Math.min(REPLY_MAX_ALPHA(), Math.max(REPLY_MIN_ALPHA(), solved))
  return { alpha, color, before, after: contrastAt(alpha) }
}
// ── The stage veil (the redesign) ───────────────────────────────────────────
// In the redesign a conversation sits on the stage, one pane inside the frame,
// and Atrium clears that pane so the picture shows. Bare prose then has nothing
// under it but the picture and Reading focus, and a bright sky or a pale light
// set can sink it. So the stage takes a veil of the look's own ground, solved
// like the panel: the least that brings each ink to its bar over the picture.
//
// It is solved against a bright patch, not the mean: the cell at
// STAGE_PERCENTILE of the column ranked by how poorly the body ink reads on it.
// With a panel the mean is enough because the panel evens the ground out; bare
// text crosses every patch. The very worst cell is left out, as pictureBackdrop
// explains for the panel, because one glow should not veil a readable column.
//
// The bars are for reading, not the bare minimum: body ink at 7:1 (WCAG AAA)
// and the faint tier (timestamps, "Worked for", labels) at AA. Measured at
// AA alone, a pale sky left Watzmann's prose at 4.8:1, legible but tiring over
// a long reply, where Dresden, which nobody had trouble reading, sits at 10.
// With reply panels on only the faint tier counts, since the panels carry the
// prose and the labels between them are all that sits on the stage. STAGE_VEIL_MAX keeps a trace of
// the picture even where the solve asks for more.
const STAGE_VEIL_MAX = 0.92
const STAGE_PERCENTILE = 0.1
const STAGE_BODY_TARGET = 7
const STAGE_FAINT_TARGET = 4.5
const stageGround = (ink, cells) => {
  const ranked = [...cells].sort((a, b) => replyContrast(ink, a) - replyContrast(ink, b))
  return ranked[Math.floor((ranked.length - 1) * STAGE_PERCENTILE)] || ranked[0]
}
// `inks` is a list of [colour, target]. Returns the veil's alpha, 0 to STAGE_VEIL_MAX.
const stageVeil = (inks, tint, ground) => {
  const passes = alpha => inks.every(([ink, target]) => replyContrast(ink, replyComposite(ground, tint, alpha)) >= target)
  if (!ground || passes(0)) return 0
  if (!passes(STAGE_VEIL_MAX)) return STAGE_VEIL_MAX
  let lo = 0, hi = STAGE_VEIL_MAX
  for (let i = 0; i < 20; i += 1) {
    const mid = (lo + hi) / 2
    if (passes(mid)) hi = mid
    else lo = mid
  }
  // Round upward, as the panel does: serialising must not drop a pass below its bar.
  return Math.ceil(hi * 1000) / 1000
}
const STAGE_VEIL_ID = 'atr-stage-veil'
const stageVeilCss = (tint, alpha) => [
  // One more :root than portalCss's own clear of the same token, so this wins
  // whichever <style> the head holds last.
  "html:root:root:root[data-shell='portal'] {",
  `  --portal-surface-stage-veil-conversation: rgba(${tint.map(v => Math.round(v)).join(', ')}, ${alpha});`,
  '}'
].join('\n')

// The panel solver needs a dark pole for "the app has no backdrop of its own":
// the app's own night ground, and the ink the glass ramp starts from.
const ZF_INK = [9, 13, 22]
const ZF_NIGHT = [20, 21, 25]

// The app's neutral tokens are bare RGB triples; this writes them.
const cssRgb = ([r, g, b]) => `rgb(${r} ${g} ${b})`

const REPLY_SHELL = "[data-slot='aui_assistant-message-content']"
const replyGroundCss = material => {
  // No rule at all when the panel is switched off entirely (alpha 0 is only
  // reachable with `solid` set to 0): even padding, nested fills and hit areas
  // are then byte-for-byte the host's own styles.
  if (!material.alpha) return ''
  const shell = 'html body ' + REPLY_SHELL
  return withCorners([
    ':root {',
    `  --atr-reply-ground: rgba(${material.color.join(', ')}, ${material.alpha});`,
    `  --atr-reply-pad: ${REPLY_PAD()};`,
    '}',
    // The host shell pads only the left gutter, so a wash painted on its bare
    // box put the first line on the top edge and full lines on the right edge,
    // where the 12px radius then cut into the glyphs.
    // A small block padding and a right gutter fix it; the box still spans the
    // column, so it keeps lining up with the composer, and the measure only
    // loses ~10px.
    //
    // `--atr-reply-ground` is a translucent tint of the panel's own tone, so the
    // card still reads as glass; the inset hairline and the outer shadow give it
    // a defined edge, which is what stops it reading as a rectangle of slightly
    // different backdrop.
    shell + ' {',
    '  background: var(--atr-reply-ground) !important;',
    '  border-radius: var(--atr-radius, 12px) !important;',
    '  padding-block: var(--atr-reply-pad) !important;',
    '  padding-inline-end: var(--atr-reply-pad) !important;',
    '  border-color: transparent !important; outline: 0 !important;',
    '  box-shadow: inset 0 0 0 1px rgba(var(--atr-hi, 255, 255, 255), 0.06), 0 6px 18px rgba(0, 0, 0, 0.16) !important;',
    '}',
    // The redesign's column has no left gutter, so the first letter of every
    // line touched the panel's edge: the panel pads both sides there. Its cards
    // are flat panes edged by a hairline, so the panel drops the lift and wears
    // the frame's own hairline instead.
    "html:root[data-shell='portal'] body " + REPLY_SHELL + ' {',
    '  padding-inline-start: var(--atr-reply-pad) !important;',
    '  box-shadow: inset 0 0 0 1px var(--portal-stroke-hairline, rgba(var(--atr-hi, 255, 255, 255), 0.11)) !important;',
    '}',
    // Content primitives lose their fill; the reply is their sole ground.
    // Card containers keep one material step, while pre/code inside a card
    // cannot paint a second framed well (including Gruvbox/Shiki overrides).
    shell + " :is(.aui-md, pre, pre code, table, thead, tbody, tr, th, td, blockquote, [data-slot='aui_thinking-disclosure'], [data-slot='aui_turn-activity'], [data-slot='tool-block']:not([data-tool-open])) {",
    '  background: transparent !important; box-shadow: none !important;',
    '}',
    shell + ' :is(pre, pre code, blockquote) { border-color: transparent !important; outline: 0 !important; }',
    // Thinking/activity rows belong to this ground too; their own faint edge
    // otherwise survives as a ghost card after its fill has been flattened.
    shell + " :is([data-slot='aui_thinking-disclosure'], [data-slot='aui_turn-activity'], [data-slot='tool-block']:not([data-tool-open])) { border-color: transparent !important; }",
    // These are cards, not another reply wash. Keep their current materials;
    // only the redundant ring/lift disappears inside the unframed shell.
    shell + " :is([data-slot='code-card'], [data-slot='file-diff-panel'], [data-slot='tool-block'][data-tool-open], [data-slot='clarify-inline'], .atr-snip, [class*='bg-(--ui-widget-surface-background)'], [class*='bg-(--ui-chat-surface-background)']) {",
    '  box-shadow: none !important;',
    '}',
    // Tool command wells and inner diff/code wrappers otherwise add a second
    // ground inside the retained card, even after its nested pre is cleared.
    shell + " [data-slot='tool-block'] div:has(> code),",
    shell + " :is([data-slot='code-card'], [data-slot='file-diff-panel']) :is([class*='bg-(--ui-widget-surface-background)'], [class*='bg-(--ui-chat-surface-background)']) {",
    '  background: transparent !important; border-color: transparent !important; box-shadow: none !important;',
    '}',
    // Fold/thinking/tool labels and actions share the body ground. Without
    // this, tertiary ink still disappeared even after the prose passed AA.
    shell + " :is([data-slot='aui_thinking-disclosure'], [data-slot='aui_turn-activity'], [data-slot='tool-block']:not([data-tool-open]), [data-slot*='actions'], [data-slot*='feedback'], time) {",
    '  color: inherit !important; text-shadow: none !important;',
    '}',
    // The app normally places actions beside content; keep that cluster on
    // the same ground when it is a sibling, without framing the whole root.
    'html body [data-slot=\'aui_assistant-message-root\'] > :is([data-slot*=\'actions\'], [data-slot*=\'feedback\']) {',
    '  background: var(--atr-reply-ground) !important; border-radius: var(--atr-radius, 12px);',
    '  color: inherit !important; text-shadow: none !important;',
    '}',
  ].join('\n'))
}

// Read only theme state, never the app's markup or individual messages. Hermes
// themes can supply dark ink too, so inactive Hermes Atrium appearance shares
// the same solver. What the reading column wears under a Hermes theme is read
// off a probe of the plugin's own, painted with the host's own text and
// chat-surface tokens over the page ground. The column is not measured: the
// picture is sampled over the centred reading width (pictureBackdrop's own
// fallback region), which is where a reply sits.
const replyCssRgb = value => {
  if (SKIN_HEX.test(String(value).trim())) return hexRgb(String(value).trim())
  const numbers = String(value).match(/[\d.]+/g)?.map(Number)
  // Computed color-mix values may stay in color(srgb …) notation; treating
  // their 0..1 channels as bytes reverses the native-theme polarity decision.
  if (/^color\(srgb\s/i.test(String(value).trim()) && numbers?.length >= 3) return numbers.slice(0, 3).map(v => v * 255)
  return numbers?.length >= 3 ? numbers.slice(0, 3) : null
}
const REPLY_PROBE_ID = 'atr-reply-probe'
const replyHostGround = () => {
  const fallback = { ink: [255, 255, 255], tint: ZF_NIGHT, samples: [ZF_NIGHT], bounds: null }
  if (typeof getComputedStyle !== 'function' || typeof document === 'undefined' || !document.body) return fallback
  let probe = document.getElementById(REPLY_PROBE_ID)
  if (!probe) {
    probe = document.createElement('div')
    probe.id = REPLY_PROBE_ID
    probe.setAttribute('aria-hidden', 'true')
    probe.style.cssText = 'position: fixed; left: -10px; top: 0; width: 1px; height: 1px; visibility: hidden; pointer-events: none;'
      + ' color: var(--ui-text-primary, CanvasText); background-color: var(--ui-chat-surface-background, transparent);'
    document.body.appendChild(probe)
  }
  const ink = replyCssRgb(getComputedStyle(probe).color) || fallback.ink
  let ground = document.documentElement.classList?.contains?.('dark') ? ZF_NIGHT : [255, 255, 255]
  for (const el of [document.documentElement, document.body, probe]) {
    const color = getComputedStyle(el).backgroundColor
    const rgb = replyCssRgb(color)
    const values = String(color).match(/[\d.]+/g)?.map(Number)
    if (rgb) ground = replyComposite(ground, rgb, values?.[3] ?? 1)
  }
  return { ink, tint: replyLuminance(ink) > 0.18 ? ZF_NIGHT : [250, 251, 253], samples: [ground], bounds: null }
}

// ══ §3 MENU SELECTORS ══════════════════════════════════════════════════════

const MENU_SURFACES = ":is([data-slot='dropdown-menu-content'], [data-slot='dropdown-menu-sub-content'], [data-slot='context-menu-content'], [data-slot='context-menu-sub-content'], [data-slot='popover-content'], [data-slot='select-content'], [data-slot='menubar-content'], [data-slot='dialog-content'] [data-slot='command'])"
const MENU_ROWS = ":is([role='menuitem'], [role='option'], [role='menuitemcheckbox'], [role='menuitemradio'], [cmdk-item], [data-slot='command-item'])"

// ══ §4 APP CSS (sheetCss: layout, glass material, every surface) ═══════════

// ── Continuous corners ─────────────────────────────────────────────────────
// A round corner goes from straight edge to full curve in one step. A
// superellipse eases into it. The two numbers belong together: at the same
// radius a superellipse looks sharper, so the radius grows, which keeps about
// the old depth at the middle of the corner and starts the curve further out.
const CORNER_SHAPE = 'superellipse(1.7)'
const CORNER_SCALE = 1.5

// Chromium learned `corner-shape` in 139. An older host drops it and keeps the
// round corners at their old size.
//
// `corner-shape` does not inherit, so it travels with the radius: every rule of
// ours that declares one gets the shape too, and no second list of selectors can
// fall out of step. Pills and circles are sent back to round.
const withCorners = css => css.replace(/border(?:-(?:top|bottom)-(?:left|right))?-radius:\s*([^;{}]+);/g,
  (rule, radius) => `${rule} corner-shape: ${/^(999|50%)/.test(radius) ? 'round' : 'var(--atr-corner, round)'};`)

// What the app rounds by itself has no rule of ours to travel with. A blanket
// `*` would also turn every circle into a squircle, and CSS cannot select by
// radius, so only the app's utility classes are named. `:where` keeps the weight
// at zero so any rule above still wins.
const cornerCss = () => [
  `@supports (corner-shape: ${CORNER_SHAPE}) {`,
  `  :root { --atr-corner: ${CORNER_SHAPE}; --atr-corner-scale: ${CORNER_SCALE}; }`,
  "  :where([class~='rounded'], [class*='rounded-']):where(:not([class*='rounded-full'], [class*='rounded-[50%]'], [class*='rounded-[999'])) {",
  '    corner-shape: var(--atr-corner);',
  '  }',
  // A layer that takes its parent's radius has to take the shape too, or the
  // two curves part at the edge.
  "  [class*='rounded-[inherit]'] { corner-shape: inherit; }",
  '}',
]

// ── The redesign ───────────────────────────────────────────────────────────
// The redesign is a frame on a canvas. The canvas (the nav rail, the band
// above the frame) shows the app's artwork; inside the frame sit the sessions
// panel and the stage, and a page opens as a raised card. Every one of those
// surfaces is painted from a handful of tokens, and a custom skin like this
// one fills them from the theme's seeds, opaque. So the port is mostly the
// tokens: the canvas goes clear so Atrium's picture is the artwork, the stage
// goes clear so a conversation sits on the picture as it always has (Reading
// focus and the reply panels carry the text), and the panels, cards and the
// composer take Atrium's glass. The frame, its radii and its spacing stay the
// redesign's own.
const portalCss = () => {
  const P = ":root[data-shell='portal']"
  return [
    // `html:root:root` outranks the redesign's `:root[data-shell][data-custom-skin]`.
    "html:root:root[data-shell='portal'] {",
    '  --portal-skin-window: transparent;',
    // Clear until renderReplyGround solves a veil for the picture on screen
    // (stageVeil, a sheet of its own that outranks this one).
    '  --portal-surface-stage-veil-conversation: transparent;',
    // A new chat's stage and a page's body: the page tier, which Page opacity owns.
    '  --portal-surface-stage-veil: var(--atr-page-fill);',
    // The page body's inner sections would paint the seed again over the veil.
    '  --portal-page-background: transparent;',
    '  --portal-sidebar-background: var(--atr-side-card);',
    '  --portal-sidebar-panel-background: var(--atr-side-card);',
    // A page's own nav column (Settings) sits a step under its body.
    '  --portal-page-sidebar-background: var(--atr-well);',
    '  --portal-composer-fill: var(--atr-glass);',
    // Cards on a page or in the sidebar are a lift over the glass they sit on,
    // not a second opaque slab: the redesign mixes them out of the opaque seed.
    '  --portal-surface-card: rgba(var(--atr-hi), 0.045);',
    '  --portal-settings-card: rgba(var(--atr-hi), 0.045);',
    '  --portal-surface-collection: rgba(var(--atr-hi), 0.035);',
    '  --portal-welcome-card: rgba(var(--atr-hi), 0.06);',
    '  --portal-surface-elevated: var(--atr-glass-strong);',
    '  --portal-surface-floating: var(--atr-glass-strong);',
    // An image, not a colour: Hermes 1.1 lays this straight into the card's
    // background, where a colour voids the whole declaration.
    '  --portal-sidebar-agent-fill: linear-gradient(rgba(var(--atr-hi), 0.045), rgba(var(--atr-hi), 0.045));',
    '  --portal-sidebar-agent-fill-open: linear-gradient(rgba(var(--atr-hi), 0.07), rgba(var(--atr-hi), 0.07));',
    '  --portal-stroke-hairline: var(--atr-edge-strong);',
    '}',
    // The wrapper round the whole window paints the sidebar colour behind
    // everything.
    `${P} [data-slot='sidebar-wrapper'] {`,
    '  background-color: transparent !important;',
    '}',
    // The brand gesture (selected rows, switches, the rail's badge) is the
    // redesign's blue until someone picks an accent. Left at the default, it
    // wears Atrium's accent (the look's own, or one set in chat), so a Gruvbox
    // window is not lit in navy; a pick in Appearance sets data-portal-accent and wins.
    `html${P}:not([data-portal-accent]) {`,
    '  --portal-raw-accent: var(--atr-accent);',
    `  --portal-raw-accent-on: ${SKIN.deeper};`,
    '  --portal-raw-accent-ink-light: var(--atr-accent);',
    '  --portal-raw-accent-ink-dark: var(--atr-accent);',
    '}',
    // A route page (Settings, Agents, a plugin page) is a raised card. The
    // redesign paints it with the veiled canvas; Atrium's lift keeps its edge
    // readable where the picture behind is as dark as the glass.
    `${P} [data-overlay-surface][data-page-surface] [data-glass-raised] {`,
    '  box-shadow: var(--atr-lift), var(--portal-shadow-workspace) !important;',
    '}',
    // The rail and the status bar sit on the bare canvas, so their ink lands
    // straight on the painting. A pale sky (Watzmann) drops the dark set's
    // light ink to about 2:1, and a light set has no scrim at all, so both
    // modes give them a frosted backing, as much as Menu rail opacity asks for.
    // The picture's colour still shows through.
    `html${P} {`,
    `  --atr-canvas-backing: color-mix(in srgb, var(--atr-tint) ${Math.round(skinNumber(SKIN.rail, 0.7) * 100)}%, transparent);`,
    '}',
    // The rail is painted as a card of its own, inset and rounded like the
    // workspace frame beside it. Painted on the whole column it was a slab
    // flush with the window's edges, the one square shape next to a rounded
    // frame. The card lives on ::after because the host's ::before is the
    // window's drag strip; isolation keeps the card's z-index under the rail's
    // own buttons without dropping it behind the picture.
    `${P} [data-slot='global-nav'] {`,
    '  isolation: isolate;',
    '}',
    `${P} [data-slot='global-nav']::after {`,
    "  content: '';",
    '  position: absolute;',
    '  z-index: -1;',
    '  inset: var(--portal-workspace-inset-top, 6px);',
    '  border-radius: var(--portal-radius-frame, 15px);',
    '  background-color: var(--atr-canvas-backing);',
    '  backdrop-filter: var(--atr-frost);',
    '  box-shadow: inset 0 0 0 1px var(--portal-stroke-hairline, rgba(var(--atr-hi, 255, 255, 255), 0.11));',
    '  pointer-events: none;',
    '}',
    // Rounded like the chips it holds.
    `${P} [data-slot='portal-status-bar'] {`,
    '  background-color: var(--atr-canvas-backing);',
    '  backdrop-filter: var(--atr-frost);',
    '  border-radius: var(--atr-r-2);',
    '}',
    // A new chat's landing takes the page veil in the redesign, which buried
    // the painting under an 85% slab on the screen meant to show it off. The
    // landing has no text on the picture but its own composer, so it goes
    // clear and keeps only the look's own scrim.
    // A workspace page (Market, Connections) opens in the same group, over a
    // landing that stays mounted under it, so a group showing a page keeps
    // its veil: matched on the landing alone, those pages lost their backing
    // whenever the chat behind them was a new one.
    `${P} :is([data-chat-surface][data-chat-landing='true'], [data-tree-group]:not([data-zone-page]):has([data-chat-landing='true'])) {`,
    '  --artwork-veil: transparent !important;',
    '}',
    // The strip under the pinned prompt and the floor behind the composer lay
    // the stage veil again so text scrolls out of sight under them. That works
    // on the redesign's near-opaque stage; over Atrium's translucent one the
    // second veil doubled the first and drew a dark band with a hard edge
    // across the whole stage. They go clear, and the prompt card and the
    // composer's own glass do the covering.
    `${P} [data-slot='aui_sticky-prompt-edge'], ${P} [data-slot='composer-dock'][data-redesigned-composer]:not([data-popped-out])::before {`,
    '  background: none !important;',
    '}',
    // Hermes 1.0.0 wraps the card's fill in a gradient itself, and a gradient
    // inside a gradient is void. Its 1.1 form works on both.
    `html${P} .portal-sidebar [data-slot='agent-heading'] {`,
    '  --portal-agent-card-ground: linear-gradient(var(--portal-agent-card-hover), var(--portal-agent-card-hover)), var(--portal-agent-card-fill), var(--portal-sidebar-background);',
    '}',
    // Window Glass clears the panels so the desktop's blur shows through them.
    // Here the picture is what lies behind, so chat names landed straight on
    // the painting. The panels keep Atrium's glass whatever Glass is set to.
    `html${P}[data-hermes-glass] [data-tree-group] .portal-sidebar {`,
    '  background: var(--portal-sidebar-panel-background);',
    '}',
    // Area "Whole window" clears the stage and the side panes as well.
    `html${P}[data-hermes-glass]:not([data-hermes-glass-scope='sidebar']) [data-tree-group]:not([data-pane-host], [data-composer-owner], [data-zone-pane='sessions']) {`,
    '  background: linear-gradient(var(--artwork-veil));',
    '}',
    `html${P}[data-hermes-glass]:not([data-hermes-glass-scope='sidebar']) [data-tree-group]:not([data-pane-host], [data-composer-owner]):is([data-zone-pane='files'], [data-zone-pane='review'], [data-zone-pane^='preview-tile']) {`,
    '  background: linear-gradient(var(--portal-sidebar-panel-background));',
    '}',
  ]
}

const NARROW_OVERLAY_CSS = [
  // The host replaces the desktop rail with a native overlay below its narrow
  // breakpoint, and it must mask the transcript even when the theme
  // deliberately makes pinned sidebar surfaces transparent.
  "html:root body [data-narrow-overlay] { background: var(--atr-m-solid, var(--ui-bg-chrome)) !important; background-image: none !important; }",
]

// `backdrop` paints the ground the app sits on (the painting or your picture);
// `chrome` paints Atrium's own panels, type and controls. They are separate
// switches in Settings, so a plain Hermes chrome can keep the picture, and the
// glass can stay without a backdrop behind it.
//
// Each look is the same skin: one set of colours and opacities, kept in a record
// per look. Nothing here reads the clock or anything live, and nothing here
// branches on which look is on screen except the comment at the top.
const sheetCss = (date, gl = false, { backdrop = true, chrome = true, split = false } = {}) => {
  // There is no day/night split any more: the look is one palette.
  const isNight = false
  // Panels are the skin's own opacities; there is no light level to follow.
  const zf = skinMaterial()
  // How much weight the pane material carries over a picture. A constant of the
  // look, not of the clock.
  const NIGHT = zf.night
  // The reading pane and the cards hold the picture back differently; the
  // sidebar's own numbers live in `sideCard` below.
  // The chat pane's ground. It used to be a slider, but the chat pane itself
  // is cleared to the picture, and the host mixes 74% of the theme's own
  // background (also 0.88) into this token, so the slider moved the few
  // surfaces that still show it by a few percent at most. It is fixed at the
  // background's alpha so the two halves of the host's mix agree.
  const density = '0.88'
  const cardDensity = String(skinNumber(SKIN.card, 0.96))
  const glassPct = a => `${Math.round(a)}%`
  // The brightest ink the sheet asks for; the skin's own text colour.
  const solidInk = SKIN.ink
  // The fill of the sessions panel and its cards: the deeper ground with the ink
  // mixed in, at the `card` slider's alpha.
  const sideAlpha = skinNumber(SKIN.card, 0.96)
  const sideCard = `rgba(${hexTriple(hexFade(SKIN.deeper, SKIN.ink, 0.04))}, ${String(sideAlpha)})`
  // Zero, always: the host's token chain puts the theme's seed at
  // --theme-mix-sidebar and colour-mix takes a percentage there. At 100% an
  // opaque seed decides the fill on its own and swallows the neutral above
  // (and its alpha), which is exactly how this slider stopped working.
  // Measured in Chromium: at 0% the neutral arrives with its own alpha intact,
  // 0.74 in and 0.74 out, so the token follows the slider.
  const sideSeedMix = '0%'

  // Keep the sections in cascade order. The clock only changes the backdrop
  // and material, so a refresh doesn't reparse the layout and widget rules.
  const sections = [[
    ...(backdrop ? [
    'html {',
    // Under the picture, and all that shows while it loads: the look's own
    // deepest ground, not one look's colour for all of them.
    `  background-color: ${SKIN.deeper};`,
    '}',
    // The app's own ground is `body { background: var(--ui-chat-surface-background) }`,
    // and that chrome colour is a color-mix whose second input is an OPAQUE
    // neutral, which caps how transparent it can ever be. Clearing body's
    // background is the lever that lets the picture be the ground.
    'body { background: transparent; }',
    // The app's own "Chat Backdrop" (Settings > Appearance) is the faint statue
    // image behind the conversation. Over the painting it reads as dirt on the
    // glass, so it rests while a backdrop is shown.
    "img[src*='filler-bg0'] { display: none; }",
    // The picture IS the background.
    ...pictureLayers(),
    // Reading focus, and the look's own glass folded into it (chatGlass).
    ...chatLayerCss(chatGlass(backdrop, chrome)),
    ] : []),
    ...(chrome ? [
    // Panel density, for both modes: each paints its own palette. The doubled
    // `:root` outranks the app's own `:root` and `:root.dark` tokens.
    ':root:root {',
    // The panes ARE the palette (bg0 chrome, bg0_hard sidebar, bg1 cards), so
    // each is a gruvbox surface with the painting behind it, not soot.
    `  --theme-neutral-chrome: rgba(${hexTriple(SKIN.ground)}, ${density});`,
    `  --theme-neutral-sidebar: ${sideCard};`,
    // The host builds every sidebar fill (the rail, the settings list, hover
    // rows, and the whole window in the sidebar's own colour mode) as
    // `color-mix(<seed> var(--theme-mix-sidebar), var(--theme-neutral-sidebar))`.
    // Its own themes leave the seed transparent at 100%, so the neutral is the
    // one input that decides the fill; Atrium publishes an opaque seed, and at
    // 100% that seed alone decides it. Point the mix at the seed's own alpha
    // instead, so the neutral above is what reaches the screen and the slider
    // is not overwritten by the theme.
    `  --theme-mix-sidebar: ${sideSeedMix};`,
    `  --theme-neutral-card: rgba(${hexTriple(SKIN.cardTint)}, ${cardDensity});`,
    // Same story for the cards, and this is the one that made Card opacity look
    // dead. The host builds both card surfaces by blending an opaque seed over
    // this neutral:
    //   --ui-bg-editor   = color-mix(card-seed     var(--theme-mix-card),     neutral-card)
    //   --ui-bg-elevated = color-mix(elevated-seed var(--theme-mix-elevated), neutral-card)
    // Its own dark theme leaves 38% and 46% of a white seed in the mix, so at
    // Card opacity 0.40 the card rendered pale at 0.63 alpha, not dark at 0.40,
    // and the slider read as doing nothing. Zeroing the two mix weights hands
    // the fill back to the neutral, exactly as the sidebar seed fix does.
    '  --theme-mix-card: 0%;',
    '  --theme-mix-elevated: 0%;',
    `  --ui-text-primary: ${SKIN.ink};`,
    '  --ui-text-secondary: var(--atr-ink-2);',
    '  --ui-text-tertiary: var(--atr-ink-3);',
    '  --sidebar-foreground: var(--atr-ink-1);',
    '  --sidebar-accent-foreground: var(--atr-ink-0);',
    '  --sidebar-muted-foreground: var(--atr-ink-2);',
    '  --ui-sidebar-foreground: var(--atr-ink-1);',
    '  --ui-sidebar-accent-foreground: var(--atr-ink-0);',
    '  --ui-sidebar-muted-foreground: var(--atr-ink-2);',
    '  --accent-foreground: var(--atr-ink-1);',
    '  --ui-accent-foreground: var(--atr-ink-1);',
    '}',
    ] : []),
  ], chrome ? [
    // Active clicked elements: swap text to crisp light slate grey (var(--atr-ink-1)) so it never turns dark
    ":is([data-slot='sidebar-menu-button'], [data-slot='sidebar-menu-action'], [class~='peer/menu-button'], button, [role='button'], [data-slot='pane-tab'], a, input, select):active,",
    ":is([data-slot='sidebar-menu-button'], [data-slot='sidebar-menu-action'], [class~='peer/menu-button'], button, [role='button'], [data-slot='pane-tab']):active * {",
    '  color: var(--atr-ink-1) !important;',
    '}',
    ":is(button, [role='button'], [data-slot*='button'], [data-slot='pane-tab'], a):active svg {",
    '  color: var(--atr-ink-1) !important;',
    '  stroke: currentColor !important;',
    '}',
    "[data-slot='user-message'], [data-slot='assistant-message'] {",
    '  border: none !important;',
    '  outline: none !important;',
    '}',
    // A long bubble scrolls inside the host's fixed height. The painted
    // scrollbar sits just inside the ring and reads as a second border, so the
    // bubble keeps the host's scrolling but loses the visible track.
    ":is([data-slot='aui_user-message-root'], [data-slot='user-message']) :is(.composer-human-message, [class*='composer-human-message']):not(.composer-human-message-container) {",
    '  scrollbar-width: none;',
    '}',
    ":is([data-slot='aui_user-message-root'], [data-slot='user-message']) :is(.composer-human-message, [class*='composer-human-message']):not(.composer-human-message-container)::-webkit-scrollbar {",
    '  display: none;',
    '}',
    // User message bubbles: styled to match the frosted panels and composer cards
    ":is([data-slot='aui_user-message-root'], [data-slot='user-message']) :is(.composer-human-message, [class*='composer-human-message']),",
    ":is(.composer-human-message, [class*='composer-human-message'], .composer-human-message-container) {",
    '  background: var(--atr-glass) !important;',
    '  background-color: var(--atr-glass) !important;',
    '  border: none !important;',
    '  outline: none !important;',
    '  box-shadow: none !important;',
    '  border-radius: var(--atr-radius) !important;',
    '  color: var(--atr-ink-0) !important;',
    '}',
    ":is(.composer-human-message, [class*='composer-human-message']):hover {",
    '  background: var(--atr-glass-hover) !important;',
    '  border: none !important;',
    '  outline: none !important;',
    '}',
    ":is(.composer-human-message, [class*='composer-human-message']) :is(p, span, div, button, code) {",
    '  color: var(--atr-ink-0) !important;',
    '}',
    // User message time: accent colour
    ":is([data-slot='aui_user-message-root'], [data-slot='user-message'], .composer-human-message, [class*='composer-human-message']) [class*='group-hover/user-message'] :is(time, span, div),",
    ":is([data-slot='aui_user-message-root'], [data-slot='user-message'], .composer-human-message, [class*='composer-human-message']) time,",
    ":is([data-slot='aui_user-message-root'], [data-slot='user-message']) :is([data-slot='timeline-timestamp'], [class*='timeline-timestamp']) time {",
    '  color: var(--atr-ink-3) !important;',
    '}',
    // Brighter, whiter text across transcript, chat bubbles, and sidebar
    ":is([data-slot='aui_thread-content'], [data-chat-surface], [data-slot='thread']) {",
    `  color: ${solidInk};`,
    '  background: transparent !important;',
    '}',
    ":is([data-slot='aui_thread-content'], [data-slot='thread']) :is(p, li, span, h1, h2, h3, h4) {",
    '  color: var(--atr-ink-0);',
    '}',
    "[data-slot='user-message'] {",
    '  background: var(--atr-glass) !important;',
    `  color: ${solidInk} !important;`,
    '}',
  ] : [], chrome ? [
    // Night is a TONE of the same material now: the tint itself turns neutral
    // as the light goes (see atrMaterial), so there is no separate opaque
    // palette to switch on. What still needs saying over a dark ground
    // is that the composer's inner layers must not paint the app's own grey
    // behind the glass, and that its text stays on the ink ramp.
    ...(isNight
      ? [
          "[data-slot='sidebar-content'] > [data-sessions-mode],",
          "[data-slot='sidebar-content'] > [data-slot='sidebar-group'],",
          "[data-slot='sidebar-content'] > div:has(input),",
          "[data-slot='sidebar-content'] > div:last-child { opacity: 1 !important; }",
          "[data-slot='composer-root'] { --composer-fill: var(--atr-glass) !important; }",
          "[data-slot='composer-dock'],",
          "[data-slot='composer-root'],",
          "[class~='group/composer'] {",
          '  background: transparent !important;',
          '  background-color: transparent !important;',
          '}',
          ":is([data-slot='composer-surface'], [class~='group/composer-surface'], .composer-fallback-surface) {",
          '  --composer-fill: var(--atr-glass) !important;',
          '  background-color: var(--atr-glass) !important;',
          '  background: var(--atr-glass) !important;',
          '  border-radius: var(--atr-radius) !important;',
          '  overflow: hidden !important;',
          '  opacity: 1 !important;',
          '}',
          ":is([data-slot='composer-surface'], [class~='group/composer-surface']) > div:first-child,",
          ":is([data-slot='composer-surface'], [class~='group/composer-surface']) [class*='composerInputBacking'] {",
          '  background-color: var(--atr-glass) !important;',
          '  background: var(--atr-glass) !important;',
          '  border-radius: var(--atr-radius) !important;',
          '  opacity: 1 !important;',
          '}',
          "[data-slot='composer-status-stack'] > div[class*='rounded-t-'] { background: var(--atr-glass) !important; }",
          "form[data-slot='composer'] :is(textarea, input),",
          "[data-slot='composer-root'] :is(textarea, input, [contenteditable='true']) {",
          '  color: var(--atr-ink-0) !important;',
          '}',
          "form[data-slot='composer'] :is(textarea, input)::placeholder,",
          "[data-slot='composer-root'] :is(textarea, input, [contenteditable='true'])::placeholder,",
          "[data-slot='composer-root'] [data-placeholder]::before {",
          '  color: var(--atr-ink-3) !important;',
          '}',
          "form[data-slot='composer'] svg,",
          "[data-slot='composer-root'] svg {",
          '  color: var(--atr-ink-2) !important;',
          '}',
          ":is([data-slot='aui_user-message-root'], [data-slot='user-message']) :is(.composer-human-message, [class*='composer-human-message']),",
          ":is(.composer-human-message, [class*='composer-human-message'], .composer-human-message-container) {",
          '  background: var(--atr-glass-hover) !important;',
          '  background-color: var(--atr-glass-hover) !important;',
          '  border-radius: var(--atr-radius) !important;',
          '  border: none !important;',
          '}',
          ":is(.composer-human-message, [class*='composer-human-message']):hover {",
          '  background: var(--atr-glass-hover) !important;',
          '}',
          ":is([data-slot='aui_user-message-root'], [data-slot='user-message']) [class*='group-hover/user-message'] {",
          '  background: transparent !important;',
          '}'
        ]
      : []),
    '@media (prefers-reduced-motion: reduce) { body::before { transition: none; } }',
    // ── Tool output on the picture ──────────────────────────────────────────
    // An open tool block (a command, its output, a payload) sat straight on
    // the backdrop with tertiary ink, and vanished over a bright passage
    // It now gets the sidebar-card ground, its command
    // and output step up to ink-1, and the transcript line sits in a well.
    // Closed rows keep the open picture; over a bright one they get a soft shadow.
    "[data-slot='tool-block'][data-tool-open] { background: var(--atr-side-card) !important; border: 0 !important; border-radius: var(--atr-radius) !important; box-shadow: var(--atr-lift) !important; }",
    "[data-slot='tool-block'][data-tool-open] :is(pre, code) { color: var(--atr-ink-1) !important; }",
    "[data-slot='tool-block'][data-tool-open] div:has(> code) { background: var(--atr-well) !important; border-color: var(--atr-edge) !important; }",
    "[data-slot='tool-block'][data-tool-open] [class*='tracking-[0.08em]'] { color: var(--atr-ink-2) !important; }",
    ...(isNight ? [] : [IN_DARK + "[data-slot='tool-block']:not([data-tool-open]) { text-shadow: 0 1px 0.5rem rgba(0, 0, 0, 0.35); }"]),
  ] : [], chrome ? [
    // ── Atrium material ─────────────────────────────────────────────────────
    // One glass for every surface, tinted by the look itself: the skin's ground
    // pulled toward its own card and bubble tints, so the sidebar, the composer
    // and the menus are one material rather than two that appear to swap as you
    // move between them. Large surfaces get NO backdrop-filter: the painting
    // behind them is a still image, so re-blurring it is pure GPU cost. Only
    // small, transient surfaces (menus, popovers, tooltips) frost live.
    ':root {',
    `  --atr-tint: ${cssRgb(zf.tint)};`,
    `  --atr-tint-hi: ${cssRgb(zf.tintHi)};`,
    `  --atr-glass: color-mix(in srgb, var(--atr-tint) ${glassPct(84 + 12 * NIGHT)}, transparent);`,
    `  --atr-glass-hover: color-mix(in srgb, var(--atr-tint-hi) ${glassPct(88 + 8 * NIGHT)}, transparent);`,
    `  --atr-glass-strong: color-mix(in srgb, var(--atr-tint) ${glassPct(94 + 4 * NIGHT)}, transparent);`,
    `  --atr-glass-sunk: color-mix(in srgb, var(--atr-tint) ${glassPct(50 + 30 * NIGHT)}, transparent);`,
    `  --atr-well: rgba(0, 0, 0, ${isPaleSkin() ? '0.050' : (0.16 + 0.08 * NIGHT).toFixed(3)});`,
    // Prompt/command wells need more than a black wash over an already dark
    // sheet: an opaque mix of the hour's tint and black gives a real step.
    `  --atr-well-prompt: color-mix(in srgb, var(--atr-tint) ${isPaleSkin() ? 95 : 50}%, #000);`,
    '  --atr-edge: rgba(var(--atr-hi), 0.07);',
    // every card in the sessions column paints this one fill
    // Every card, the composer and the sidebar are the same tier now; the
    // night grey is carried by `--atr-tint` itself, so a material can never be
    // opaque on one surface and translucent on the next after dark.
    // Sidebar cards are the exception: they are the `card` slider's surface, so
    // they read the card fill rather than the tint.
    // Page panes: a plugin route, the Bots roster, a preview. Their own ink
    // lands on the picture because the zone container is cleared, so the sheet
    // gives the zone's body a fill. This is a tier of its own rather than
    // --atr-glass, so Page opacity moves the pages and leaves the composer,
    // the bubbles and the app's own pages alone.
    //
    // The default matches --atr-glass (86) so a page and the chat beside it
    // start as one window; the slider is what lets them separate.
    `  --atr-page-fill: color-mix(in srgb, var(--atr-tint) ${glassPct(100 * skinNumber(SKIN.page, 0.86))}, transparent);`,
    `  --atr-side-card: ${sideCard};`,
    '  --atr-side-card-hi: var(--atr-glass-hover);',
    '  --atr-edge-strong: rgba(var(--atr-hi), 0.11);',
    '  --atr-hover: rgba(var(--atr-hi), 0.065);',
    '  --atr-lift: inset 0 0 0 1px var(--atr-edge), inset 0 1px 0 rgba(var(--atr-hi), 0.045);',
    '  --atr-lift-high: inset 0 0 0 1px var(--atr-edge-strong), inset 0 1px 0 rgba(var(--atr-hi), 0.06);',
    // One shadow for anything that floats above the app: dialogs, menus,
    // popovers. It used to be five different recipes (14px/36px, 24px/60px,
    // 30px/80px, ...).
    '  --atr-lift-float: 0 0 0 1px var(--atr-edge-strong), 0 16px 40px rgba(0, 0, 0, 0.34), 0 2px 8px rgba(0, 0, 0, 0.18);',
    '  --atr-frost: blur(1.25rem) saturate(1.35);',
    // Radii live in polishCss's token block (`--atr-r-1..4`), which is always
    // emitted after this one; keeping a second copy here only invited drift.
    `  --atr-ink-0: ${cssRgb(zf.ink[0])};`,
    `  --atr-ink-1: ${cssRgb(zf.ink[1])};`,
    `  --atr-ink-2: ${cssRgb(zf.ink[2])};`,
    `  --atr-ink-3: ${cssRgb(zf.ink[3])};`,
    `  --atr-accent: ${chatAccent || SKIN.accent};`,
    '}',
    // Outside the :root block, on purpose: these are rules, not custom
    // properties, and a stray `{` inside a declaration block makes the parser
    // swallow everything after it.
    ...materialVars(),
  ] : [], chrome ? [
    ...gruvboxTextCss(),
    ...polishCss(),
    ":is([data-slot='composer-surface'], [class~='group/composer-surface'], .composer-fallback-surface) {",
    '  background: var(--atr-glass) !important;',
    '  box-shadow: var(--atr-lift) !important;',
    '  transition: box-shadow 160ms ease;',
    '}',
    ":is([data-slot='composer-surface'], [class~='group/composer-surface'], .composer-fallback-surface):focus-within {",
    '  box-shadow: var(--atr-lift) !important;',
    '}',
    // No focus ring on the input bar: the caret is enough.
    "[data-slot='composer-root'] :is(textarea, input, [contenteditable='true']):is(:focus, :focus-visible) {",
    '  outline: none !important;',
    '  box-shadow: none !important;',
    '}',
    ":is([data-slot='aui_user-message-root'], [data-slot='user-message']) :is(.composer-human-message, [class*='composer-human-message']):not(.composer-human-message-container),",
    ":is(.composer-human-message, [class*='composer-human-message']):not(.composer-human-message-container) {",
    '  box-shadow: var(--atr-lift) !important;',
    '}',
    // Persistent frost off. Hermes ships backdrop-blur on the composer surface
    // and the status-stack cards (composerSurfaceGlass, 0.75rem) plus a few
    // Tailwind utilities. Every one of them re-samples and re-blurs its backdrop
    // on each scroll frame over the picture, and each carries an 88%+ fill, so
    // the frost was invisible work. Only the short-lived surfaces below keep it.
    ":is([class*='backdrop-'], [data-slot='composer-surface'], [data-slot='composer-status-stack'] *):not(:is([data-slot='dropdown-menu-content'], [data-slot='dropdown-menu-sub-content'], [data-slot='context-menu-content'], [data-slot='context-menu-sub-content'], [data-slot='popover-content'], [data-slot='select-content'], [data-slot='hover-card-content'], [data-slot='menubar-content'], [data-slot='dialog-content'], [data-slot='alert-dialog-content'], [data-slot='sheet-content'], [data-slot='tooltip-content'])) {",
    '  backdrop-filter: none !important;',
    '  -webkit-backdrop-filter: none !important;',
    '}',
    // Menus, popovers, selects, tooltips, dialogs and the command palette:
    // small and short-lived, so these are the ones that frost live.
    ":is([data-slot='dropdown-menu-content'], [data-slot='dropdown-menu-sub-content'], [data-slot='context-menu-content'], [data-slot='context-menu-sub-content'], [data-slot='popover-content'], [data-slot='select-content'], [data-slot='hover-card-content'], [data-slot='menubar-content']) {",
    '  background: var(--atr-glass-strong) !important;',
    '  border-color: transparent !important;',
    '  border-radius: var(--atr-radius) !important;',
    '  box-shadow: var(--atr-lift-float) !important;',
    '  backdrop-filter: var(--atr-frost);',
    '  -webkit-backdrop-filter: var(--atr-frost);',
    '  color: var(--atr-ink-1);',
    '}',
    ":is([data-slot='dropdown-menu-content'], [data-slot='context-menu-content'], [data-slot='select-content'], [data-slot='dropdown-menu-sub-content'], [data-slot='context-menu-sub-content']) :is([role='menuitem'], [role='option'], [role='menuitemcheckbox'], [role='menuitemradio']):is(:hover, [data-highlighted], :focus-visible),",
    // cmdk pickers (model, station, command palette) mark their row with data-selected, not focus
    ":is([data-slot='popover-content'], [data-slot='dialog-content'], [data-slot='command']) :is([cmdk-item], [data-slot='command-item'])[data-selected='true'] {",
    '  background: var(--atr-hover) !important;',
    '  color: var(--atr-ink-0) !important;',
    '}',
    // ── One menu kit ──
    // Hermes already routes every floating list through one class set; these
    // pin its pieces to Atrium's tokens so Hermes menus, cmdk pickers and the
    // status card read as one family: concentric radii, one ink ramp, one
    // edge colour, one icon size, accent only on the check.
    `${MENU_SURFACES} { padding: 0.25rem !important; }`,
    `${MENU_SURFACES} ${MENU_ROWS} {`,
    '  border-radius: var(--atr-r-2, 8px) !important;',
    '  color: var(--atr-ink-1);',
    '  gap: 0.5rem;',
    '}',
    `${MENU_SURFACES} ${MENU_ROWS} svg:not([class*='text-destructive']):not([class*='text-red']) { color: var(--atr-ink-2); }`,
    `${MENU_SURFACES} ${MENU_ROWS}:is(:hover, [data-highlighted], [data-selected='true'], :focus-visible) svg:not([class*='text-destructive']):not([class*='text-red']) { color: var(--atr-ink-0); }`,
    `${MENU_SURFACES} :is([data-slot$='-label'], [cmdk-group-heading]) { color: var(--atr-ink-3) !important; }`,
    `${MENU_SURFACES} :is([data-slot$='-separator'], [role='separator'], [cmdk-separator]) { background: var(--atr-edge) !important; }`,
    `${MENU_SURFACES} :is([data-slot$='-shortcut'], kbd, [data-slot='kbd']) { color: var(--atr-ink-3) !important; background: transparent !important; border-color: var(--atr-edge) !important; }`,
    `${MENU_SURFACES} :is([data-slot$='-item-indicator'], [data-state='checked'] > span:first-child) svg { color: var(--atr-ink-0) !important; }`,
    `${MENU_SURFACES} [data-slot='command-input-wrapper'] { border-color: var(--atr-edge) !important; }`,
    `${MENU_SURFACES} [data-slot='command-input'] { background: transparent !important; color: var(--atr-ink-0); }`,
    "[data-slot='tooltip-content'] { border-radius: var(--atr-r-2, 8px) !important; }",
    ":is([data-slot='dialog-content'], [data-slot='alert-dialog-content'], [data-slot='sheet-content']) {",
    '  background: var(--atr-glass-strong) !important;',
    '  border-color: transparent !important;',
    '  box-shadow: var(--atr-lift-float) !important;',
    // Large sheets do not frost live: this was the one remaining big-surface
    // backdrop blur, and a still picture gains nothing from re-blurring it.
    '  backdrop-filter: none;',
    '  -webkit-backdrop-filter: none;',
    '  color: var(--atr-ink-1);',
    '}',
    "[data-slot='sheet-content'] { border-radius: var(--atr-radius-lg) !important; }",
    ":is([data-slot='dialog-content'], [data-slot='alert-dialog-content']) { border-radius: var(--atr-radius-lg) !important; }",
    // ── The command prompt: the sheet, its well, its actions ──────────────
    // A command is content INSIDE the dialog, not a second dialog. The host's
    // LogView was a hairline box with no fill at the sheet's own edge, and its
    // `rounded-lg` resolved against the app's .2 radius scalar (2.4px) while
    // the sheet sits at 16px, so it read as a cramped, square-cornered cut-out.
    // One step down the surface ladder: a recessed well, its own breathing
    // room, and the control radius shared with the password field.
    // The `html body …[class]` shape is deliberate: the app's global hairline
    // rule is more specific than a bare `[data-slot]` selector, so these
    // declarations have to outrank it or the well keeps the app's border.
    "html body [data-slot='dialog-content'][class][data-state],",
    "html body [data-slot='alert-dialog-content'][class][data-state],",
    "html body [data-slot='sheet-content'][class][data-state] {",
    '  border-color: transparent !important;',
    '}',
    // A 20px gutter keeps the well's curve clear of the sheet's corner.
    "[data-slot='dialog-content'] > div[class*='grid'] {",
    '  padding: 1.25rem !important;',
    '}',
    "html body [data-slot='dialog-content'] [role='region'][data-selectable-text='true'] {",
    '  margin: 0.25rem 0 0.5rem !important;',
    '  padding: 0.5rem 0.75rem !important;',
    '  min-height: 2.25rem !important;',
    '  background: var(--atr-well-prompt) !important;',
    '  border: 1px solid var(--atr-edge) !important;',
    '  border-radius: var(--atr-r-2, 8px) !important;',
    '  color: var(--atr-ink-1) !important;',
    '  font-size: 0.75rem !important;',
    '  line-height: 1.55 !important;',
    '  overflow-wrap: anywhere;',
    '  scrollbar-gutter: stable;',
    '  scrollbar-width: thin;',
    '}',
    // The password field is the same control family as the well above: one
    // fill, one hairline, one radius. Focus owns the ring; the base state does
    // not paint a second inset shadow.
    "html body [data-slot='dialog-content'][class] :is(input:not([type='checkbox']):not([type='radio']):not([type='range']), textarea)[class] {",
    '  background: var(--atr-well-prompt) !important;',
    '  border-radius: var(--atr-r-2, 8px) !important;',
    '  min-height: 2.25rem;',
    '  padding: 0.5rem 0.75rem !important;',
    '  color: var(--atr-ink-0) !important;',
    '  font-size: 0.8125rem !important;',
    '  caret-color: var(--atr-ink-0);',
    '}',
    // Border and shadow live in the two state rules, so the focused state can
    // never lose its ring to the base declaration (both are the same selector
    // plus one pseudo-class).
    "html body [data-slot='dialog-content'][class] :is(input:not([type='checkbox']):not([type='radio']):not([type='range']), textarea)[class]:not(:focus-visible) {",
    '  border: 1px solid var(--atr-edge) !important;',
    '  box-shadow: none !important;',
    '}',
    "html body [data-slot='dialog-content'][class] :is(input:not([type='checkbox']):not([type='radio']):not([type='range']), textarea)[class]:focus-visible {",
    '  border: 1px solid color-mix(in srgb, var(--atr-accent) 60%, transparent) !important;',
    '  box-shadow: 0 0 0 3px color-mix(in srgb, var(--atr-accent) 16%, transparent) !important;',
    '  outline: none !important;',
    '}',
    "html body [data-slot='dialog-content'][class] :is(input, textarea)[aria-invalid='true']:not(:focus-visible) {",
    '  border-color: var(--dt-destructive, #cf2d56) !important;',
    '}',
    "html body [data-slot='dialog-content'] :is(input, textarea)::placeholder {",
    '  color: var(--atr-ink-3) !important;',
    '  opacity: 1;',
    '}',
    // Chromium paints autofill with its own yellow/blue slab over the well.
    "html body [data-slot='dialog-content'] input:-webkit-autofill,",
    "html body [data-slot='dialog-content'] input:-webkit-autofill:hover,",
    "html body [data-slot='dialog-content'] input:-webkit-autofill:focus {",
    '  -webkit-box-shadow: 0 0 0 1000px var(--atr-well-prompt) inset !important;',
    '  -webkit-text-fill-color: var(--atr-ink-0) !important;',
    '  caret-color: var(--atr-ink-0);',
    '}',
    // The always-allow confirmation shows the command in a plain <pre> rather
    // than a LogView; it belongs to the same well family.
    "html body [data-slot='dialog-content'][class] pre[class] {",
    '  margin: 0.25rem 0 0.5rem !important;',
    '  padding: 0.5rem 0.75rem !important;',
    '  background: var(--atr-well-prompt) !important;',
    '  border: 1px solid var(--atr-edge) !important;',
    '  border-radius: var(--atr-r-2, 8px) !important;',
    '  color: var(--atr-ink-1) !important;',
    '  font-size: 0.75rem !important;',
    '  line-height: 1.55 !important;',
    '  overflow-wrap: anywhere;',
    '}',
    // A footer is an action bar, not another row of content: one hairline and
    // a little air put Cancel/Send apart from the form above.
    "html body [data-slot='dialog-content'][class] [data-slot='dialog-footer'] {",
    '  margin-top: 0.1rem;',
    '  padding-top: 0.75rem;',
    '  border-top: 1px solid var(--atr-edge);',
    '  border-top-color: var(--atr-edge) !important;',
    '  gap: 0.5rem;',
    '}',
    "[data-slot='dialog-footer'] [data-slot='button'] {",
    '  min-height: 2rem;',
    '  border-radius: var(--atr-r-control) !important;',
    '}',
    // ── Command approval (the transcript card) ────────────────────────────
    // The host paints this card with the chat-surface token, so it was the one
    // card in a conversation that did not wear Atrium's material. One 12px
    // frame around header + code + actions, one well for the command, and the
    // actions on their own band.
    "html body :is([data-slot='card-stack-surface'], [data-slot='card-stack-edge'])[class] {",
    '  background: var(--atr-side-card) !important;',
    '  border: 0 !important;',
    '  border-radius: var(--atr-radius) !important;',
    '  box-shadow: var(--atr-lift) !important;',
    '}',
    "[data-slot='tool-approval-card'] {",
    '  padding: 0.75rem 0.75rem 0.5rem;',
    '}',
    "[data-slot='tool-approval-card'] > div:first-child {",
    '  padding: 0 0 0.5rem !important;',
    '  color: var(--atr-ink-2) !important;',
    '}',
    "[data-slot='tool-approval-card'] > pre {",
    '  margin: 0 0 0.5rem !important;',
    '  padding: 0.75rem !important;',
    '  background: var(--atr-well-prompt) !important;',
    '  border: 1px solid var(--atr-edge-strong) !important;',
    '  border-radius: var(--atr-r-1, 4px) !important;',
    '  color: var(--atr-ink-1) !important;',
    '  font-size: 0.75rem !important;',
    '  line-height: 1.55 !important;',
    '  overflow-wrap: anywhere;',
    '  scrollbar-gutter: stable;',
    '}',
    "[data-slot='tool-approval-actions'] {",
    '  padding: 0.5rem 0 0 !important;',
    '  border-top: 1px solid var(--atr-edge);',
    '  gap: 0.35rem !important;',
    '}',
    "[data-slot='tool-approval-actions'] [data-slot='button'] {",
    '  min-height: 1.75rem;',
    '  border-radius: var(--atr-r-control) !important;',
    '}',
    "[data-slot='tool-approval-actions'] [data-variant='secondary'] {",
    '  background: var(--atr-hover) !important;',
    '  color: var(--atr-ink-1) !important;',
    '}',
    "[data-slot='tool-approval-actions'] [data-variant='secondary']:hover {",
    '  background: color-mix(in srgb, var(--atr-ink-0) 10%, transparent) !important;',
    '}',
    ":is([data-slot='dialog-content'], [data-slot='popover-content']) [data-slot='command'] { background: transparent !important; }",
    "[data-slot='tooltip-content'] {",
    '  background: var(--atr-glass-strong) !important;',
    '  color: var(--atr-ink-0) !important;',
    '  border: none !important;',
    '  box-shadow: var(--atr-lift) !important;',
    '  backdrop-filter: var(--atr-frost);',
    '  -webkit-backdrop-filter: var(--atr-frost);',
    '}',
    "[data-slot='tooltip-content'] svg[class*='fill-'] { fill: var(--atr-glass-strong) !important; }",
    // Inline widgets in the transcript (approvals, clarify prompts, code and
    // diff cards) sit on the picture too, so they wear the same card.
    ":is([data-slot='aui_thread-content'], [data-slot='thread']) :is([data-slot='clarify-inline'], [data-slot='code-card'], [data-slot='file-diff-panel'], [class*='bg-(--ui-widget-surface-background)'], [class*='bg-(--ui-chat-surface-background)']) {",
    '  background: var(--atr-glass) !important;',
    '  border-color: transparent !important;',
    '  border-radius: var(--atr-radius) !important;',
    '  box-shadow: var(--atr-lift) !important;',
    '}',
    // Code and diffs sit in the look's deepest ground, opaque. The app picks the
    // syntax colours, so what is behind them is what decides their contrast, and
    // glass over a picture left that to the picture. The scroll fade takes the
    // same colour, or it ends the block in a pale band. The app also dims the
    // dark syntax colours, which puts comments under AA; this lifts them instead
    // (CODE_BLOCK, measured by dev/measure-palettes.mjs). The edge shows where
    // a block starts when its ground matches the reply panel.
    ":is([data-slot='aui_thread-content'], [data-slot='thread']) :is([data-slot='code-card'], [data-slot='file-diff-panel']) {",
    '  border: 1px solid var(--atr-hair) !important;',
    '}',
    ...(codeOnDeeper() ? [
    ":is([data-slot='aui_thread-content'], [data-slot='thread']) :is([data-slot='code-card'], [data-slot='file-diff-panel']) {",
    `  background: ${SKIN.deeper} !important;`,
    `  --expandable-fade-from: ${SKIN.deeper} !important;`,
    '}',
    ] : []),
    `html.dark :is([data-slot='aui_thread-content'], [data-slot='thread']) .shiki { filter: brightness(${CODE_BLOCK.lift}) !important; }`,
    // Form controls inside any Atrium surface: a recessed well, accent focus.
    ":is([data-overlay-surface], section[class*='bg-(--ui-chat-surface-background)'], [data-slot='dialog-content']) :is(input:not([type='checkbox']):not([type='radio']):not([type='range']), textarea, [data-slot='select-trigger'], [data-slot='searchable-select-trigger']) {",
    '  background: var(--atr-well) !important;',
    '  border-color: var(--atr-edge) !important;',
    '}',
    ":is([data-overlay-surface], section[class*='bg-(--ui-chat-surface-background)'], [data-slot='dialog-content']) :is(input, textarea, [data-slot='select-trigger']):focus-visible {",
    '  border-color: color-mix(in srgb, var(--atr-accent) 55%, transparent) !important;',
    '  box-shadow: 0 0 0 3px color-mix(in srgb, var(--atr-accent) 14%, transparent) !important;',
    '  outline: none !important;',
    '}',
    ...groupedFieldCss(),
    // Scrollbars everywhere: thin and tinted, never the platform grey slab.
    '* { scrollbar-color: rgba(var(--atr-hi), 0.14) transparent; scrollbar-width: thin; }',
    ...portalCss(),
    ...NARROW_OVERLAY_CSS,
    ...cornerCss(),
  ] : []].map(lines => withCorners(lines.join('\n')))
  // Two style elements by contract: `paintSheet` installs exactly the two
  // entries in SHEET_IDS and silently drops anything past that. The array above
  // is assembled as five cascade-ordered groups (backdrop, the chrome tokens,
  // the tool/media rules, the widget tokens and the big rule block) and the
  // first two of those carry almost none of Atrium's own custom properties:
  // --atr-side-card, --theme-neutral-card and the rest live in the later
  // groups. Returning them raw meant every sidebar card read an undefined
  // variable and painted nothing, and Card opacity changed a token that was
  // never installed. Fold the groups into two halves: everything up to and
  // including the widget-token group is the base sheet, the rule block is the
  // details sheet. Keep them in order, because the rule block has to win.
  if (split) {
    const defined = sections.filter(Boolean)
    const details = defined[defined.length - 1] || ''
    return [defined.slice(0, -1).join('\n'), details]
  }
  const header = isCustomLook(LOOK_MODE)
    ? `/* Hermes Atrium · ${lookLabel(LOOK_MODE).toLowerCase()}. Your own picture, colours and opacities. */`
    : `/* Hermes Atrium · gruvbox preset. ${PAINTING_FILE} or your own picture, cover-fitted. */`
  return [header, ...sections.filter(Boolean)].join('\n')
}

// ══ §5 APP MOTION (interface animation, independent of the look) ═════════

// Interface motion is not part of the painted sheet: it must survive both the
// Background switch and Hermes Atrium styling being off, so it lives in its own
// <style>, never in sheetCss. It goes only in the classic layout. That other
// sheet is rewritten whenever a look changes (which would restart keyframes)
// and is removed when nothing of Atrium is on screen.
//
// The rules are deliberately cheap: opacity and transform only (compositor),
// plus paint-only colour swaps for hover and press. Nothing here animates a
// layout property, nothing runs continuously, and every duration is a token,
// so "Motion off" and reduced-motion both collapse the whole sheet to 1ms.
const MOTION_CSS = [
  // ── Tokens ──────────────────────────────────────────────────────────────
  // Three beats: t-1 for exits and presses, t-2 for hovers and small
  // entrances, t-3 for the moments worth watching (dialogs).
  // Quick, but not abrupt: at 90ms an exit read as a hard cut, so the floor
  // stays at 120ms. Longer beats made menus and the chat fade feel slow to
  // answer, so nothing exceeds 200ms.
  ':root {',
  '  --atr-t-1: 120ms;',
  '  --atr-t-2: 150ms;',
  '  --atr-t-3: 200ms;',
  // A calmer deceleration than a fast-start curve: eases reach their settle
  // without the initial snap that read as jarring on hovers and exits.
  '  --atr-ease: cubic-bezier(0.33, 1, 0.68, 1);',
  '  --atr-ease-out: cubic-bezier(0.16, 1, 0.3, 1);',
  '}',
  // The Motion switch (Settings > Hermes Atrium) and the OS setting both zero the
  // tokens; @starting-style and allow-discrete still apply instantly, so
  // nothing is left half-faded.
  "html[data-atr-motion='off'] {",
  '  --atr-t-1: 1ms;',
  '  --atr-t-2: 1ms;',
  '  --atr-t-3: 1ms;',
  '}',
  '@media (prefers-reduced-motion: reduce) {',
  '  :root {',
  '    --atr-t-1: 1ms;',
  '    --atr-t-2: 1ms;',
  '    --atr-t-3: 1ms;',
  '  }',
  '}',
  // ── [motion:switch] ─────────────────────────────────────────────────────
  // Session switch: core holds data-session-switching on [data-chat-surface]
  // until rows are placed and scroll is restored. The transcript stays
  // invisible for that window and the attribute lifting is the single
  // fade-in. Only the attribute is read;
  // core owns toggling it.
  "[data-chat-surface] :is([data-slot='aui_thread-viewport'], [data-slot='thread']) {",
  '  transition: opacity var(--atr-t-2) var(--atr-ease-out);',
  '}',
  "[data-chat-surface][data-session-switching] :is([data-slot='aui_thread-viewport'], [data-slot='thread']) {",
  '  opacity: 0;',
  '  transition: none;',
  '}',
  // ── [motion:menus] ──────────────────────────────────────────────────────
  // Mechanism: Radix Presence holds closing content mounted until its exit
  // animation's `animationend`; exits must therefore stay keyframes (never
  // transitions), and closed rules must keep the `both` fill mode plus
  // `pointer-events: none`. The app's animate-in/out classes emit no CSS.
  //
  // Menus, selects, popovers, dialogs and tooltips. Floating surfaces enter
  // 6px from the trigger at a hair under full size, leave along the same path
  // faster; rows and triggers only tint. Every duration is a token, so the
  // Motion switch and reduced-motion collapse the whole kit to 1ms.
  //
  // The direction comes from data-side: a surface anchored below its trigger
  // starts 6px above and settles down onto it, and so on around the ring.
  ":is([data-slot='dropdown-menu-content'], [data-slot='dropdown-menu-sub-content'], [data-slot='context-menu-content'], [data-slot='context-menu-sub-content'], [data-slot='popover-content'], [data-slot='select-content'], [data-slot='menubar-content']) {",
  '  --atr-pop-dx: 0px;',
  '  --atr-pop-dy: 0px;',
  '  transform-origin: center;',
  '}',
  ":is([data-slot='dropdown-menu-content'], [data-slot='dropdown-menu-sub-content'], [data-slot='context-menu-content'], [data-slot='context-menu-sub-content'], [data-slot='popover-content'], [data-slot='select-content'], [data-slot='menubar-content'])[data-side='bottom'] {",
  '  --atr-pop-dy: -6px;',
  '  transform-origin: top;',
  '}',
  ":is([data-slot='dropdown-menu-content'], [data-slot='dropdown-menu-sub-content'], [data-slot='context-menu-content'], [data-slot='context-menu-sub-content'], [data-slot='popover-content'], [data-slot='select-content'], [data-slot='menubar-content'])[data-side='top'] {",
  '  --atr-pop-dy: 6px;',
  '  transform-origin: bottom;',
  '}',
  ":is([data-slot='dropdown-menu-content'], [data-slot='dropdown-menu-sub-content'], [data-slot='context-menu-content'], [data-slot='context-menu-sub-content'], [data-slot='popover-content'], [data-slot='select-content'], [data-slot='menubar-content'])[data-side='left'] {",
  '  --atr-pop-dx: 6px;',
  '  transform-origin: right;',
  '}',
  ":is([data-slot='dropdown-menu-content'], [data-slot='dropdown-menu-sub-content'], [data-slot='context-menu-content'], [data-slot='context-menu-sub-content'], [data-slot='popover-content'], [data-slot='select-content'], [data-slot='menubar-content'])[data-side='right'] {",
  '  --atr-pop-dx: -6px;',
  '  transform-origin: left;',
  '}',
  ":is([data-slot='dropdown-menu-content'], [data-slot='dropdown-menu-sub-content'], [data-slot='context-menu-content'], [data-slot='context-menu-sub-content'], [data-slot='popover-content'], [data-slot='select-content'], [data-slot='menubar-content'])[data-state='open'] {",
  '  animation: atr-pop-in var(--atr-t-2) var(--atr-ease-out) both;',
  '}',
  ":is([data-slot='dropdown-menu-content'], [data-slot='dropdown-menu-sub-content'], [data-slot='context-menu-content'], [data-slot='context-menu-sub-content'], [data-slot='popover-content'], [data-slot='select-content'], [data-slot='menubar-content'])[data-state='closed'] {",
  '  animation: atr-pop-out var(--atr-t-1) var(--atr-ease) both;',
  '  pointer-events: none;',
  '}',
  // Submenus open on hover, so their entrance stays out of the pointer's way;
  // at t-1 their exit matches their entrance rather than beating it.
  ":is([data-slot='dropdown-menu-sub-content'], [data-slot='context-menu-sub-content'])[data-state='open'] {",
  '  animation-duration: var(--atr-t-1);',
  '}',
  '@keyframes atr-pop-in {',
  '  from {',
  '    opacity: 0;',
  '    transform: translate(var(--atr-pop-dx), var(--atr-pop-dy)) scale(0.97);',
  '  }',
  '}',
  '@keyframes atr-pop-out {',
  '  to {',
  '    opacity: 0;',
  '    transform: translate(var(--atr-pop-dx), var(--atr-pop-dy)) scale(0.97);',
  '  }',
  '}',
  // Rows: hover and highlight are a paint swap, never a move.
  ":is([role='menuitem'], [role='option'], [role='menuitemcheckbox'], [role='menuitemradio'], [cmdk-item], [data-slot='command-item']) {",
  '  transition: background-color var(--atr-t-2) var(--atr-ease), color var(--atr-t-2) var(--atr-ease);',
  '}',
  // Dialogs, alert dialogs and sheets: a beat slower than a menu, a whisker
  // under full size, and the same path out at exit speed.
  ":is([data-slot='dialog-content'], [data-slot='alert-dialog-content'], [data-slot='sheet-content'])[data-state='open'] {",
  '  animation: atr-dlg-in var(--atr-t-3) var(--atr-ease-out) both;',
  '}',
  ":is([data-slot='dialog-content'], [data-slot='alert-dialog-content'], [data-slot='sheet-content'])[data-state='closed'] {",
  '  animation: atr-dlg-out var(--atr-t-1) var(--atr-ease) both;',
  '  pointer-events: none;',
  '}',
  '@keyframes atr-dlg-in {',
  '  from {',
  '    opacity: 0;',
  '    transform: scale(0.985);',
  '  }',
  '}',
  '@keyframes atr-dlg-out {',
  '  to {',
  '    opacity: 0;',
  '    transform: scale(0.985);',
  '  }',
  '}',
  // Scrims fade only; harmless on installs where a slot is never emitted.
  ":is([data-slot='dialog-overlay'], [data-slot='alert-dialog-overlay'], [data-slot='sheet-overlay'])[data-state='open'] {",
  '  animation: atr-ovl-in var(--atr-t-2) var(--atr-ease-out) both;',
  '}',
  ":is([data-slot='dialog-overlay'], [data-slot='alert-dialog-overlay'], [data-slot='sheet-overlay'])[data-state='closed'] {",
  '  animation: atr-ovl-out var(--atr-t-1) var(--atr-ease) both;',
  '  pointer-events: none;',
  '}',
  '@keyframes atr-ovl-in {',
  '  from {',
  '    opacity: 0;',
  '  }',
  '}',
  '@keyframes atr-ovl-out {',
  '  to {',
  '    opacity: 0;',
  '  }',
  '}',
  // Tooltips and hover cards follow the pointer, so they only dissolve.
  ":is([data-slot='tooltip-content'], [data-slot='hover-card-content'])[data-state='open'] {",
  '  animation: atr-tip-in var(--atr-t-1) var(--atr-ease-out) both;',
  '}',
  ":is([data-slot='tooltip-content'], [data-slot='hover-card-content'])[data-state='closed'] {",
  '  animation: atr-tip-out var(--atr-t-1) var(--atr-ease) both;',
  '  pointer-events: none;',
  '}',
  '@keyframes atr-tip-in {',
  '  from {',
  '    opacity: 0;',
  '  }',
  '}',
  '@keyframes atr-tip-out {',
  '  to {',
  '    opacity: 0;',
  '  }',
  '}',
  // Select triggers wear the tint of the menu they opened; !important sits on
  // the two colour properties only, to beat app styles without touching motion.
  ":is([data-slot='select-trigger'], [data-slot='searchable-select-trigger']) {",
  '  transition: background-color var(--atr-t-2) var(--atr-ease), border-color var(--atr-t-2) var(--atr-ease);',
  '}',
  ":is([data-slot='select-trigger'], [data-slot='searchable-select-trigger']):is([data-state='open'], [aria-expanded='true']) {",
  "  background-color: color-mix(in srgb, var(--atr-accent, var(--ui-accent, #9dc4e8)) 14%, transparent) !important;",
  "  border-color: color-mix(in srgb, var(--atr-accent, var(--ui-accent, #9dc4e8)) 30%, transparent) !important;",
  '}',
  // ── [motion:history] ────────────────────────────────────────────────────
  // History panel rows, search and switch (owner: motion-history agent).
  // §5 already owns the hover/active paints; these rules only let the colour
  // swap breathe. No entrance fades on rows: the list is virtualized, so an
  // entry animation would replay on every scroll re-render.
  ":is([data-tour='sessions-sidebar'], [data-slot='sidebar-content'], [data-sessions-mode]) :is([data-slot='sidebar-menu-button'], [data-slot='sidebar-menu-action'], [data-slot='sidebar-menu-sub-button'], button, a, [role='button']) {",
  '  transition: background-color var(--atr-t-2) var(--atr-ease), color var(--atr-t-2) var(--atr-ease);',
  '}',
  // While a scroll is in flight, rows slide under a stationary pointer and
  // every newly hovered row would restart a main-thread colour transition
  // mid-gesture. The attribute is set by the capture-phase scroll listener and
  // clears 150ms after the last event, so hover still animates at rest. The
  // rule's own specificity beats the transition declarations above it.
  "html[data-atr-scrolling] :is([data-tour='sessions-sidebar'], [data-slot='sidebar-content'], [data-sessions-mode]) :is([data-slot='sidebar-menu-button'], [data-slot='sidebar-menu-action'], [data-slot='sidebar-menu-sub-button'], button, a, [role='button'], [data-row-actions] button svg) {",
  '  transition: none;',
  '}',
  // Press: a slightly stronger accent wash while the pointer is down. The
  // html prefix buys one specificity step over §5's hover/active fills, which
  // are equally important and can land after this sheet once the look sheet is
  // re-created (toggle the background off and on), so order alone must not decide.
  "html :is([data-tour='sessions-sidebar'], [data-slot='sidebar-content'], [data-sessions-mode]) :is([data-slot='sidebar-menu-button'], [data-slot='sidebar-menu-action'], [data-slot='sidebar-menu-sub-button'], button, a, [role='button']):active {",
  '  background-color: color-mix(in srgb, var(--atr-accent, #9dc4e8) 18%, transparent) !important;',
  '}',
  // Row icons and the kebab/mini-actions.
  ":is([data-tour='sessions-sidebar'], [data-slot='sidebar-content'], [data-sessions-mode]) :is([data-row-actions] button, [data-slot='sidebar-menu-action'], [data-row-actions] button svg, [data-slot='sidebar-menu-action'] svg) {",
  '  transition: color var(--atr-t-2) var(--atr-ease), background-color var(--atr-t-2) var(--atr-ease);',
  '}',
  // Search: the app's focus ring is already stripped, so the accent halo is
  // the focus indicator.
  "[data-slot='sidebar-content'] input {",
  '  transition: background-color var(--atr-t-2) var(--atr-ease), box-shadow var(--atr-t-2) var(--atr-ease);',
  '}',
  "[data-slot='sidebar-content'] input:focus-visible {",
  '  box-shadow: 0 0 0 3px color-mix(in srgb, var(--atr-accent, #9dc4e8) 14%, transparent) !important;',
  '}',
  // ── [motion:composer] ───────────────────────────────────────────────────
  // Composer, status bar and status dock (owner: motion-composer agent).
  ":is([data-slot='composer-root'], [data-slot='composer-surface'], form[data-slot='composer']) :is(button, [role='button']) {",
  '  transition: background-color var(--atr-t-2) var(--atr-ease), color var(--atr-t-2) var(--atr-ease), transform var(--atr-t-1) var(--atr-ease);',
  '}',
  ":is([data-slot='composer-root'], [data-slot='composer-surface'], form[data-slot='composer']) :is(button, [role='button']):not([aria-haspopup]):not([data-slot='select-trigger']):not([data-slot='searchable-select-trigger']):active {",
  '  transform: scale(0.96);',
  '}',
  ":is([data-slot='composer-root'], [data-slot='composer-status-stack'], [data-slot='statusbar']) :is([data-slot='select-trigger'], [data-slot='searchable-select-trigger'], button[aria-haspopup], [role='button'][aria-haspopup]) {",
  // border-color included: this rule outranks the menus block's trigger rule,
  // so a shorter list here would snap the open-state border instead of fading.
  '  transition: background-color var(--atr-t-2) var(--atr-ease), border-color var(--atr-t-2) var(--atr-ease), color var(--atr-t-2) var(--atr-ease);',
  '}',
  ":is([data-slot='composer-root'], [data-slot='composer-status-stack'], [data-slot='statusbar']) :is([data-slot='select-trigger'], [data-slot='searchable-select-trigger'], button[aria-haspopup], [role='button'][aria-haspopup]):is([data-state='open'], [aria-expanded='true']) {",
  '  background-color: color-mix(in srgb, var(--atr-accent, var(--ui-accent, #9dc4e8)) 14%, transparent) !important;',
  '  color: var(--atr-ink-0, var(--ui-text-primary)) !important;',
  '}',
  ":is([data-slot='statusbar'], [data-slot='composer-status-stack']) :is(button, [role='button'], a) {",
  '  transition: background-color var(--atr-t-2) var(--atr-ease), color var(--atr-t-2) var(--atr-ease);',
  '}',
  // The Simple-mode dock tab is styled by DOCK_CSS, which is written after
  // this sheet: its transitions are tokenized there instead of duplicated
  // here, where they would lose the cascade anyway.
  // ── [motion:tools] ──────────────────────────────────────────────────────
  // Tool blocks, thinking disclosure, message actions (owner: motion-tools agent).
  // Chrome only: an open/close eases paint (bg, border, shadow), never size.
  // Deliberately absent until a live DOM sample lands: any content-expand or
  // caret-rotate (the disclosure's open state may announce via aria-expanded
  // or data-state — unverified), and the exact assistant action-cluster class
  // (the selector below follows the proven user-message convention and is
  // inert when that class is not emitted).
  "[data-slot='tool-block'] {",
  '  transition: background-color var(--atr-t-2) var(--atr-ease), border-color var(--atr-t-2) var(--atr-ease), box-shadow var(--atr-t-2) var(--atr-ease);',
  '}',
  "[data-slot='tool-block'] :is(button, [role='button'], summary) {",
  '  transition: background-color var(--atr-t-2) var(--atr-ease), color var(--atr-t-2) var(--atr-ease);',
  '}',
  "[data-slot='aui_thinking-disclosure'] {",
  '  transition: background-color var(--atr-t-2) var(--atr-ease), border-color var(--atr-t-2) var(--atr-ease), box-shadow var(--atr-t-2) var(--atr-ease);',
  '}',
  "[data-slot='aui_thinking-disclosure'] :is(button, [role='button'], summary) {",
  '  transition: background-color var(--atr-t-2) var(--atr-ease), color var(--atr-t-2) var(--atr-ease);',
  '}',
  ":is([data-slot='aui_assistant-message-root'], [data-slot='assistant-message']) :is(button, [role='button'], a) {",
  '  transition: background-color var(--atr-t-2) var(--atr-ease), color var(--atr-t-2) var(--atr-ease), opacity var(--atr-t-2) var(--atr-ease);',
  '}',
  ":is([data-slot='aui_assistant-message-root'], [data-slot='assistant-message']) :is([class*='group-hover/assistant-message'], [class*='group-hover/message']) {",
  '  transition: opacity var(--atr-t-2) var(--atr-ease);',
  '}',
].join('\n')

// Writes one of the plugin's <style> elements; empty css removes it.
const writeStyle = (id, css) => {
  if (typeof document === 'undefined' || !document.head) return
  const current = document.getElementById(id)
  if (!css) { current?.remove(); return }
  const el = current || document.head.appendChild(Object.assign(document.createElement('style'), { id }))
  if (el.textContent !== css) el.textContent = css
}


// ══ §6 PAINTING, THEMES & ACCENT ═══════════════════════════════════════════

// The sheet is one of the looks and never changes on its own: paint it when a
// switch moves, when the skin changes, or when the picture finishes loading.
const SHEET_IDS = ['atr-chrome-base', 'atr-chrome-details']

const paintSheet = (date, gl = false, opts = {}) => {
  if (typeof document === 'undefined') return
  const backdrop = opts.backdrop !== false
  const chrome = opts.chrome !== false
  if (!backdrop && !chrome) { clearSheet(); return }
  const sections = sheetCss(date, gl, { backdrop, chrome, split: true })
  SHEET_IDS.forEach((id, i) => {
    const existing = document.getElementById(id)
    if (existing) {
      if (existing.textContent !== sections[i]) existing.textContent = sections[i]
    } else {
      const el = document.createElement('style')
      el.id = id
      el.textContent = sections[i]
      document.head.appendChild(el)
    }
  })
}

const clearSheet = () => {
  if (typeof document === 'undefined') return
  for (const id of SHEET_IDS) document.getElementById(id)?.remove()
}

// One stable host entry; the look itself lives in Atrium settings.
const THEME_NAME = 'hermes-atrium'
// The gallery reads the same list the chip does, so a look can never show up in
// one and be missing from the other. Only Gruvbox needs a drawn preview: every
// Custom tile shows its own picture, and falls back to an empty material.
//
// The tile's label names what a slot is, and its description says which designed
// look it starts as, because "Your own picture and colours" told a new user nothing
// about the three looks waiting there. A slot you have changed still carries its
// preset's name: it is the slot's identity, not a claim about its contents.
const APPEARANCE_LOOKS = LOOK_IDS.map(id => ({
  id,
  preview: id === 'gruvbox'
    ? 'linear-gradient(165deg, #767b52 35%, #aa9a6d 36%, #aa9a6d 56%, #4d593c 57%, #353a2e)'
    : 'var(--ui-widget-surface-background)'
}))
// What a look's tile paints: its picture, resolved through the assets marker, or
// the look's own fallback. Takes the picture rather than a look id, because the
// records live inside register() and this is a module-level helper.
const lookPreview = (image, fallback) => {
  const url = assetImage(image)
  return url ? `center / cover ${cssUrl(url)}` : fallback
}
// Every theme name Hermes Atrium owns; anything else is the user's own pick.
// The legacy name is the one the first Atrium build published (`atrium`),
// before the plugin took the id `hermes-atrium`. An install that upgrades
// keeps that name in the app's appearance store until the next pick, so it must
// keep counting as ours or the plugin would park itself on the first launch
// after a rename.
const LEGACY_THEMES = ['atrium']
// Hermes saves an accent set in chat as a full copy of the theme, named
// `<base>-accent-<hex>` (accentedTheme in the app's themes/context.tsx). That is
// still our theme, with that accent on it. Counting it as foreign parked Atrium.
const ACCENT_COPY = /-accent-([0-9a-f]{3,8})$/i
const themeBase = name => String(name || '').replace(ACCENT_COPY, '')
const isOurTheme = name => {
  const base = themeBase(name)
  return base === THEME_NAME || base === GROUND_THEME || LEGACY_THEMES.includes(base)
}

// ── Snippet card ───────────────────────────────────────────────────────────
// `::snippet{title="…" value="…" note="…" tone="accent"}`
// A leaf directive on its own line: attrs only, so the card stays a summary and
// the prose around it stays prose. One calm box, no chrome, in Hermes tokens.

// ══ §7 SNIPPET CARDS & LOOK CHIP ═══════════════════════════════════════════

const TONES = { accent: 'accent', plain: 'plain' }

// Geometry and colour live in INLINE styles, deliberately. Tailwind compiles
// only the classes the app's own sources use, so a runtime plugin's novel
// utilities (`rounded-[0.875rem]`, `max-w-[34rem]`) never reach the stylesheet
// and silently do nothing — the first cut of this card rendered full-width and
// square because of exactly that. The tokens below are the app's real CSS vars.

// Minimal pass. One calm
// strip in the sidebar-card material: the title in Hermes's section-label face
// (as PINNED / SESSIONS), the value large, the note and source quieter. The
// action is a copy icon that surfaces on hover/focus. Accent shows only in
// the label colour. Classes plus one tiny
// always-on stylesheet (SNIPPET_CSS), because hover cannot be inline.
const SNIPPET_CSS = [
  '.atr-snip { position: relative; display: flex; flex-direction: column; gap: 0.2rem; max-width: 34rem; margin: 0.5rem 0;',
  '  padding: 0.75rem; border-radius: var(--atr-radius, 12px); box-sizing: border-box;',
  '  background: var(--atr-side-card, var(--ui-widget-surface-background)); color: var(--atr-ink-1, var(--ui-text-secondary)); }',
  '.atr-snip-head { display: flex; align-items: center; gap: 0.5rem; min-height: 1rem; }',
  '.atr-snip-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;',
  '  font-size: 0.64rem; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; color: var(--atr-ink-3, var(--ui-text-tertiary)); }',
  ".atr-snip[data-tone='accent'] .atr-snip-title { color: var(--atr-ink-0); }",
  '.atr-snip-acts { margin-left: auto; display: flex; gap: 0.1rem; opacity: 0; transition: opacity 140ms ease; }',
  '.atr-snip:is(:hover, :focus-within) .atr-snip-acts { opacity: 1; }',
  '.atr-snip-act { display: grid; place-items: center; width: 1.4rem; height: 1.4rem; padding: 0; border: 0; border-radius: var(--atr-r-1, 4px);',
  '  background: transparent; color: var(--atr-ink-3, var(--ui-text-tertiary)); cursor: pointer; transition: background-color 120ms ease, color 120ms ease; }',
  '.atr-snip-act:hover, .atr-snip-act:focus-visible { background: var(--atr-hover, color-mix(in srgb, var(--ui-text-primary) 8%, transparent)); color: var(--atr-ink-0, var(--ui-text-primary)); outline: none; }',
  '.atr-snip-act .atr-snip-done { display: none; }',
  '.atr-snip-act[data-done] .atr-snip-idle { display: none; }',
  '.atr-snip-act[data-done] .atr-snip-done { display: inline-flex; color: var(--atr-ink-1); }',
  '.atr-snip-value { font-size: 0.95rem; line-height: 1.45; color: var(--atr-ink-0, var(--ui-text-primary)); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }',
  '.atr-snip-note { font-size: 0.8125rem; line-height: 1.55; color: var(--atr-ink-2, var(--ui-text-secondary)); }',
  '.atr-snip-source { font-size: 0.6875rem; color: var(--atr-ink-3, var(--ui-text-tertiary)); }',
  // no title: the actions ride the value line instead of an empty head
  '.atr-snip:not(:has(.atr-snip-title)) .atr-snip-head { position: absolute; top: 0.45rem; right: 0.5rem; }',
  '.atr-snip:not(:has(.atr-snip-title)) { padding-right: 3.4rem; }',
].join('\n')

const ensureSnippetStyle = () => {
  if (typeof document === 'undefined' || document.getElementById('atr-snippet-style')) return
  const el = document.createElement('style')
  el.id = 'atr-snippet-style'
  el.textContent = withCorners(SNIPPET_CSS)
  document.head.appendChild(el)
}

function SnippetCard({ attrs, onCopy }) {
  const t = useText()
  const title = attrs.title || ''
  const value = attrs.value || ''
  const note = attrs.note || ''
  const source = attrs.source || ''
  const accent = TONES[attrs.tone] === 'accent'

  const body = [title, value, note, source].filter(Boolean).join(' — ')

  return jsxs('div', {
    className: 'atr-snip',
    'data-tone': accent ? 'accent' : 'plain',
    children: [
      jsxs('div', {
        className: 'atr-snip-head',
        children: [
          title ? jsx('div', { className: 'atr-snip-title', children: title }) : null,
          jsxs('div', {
            className: 'atr-snip-acts',
            children: [
              jsx('button', {
                'aria-label': t('copy'),
                className: 'atr-snip-act',
                onClick: event => onCopy(body, event.currentTarget),
                title: t('copy'),
                type: 'button',
                children: [
                  jsx('span', { className: 'atr-snip-idle', children: jsx(Codicon, { name: 'copy', size: '0.85rem' }) }),
                  jsx('span', { className: 'atr-snip-done', children: jsx(Codicon, { name: 'check', size: '0.85rem' }) })
                ]
              })
            ]
          })
        ]
      }),
      value ? jsx('div', { className: 'atr-snip-value', children: value }) : null,
      note ? jsx('div', { className: 'atr-snip-note', children: note }) : null,
      source ? jsx('div', { className: 'atr-snip-source', children: source }) : null
    ]
  })
}

// ── Which theme, mode and layout are on ────────────────────────────────────
// Reports the theme in use, light or dark, and which layout the window has. Not
// withdrawn on unmount: none of it changes because the title bar went away. The
// theme goes first, so the first paint has the right mode.
const useHostReport = ({ onTheme, onShell }) => {
  const portal = usePortalShell()
  const { themeName, resolvedMode } = useTheme()
  useEffect(() => { onTheme(themeName, resolvedMode) }, [themeName, resolvedMode])
  useEffect(() => { onShell(portal) }, [portal])
}
// Renders nothing. The redesign keeps it mounted on every page.
function ShellMark(props) {
  useHostReport(props)
  return null
}

// ── Clock chip ─────────────────────────────────────────────────────────────
// Inline styles again (same reason as the card), plus one accent dot: a chip
// this quiet was invisible at the far end of the bar, and a lamp reads faster
// than a word.

function PhaseChip({ appearance, onSelect, ...report }) {
  const t = useText()
  const selected = useValue(appearance)
  // The classic layout takes the title bar away while Settings is open, which is
  // where themes and the layout are picked, so the chip reports as well.
  useHostReport(report)
  const choices = [...LOOK_IDS, 'hermes'].map(id => [id, lookName(t, id)])
  return jsxs(Select, { value: selected, onValueChange: onSelect, children: [
    // 18px inside the status bar's 20px row (`h-5`). The control's default
    // `h-7` stood 4px proud of the bar at top and bottom. Sized inline rather
    // than by class: a plugin only gets the utilities the app's own sheet
    // already compiled, and the app ships no 18px height class.
    jsx(SelectTrigger, {
      'aria-label': t('chip'),
      className: 'w-auto text-xs',
      // Type matches the bar's own items (0.6875rem, regular, tertiary ink)
      // rather than the control's heavier default, so it reads as one of them.
      style: { height: '18px', minHeight: 0, alignSelf: 'center', paddingBlock: 0, paddingInline: '6px', gap: '4px', fontSize: '0.6875rem', fontWeight: 400, color: 'var(--ui-text-tertiary)' },
      children: jsx(SelectValue, {})
    }),
    jsx(SelectContent, { children: choices.map(([id, label]) => jsx(SelectItem, { value: id, children: label }, id)) })
  ] })
}


// ══ §8 PLUGIN REGISTRATION (register: settings, theme, timers) ═════════════


// ── The Atrium mark ─────────────────────────────────────────────────────────
// An atrium is the day-lit room at the heart of a house, and what this plugin
// does is give Hermes a view: a picture behind the app, seen through glass.
// So the mark is an arched window on a sill with a landscape in it. Two cuts of
// one drawing:
//   - the Settings glyph rides the codicon slot as a CSS mask, so it is one colour
//     and takes the rail's own ink and hover states like every core icon. At
//     16px a sun in the arch reads as an eye, so this cut has mountains only.
//   - the header mark is drawn in currentColor, with the pane and the sun in
//     Atrium's accent, so the mark changes colour with the look the way the
//     panels do. The pane is a faint wash of the accent: the tinted glass.
const ATRIUM_ARCH = 'M5 21V10.5a7 7 0 0 1 14 0V21'
const ATRIUM_GLYPH_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'
  + `<defs><clipPath id="a"><path d="${ATRIUM_ARCH}z"/></clipPath></defs>`
  + '<g clip-path="url(#a)"><path fill="#000" d="M4 21v-3.2l4.6-5.3 3.3 3.6 2.4-2.6 5.7 6.2V22H4z"/></g>'
  + `<path fill="none" stroke="#000" stroke-width="1.9" stroke-linejoin="round" d="${ATRIUM_ARCH}"/>`
  + '<path fill="none" stroke="#000" stroke-width="1.9" stroke-linecap="round" d="M3 21h18"/>'
  + '</svg>'
const ATRIUM_MARK_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="100%" height="100%" style="display:block" aria-hidden="true">'
  + `<defs><clipPath id="atr-mark-arch"><path d="${ATRIUM_ARCH}z"/></clipPath></defs>`
  + `<path d="${ATRIUM_ARCH}z" style="fill:var(--atr-accent, currentColor)" fill-opacity=".16"/>`
  + '<g clip-path="url(#atr-mark-arch)">'
  + '<path fill="currentColor" fill-opacity=".45" d="M4 17.6c2.4-2.3 4.7-3 7.1-1.7 2.5 1.3 5 .5 7.9-2.3V22H4z"/>'
  + '<path fill="currentColor" fill-opacity=".9" d="M4 20.2c3.1-1.9 6.6-2.3 10-.9 2.1.9 3.7.7 6-.5V22H4z"/>'
  + '</g>'
  + '<circle cx="14.4" cy="9.4" r="1.9" style="fill:var(--atr-accent, currentColor)"/>'
  + `<path fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round" d="${ATRIUM_ARCH}"/>`
  + '<path fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" d="M3 21h18"/>'
  + '</svg>'

const ATRIUM_ICON_CSS = [
  '.codicon.codicon-atrium::before {',
  "  content: ''; display: inline-block; width: 1em; height: 1em; vertical-align: -0.125em;",
  '  background-color: currentColor;',
  `  -webkit-mask: url("data:image/svg+xml,${encodeURIComponent(ATRIUM_GLYPH_SVG)}") center / contain no-repeat;`,
  `  mask: url("data:image/svg+xml,${encodeURIComponent(ATRIUM_GLYPH_SVG)}") center / contain no-repeat;`,
  '}'
].join('\n')

const TRANSPARENT_HERMES_WINDOWS = new Set(['overlay', 'hud', 'quick', 'wake'])

function isTransparentHermesWindow(search = typeof location !== 'undefined' ? location.search : '') {
  try {
    return TRANSPARENT_HERMES_WINDOWS.has(new URLSearchParams(search || '').get('win'))
  } catch {
    return false
  }
}

export default {
  id: 'hermes-atrium',
  name: 'Hermes Atrium',
  description: 'Customizable themes for Hermes: a painting or your own picture behind the app, tinted glass surfaces, reply panels and calmer chat.',

  register(ctx) {
    // Hermes's transparent helper windows (the popped-out pet, the HUD, quick
    // entry, the wake indicator) load every plugin too. They must show the
    // desktop behind them, so Atrium paints nothing there: no picture, no glass.
    // Keep this list in step with TRANSPARENT_WINDOWS in Hermes's main.tsx.
    if (isTransparentHermesWindow()) return

    // A plugin is a guest: leave the host as we found it when it unloads. Hermes
    // takes back what came through ctx, this takes back the rest. It is registered
    // before the first style goes in, so a load that throws partway is cleaned up
    // too, which is why it may only name what exists by this line. Work that was
    // waiting on a file or the clipboard checks atrDisposed: ctx no longer cleans
    // up what is taken out after a stop.
    let atrDisposed = false
    ctx.onDispose(() => {
      atrDisposed = true
      clearSheet()
      for (const id of ['atr-icon-style', 'atr-snippet-style', 'atr-motion-style', 'atr-pane-rail', 'atr-reply-ground', STAGE_VEIL_ID, REPLY_PROBE_ID]) document.getElementById(id)?.remove()
      pictureReady = () => {}
      focusPictureReady = () => {}
      const root = document.documentElement
      root.style.removeProperty('--atr-sun')
      for (const name of ['data-atr-motion', 'data-atr-chat', 'data-atr-scrolling']) root.removeAttribute(name)
    })

    ctx.i18n.register({ en: EN })

    const stored = key => ctx.storage.get(key, undefined)

    // Give back the space earlier builds took (see RETIRED_KEYS). The old ids
    // are outside ctx.storage's scope, so their keys are removed by full name.
    for (const key of RETIRED_KEYS) { try { ctx.storage.remove(key) } catch {} }
    try {
      const area = typeof window !== 'undefined' ? window.localStorage : null
      if (area) for (const id of LEGACY_STORE_IDS) for (const key of LEGACY_STORE_KEYS) area.removeItem(`hermes.plugin.${id}.${key}`)
    } catch { /* storage unavailable: nothing to give back */ }

    // the Settings glyph (see "The Atrium mark")
    if (typeof document !== 'undefined' && document.head) {
      document.getElementById('atr-icon-style')?.remove()
      const iconStyle = document.createElement('style')
      iconStyle.id = 'atr-icon-style'
      iconStyle.textContent = ATRIUM_ICON_CSS
      document.head.appendChild(iconStyle)
    }

    // Leftovers from an older build that died before registering its disposer: a
    // stale canvas or starfield is a full-screen layer at z-index
    // -1, so it would sit on top of the sheet.
    for (const staleId of ['atr-gl-sky', 'atr-gl-sky-style', 'atr-aurora-stars', ...SHEET_IDS]) {
      let stale = document.getElementById(staleId)
      while (stale) {
        if (stale.parentNode) stale.parentNode.removeChild(stale)
        stale = document.getElementById(staleId)
      }
    }

    // ── The labels of a collapsed pane ──────────────────────────────────────
    // A minimized zone is drawn by the app as a narrow vertical rail: its tabs
    // carry `data-vertical` and set their label in vertical writing, so the old
    // failure (a word wrapped one letter per line in a sliver) no longer
    // happens and nothing here has to measure tabs or watch the page. What is
    // left is the look: the rail's tabs take the Atrium ink ramp instead of
    // the host's grey gutter, quiet when idle and full ink for the selected
    // tab, keyed on the app's own attributes.
    const PANE_RAIL_CSS = [
      "[data-slot='pane-tab'][data-vertical] {",
      '  background: transparent !important;',
      '  box-shadow: none !important;',
      '  color: var(--atr-ink-3, var(--ui-text-tertiary)) !important;',
      '  transition: color 120ms ease;',
      '}',
      "[data-slot='pane-tab'][data-vertical]:hover {",
      '  color: var(--atr-ink-1, var(--ui-text-secondary)) !important;',
      '}',
      "[data-slot='pane-tab'][data-vertical]:is([aria-selected='true'], [data-active='true']) {",
      '  color: var(--atr-ink-0, var(--ui-text-primary)) !important;',
      '}'
    ].join('\n')

    // ── Which layout is on ──────────────────────────────────────────────────
    // Atrium paints the redesigned layout only. ShellMark and the status chip
    // (§7) report which one the window has. Until then nothing is painted.
    // That also covers the popped-out Browser window, which is always classic
    // and has no title bar to report from.
    let redesigned = false
    const auto = atom(stored(STORE_KEYS.auto) !== false)
    // Picking another theme in Appearance must really switch to it:
    // while one is selected, Hermes Atrium draws no painting and asks for no theme. Picking
    // a Hermes Atrium theme, the status chip or a look wakes it again. Remembered across restarts.
    // A start under one of Atrium's own themes wakes it too (reportTheme).
    let away = stored('away') === true || stored(STORE_KEYS.auto) === false
    // The desktop tint is gone. Its old `gruvboxTint` palette is in
    // RETIRED_KEYS, so the load-time cleanup deletes it: the store is shared and
    // full means broken, and no build reads that key any more.
    // The stored look is whichever look was last chosen. An unknown value (a
    // downgrade, a hand-edited key) falls back to Gruvbox rather than leaving
    // the chip and the sheet with no look at all.
    const storedLook = () => (LOOK_IDS.includes(stored(STORE_KEYS.look)) ? stored(STORE_KEYS.look) : 'gruvbox')
    const appearance = atom(away ? 'hermes' : storedLook())
    const appearanceAssets = atom(0)
    const wake = () => { away = false; ctx.storage.set('away', false) }
    // Two independent switches. `backdropOn` shows the picture; `chrome` is
    // Atrium's sheet of glass, type and controls. They were once welded together
    // because both lived in one <style>.
    const backdropOn = atom(stored(STORE_KEYS.sky) !== false)
    const chromeOn = atom(stored(STORE_KEYS.chrome) !== false)
    const replyGround = atom(stored(STORE_KEYS.replyGround) !== false)
    // gruvbox and every Custom look are the same skin with independent values:
    // Gruvbox starts at the shipped preset, each Custom starts there too and can
    // be driven by its own theme file. No look has a knob another lacks.
    const look = atom(storedLook())
    setLookMode(look.get())
    // The panel's own dials (solid / max / tone / edge / pad), live in
    // Settings -> Hermes Atrium -> Conversation. `panel` (the module-level copy every
    // pure helper reads) is kept in step below, so no function re-reads the atom.
    const panelSettings = atom((() => {
      const raw = stored(STORE_KEYS.panel)
      const out = { ...PANEL_DEFAULTS }
      if (raw && typeof raw === 'object') for (const [k, v] of Object.entries(raw)) {
        const n = Number(v)
        if (Object.hasOwn(PANEL_DEFAULTS, k) && Number.isFinite(n)) out[k] = n
      }
      return out
    })())
    // Reading focus, global rather than per look. An unknown stored value (a
    // downgrade, a hand-edited key) falls back to the default level.
    const focusSetting = atom(READING_FOCUS_LEVELS.includes(stored(STORE_KEYS.readingFocus)) ? stored(STORE_KEYS.readingFocus) : READING_FOCUS_DEFAULT)
    setReadingFocus(focusSetting.get())
    // Solid's opaque panels are applied here rather than written into the
    // dials, so choosing another level gives the dials back as you left them.
    const syncPanel = () => { panel = { ...panelSettings.get(), ...(focusLevel().solid ? { solid: 1, max: 1 } : {}) } }
    syncPanel()
    // Keep the local `panel` copy in step without touching render state from the
    // callback: the subscription may fire synchronously at registration, before
    // the render-scoped `let`s exist. The settings handlers and the refresh key
    // (which serialises panelSettings) do the repaint.
    ctx.onDispose(panelSettings.subscribe(() => syncPanel()))
    const motion = atom(stored(STORE_KEYS.motion) !== false)

    const persist = () => {
      ctx.storage.set(STORE_KEYS.auto, auto.get())
      ctx.storage.set(STORE_KEYS.sky, backdropOn.get())
      ctx.storage.set(STORE_KEYS.chrome, chromeOn.get())
      ctx.storage.set(STORE_KEYS.replyGround, replyGround.get())
      ctx.storage.set(STORE_KEYS.look, look.get())
      ctx.storage.set(STORE_KEYS.motion, motion.get())
      ctx.storage.set(STORE_KEYS.readingFocus, focusSetting.get())
      ctx.storage.set(STORE_KEYS.panel, panelSettings.get())
    }

    // The Motion switch: every duration in the motion sheet (§5) reads a
    // token, so one attribute zeroes the whole app's animation.
    const applyMotion = on => {
      if (typeof document === 'undefined' || !document.documentElement) return
      if (!document.documentElement.dataset) document.documentElement.dataset = {}
      if (on) delete document.documentElement.dataset.atrMotion
      else document.documentElement.dataset.atrMotion = 'off'
    }
    // A scroll gesture switches hover transitions off until it settles (see
    // [motion:history]). The transcript is excluded: it writes scrollTop every
    // frame while a reply streams, and treating that as a gesture would hold
    // the flag for the whole turn.
    let stopScrollWait = () => {}
    const onAnyScroll = event => {
      const target = event?.target
      if (target?.nodeType === 1 && target.closest('[data-chat-surface]')) return
      const root = document.documentElement
      if (root && !root.hasAttribute('data-atr-scrolling')) root.setAttribute('data-atr-scrolling', '')
      stopScrollWait()
      stopScrollWait = ctx.setTimeout(() => root.removeAttribute('data-atr-scrolling'), 150)
    }
    ctx.addEventListener(document, 'scroll', onAnyScroll, { capture: true, passive: true })

    applyMotion(motion.get())

    // The look is one still picture and one palette, so "now" is simply now;
    // there is no held moment, no sun position and no clock to follow.
    const nowAt = () => new Date()
    let replyRefreshKey = ''
    let replyPictureVersion = 0

    // ── Reply panels ────────────────────────────────────────────────────────
    // One style element, rebuilt only when something it reads has moved. The
    // panel's own tone is solved against the picture behind the reading column,
    // so the same numbers work on the painting and on your own screenshot.
    const renderReplyGround = () => {
      if (typeof document === 'undefined' || !document.head) return
      const panelsOn = Boolean(replyGround.get())
      const styled = !away && chromeOn.get()
      // The stage veil exists only where Atrium clears the stage, which is its
      // own styling over a picture; the panels exist only when switched on.
      const veilOn = styled && backdropOn.get()
      if (!redesigned || (!panelsOn && !veilOn)) {
        writeStyle('atr-reply-ground', '')
        writeStyle(STAGE_VEIL_ID, '')
        replyRefreshKey = ''
        return
      }
      if (document.hidden) return
      const key = [away, chromeOn.get(), backdropOn.get(), look.get(), replyPictureVersion, pictureRevision, panelsOn,
        JSON.stringify(panelSettings.get()), readingFocus, document.documentElement.dataset?.atrChat || '', focusPicture.url.length,
        ...SKIN_SLIDERS.map(([k]) => SKIN[k]), ...SKIN_COLORS.map(k => SKIN[k]), SKIN.fit, SKIN.posX, SKIN.posY,
        document.documentElement.className, window.innerWidth, window.innerHeight].join(':')
      if (key === replyRefreshKey) return
      replyRefreshKey = key
      const native = replyHostGround()
      const material = skinMaterial()
      const ink = styled ? hexRgb(SKIN.ink) : native.ink
      let cells = native.samples
      if (!away && backdropOn.get()) {
        preparePictureBackdrop(skinImage())
        cells = pictureBackdrop(native.bounds, chromeOn.get(), true)
      }
      if (!cells.length) cells = [hexRgb(SKIN.ground)]
      const tint = styled ? material.tint : native.tint
      const lift = styled ? hexRgb(SKIN.edge) : undefined
      // The stage veil first: with panels on only the faint labels between
      // them sit on the stage, so only they set it.
      const faint = hexRgb(SKIN.ink3)
      const inks = panelsOn ? [[faint, STAGE_FAINT_TARGET]] : [[ink, STAGE_BODY_TARGET], [faint, STAGE_FAINT_TARGET]]
      const veil = veilOn ? stageVeil(inks, tint, stageGround(ink, cells)) : 0
      // Over the picture the stage carries the veil, so the panel is solved
      // against the veiled stage it really sits on. In dark it is the
      // lightest of your messages' tint, the card tint and the ground on which
      // the quiet tier (timestamps, captions) still clears AA: over a bright
      // picture the ground (near-black on Watzmann) stood out from a grey stage
      // as a hard slab, while every other card in the redesign is a quiet step
      // from what is under it. Your messages' tint is too light for Gruvbox's
      // and Stalheim's quiet ink, so those two take the card tint.
      // In light it is the look's own ground and only ever lightens: free to
      // choose, it darkened toward a muddy khaki to stand apart from the pale
      // stage. Paper on frosted glass, with the hairline drawing the edge.
      // With no veil the panel is solved against the column's plain mean.
      const pale = isPaleSkin()
      const quiet = hexRgb(SKIN.quiet)
      const darkTint = [SKIN.bubbleTint, SKIN.cardTint].map(hexRgb).find(t => replyContrast(quiet, t) >= REPLY_TARGET) || tint
      const panel = veilOn
        ? replyMaterial(ink, pale ? hexRgb(SKIN.ground) : darkTint, [replyMean(cells.map(c => replyComposite(c, tint, veil)))], lift, pale ? [255, 255, 255] : null)
        : replyMaterial(ink, tint, [replyMean(cells)], lift)
      writeStyle('atr-reply-ground', panelsOn ? replyGroundCss(panel) : '')
      writeStyle(STAGE_VEIL_ID, veilOn ? stageVeilCss(tint, veil) : '')
    }

    const repaint = () => {
      if (away || !redesigned) { clearSheet(); renderReplyGround(); return }
      const backdrop = backdropOn.get()
      const chrome = chromeOn.get()
      if (!backdrop && !chrome) { clearSheet(); renderReplyGround(); return }
      // The blurred copy is made off the paint path; when it lands,
      // focusPictureReady repaints with it.
      if (backdrop) {
        const glass = chatGlass(backdrop, chrome)
        if (glass.focus) prepareFocusPicture(skinImage(), glass)
      }
      paintSheet(nowAt(), false, { backdrop, chrome })
      renderReplyGround()
    }

    // Every request replaces the theme in use, and with it an accent set in chat,
    // so Atrium asks only when it starts under another theme, when you pick a look
    // (selectAppearance), and when the look's colours move under an accent copy:
    // the copy holds the palette it was made with and would hide the new colours.
    let themeInUse = ''
    let recoloured = false
    const askForTheme = () => {
      if (!themeInUse) return
      const moved = recoloured
      recoloured = false
      if (away) return
      if (isOurTheme(themeInUse) ? moved && chatAccent : redesigned) requestTheme(THEME_NAME)
    }

    // ── themes: one stable host entry ──────────────────────────────────────
    // Hermes Atrium publishes a single theme name and re-registers it with the
    // skin's current colours, so the pick in Appearance never changes as the
    // look does. Every look publishes from the same skin: Gruvbox is the shipped
    // preset, each Custom look is that data after your edits, and no look has a
    // palette another lacks.
    // Both of the look's sets go to the app, which paints the one its Light,
    // Dark or System setting asks for. It is first called once the records are
    // read, further down: published any earlier, the app was handed Gruvbox at
    // every start, and code was highlighted for the wrong ground.
    function registerLive() {
      const record = skinOf(look.get())
      const light = skinValues(record, 'light'), dark = skinValues(record, 'dark')
      const key = [light, dark].map(set => SKIN_COLORS.map(k => set[k]).join()).join('|')
      if (liveFor === key) return
      recoloured = liveFor !== null
      liveFor = key
      publishTheme(light, dark)
    }
    const publishTheme = (light, dark) => ctx.register({ id: 'hermes-atrium.theme', area: THEMES_AREA, order: 38, data: {
      name: THEME_NAME, label: 'Hermes Atrium',
      description: ctx.i18n.t('theme'),
      colors: skinGrounds(light), darkColors: skinGrounds(dark)
    } })
    let liveFor = null
    const publishLook = () => { registerLive(); repaint(); askForTheme() }

    // ── snippet cards: the medium for "small boxes I can copy" ──
    ensureSnippetStyle()
    const copySnippet = async (text, button) => {
      if (!(await ctx.os.writeClipboard(text)) || atrDisposed) return
      // a check for a beat, without React state
      button.setAttribute('data-done', '')
      ctx.setTimeout(() => button.removeAttribute('data-done'), 1200)
    }
    ctx.register({
      id: 'snippet',
      area: TRANSCRIPT_DIRECTIVE_AREA,
      data: {
        name: 'snippet',
        render: ({ attrs }) =>
          jsx(SnippetCard, { attrs, onCopy: copySnippet })
      }
    })

    // The redesign keeps title bar slots mounted on every page, in Simple and
    // Advanced mode alike; the status bar it can fold away.
    ctx.register({
      id: 'shell-mark',
      area: TITLEBAR_AREAS.center,
      render: () => jsx(ShellMark, { onTheme: reportTheme, onShell: reportShell })
    })

    // ── one quiet status-bar readout, so the mode is never a mystery ──
    ctx.register({
      id: 'phase-chip',
      area: STATUSBAR_AREAS.right,
      order: 96,
      render: () => jsx(PhaseChip, { appearance, onSelect: selectAppearance, onTheme: reportTheme, onShell: reportShell })
    })

    // A titled group of rows on a settings page (the pages are at the end of §8).
    const section = (icon, title, rows) => jsxs('section', {
      className: 'mb-5',
      children: [
        jsxs('div', {
          className: 'mb-1 flex items-center gap-2 pt-2 text-[length:var(--conversation-text-font-size)] font-medium',
          children: [
            jsx(Codicon, { className: 'text-muted-foreground', name: icon, size: '1rem' }),
            jsx('span', { children: title })
          ]
        }),
        ...rows.filter(Boolean)
      ]
    })

    // ── the skin as state: one record per look ───────────────────────────────
    // Every look holds the same knobs and the same controls; only the values
    // differ, and each keeps its own. A look is therefore a saved skin, not a
    // code path: pick Gruvbox and you edit the Gruvbox record, pick Custom 2 and
    // you edit Custom 2's. `SKIN_DEFAULTS` is what all of them start from, so a
    // fresh install paints the shipped painting under the shipped palette
    // whichever look you pick.
    //
    // A picture named by its path has its own key per look; the rest is one small
    // object. `custom` keeps the key strings and the file name the first Custom
    // preset published, so an upgrade finds its picture and its palette where it
    // left them.
    // What is known to be under each look's picture key right now. An older
    // Atrium kept whole uploads there, so it is held in memory: a slider drag
    // must not parse megabytes to find out whether the picture changed.
    const STORED_PICTURE = {}
    // The upload last sent to each look's file, or read from it. A slider drag
    // must not send it again, whether or not that worked.
    const SENT_UPLOAD = {}
    const uploadOf = which => stored(UPLOADS_KEY)?.[which]
    const markUpload = (which, file) => ctx.storage.set(UPLOADS_KEY, { ...stored(UPLOADS_KEY), [which]: file })
    // An older Atrium knows no uploads. While it runs, it names the look's own
    // preset picture in the theme file, and writes the shipped painting under
    // Gruvbox's key at every start, by its path or its short name. Neither is a
    // choice someone made.
    const isPresetPicture = (which, image) => image === presetSkin(which).image || (which === 'gruvbox' && `/${image}`.endsWith(`/assets/${PAINTING_FILE}`))
    // The shipped painting. Older builds wrote it into theme files by its path,
    // under this name or the one it had before, backwater.jpg.
    const isShippedPainting = image => /(?:^|[\\/]desktop-plugins[\\/][^\\/]+[\\/])assets[\\/](?:charles-william-wyllie-the-)?backwater\.jpg$/i.test(image)
    const SKIN_STORES = {
      // Gruvbox has a file too, so every look can be edited and shared the same
      // way. It is new, so it takes a new name; the Custom files keep theirs.
      gruvbox: { object: STORE_KEYS.gruvboxSkin, image: STORE_KEYS.gruvboxSkinImage, file: 'hermes-atrium-theme-gruvbox.json' },
      custom: { object: STORE_KEYS.skin, image: STORE_KEYS.skinImage, file: 'hermes-atrium-theme.json' },
      custom2: { object: STORE_KEYS.skin2, image: STORE_KEYS.skinImage2, file: 'hermes-atrium-theme-2.json' },
      custom3: { object: STORE_KEYS.skin3, image: STORE_KEYS.skinImage3, file: 'hermes-atrium-theme-3.json' }
    }
    const readLookSkin = which => {
      const keys = SKIN_STORES[which] || SKIN_STORES.custom
      const raw = stored(keys.object)
      // A slot with a record of its own keeps every value in it. A slot without
      // one is born as its designed preset, not as a copy of Gruvbox, so a fresh
      // install opens onto three finished looks rather than three empty ones.
      //
      // A record that still holds exactly the shipped Gruvbox defaults counts as
      // no record at all. That is what the previous build wrote for every Custom
      // slot the moment one of its knobs moved, so without this rule an install
      // that upgraded would keep three gruvbox-coloured slots and the presets
      // would appear to have done nothing. Any real edit, however small, differs
      // from the defaults and is left alone.
      const preset = presetSkin(which)
      const untouched = !raw || typeof raw !== 'object' || isShippedDefaults(raw, which)
      const out = untouched ? { ...preset } : { ...preset, ...raw }
      // Merged on its own: a record can hold nothing but shipped dark values and
      // still carry light ones you changed.
      out.light = { ...preset.light, ...modeValues(raw?.light) }
      out.image = currentMarker(which, out.image)
      // Only knobs the skin still has. A retired one (`chrome`, the old Chat pane
      // opacity) would otherwise ride along in the record and be written back.
      for (const key of Object.keys(out)) if (key !== 'light' && !(key in SKIN_DEFAULTS)) delete out[key]
      if (hasRetiredEdit(raw)) out.edited = true
      // Gruvbox's surfaces move from the old green to gruvbox's own greys, one
      // key at a time, so a surface someone chose is left alone.
      if (which === 'gruvbox' && raw && typeof raw === 'object') {
        const moved = Object.keys(RETIRED_GRUVBOX_SURFACES).filter(key => isRetiredSurface(key, raw[key]))
        if (moved.length) {
          for (const key of moved) out[key] = SKIN_DEFAULTS[key]
          ctx.storage.set(keys.object, { ...raw, ...Object.fromEntries(moved.map(key => [key, SKIN_DEFAULTS[key]])) })
        }
      }
      const picture = stored(keys.image)
      if (typeof picture === 'string' && picture.length > 32) STORED_PICTURE[which] = picture
      // A value that is refused is no choice: an upload stays, and without one the
      // shipped painting shows.
      const refused = Boolean(picture) && !isLocalPicture(picture)
      if (!isLocalPicture(out.image)) out.image = uploadOf(which) ? preset.image : SKIN_DEFAULTS.image
      // Someone who went back to an older Atrium for a while may have chosen
      // another picture there, and that one wins.
      if (uploadOf(which) && (refused || (isPresetPicture(which, picture || out.image) && isPresetPicture(which, out.image)))) out.image = UPLOADED
      else if (STORED_PICTURE[which]) out.image = refused ? SKIN_DEFAULTS.image : picture
      // The record is healed here; the picture is not. Whether the value under
      // the picture key is this plugin's own default or a picture the user
      // chose cannot be known until the assets folder resolves, so the decision
      // waits for it (HEAL_SLOTS, applied in resolvePluginFiles). Gruvbox is
      // excluded: its preset IS the shipped record, so there is nothing to heal.
      if (untouched && raw && isCustomLook(which)) {
        HEAL_SLOTS.push(which)
        ctx.storage.set(keys.object, { ...out, image: preset.image })
      }
      return out
    }
    // Slots whose stored record was the previous build's Gruvbox copy. There is
    // nothing to rewrite in the record itself (it now holds the preset), so this
    // only tracks which slots may still be holding the previous build's resolved
    // painting under their picture key. Declared before readLookSkin runs, in
    // LOOK_SKINS below.
    const HEAL_SLOTS = []
    // The record holds the small knobs. A path has its own key, rewritten only
    // when the picture changed. An upload goes to its file (saveUpload), never to
    // this store. The host discards a failed write without a sound, so a path is
    // read back once.
    const writeLookSkin = (which, next) => {
      const keys = SKIN_STORES[which] || SKIN_STORES.custom
      const record = { ...next }
      if (isUpload(next.image)) {
        // Until its file is written, the record keeps naming the picture it had.
        record.image = uploadOf(which) ? undefined : stored(keys.object)?.image
        ctx.storage.set(keys.object, record)
        if (isPictureData(next.image) && SENT_UPLOAD[which] !== next.image) saveUpload(which, next.image)
        return
      }
      if (SENT_UPLOAD[which] || uploadOf(which)) removeUpload(which)
      // A preset picture is a marker, not a value: `assets/johan-christian-dahl-stalheim.jpg` is
      // resolved at paint time, so it costs twenty bytes and belongs in the
      // record beside the other knobs, where a restart reads it back without a
      // second key to keep in step.
      const presetPicture = /^assets[\\/]/i.test(String(next.image || ''))
      if (presetPicture) {
        // Going back to a preset picture has to clear whatever was under the
        // picture key, or readLookSkin would hand the old upload back and the
        // reset would look like it did nothing.
        if (STORED_PICTURE[which] !== undefined) {
          delete STORED_PICTURE[which]
          ctx.storage.set(keys.image, '')
        }
      } else {
        delete record.image
        if (next.image && STORED_PICTURE[which] !== next.image) {
          ctx.storage.set(keys.image, next.image)
          if (ctx.storage.get(keys.image, undefined) === next.image) {
            STORED_PICTURE[which] = next.image
          } else {
            console.warn(`[hermes-atrium] the path of ${lookLabel(which)}'s picture could not be stored; it shows now but not after a restart`)
          }
        }
      }
      ctx.storage.set(keys.object, record)
    }
    // Every look is an ordinary skin: there is no built-in palette that a Custom
    // one cannot reach, and no Custom knob that Gruvbox lacks. Hold all the
    // records in memory so an edit is in hand the moment a slider moves, and
    // write through to each look's own keys.
    const LOOK_SKINS = Object.fromEntries(LOOK_IDS.map(id => [id, readLookSkin(id)]))
    const skinOf = which => LOOK_SKINS[which] || LOOK_SKINS.custom
    const uiMode = atom(UI_MODE)
    setSkin(skinOf(look.get()))
    pictureReady = () => { if (!atrDisposed) { replyPictureVersion += 1; renderReplyGround(nowAt()) } }
    focusPictureReady = () => { if (!atrDisposed) repaint() }

    ensurePictureStyle()
    const skin = atom({ ...skinOf(look.get()) })

    // ── the app's theme, light or dark ───────────────────────────────────────
    // From ShellMark and the chip. A preview does not change the theme in use. Only leaving
    // Atrium's own theme counts as picking another one and parks Atrium. Before
    // Atrium's has been on, the name is whatever Hermes starts with, which can be
    // its default or the profile's configured theme, and can change by itself.
    function reportTheme(name, mode) {
      if (atrDisposed) return
      const modeMoved = (mode === 'light' || mode === 'dark') && mode !== UI_MODE
      const themeMoved = Boolean(name) && name !== themeInUse
      if (!modeMoved && !themeMoved) return
      if (modeMoved) {
        UI_MODE = mode
        uiMode.set(mode)
        setSkin(skin.get())
        ensurePictureStyle()
      }
      if (themeMoved) {
        const wasOurs = isOurTheme(themeInUse)
        const ours = isOurTheme(name)
        themeInUse = name
        const hex = ours && ACCENT_COPY.exec(name)?.[1]
        chatAccent = hex ? `#${hex}` : ''
        if (ours && away) {
          wake()
          appearance.set(look.get())
        } else if (!ours && (away || wasOurs)) {
          ctx.storage.set('hermesTheme', name)
          if (!away) { away = true; ctx.storage.set('away', true) }
          appearance.set('hermes')
        }
        askForTheme()
      }
      // This runs before the app has painted the change (a child's effect comes
      // before ThemeProvider's), and a reply panel can be solved against the
      // app's own colours, so the repaint waits for that to finish.
      queueMicrotask(() => {
        if (atrDisposed) return
        replyRefreshKey = ''
        repaint()
      })
    }
    // The layout, from ShellMark or the chip. Classic pauses Atrium: what it painted goes,
    // the theme and the snippet cards stay, and nothing is stored. The motion
    // sheet goes in last, so its transitions win over the look's.
    function reportShell(portal) {
      const next = portal === true
      if (atrDisposed || next === redesigned) return
      redesigned = next
      writeStyle('atr-pane-rail', next ? PANE_RAIL_CSS : '')
      repaint()
      askForTheme()
      writeStyle('atr-motion-style', next ? MOTION_CSS : '')
    }
    registerLive()
    // A reply panel is not solved while the window is hidden, so a plugin loaded
    // or a mode switched behind another window had none until something else
    // repainted. The solver is keyed, so this costs nothing when nothing moved.
    const onShown = () => { if (!document.hidden) renderReplyGround() }
    ctx.addEventListener(document, 'visibilitychange', onShown)
    const selectAppearance = next => {
      if (next !== 'hermes' && !LOOK_IDS.includes(next)) return
      if (next === 'hermes') {
        away = true
        ctx.storage.set('away', true)
        appearance.set('hermes')
        clearSheet()
        requestTheme(stored('hermesTheme') && !isOurTheme(stored('hermesTheme')) ? stored('hermesTheme') : 'nous')
        replyRefreshKey = ''
        renderReplyGround()
        return
      }
      wake()
      auto.set(true)
      look.set(next)
      appearance.set(next)
      setLookMode(look.get())
      // Switch to the chosen look's own record, not to a shared one: the whole
      // point of separate presets is that each remembers what you did to it.
      const chosen = skinOf(next)
      skin.set({ ...chosen })
      setSkin(chosen)
      ensurePictureStyle()
      persist()
      registerLive()
      repaint()
      recoloured = false
      requestTheme(THEME_NAME) // your own pick, so it counts while paused too
      // A file for this look may have changed while another was on screen: the
      // poll only follows the visible one. Re-read it now, quietly, so the first
      // paint is the file's values and not a stale record.
      readConfigOne(next, true)
    }

    // Counts the pictures chosen on each look, so a slow upload can tell that it is
    // no longer the last one.
    const PICTURE_TURN = {}
    const nextPicture = which => (PICTURE_TURN[which] = (PICTURE_TURN[which] || 0) + 1)
    // A look's record in memory, and on screen if that look is.
    const holdSkin = (which, next) => {
      LOOK_SKINS[which] = next
      if (look.get() === which) { skin.set(next); setSkin(next) }
    }
    // A knob writes to the record of the look you are looking at. That is the
    // whole difference between the looks now: which record the controls edit.
    // Nothing here switches looks behind your back.
    const commitSkin = (record, which = look.get()) => {
      const next = { ...record }
      const pictureMoved = next.image !== skinOf(which).image
      for (const key of Object.keys(next)) if (next[key] === undefined) next[key] = SKIN_DEFAULTS[key]
      if (pictureMoved) nextPicture(which)
      holdSkin(which, next)
      writeLookSkin(which, next)
      // Each look owns its own file, so editing one must not rewrite what
      // another holds.
      if (!fromFile) writeConfig(which, next)
      // An upload can be ready after you moved on to another look.
      if (which !== look.get()) return
      if (pictureMoved) ensurePictureStyle()
      // The host theme's colours are skin values, so a palette change has to
      // re-publish them and not just repaint the sheet.
      publishLook()
    }
    // A knob edits what is on screen: colours and opacities go into the set for
    // the mode you are in, everything else is shared by both.
    const pushSkin = patch => {
      const record = skin.get()
      if (UI_MODE !== 'light') return commitSkin({ ...record, ...patch })
      const next = { ...record, light: { ...record.light } }
      for (const [key, value] of Object.entries(patch)) (MODE_KEYS.includes(key) ? next.light : next)[key] = value
      commitSkin(next)
    }
    // Reset means "what this look was born as": the shipped preset for Gruvbox,
    // the designed preset for a Custom slot. Returning a Custom slot to the
    // shipped painting would throw away the look it is named after.
    const resetSkin = which => {
      const next = presetSkin(which)
      nextPicture(which)
      holdSkin(which, next)
      // Always, so a file that would not go to the trash goes with the next Reset.
      removeUpload(which)
      writeLookSkin(which, next)
      writeConfig(which, next)
      appearanceAssets.set(appearanceAssets.get() + 1)
      ensurePictureStyle()
      publishLook()
    }
    // ── uploaded pictures: one file per look ─────────────────────────────────
    // An upload is kept in the data folder Hermes gives the plugin, as the text of
    // its data URL, because ctx.files writes nothing but text. It used to live in
    // the store Hermes shares (see RETIRED_KEYS). A new one goes to the name the
    // look is not using, so the picture it had is whole until the new one is known
    // to be. One job runs at a time, so a save, a removal and the next upload of a
    // look land in the order they were asked for. A picture can change while its
    // job waits, and Atrium can stop.
    const uploadFiles = which => [`${which}.txt`, `${which}-b.txt`]
    const uploadNotes = atom({})   // look id -> the key of the message its picture settings show
    const noteUpload = (which, key) => uploadNotes.set({ ...uploadNotes.get(), [which]: key })
    let uploadJobs = Promise.resolve()
    const uploadJob = job => {
      uploadJobs = uploadJobs.then(() => (atrDisposed ? null : job())).catch(error => console.warn('[hermes-atrium] uploaded picture:', String(error)))
    }
    const trashUpload = async (which, file) => {
      const gone = await ctx.files.trash('data', file)
      if (!gone.ok && gone.error !== 'not-found') console.warn(`[hermes-atrium] a picture ${lookLabel(which)} no longer uses could not be moved to the trash, so ${file} is still in the data folder:`, gone.message)
    }
    const saveUpload = (which, image) => {
      SENT_UPLOAD[which] = image
      const wanted = () => !atrDisposed && LOOK_SKINS[which].image === image
      uploadJob(async () => {
        if (!wanted()) return
        const old = uploadOf(which), file = uploadFiles(which).find(name => name !== old), key = SKIN_STORES[which].image
        const written = await ctx.files.writeText('data', file, image)
        if (!wanted()) return
        const read = written.ok ? await ctx.files.readText('data', file) : written
        if (!wanted()) return
        const before = STORED_PICTURE[which]
        if (read.ok && read.text === image) {
          // The old value goes first: the store can be so full of pictures that
          // the mark does not fit beside them.
          ctx.storage.set(key, '')
          markUpload(which, file)
          if (uploadOf(which) === file) {
            delete STORED_PICTURE[which]
            writeLookSkin(which, LOOK_SKINS[which])
            noteUpload(which, '')
            return old && trashUpload(which, old)
          }
          ctx.storage.set(key, before ?? '')
        }
        console.warn(`[hermes-atrium] ${lookLabel(which)}'s picture could not be saved in the data folder:`, read.ok ? 'it did not read back the same' : read.message)
        // One from an older Atrium is still in the app's store, so nothing is lost
        // and the next start tries again.
        if (before !== image) noteUpload(which, 'picture.notSaved')
        await trashUpload(which, file)
      })
    }
    const readUpload = which => uploadJob(async () => {
      if (LOOK_SKINS[which].image !== UPLOADED) return
      const read = await ctx.files.readText('data', uploadOf(which))
      if (atrDisposed || LOOK_SKINS[which].image !== UPLOADED) return
      const found = read.ok && isPictureData(read.text) && isLocalPicture(read.text)
      if (!found && read.error !== 'not-found') {
        // The file is there. Falling back to the preset would make the next moved
        // slider store that as the choice, and throw the file away.
        console.warn(`[hermes-atrium] ${lookLabel(which)}'s picture could not be read from the data folder:`, read.message || 'the file holds no picture')
        return noteUpload(which, 'picture.notRead')
      }
      if (found) SENT_UPLOAD[which] = read.text
      holdSkin(which, { ...LOOK_SKINS[which], image: found ? read.text : presetSkin(which).image })
      appearanceAssets.set(appearanceAssets.get() + 1)
      if (look.get() === which) { ensurePictureStyle(); repaint() }
    })
    const removeUpload = which => {
      delete SENT_UPLOAD[which]
      markUpload(which, undefined)
      noteUpload(which, '')
      uploadJob(async () => { for (const file of uploadFiles(which)) await trashUpload(which, file) })
    }
    // The look on screen first. A whole picture here is one an older Atrium left
    // in the app's store: it is painted from there and moved.
    for (const which of [look.get(), ...LOOK_IDS.filter(id => id !== look.get())]) {
      const { image } = LOOK_SKINS[which]
      if (isPictureData(image)) saveUpload(which, image)
      else if (image === UPLOADED) readUpload(which)
    }

    // ── files: the painting, and one hermes-atrium-theme*.json per look ──────
    // A theme file IS a look. Custom 1 keeps the name the first Custom preset
    // published (`hermes-atrium-theme.json`); Custom 2 and 3 get numbered files
    // beside it, and Gruvbox `hermes-atrium-theme-gruvbox.json`. Every key is optional; anything left out keeps its
    // default. Edit one in any editor and the app follows within a couple of
    // seconds; moving a knob in Settings writes it back.
    const desk = typeof window !== 'undefined' ? window.hermesDesktop : null
    // Where each look's file lives, filled in once the plugin directory
    // resolves. Keyed by look id, so a look without a resolved path simply has
    // no file to read or write.
    const CONFIG_PATHS = {}
    let homeDir = ''
    // What was typed or written in a theme file, as a look holds it, or '' when it is
    // refused. A path is checked again as a URL: ~ can lead to a share.
    const takePicture = v => {
      const t = typeof v === 'string' ? v.trim() : ''
      if (!isLocalPicture(t)) return ''
      if (t === UPLOADED || /^(?:assets[\\/]|file:|data:)/i.test(t)) return t
      try {
        const url = fileUrl(t.startsWith('~') ? homeDir + t.slice(1) : t)
        return isLocalPicture(url) ? url : ''
      } catch { return '' }   // half a character, which no URL can hold
    }
    const urlToPath = v => {
      const t = String(v || '')
      // The shipped painting is held as its resolved file URL, a long install path
      // nobody chose. It reads as the marker every other shipped picture uses.
      if (t === PAINTING_URL) return `assets/${PAINTING_FILE}`
      if (t.startsWith('data:')) return UPLOADED
      if (!t.startsWith('file://')) return t
      // `file:///C:/x` decodes to `/C:/x`; a Windows path has no leading slash.
      const abs = decodeURI(t.slice(7)).replace(/^\/(?=[A-Za-z]:\/)/, '')
      return homeDir && abs.startsWith(homeDir + '/') ? '~' + abs.slice(homeDir.length) : abs
    }
    // A skin key that needs its own sentence in the file. `page` is the one
    // knob whose name does not say what it paints: it is the ground under the
    // panes whose content draws none of its own (a plugin route, the Bots
    // roster, a preview), not the pages the app ships itself.
    const CONFIG_HELP = 'Hermes Atrium look. Edit and save; Hermes follows. image: a path to a picture on this computer (~/Pictures/x.jpg), a shipped one (assets/johan-christian-dahl-stalheim.jpg), or "uploaded" to keep the picture from Settings; web addresses and network shares are ignored, because the plugin makes no network requests. Colours are hex; opacities and filters are numbers. `page` is the ground under plugin pages and other panes that paint no surface of their own; it starts at 0.86, the same weight the app\'s own pages wear, and 1 is an opaque sheet. The keys at the top are the dark mode colours and opacities; the `light` block holds the ones for light mode. Delete a key to get its default.'
    const configText = sk => {
      const out = { _help: CONFIG_HELP }
      for (const key of Object.keys(SKIN_DEFAULTS)) out[key] = key === 'image' ? urlToPath(sk.image) : sk[key]
      out.light = modeValues(sk.light)
      return JSON.stringify(out, null, 2) + '\n'
    }
    // What was last read or written, per file. A poll compares the text it gets
    // against this, so an untouched file costs one read and no repaint.
    const LAST_CONFIG_TEXT = {}
    // The picture each file was last seen to name, '' for none. Only a change from
    // it is a choice: an older Atrium may have written what is there at first.
    const SEEN_IMAGE = {}
    // Every knob move rewrites the look's file, and the poll reads that same
    // file. The two race in both directions: a read can start before a knob
    // moves, or return while the write it wrote is still landing and so hand
    // back the older text. Either way the file loses to the knob, because the
    // knob is the newer intent. So a read is discarded if any write on that look
    // started while it was in flight, and if a write is still in flight at all.
    const FILE_WRITES = {}   // which -> { started, pending }
    const fileWrites = which => (FILE_WRITES[which] ||= { started: 0, pending: 0 })
    // Answers false when the save failed, once that is known.
    const writeConfig = async (which, sk) => {
      const path = CONFIG_PATHS[which]
      const state = fileWrites(which)
      state.started += 1
      if (!path || !desk?.writeTextFile) return false
      const text = configText(sk)
      if (text === LAST_CONFIG_TEXT[which]) return true
      LAST_CONFIG_TEXT[which] = text
      state.pending += 1
      try {
        await desk.writeTextFile(path, text)
        SEEN_IMAGE[which] = urlToPath(sk.image)
        return true
      } catch {
        return false
      } finally {
        state.pending -= 1
      }
    }
    // A Windows path pasted into the file has single backslashes, which JSON reads
    // as escapes: `\U` breaks the whole file, and `\n` quietly becomes a new line.
    // A share is refused later, but the rest of its file has to be readable.
    const plainSlashes = text => text.replace(/("image"\s*:\s*")((?:[a-z]:\\|~\\|\\\\)(?![\\/])[^"\n]*)/gi, (_, key, path) => key + path.replace(/\\/g, '/'))
    // One look's file. `switchTo` is false at startup, where the records
    // are seeded quietly and the screen is left alone.
    //
    // The poll reads only the look on screen: that is the one whose edits
    // have to land live, and the other looks' records are already in memory for
    // the moment they are picked. Every file is read once at startup, so an edit
    // made while the app was closed is in hand too.
    const readConfigOne = async (which, switchTo) => {
      const path = CONFIG_PATHS[which]
      if (!path) return
      const state = fileWrites(which)
      const writesAtStart = state.started
      let res = null
      try { res = await desk.readFileText(path) } catch { return }
      if (atrDisposed) return
      // A knob moved, or a write is still landing, while this read was in flight:
      // the text is older than what the app already has.
      if (state.started !== writesAtStart || state.pending > 0) return
      const text = res && res.ok !== false && typeof res.text === 'string' ? res.text : null
      if (text === null) SEEN_IMAGE[which] ??= ''
      if (text === null || text === LAST_CONFIG_TEXT[which]) return
      LAST_CONFIG_TEXT[which] = text
      let data
      try { data = JSON.parse(plainSlashes(text)) } catch (error) { console.warn(`[hermes-atrium] ${SKIN_STORES[which].file} is not valid JSON:`, String(error)); return }
      if (!data || typeof data !== 'object') return
      const chosen = which in SEEN_IMAGE && SEEN_IMAGE[which] !== (data.image ?? '')
      SEEN_IMAGE[which] = data.image ?? ''
      const patch = {}
      for (const key of Object.keys(SKIN_DEFAULTS)) if (data[key] !== undefined && data[key] !== null && data[key] !== '') patch[key] = data[key]
      const image = takePicture(patch.image)
      if (!image || image === UPLOADED) delete patch.image
      else patch.image = currentMarker(which, image)
      // An older Atrium names the preset picture beside an upload it knows nothing of.
      if (!chosen && uploadOf(which) && isPresetPicture(which, patch.image)) delete patch.image
      // A file that still spells out nothing but the shipped Gruvbox defaults is
      // an untouched file the previous build wrote, not an instruction to paint
      // Gruvbox in a slot that is now a designed preset. Same rule as the stored
      // record, for the same reason: this is the other half of the same upgrade.
      // A picture still wins: the one the file names, unless an older Atrium could
      // have written it there, and else the one the look has (a path or an upload).
      // Changing the file back to the preset's picture gives the preset's. On a
      // Custom look the shipped painting is never taken for a choice.
      // The file never holds `edited`, so the record answers for it.
      const edited = hasRetiredEdit(data) || hasRetiredEdit(LOOK_SKINS[which])
      const untouched = !edited && isShippedDefaults(data, which)
      const keepPicture = STORED_PICTURE[which] || isUpload(LOOK_SKINS[which].image) ? { image: LOOK_SKINS[which].image || skin.get().image } : {}
      const own = isPresetPicture(which, patch.image) || (which === 'gruvbox' && isShippedPainting(patch.image))
      const picture = own && chosen ? {} : patch.image && !own && !isShippedPainting(patch.image) ? { image: patch.image } : keepPicture
      const preset = presetSkin(which)
      const light = { ...preset.light, ...modeValues(data.light) }
      const next = untouched
        ? { ...preset, ...picture, light }
        : { ...preset, ...(patch.image ? {} : { image: LOOK_SKINS[which].image || skin.get().image }), ...patch, light, ...(edited ? { edited } : {}) }
      if (!switchTo || look.get() !== which) {
        // Startup, or a look that is not on screen: seed the record and leave
        // what is painted alone. A look that IS on screen at startup still gets
        // its own values, because they are what should be painted.
        LOOK_SKINS[which] = next
        writeLookSkin(which, next)
        if (!switchTo && look.get() === which) { skin.set(next); setSkin(next); publishLook() }
        return
      }
      fromFile = true
      try { commitSkin(next) } finally { fromFile = false }
    }
    const readConfig = async (switchTo = true) => {
      for (const which of LOOK_IDS) await readConfigOne(which, switchTo)
    }
    // The 2s poll: follow the file for the look you are looking at.
    const pollConfig = () => {
      const which = look.get()
      if (LOOK_IDS.includes(which)) readConfigOne(which, true)
    }
    let fromFile = false
    // ── Shipping pictures ───────────────────────────────────────────────────
    // Every picture the plugin draws comes from its own `assets/` folder, and
    // nowhere else.
    //
    // `charles-william-wyllie-the-backwater.jpg` is the one the plugin ships with, and it wins by name.
    // Anything else in `assets/` is used only if that file is absent, so extra
    // images can sit there for testing without ever becoming the default.
    //
    // The fallback sorts before it picks. readdir order is not guaranteed, so
    // an unsorted `find` over several candidates can change answer between
    // launches, or between machines, which looks like the picture randomly
    // resetting itself.
    const IMAGE_RE = /\.(?:jpe?g|png|webp|avif)$/i
    const PICTURE_NAMES = ['charles-william-wyllie-the-backwater.jpg', 'charles-william-wyllie-the-backwater.jpeg', 'charles-william-wyllie-the-backwater.png', 'charles-william-wyllie-the-backwater.webp']
    const pluginDirName = 'hermes-atrium'
    // The directory part of a path, keeping the native separator.
    const assetsDirOf = p => String(p || '').replace(/[\\/][^\\/]*$/, '')

    const resolvePluginFiles = async () => {
      if (!desk?.desktopPluginsRoot) {
        console.warn('[hermes-atrium] no desktop file bridge; the painting stays unloaded')
        return
      }
      const root = await desk.desktopPluginsRoot()
      // The bridge reports the native separator, so build paths with it.
      const sep = root.includes('\\') ? '\\' : '/'
      // Hermes lives in ~/.hermes, or in AppData\Local\hermes on Windows.
      homeDir = root.replace(/[\\/](?:\.hermes|AppData[\\/]Local[\\/]hermes)[\\/]desktop-plugins[\\/]?$/i, '')
      // Each look's file sits beside the plugin directory, named for the look:
      // the first Custom preset's file keeps its published name.
      for (const which of LOOK_IDS) {
        CONFIG_PATHS[which] = root.replace(/[\\/]desktop-plugins[\\/]?$/, '') + sep + SKIN_STORES[which].file
      }
      const names = async dir => {
        try { return ((await desk.readDir(dir)) || {}).entries || [] } catch { return [] }
      }
      // Which folder is ours? Hermes names an installed plugin's folder after
      // the plugin, and copies a package's desktop/ half into a folder of the
      // same name, so ours is found by name alone. No other plugin's folder is
      // opened: a picture is only taken from THIS plugin's own assets/.
      const tops = await names(root)
      const dirs = tops.filter(e => e.isDirectory && e.name.toLowerCase() === pluginDirName)
      let found = null
      let owner = null
      let present = []
      for (const dir of dirs) {
        const here = await names(dir.path)
        if (!here.some(e => e.name === 'plugin.js')) continue
        const assetsDir = here.find(e => e.name === 'assets' && e.isDirectory)
        if (!assetsDir) continue
        const assets = await names(assetsDir.path)
        const files = assets
          .filter(e => !e.isDirectory && IMAGE_RE.test(e.name))
          .sort((a, b) => a.name.localeCompare(b.name))
        const image = files.find(e => PICTURE_NAMES.includes(e.name.toLowerCase())) || files[0]
        if (!image) continue
        found = image.path
        owner = dir.name
        present = files.map(e => e.name.toLowerCase())
        // Every image in the folder, by name, so a look whose picture is the
        // `assets/<file>` marker can find its own file without storing a path.
        // Filled here rather than guessed from the one that paints the ground:
        // the Custom presets ship three pictures of their own.
        for (const e of files) {
          ASSET_IMAGES[e.name.toLowerCase()] = fileUrl(e.path)
          ASSET_IMAGES[e.name.replace(/\.[^.]+$/, '').toLowerCase()] = fileUrl(e.path)
        }
        break
      }
      if (atrDisposed) return
      if (found) {
        const url = fileUrl(found)
        const was = PAINTING_URL
        PAINTING_URL = url
        SKIN_DEFAULTS.image = url
        // Replace a pointer that can no longer resolve.
        //   - `was` is a previous release's path for the same file: an earlier
        //     one looked in the plugin root, so its absolute path went stale.
        //   - `data:,` is the unloaded placeholder.
        //   - a path into OUR OWN assets/ naming a file that is not there any
        //     more. This is what a rename leaves behind: the old painting stored
        //     as the Custom picture would otherwise paint nothing, and the new
        //     default would never take over. Pictures from anywhere else (an
        //     upload, ~/Pictures) are never touched.
        const assetsDirUrl = fileUrl(assetsDirOf(found))
        const stale = img => {
          const s2 = String(img || '')
          if (!s2 || s2 === was || s2 === 'data:,') return true
          if (!s2.startsWith(assetsDirUrl)) return false
          const name = decodeURI(s2.slice(assetsDirUrl.length + 1)).toLowerCase()
          return name !== '' && !present.includes(name)
        }
        // Write the heal back, not just paint it: leaving a dangling path in
        // storage means every later load has to work it out again, and anything
        // reading a look's picture key directly keeps seeing a file that is not
        // there. Every look is healed, because every look can point at
        // `assets/`.
        if (stale(SKIN.image)) setSkin({ ...skinOf(look.get()), image: url })
        for (const which of LOOK_IDS) {
          const rec = LOOK_SKINS[which]
          if (!rec || !stale(rec.image)) continue
          const next = { ...rec, image: url }
          LOOK_SKINS[which] = next
          if (look.get() === which) { skin.set(next); setSkin(next) }
          writeLookSkin(which, next)
        }
        // A slot the previous build seeded from Gruvbox still carries our
        // painting under its picture key, and its record no longer says which
        // slot it was. Its palette is now the preset's, so the picture has to
        // follow, or the slot paints a preset's colours over another look's
        // picture and reads as neither.
        //
        // Only these slots are touched, and never an upload, which is always
        // someone's own. A slot with real edits keeps its own
        // picture even when that picture is our painting, because choosing a
        // picture and choosing a palette are separate acts and this must not
        // undo the first to apply the second.
        for (const which of CUSTOM_LOOKS) {
          if (!HEAL_SLOTS.includes(which)) continue
          const rec = LOOK_SKINS[which]
          if (!rec || isUpload(rec.image) || /^assets[\\/]/i.test(String(rec.image || ''))) continue
          const next = { ...rec, image: presetSkin(which).image }
          LOOK_SKINS[which] = next
          delete STORED_PICTURE[which]
          ctx.storage.set(SKIN_STORES[which].image, '')
          if (look.get() === which) { skin.set(next); setSkin(next) }
          writeLookSkin(which, next)
        }
        ensurePictureStyle()
        appearanceAssets.set(appearanceAssets.get() + 1)
        repaint()
        console.info(`[hermes-atrium] painting: ${owner}/assets/${found.split(/[\\/]/).pop()}`)
      } else {
        console.warn(`[hermes-atrium] no picture in <plugin>/assets (looked for ${PICTURE_NAMES[0]} or any image)`)
      }
      await readConfig(false)
    }
    resolvePluginFiles().catch(error => console.warn('[hermes-atrium] plugin files:', String(error)))
    // The theme files are read through the desktop bridge, so a poll is an IPC
    // plus a file read, not a property access. 2s while you are looking at the
    // window (an edit lands live), 30s while you are not (an edit is followed by
    // coming back here anyway). Only the look on screen is polled; an untouched
    // file costs one read and no repaint.
    let configTicks = 0
    ctx.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return
      configTicks += 1
      if (configTicks % 15 !== 0 && !document.hasFocus()) return
      pollConfig()
    }, 2000)
    // Reveal the file for a look, creating it from what that look holds now if
    // it is not there yet. A look on screen gets its record; another look gets
    // its own saved values, never what is painted right now.
    const openConfig = async which => {
      if (!LOOK_IDS.includes(which)) which = look.get()
      const path = CONFIG_PATHS[which]
      if (!path) return
      let exists = false
      try { const r = await desk.readFileText(path); exists = Boolean(r && r.ok !== false) } catch {}
      if (atrDisposed) return
      if (!exists) {
        LAST_CONFIG_TEXT[which] = null
        const saved = await writeConfig(which, skinOf(which))
        if (atrDisposed) return
        if (!saved) { console.warn(`[hermes-atrium] ${SKIN_STORES[which].file} could not be saved, so its folder was not opened`); return }
      }
      ctx.os.revealPath(path)
    }
    const readAsDataUrl = file => new Promise(resolve => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result || ''))
      reader.onerror = () => resolve('')
      reader.readAsDataURL(file)
    })
    // Hermes lets a plugin write 4 MiB (4,194,304 bytes) to a file. A picture that
    // fits is kept as it is; a larger one is re-encoded, to a smaller width and
    // quality until it does.
    const PICTURE_MAX = 4_000_000
    const shrinkDataUrl = (dataUrl, max = 2560, quality = 0.92) => new Promise(resolve => {
      const img = new Image()
      img.onload = () => {
        const encode = (width, q) => {
          const scale = Math.min(1, width / Math.max(1, img.naturalWidth))
          const canvas = document.createElement('canvas')
          canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
          canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
          const g = canvas.getContext('2d')
          if (!g) return dataUrl
          g.drawImage(img, 0, 0, canvas.width, canvas.height)
          try { return canvas.toDataURL('image/jpeg', q) } catch { return dataUrl }
        }
        if (!img.naturalWidth) return resolve(dataUrl)
        let width = max, q = quality, out = encode(width, q)
        // Step the width and the quality down in turn until it fits.
        for (let i = 0; i < 8 && out.length > PICTURE_MAX; i += 1) {
          if (i % 2 === 1) q = Math.max(0.62, q - 0.08)
          else width = Math.max(640, Math.round(width * 0.72))
          out = encode(width, q)
        }
        resolve(out)
      }
      img.onerror = () => resolve(dataUrl)
      img.src = dataUrl
    })
    // The upload belongs to the look it was chosen on. A large picture takes a
    // second or two to fit, and a picture chosen there meanwhile wins.
    const useImageFile = async file => {
      if (!file) return
      const which = look.get()
      const turn = nextPicture(which)
      const raw = await readAsDataUrl(file)
      if (!isLocalPicture(raw)) return
      const image = raw.length > PICTURE_MAX ? await shrinkDataUrl(raw) : raw
      if (atrDisposed || turn !== PICTURE_TURN[which]) return
      delete SENT_UPLOAD[which]   // choosing the same picture again is another try
      commitSkin({ ...skinOf(which), image }, which)
      appearanceAssets.set(appearanceAssets.get() + 1)
    }

    // ── Chat or empty page ───────────────────────────────────────────────────
    // The picture is sharp on a fresh draft and frosted behind a conversation.
    // Which one is up comes from the host's own focus state, not from finding
    // the transcript in the app's markup: a fresh draft is a focused chat with
    // no session yet. A page such as Capabilities keeps the last chat's focus,
    // so it frosts as it always did. The marks are the plugin's own attributes
    // on <html>, which the sheet reads.
    if (typeof document !== 'undefined') try {
      const root = document.documentElement
      const focusAtom = host.state.focusedSessionId
      // Switching to another chat clears the runtime id while the session
      // resumes (a few hundred ms), but the stored id is already the new chat's.
      // Without it the switch reads as a fresh draft and the sharp picture
      // flashes through.
      const storedAtom = host.state.focusedStoredSessionId
      // A session with nothing in it yet (a new session tab, opened while
      // another chat is open) has an id, so focus alone calls it a chat. Hermes
      // says when a transcript is empty through the `chat.empty` area: it mounts
      // that slot, with the session's runtime id, exactly while the transcript
      // has no messages. The contribution below renders nothing and only notes
      // which sessions are empty, so the picture stays sharp there too.
      //
      // The slot also mounts for a moment while an old chat is still loading
      // its history, so a session only counts as empty once its slot has stayed
      // up for EMPTY_SETTLE_MS. Without the wait, opening an old chat would
      // flash the sharp picture before its messages arrive. The wait is short
      // because a new tab feels slow without it; a longer one hides a slower
      // backend's loading gap, at the cost of that lag on every new tab.
      const EMPTY_SETTLE_MS = 150
      const emptyMounts = new Map()
      const emptySessions = new Set()
      const emptyTimers = new Map() // session id -> cancels its wait
      let syncChatMark = () => {}
      const noteEmpty = (sessionId, delta) => {
        if (!sessionId || atrDisposed) return
        const count = (emptyMounts.get(sessionId) || 0) + delta
        emptyTimers.get(sessionId)?.()
        emptyTimers.delete(sessionId)
        if (count > 0) {
          emptyMounts.set(sessionId, count)
          if (!emptySessions.has(sessionId)) {
            emptyTimers.set(sessionId, ctx.setTimeout(() => {
              emptyTimers.delete(sessionId)
              if (!emptyMounts.has(sessionId)) return
              emptySessions.add(sessionId)
              syncChatMark()
            }, EMPTY_SETTLE_MS))
          }
        } else {
          emptyMounts.delete(sessionId)
          if (emptySessions.delete(sessionId)) syncChatMark()
        }
      }
      const EmptyMark = ({ sessionId }) => {
        useEffect(() => {
          noteEmpty(sessionId, 1)
          return () => noteEmpty(sessionId, -1)
        }, [sessionId])
        return null
      }
      ctx.register({ id: 'hermes-atrium.empty-mark', area: CHAT_EMPTY_AREA, data: { render: ({ sessionId }) => jsx(EmptyMark, { sessionId }) } })
      syncChatMark = () => {
        if (atrDisposed) return
        const focused = focusAtom.get()
        const draft = !focused && !storedAtom.get()
        const empty = Boolean(focused) && emptySessions.has(focused)
        const wasChat = root.dataset.atrChat === '1'
        const chat = !draft && !empty
        if (chat) {
          if (root.dataset.atrChat !== '1') root.dataset.atrChat = '1'
        } else {
          delete root.dataset.atrChat
        }
        // The chat layer only paints in a conversation, so the panel tone it
        // was solved against changes with the mark.
        if (wasChat !== chat) renderReplyGround()
      }
      ctx.onDispose(focusAtom.subscribe(syncChatMark))
      ctx.onDispose(storedAtom.subscribe(syncChatMark))
      syncChatMark()
    } catch (err) {
      console.error('[hermes-atrium] page state failed: ' + (err && err.stack || err))
    }

    // ── the settings pages ───────────────────────────────────────────────────
    // Rows, buttons and dialogs are Hermes's own. The range slider and the colour
    // input are the browser's, because the SDK has neither.
    const Row = (title, action, { note, disabled } = {}) =>
      jsx(ListRow, { title, description: note, action, className: disabled ? 'opacity-50' : undefined })
    // Small text above or below the rows.
    const Note = children => jsx('p', { className: 'pb-1 text-[0.75rem] text-(--ui-text-tertiary)', children })
    // A segmented control takes no name of its own, so the group around it has it.
    const Choice = (label, props) => jsx('div', { role: 'group', 'aria-label': label, children: jsx(SegmentedControl, { sizing: 'content', ...props }) })
    // A slider with its value printed beside it, so a knob always says where it
    // is. The readout has a fixed width so the sliders line up down the page.
    const Range = ({ label, value, min, max, step, format, disabled = false, onChange }) =>
      jsxs('div', {
        className: 'flex shrink-0 items-center gap-3',
        children: [
          jsx('input', {
            type: 'range', min, max, step, value, disabled, 'aria-label': label,
            style: { width: '10rem', accentColor: 'var(--atr-accent, var(--ui-accent, currentColor))', cursor: disabled ? 'not-allowed' : undefined },
            onChange: event => onChange(Number(event.target.value))
          }),
          jsx('span', {
            className: 'text-[0.75rem] text-(--ui-text-tertiary)',
            style: { width: '3.75rem', textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' },
            children: format(value)
          })
        ]
      })

    // ── Panel dials ───────────────────────────────────────────────────────────
    // Five sliders rather than a single opacity: `solid` is the floor everyone
    // wants, but a dial that only sets a floor cannot stop the tone matching the
    // backdrop or the edge disappearing. `tone`/`edge` are what make the panel a
    // card; they are exposed because a Custom picture can need a nudge.
    const PANEL_SLIDERS = [
      ['solid', 0, 1, 0.01, pct],
      ['max', 0, 1, 0.01, pct],
      ['tone', 0, 1, 0.01, (v, t) => v === 0 ? t('panel.matches') : pct(v)],
      ['edge', 1, 3, 0.05, v => `${v.toFixed(2)}:1`],
      ['pad', 0, 1.6, 0.05, v => `${v.toFixed(2)} rem`]
    ]
    const PanelTuning = () => {
      const t = useText()
      const cfg = useValue(panelSettings)
      // Reading focus Solid holds the floor and the ceiling at 100% (syncPanel),
      // so those two dials would move without changing anything.
      const held = Boolean(READING_FOCUS[useValue(focusSetting)]?.solid)
      const push = next => {
        panelSettings.set(next)
        persist()
        repaint()
      }
      return jsxs('div', {
        className: 'mt-1 mb-2',
        children: [
          ...PANEL_SLIDERS.map(([key, min, max, step, format]) => {
            const label = t(`panel.${key}.name`)
            const off = held && (key === 'solid' || key === 'max')
            return Row(label, Range({ label, value: off ? 1 : cfg[key], min, max, step, format: v => format(v, t), disabled: off, onChange: v => push({ ...panelSettings.get(), [key]: v }) }),
              { note: off ? t('panel.held') : t(`panel.${key}.note`), disabled: off })
          }),
          jsx('div', {
            className: 'flex justify-end pt-1',
            children: jsx(Button, { type: 'button', size: 'sm', variant: 'outline', onClick: () => push({ ...PANEL_DEFAULTS }), children: t('panel.reset') })
          })
        ]
      })
    }

    // Reset look throws away every colour, opacity and picture of a look in both
    // modes, with no undo, so it asks first. It resets the look it was opened for,
    // whatever is selected by then. `which` outlives the dialog, which still shows
    // its text while it fades out.
    const resetAsk = atom({ which: look.get(), open: false })
    const closeReset = () => resetAsk.set({ ...resetAsk.get(), open: false })
    const ResetDialog = () => {
      const t = useText()
      const { which, open } = useValue(resetAsk)
      useValue(skin)
      // Leaving the page with the dialog up must not bring it back next time.
      useEffect(() => closeReset, [])
      return jsx(ConfirmDialog, {
        open, destructive: true, dismissOnConfirm: true,
        title: t('reset.ask', lookName(t, which)),
        description: t(isUpload(skinOf(which).image) ? 'reset.bodyUploaded' : 'reset.body', lookName(t, which)),
        confirmLabel: t('reset.confirm'),
        onClose: closeReset,
        onConfirm: () => { pictureRefusal.set(''); resetSkin(which) }
      })
    }

    // The key of what the path box says when it refuses a value. Kept in an atom so the
    // message survives the re-render the refusal itself does not cause.
    const pictureRefusal = atom('')
    // The box commits on Enter or when focus leaves it, never per keystroke: a
    // half-typed path is not a picture, and every commit rewrites the look's
    // record and its theme file. It compares against the text the box shows, so
    // leaving the box untouched never rewrites the record.
    const commitPicturePath = raw => {
      const t = String(raw || '').trim()
      if (!t || t === UPLOADED || t === urlToPath(skin.get().image)) { pictureRefusal.set(''); return }
      const image = takePicture(t)
      pictureRefusal.set(image ? '' : 'picture.refused')
      if (image) pushSkin({ image })
    }

    const SkinSlider = (t, cfg, key, opts) => {
      const [, min, max, step, format] = SKIN_SLIDERS.find(s => s[0] === key)
      const label = t(`opacity.${key}`)
      return Row(label, Range({ label, value: cfg[key], min, max, step, format, onChange: v => pushSkin({ [key]: v }) }), opts)
    }

    // The picture: where it comes from, how it sits in the window, and how much
    // it is held back. Softening it in a conversation is Reading focus's job.
    const SkinPicture = () => {
      const t = useText()
      const cfg = skinValues(useValue(skin), useValue(uiMode))
      const lookNow = useValue(look)
      const refusal = useValue(pictureRefusal)
      // It is about what was typed here for this look, so it goes with either.
      useEffect(() => () => pictureRefusal.set(''), [lookNow])
      const uploadNote = useValue(uploadNotes)[lookNow]
      const fileInput = useRef(null)
      const uploaded = isUpload(cfg.image)
      const shown = uploaded ? '' : urlToPath(cfg.image)
      const position = (key, start) => {
        const label = t(`picture.${key}`)
        return Row(label, Range({ label, value: skinNumber(cfg[key], start), min: 0, max: 100, step: 1, format: v => `${v}%`, onChange: v => pushSkin({ [key]: v }) }))
      }
      return jsxs('div', { children: [
        jsx(ListRow, {
          wide: true,
          title: t('picture.image'),
          description: t('picture.imageNote'),
          action: jsxs(Fragment, { children: [
            jsx(Button, { type: 'button', size: 'sm', variant: 'outline', onClick: () => fileInput.current?.click(), children: t('picture.choose') }),
            jsx('input', {
              ref: fileInput, type: 'file', accept: 'image/*', style: { display: 'none' },
              onChange: event => {
                const file = event.target.files && event.target.files[0]
                pictureRefusal.set('')
                void useImageFile(file)
                event.target.value = ''
              }
            })
          ] }),
          below: jsxs('div', { className: 'mt-2', children: [
            // Uncontrolled, keyed on the picture: it shows the current one, holds
            // what you type until you commit it, and resets when the look or the
            // picture changes underneath it.
            jsx(Input, {
              type: 'text',
              defaultValue: shown,
              placeholder: t(uploaded ? 'picture.pathUploaded' : 'picture.pathEmpty'),
              'aria-label': t('picture.path'),
              onKeyDown: event => { if (event.key === 'Enter') commitPicturePath(event.currentTarget.value) },
              onBlur: event => commitPicturePath(event.currentTarget.value)
            }, `${lookNow}|${shown}`),
            ...[refusal, uploadNote].filter(Boolean).map(key => jsx('p', { role: 'alert', className: 'mt-1 text-[0.75rem]', style: { color: destructiveFor() }, children: t(key) }, key))
          ] })
        }),
        Row(t('picture.fit'), Choice(t('picture.fit'), { value: cfg.fit === 'contain' ? 'contain' : 'cover', options: [{ id: 'cover', label: t('picture.cover') }, { id: 'contain', label: t('picture.contain') }], onChange: fit => pushSkin({ fit }) }),
          { note: t('picture.fitNote') }),
        position('posX', 46),
        position('posY', 45),
        SkinSlider(t, cfg, 'scrim', { note: t(isPaleSkin() ? 'picture.washLight' : 'picture.washDark') })
      ] })
    }

    // How much of the picture each kind of surface lets through.
    const SkinOpacity = () => {
      const t = useText()
      const cfg = skinValues(useValue(skin), useValue(uiMode))
      return jsxs('div', { children: ['card', 'bubble', 'page', 'rail'].map(key => SkinSlider(t, cfg, key)) })
    }

    // The palette, as a grid of swatches in groups rather than one long list.
    // The names and notes are in EN.colour; this only arranges them.
    // The four text shades sit in a fold of their own: they are steps of one
    // ladder below Text, tuned once if at all, and side by side with the
    // surfaces they read as four more colours nobody could tell apart.
    const COLOR_GROUPS = [
      ['surfaces', ['ground', 'deeper', 'cardTint', 'bubbleTint', 'edge']],
      ['text', ['ink', 'accent', 'link', 'code', 'quote']],
      ['shades', ['ink2', 'ink3', 'quiet', 'ink4'], 'shadesNote']
    ]
    const SkinColors = () => {
      const t = useText()
      const cfg = skinValues(useValue(skin), useValue(uiMode))
      const grid = keys => jsx('div', {
          style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(10rem, 1fr))', gap: '0.375rem 0.75rem' },
          children: keys.map(key => jsxs('label', {
            title: t(`colour.${key}.paints`),
            className: 'flex cursor-pointer items-center gap-2 text-[length:var(--conversation-text-font-size)] text-(--ui-text-secondary)',
            children: [
              jsx('input', {
                type: 'color', value: cfg[key], 'aria-label': t(`colour.${key}.name`),
                style: { width: '2rem', height: '1.375rem', flex: 'none', padding: '0', border: '1px solid var(--atr-edge, var(--ui-stroke-tertiary, rgba(255,255,255,0.16)))', borderRadius: '0.375rem', background: 'transparent', cursor: 'pointer' },
                onChange: event => pushSkin({ [key]: event.target.value })
              }),
              jsx('span', { className: 'min-w-0 truncate', children: t(`colour.${key}.name`) })
            ]
          }, key))
        })
      return jsxs('div', { className: 'flex flex-col gap-3 pt-1 pb-2', children: COLOR_GROUPS.map(([group, keys, fold]) => fold
        ? jsxs('details', { children: [
            jsx('summary', { className: 'cursor-pointer pb-1 text-[0.75rem] text-(--ui-text-tertiary)', children: t(`colour.${group}`) }),
            Note(t(`colour.${fold}`)),
            grid(keys)
          ]}, group)
        : jsxs('div', { children: [Note(t(`colour.${group}`)), grid(keys)] }, group)) })
    }

    const ReadingFocus = () => {
      const t = useText()
      const value = useValue(focusSetting)
      return Row(t('focus.title'), Choice(t('focus.title'), {
        value,
        options: READING_FOCUS_LEVELS.map(id => ({ id, label: t(`focus.${id}.name`) })),
        onChange: level => {
          focusSetting.set(level)
          setReadingFocus(level)
          // Solid's promise is an opaque panel under every reply, and with
          // panels off there are none, so the level did not do what its name
          // says. Picking it turns them on; they can still be switched off
          // after, and leaving Solid does not switch them back.
          if (READING_FOCUS[level]?.solid && !replyGround.get()) replyGround.set(true)
          syncPanel()
          persist()
          repaint()
        }
      }), { note: t(`focus.${value}.note`) })
    }
    const ReplyPanels = () => {
      const t = useText()
      const on = useValue(replyGround)
      return jsxs('div', { children: [
        jsx(ToggleRow, {
          checked: on,
          description: t('panel.note'),
          label: t('panel.title'),
          onChange: next => { replyGround.set(next); persist(); repaint() }
        }),
        on ? jsxs('details', { className: 'mb-3', children: [
          jsx('summary', { className: 'mb-1 cursor-pointer pt-2 text-[length:var(--conversation-text-font-size)] font-medium', children: t('panel.tune') }),
          jsx(PanelTuning, {})
        ] }) : null
      ] })
    }

    // The redesign draws no settings menu, so nothing in Hermes leads to a
    // plugin's sub-pages: every page carries the way to the others. The classic
    // layout lists them itself, and Atrium is paused there.
    const PAGES = ['looks', 'colours', 'conversation']
    // Hermes draws the next page anew, and the pressed button goes with the old
    // one. The new switcher takes the focus, so the keyboard stays where it was.
    let switchedTo = ''
    const PageSwitch = (t, page) => jsx('div', {
      className: 'mb-4', role: 'group', 'aria-label': t('pages.label'), tabIndex: -1,
      style: { overflowX: 'auto', outline: 'none' },
      ref: node => { if (node && switchedTo === page) { switchedTo = ''; node.focus() } },
      children: jsx(SegmentedControl, {
        sizing: 'content', value: page, options: PAGES.map(id => ({ id, label: t(`pages.${id}`) })),
        onChange: id => {
          if (id === page) return
          switchedTo = id
          host.navigate(pluginSettingsHref('hermes-atrium', id === 'looks' ? undefined : id))
        }
      })
    })
    const PausedNote = t => jsx('p', { role: 'note', className: 'mb-4 text-sm text-foreground', children: t('note.paused') })
    // A sub-page says which look is selected before its controls. While Hermes's
    // own appearance is on it explains instead, and `hermes` is what still works.
    // `line` and `hermesLine` name the messages.
    const SubPage = ({ page, line, children, hermesLine = 'note.away', hermes = null }) => {
      const t = useText()
      const paused = !usePortalShell()
      const away = useValue(appearance) === 'hermes'
      const name = lookName(t, useValue(look))
      if (paused) return PausedNote(t)
      return jsxs('div', { children: [
        PageSwitch(t, page),
        jsx('p', { role: 'note', className: 'mb-2 text-sm text-muted-foreground', children: away ? t(hermesLine) : t(line, name) }),
        away ? hermes : children
      ] })
    }

    const ColoursPage = () => {
      const t = useText()
      const mode = useValue(uiMode)
      return jsx(SubPage, {
        page: 'colours',
        line: mode === 'light' ? 'note.light' : 'note.dark',
        children: jsxs(Fragment, { children: [
          section('layers', t('opacity.title'), [jsx(SkinOpacity, {})]),
          section('symbol-color', t('colour.title'), [jsx(SkinColors, {})])
        ] })
      })
    }
    // These two are not kept per look, and reply panels work without one.
    const ConversationPage = () => jsx(SubPage, {
      page: 'conversation',
      line: 'note.shared',
      hermesLine: 'note.awayConversation',
      hermes: jsx(ReplyPanels, {}),
      children: jsxs(Fragment, { children: [jsx(ReadingFocus, {}), jsx(ReplyPanels, {})] })
    })

    const LooksPage = () => {
      const t = useText()
      const paused = !usePortalShell()
      useValue(appearanceAssets)
      const activeSkin = useValue(skin)
      const selectedLook = useValue(appearance)
      const isBackdrop = useValue(backdropOn)
      const isChrome = useValue(chromeOn)
      const isMotion = useValue(motion)
      const lookNow = useValue(look)
      const away = selectedLook === 'hermes'

      // One sentence for every look: they differ only in which saved skin they
      // show, so the status says which one and where its picture comes from,
      // not which code path is running.
      const ownPicture = isUpload(activeSkin.image)
      const presetPicture = /^assets[\\/]([^\\/]+)$/i.exec(String(activeSkin.image || ''))
      const pictureNote = ownPicture
        ? t('header.ownPicture')
        : presetPicture ? presetPicture[1] : `${PAINTING_FILE} · 4096 x 2428`
      const name = lookName(t, lookNow)
      const status = away
        ? t('header.nowAway')
        : t('header.now', lookNow === 'gruvbox' ? t('header.gruvbox') : name, pictureNote, t(isChrome ? 'header.styled' : 'header.unstyled'))

      const header = jsxs('div', {
        className: 'mb-6 flex items-start gap-4 rounded-[0.9rem] p-4',
        style: { background: 'var(--atr-glass-sunk, var(--ui-bg-tertiary))', boxShadow: 'var(--atr-lift, none)' },
        children: [
          // the bare mark, in the page's own ink with Atrium's accent: no card, no shadow
          jsx('div', {
            className: 'shrink-0 text-foreground',
            style: { width: '2.5rem', height: '2.5rem', flex: 'none', marginTop: '0.15rem' },
            dangerouslySetInnerHTML: { __html: ATRIUM_MARK_SVG }
          }),
          jsxs('div', {
            className: 'min-w-0',
            children: [
              jsx('div', { className: 'text-[1.05rem] font-semibold text-foreground', children: 'Hermes Atrium' }),
              jsx('p', {
                className: 'mt-1 text-[0.8125rem] leading-5 text-(--ui-text-secondary)',
                children: t('header.about')
              }),
              paused ? null : jsx('p', { className: 'mt-2 text-[0.75rem] text-(--ui-text-tertiary)', children: status })
            ]
          })
        ]
      })

      const gallery = section('paintcan', t('gallery.title'), [
        jsx('div', {
          role: 'group', 'aria-label': t('gallery.label'),
          style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem', margin: '1rem 0' },
          children: APPEARANCE_LOOKS.map(item => jsx(Button, {
            variant: selectedLook === item.id ? 'secondary' : 'outline',
            'aria-pressed': selectedLook === item.id, 'aria-label': lookName(t, item.id),
            style: { height: 'auto', minWidth: 0, padding: '0.5rem', display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: '0.5rem', whiteSpace: 'normal', textAlign: 'left', ...(selectedLook === item.id ? { outline: '2px solid var(--ui-accent)', outlineOffset: '2px' } : {}) },
            onClick: () => selectAppearance(item.id),
            children: [
              jsx('span', { 'aria-hidden': true, style: { display: 'block', height: '4rem', borderRadius: 'var(--atr-r-control, 8px)', cornerShape: 'var(--atr-corner, round)', background: lookPreview(skinOf(item.id).image, item.preview) } }),
              jsxs('span', { style: { display: 'flex', justifyContent: 'space-between' }, children: [lookName(t, item.id), selectedLook === item.id ? jsx(Codicon, { name: 'check', size: '1rem' }) : null] }),
              jsx('span', { className: 'text-xs text-muted-foreground', children: item.id === 'gruvbox' ? t('gallery.gruvbox') : LOOK_PRESETS[item.id].name })
            ]
          }, item.id))
        }),
        !paused && away ? jsx('p', { className: 'text-sm text-muted-foreground', children: t('gallery.away') }) : null
      ])
      if (paused) return jsxs('div', { children: [header, PausedNote(t), gallery] })

      // What the look shows, then how it is drawn, then the look as a whole. Under
      // Hermes's own appearance only the animations still do something.
      return jsxs('div', { children: [
        PageSwitch(t, 'looks'),
        header,
        gallery,
        away ? null : section('file-media', t('picture.title', name), [
          jsx(ToggleRow, {
            checked: isBackdrop, label: t('picture.show'), description: t('picture.showNote'),
            onChange: on => { backdropOn.set(on); persist(); repaint() }
          }),
          jsx(SkinPicture, {})
        ]),
        section('layout', t('styling.title'), [
          away ? null : jsx(ToggleRow, {
            checked: isChrome,
            description: t('styling.chromeNote'),
            label: t('styling.chrome'),
            onChange: on => { chromeOn.set(on); persist(); repaint() }
          }),
          jsx(ToggleRow, {
            checked: isMotion,
            description: t('styling.motionNote'),
            label: t('styling.motion'),
            onChange: on => { motion.set(on); persist(); applyMotion(on) }
          })
        ]),
        away ? null : section('file', t('file.title'), [
          // Every look has a theme file of its own.
          Row(t('file.file'), jsx(Button, { type: 'button', size: 'sm', variant: 'outline', onClick: () => { openConfig(lookNow) }, children: t('file.show') }),
            { note: t('file.fileNote', name, SKIN_STORES[lookNow].file) }),
          Row(t('reset.title'), jsx(Button, { type: 'button', size: 'sm', variant: 'outline', onClick: () => resetAsk.set({ which: lookNow, open: true }), children: t('reset.open') }),
            { note: t('reset.note', name) })
        ]),
        jsx(ResetDialog, {})
      ] })
    }

    // ── what Hermes is handed in words ───────────────────────────────────────
    // The command palette entry and the page titles are read once, so they are
    // registered again when the language changes. Hermes puts each in the place of
    // the one with the same id. Hermes's plugin guide asks for no left menu row for
    // settings, so the palette is the short way in.
    const publishText = () => {
      ctx.register({
        id: 'open-settings',
        area: PALETTE_AREA,
        data: {
          id: 'hermes-atrium.open-settings',
          label: ctx.i18n.t('palette.open'),
          keywords: ['atrium', ...ctx.i18n.t('palette.keywords').split(' ')],
          run: () => host.navigate(pluginSettingsHref('hermes-atrium'))
        }
      })
      ctx.registerSettingsPage({
        id: 'hermes-atrium',
        title: 'Hermes Atrium',
        icon: 'atrium',
        render: LooksPage,
        children: [
          { id: 'colours', title: ctx.i18n.t('pages.colours'), render: ColoursPage },
          { id: 'conversation', title: ctx.i18n.t('pages.conversation'), render: ConversationPage }
        ]
      })
    }
    publishText()
    ctx.i18n.onLocaleChange(() => {
      publishText()
      // The theme goes with its description. registerLive skips a theme whose colours
      // are the same. Nothing asks for the theme: that drops an accent set in chat.
      const record = skinOf(look.get())
      publishTheme(skinValues(record, 'light'), skinValues(record, 'dark'))
    })
  }
}
