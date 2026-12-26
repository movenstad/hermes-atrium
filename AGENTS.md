# AGENTS.md

Guidance for anyone changing this repo, human or agent.

## This repo

A Hermes plugin that adds four desktop themes with a painting behind the window.
`desktop/plugin.js` is the whole plugin: plain ESM, no build step. `plugin.yaml`
is at the root and the desktop half is in `desktop/`, which Hermes copies to
`<HERMES_HOME>/desktop-plugins/hermes-atrium/` when it starts. Work on a clone in
`<HERMES_HOME>/plugins/hermes-atrium/` and restart Hermes to load a change.

## Keep it a theme

Each look is an ordinary Hermes theme, registered in `THEMES_AREA`. Its
`customCSS` fills Hermes's own artwork layer with the painting and sets the tokens
that decide how solid Hermes's panels are. Hermes does the rest: picking a theme,
light and dark, accents, Window Glass and animations.

Before adding anything, look for Hermes's own way of doing it and use that. No
animations, no style element of its own, no timers.

## Settings

There is one page, registered with `ctx.registerSettingsPage` and built from the
SDK's own rows. A setting is a value in the look's saved record that `publish()`
puts into the theme.

- To add one, add an entry to `CHOICES` and use its value in `css()`. The first
  option is the default.
- Offer a few named steps, not a free value. Every step can then be measured, and
  `dev/look.mjs` does that over a black and white checkerboard. That is why nothing
  has to analyse the user's picture.
- Think twice before adding one. An earlier version had dozens.

## Ground rules

- Work on a branch, and ask before pushing.
- The plugin is not released and not submitted to the marketplace. Docs must not
  say it is.
- Don't commit generated output, screenshots or test scaffolding. Pictures for
  the README go in `docs/images/`, a few hundred KB each.
- No personal notes, names or handles in code or comments.
- Plain words and no em-dashes. Comments say why, not what.

## Marketplace rules

The catalog pins one commit and a reviewer reads it by hand.

- Use the plugin SDK only. Never query, observe, click or rewrite the app's own
  markup from JS, and never use `eval`, `new Function`, dynamic `import()` or
  injected scripts in `desktop/`.
- `window.hermesDesktop` has one use: `desktopPluginsRoot()`, to find the shipped
  paintings. Don't use it for anything else.
- No network requests. `cssFile` is the only way a path gets into the CSS, and it
  refuses web addresses and network shares.
- Keep the README section "What it touches on your computer" true.
- `requires_hermes` in `plugin.yaml` must cover every SDK export used.
- Keep `package.json` out of the root, or the installer asks users to install
  Node dependencies.

## Things that break silently

- The loader maps only `@hermes/plugin-sdk` and `react*`. Any other import stops
  the plugin from loading.
- Hermes empties the artwork layer for themes that are not its own. The repeated
  `:root` in `css()` is there to outrank that rule.
- Never put picture data in a custom property. Chromium drops a value of 2 MiB or
  more. File URLs are fine.
- Hermes saves an accent set in chat as a copy of the theme, named
  `<theme>-accent-<hex>`, with the CSS it had then. After a change to `css()`, pick
  the theme again before judging what you see. The settings page moves such an
  accent into the look's own record.
- `hermes-atrium` is both the plugin id and the first theme's name, and existing
  installs have it stored. Don't rename it, or any other published theme name.
- The app's local storage is shared with Hermes and every plugin. Store paths
  there, never pictures.

## Before you call it done

- Run `check`, `test` and `look` from `dev/README.md`, `look` against the oldest
  supported Hermes and the newest.
- `hermes plugins validate .` must pass. The raw bridge warning is expected.
- Restart Hermes and look at all four themes in light and dark, in a new chat and
  in a conversation. Say what you checked and what you didn't.

## Adding a look

Add an entry to `LOOKS`, put its painting in `desktop/assets/`, add a
`!desktop/assets/<file>` line to `.gitignore` and a credit to the README, and add
its name to `dev/test.mjs`. The painting's licence must allow redistribution.
