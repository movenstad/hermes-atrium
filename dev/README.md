# dev/

`npm --prefix dev run check` is the quick syntax check on `desktop/plugin.js`.
It needs no install.

Two local tools cover the parts of this plugin that cannot be checked by reading
the code. Neither is part of the plugin: the app loads `desktop/plugin.js` and
`desktop/assets/`, nothing here. They live in the repo because both were written twice
already, and the second time is where the arithmetic slips.

```
npm --prefix dev install    # once: the only dependency, playwright-core
npm --prefix dev run measure   # every look's palette, against its own picture
npm --prefix dev test          # load the plugin in Chromium and assert behaviour
```

Both find a browser by themselves: `HERMES_CHROMIUM` if you set it, then a
Chromium the Hermes desktop downloaded under `~/.hermes/tools/`, then a system
Chrome. Nothing downloads a browser.

## measure-palettes.mjs

Prints, for Gruvbox and every Custom preset, the worst contrast each surface
reaches anywhere in the window: the reply panel, the chrome pane, a sidebar
card, your own message, a page, and the accent text. Then the faint text tiers
on the chrome pane, against Gruvbox's own numbers as the bar.

It reads the palettes out of `plugin.js` rather than carrying a copy, so what it
measures is what ships. If you change a preset and this still prints the old
colours, you edited the wrong table.

The maths is a mirror of the plugin's: the picture is drawn into a 64px canvas
by Chromium (the same cap `preparePictureBackdrop` uses), sampled on the 16x16
grid `pictureBackdrop` uses over the reading column, and the reply panel's tone
and alpha are solved by the same walk `replyPanelTone` and `replyMaterial` do.
Those three are named in `MIRRORED` in `lib/preset.mjs`; when one changes in
`plugin.js`, change it here too, or the numbers stop meaning anything.

It also prints the faint tiers on a sidebar card, and the faintest syntax colour
in a code block. The syntax colours belong to the app (Shiki's
`github-dark-dimmed` and `github-light-default`), so the tool carries its own list of them; the code ground
(`deeper`) and the brightness lift (`CODE_BLOCK`) come from `plugin.js`.

Every look is measured twice, its dark set and its light one. A light set has no
shipped look to be judged against, so each of its tiers must clear AA on the
chrome pane and on a sidebar card.

It fails the run on the things that are bugs rather than taste: body text under
AA on the reading column, a code block colour under AA, and a faint tier quieter
than Gruvbox's own on the same surface. A dark set's sidebar card tiers are printed only.
Colour that is merely different is not a failure.

Pass a look to check just one: `npm --prefix dev run measure -- stalheim`.

## test-plugin.mjs

Loads `plugin.js` in real Chromium with stubbed SDK modules and a fake desktop
file bridge, mounts the real settings page, and asserts behaviour: each Custom
slot paints its own picture and ground, light and dark mode each paint their own set and
gives code blocks their own ground, the gallery names and previews the right
look, a knob move persists the marker and the palette to the record and the
theme file without leaking into another slot, Reset returns a slot to its own
preset, and an install from the previous build adopts the presets while keeping
real edits. Uploaded pictures go to a fake data folder that can be slow or fail,
and the ones an older build left in local storage are moved there. It runs in the
redesigned layout, and checks that the classic one pauses the plugin and that switching back
restores the look. It plays Hermes's theme hook as well: a preview changes
nothing, a pick pauses Atrium, and an accent set in chat stays until a look or a
colour changes. It also reads the source for code that searches or observes
the app's page.

Every state that words something differently is read twice, once in English and
once in a made-up language with each message in marks, so text left in the code
stands out. The English text lands in `.work/text.json`: compare it before and
after a change that should not alter any wording.

The stubs matter. The SDK ones must return real DOM nodes: a stub returning
`null` or a plain object renders an empty tree, and every control assertion then
fails for the wrong reason. The bridge must carry the full shape
(`desktopPluginsRoot`, `readDir`, `readFileText`, `writeTextFile`, `revealPath`)
or the plugin bails out of path resolution and no look owns a theme file.

Screenshots of all four looks land in `.work/shots/` for a human eye. They are
not assertions: the tool proves a picture resolved, not that it looks good.

## Generated files

All of it goes in `dev/.work/`, which is gitignored along with `node_modules/`
and `package-lock.json`. Nothing here should ever be committed as output.
