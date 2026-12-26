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
| 2.1.0 | Panel colour: six colours that tint a look's panels, edges and text in light and dark (#48). Contrast measured for every one, on every look, over the style sheets of Hermes 1.0.0 and 1.1.1 |

## Next

### 1. Go through the settings page

Decide which settings stay, change or are missing, after using 2.0.0 for a while. Ideas so far:

- More looks, each a finished colour set with a painting.

Decided: Panel colour and Accent are the only two colour settings (#48).

- No free colour pickers. The SDK has none, and only fixed colours can be measured ahead.
- No separate settings for text shades or messages. In the redesigned interface Hermes makes its
  paler text and the user's own messages from the one text colour, so they would change little or
  nothing.
- No separate settings for single panels. Version 1.0.0 had 14 colours per look, which was too many.

### 2. README and pictures for the catalog

New screenshots, a 2:1 picture for the catalog card, and what Atrium changes in Hermes (#44).

### 3. Hermes catalog

The owner submits the entry once the README is ready.

## Smaller items

- Measure how readable the 12 accent colours are as text, in light and dark.
- The plugin asks the app's own bridge where its paintings are. Use the SDK when it can tell.
