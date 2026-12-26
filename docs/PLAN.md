# Plan

Where hermes-atrium stands and what comes next. Update this file in the same PR as the work it
describes.

Goal: a basic theme plugin that does things the way Hermes does, small enough to review in one
sitting.

## Done

| Version | What |
|---|---|
| 1.0.0 | Development version, never released. Its own style sheets, settings pages, theme files, uploads and animations |
| 2.0.0 | Rebuilt as four ordinary Hermes themes and one settings page: look, picture, picture visibility, picture position and accent. `desktop/plugin.js` went from 4,800 lines to 177. Settings from 1.0.0 are not carried over. Contrast measured for every look and step over the style sheets of Hermes 1.0.0 and 1.1.1 |

## Next

### 1. Go through the settings page

Decide which settings stay, change or are missing, after using 2.0.0 for a while. Ideas so far:

- More looks, each a finished colour set with a painting.
- A "Panel tone" setting with a few named steps.
- Free colour pickers for panels and text. Not against Hermes's rules, but the contrast can then no
  longer be measured ahead, it takes 18 colours per look, and the SDK has no full colour picker.

### 2. README and pictures for the catalog

New screenshots, a 2:1 picture for the catalog card, and what Atrium changes in Hermes (#44).

### 3. Hermes catalog

The owner submits the entry once the README is ready.

## Smaller items

- Measure how readable the 12 accent colours are as text, in light and dark.
- The plugin asks the app's own bridge where its paintings are. Use the SDK when it can tell.
