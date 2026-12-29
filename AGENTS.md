# AGENTS.md

Notes for coding agents (and people) working on hermes-atrium. Read `README.md` for what the
plugin does and `docs/PLAN.md` for what is next.

## What this is

A Hermes plugin that adds ten desktop themes with a painting behind the window. Plain ESM, no
build step and no dependencies. Hermes copies `desktop/` to
`<HERMES_HOME>/desktop-plugins/hermes-atrium/` when it starts.

| File | Role |
|---|---|
| `plugin.yaml` | Manifest: version and the oldest Hermes it works with |
| `desktop/plugin.js` | The whole plugin: `LOOKS`, `CHOICES`, `css()` and the settings page |
| `desktop/assets/` | The ten paintings, and a small copy of each in `thumbnails/` |
| `tests/load.mjs` | Runs `plugin.js` outside Hermes, with stand-ins for the SDK |
| `tests/plugin.test.mjs` | Behaviour tests |
| `tests/look.mjs` | Draws every look over Hermes's real style sheets and measures the contrast |
| `docs/PLAN.md` | Roadmap, and what each version changed |
| `GLOSSARY.md` | The words this project uses (look, painting, picture, veil) |

## Commands

```bash
npm --prefix tests run check       # syntax
npm --prefix tests test            # behaviour, in Node
npm --prefix tests install         # once, for the next one
npm --prefix tests run look -- <path to a hermes-agent checkout>
hermes plugins validate .          # needs a hermes CLI
```

`look` takes about twenty minutes and saves its pictures in `tests/.work/shots/`. It draws every
look at every picture visibility and fails when body text is under 7:1 or the faintest text is
under 4.5:1. Over a black and white checkerboard, the hardest picture there is, with dimming off, all text must reach
4.5:1. Every panel swatch and the six strongest colours a user can pick are drawn there too, at High
picture visibility. The `artwork` lines first say whether the picture shows everywhere Hermes
draws its own artwork, and in the right place. It uses an installed Chrome, or the browser named in
`HERMES_CHROMIUM`. The page it draws is a small copy of Hermes's layout, so a pass does not replace a
look at the real app.

CI (`.github/workflows/ci.yml`) runs `check`, `test` and `validate` on every pull request and push
to `main`. `validate` comes from the hermes-agent commit in `HERMES_AGENT_REF`. Bump that commit in
its own PR when you want checks against a newer Hermes. CI does not run `look`. `hermes plugins
doctor` only works on plugins with a Python part, so it is not used here.

## Workflow

- One branch and one pull request per change. Never commit to `main`. Ask before pushing.
- Semantic commit messages and PR titles: `feat:`, `fix:`, `docs:`, `chore:`, `test:`.
- Bump `version` in `plugin.yaml` in each PR that changes behaviour: minor for `feat`, patch for
  `fix`, major when users lose saved settings.
- Update `README.md` and `docs/PLAN.md` in the same PR as the behaviour they describe.
- PR body: what changes, then how it was verified. Say plainly what was not checked in the real app.
- To try a change, use a clone in `<HERMES_HOME>/plugins/hermes-atrium/` and restart Hermes.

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
  `tests/look.mjs` does that over a black and white checkerboard. That is why nothing
  has to analyse the user's picture.
- The two colour settings are the exception. Their swatches are `PANELS` and `ACCENTS`,
  the user can pick any other colour through the browser's own colour input, because the
  SDK has none. `paint()` keeps text readable: a panel colour only changes the
  lightness of very light panels, down to `LIGHTEST`, and Hermes's `retintTheme` fits the
  accent to a plain panel.
- Think twice before adding one. An earlier version had dozens.

## Ground rules

- Don't commit generated output, screenshots or test scaffolding. Pictures for
  the README go in `docs/images/`, a few hundred KB each. The banner is
  `assets/banner.jpg`, because the catalog card uses it too.
- No personal notes, names or handles in code or comments.
- Plain words and no em-dashes. Comments say why, not what.
- In `README.md`, keep each paragraph and list item on one line. The Hermes marketplace
  keeps every line break, so a wrapped paragraph breaks mid-sentence there.

## Marketplace rules

The catalog pins one commit and a reviewer reads it by hand.

- Use the plugin SDK only. Never query, observe, click or rewrite the app's own
  markup from JS, and never use `eval`, `new Function`, dynamic `import()` or
  injected scripts in `desktop/`.
- `window.hermesDesktop` has one use: `desktopPluginsRoot()`, to find the shipped
  paintings. Don't use it for anything else.
- No network requests. `cssFile` is the only way a path gets into the CSS, and it
  refuses web addresses and network shares.
- Theme CSS starts from Atrium's theme name (`SCOPE`) and uses Hermes's data attributes, never its
  class names, which change without notice. Only `.dark` on the root is allowed.
- Keep the README section "What it touches on your computer" true.
- `requires_hermes` in `plugin.yaml` must cover every SDK export used.
- Keep `package.json` out of the root, or the installer asks users to install
  Node dependencies.

## Things that break silently

- The loader maps only `@hermes/plugin-sdk` and `react*`. Any other import stops
  the plugin from loading.
- Hermes empties the artwork layer for themes that are not its own. The `:root` repeated
  after `SCOPE` in `css()` is there to outrank that rule.
- Never put picture data in a custom property. Chromium drops a value of 2 MiB or
  more. File URLs are fine.
- Hermes saves an accent set in chat as a copy of the theme, named
  `<theme>-accent-<hex>`, with the CSS it had then. After a change to `css()`, pick
  the theme again before judging what you see. The settings page moves such an
  accent into the look's own record.
- `hermes-atrium` is both the plugin id and the theme name of the Backwater look, and
  existing installs have it stored. Don't rename it, or any other published theme name.
- A Tailwind class works only when Hermes itself uses it, in the oldest supported version
  and the newest. A plugin cannot add any, and a class that is missing does nothing.
- The app's local storage is shared with Hermes and every plugin. Store paths
  there, never pictures.

## Before you call it done

- Run `check`, `test` and `look`, `look` against the oldest supported Hermes and the newest.
- `hermes plugins validate .` must pass. The raw bridge warning is expected.
- Restart Hermes and look at all ten themes in light and dark, in a new chat and
  in a conversation. Say what you checked and what you didn't.

## Adding a look

- Add an entry to `LOOKS`, at its place from night to day, with the painting's title, painter
  and year. The painting's name, or part of it, goes in the description too.
- Put the painting in `desktop/assets/` and add a `!desktop/assets/<file>` line to `.gitignore`.
  Its licence must allow redistribution.
- Make the thumbnail, whole and not cropped:
  `magick <file> -resize 560x -strip -quality 82 thumbnails/<file>`, run in `desktop/assets/`.
- Add a row and a credit to the README, and the name, card text and colours to
  `tests/plugin.test.mjs`.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `movenstad/hermes-atrium`, used through the `gh` CLI. See
`docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`,
`wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root, created only when needed.
See `docs/agents/domain.md`.
