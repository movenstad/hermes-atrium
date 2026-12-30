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
| 2.1.0 | Panel colour: six swatches that tint a look's panels, edges and text in light and dark (#48). Panel colour and Accent also take any colour the user picks. The swatches show the colour the look gets. Accents are no longer washed out in dark mode. Contrast measured for every panel swatch and the six strongest colours, on every look, over the style sheets of Hermes 1.0.0 and 1.1.1 |
| 2.2.0 | Six more looks with quiet paintings: Nocturne, Bognor, Seashore, Calm Sea, Passing Storm and Hills. Their light panels are well below white. The Look row is a dropdown, because ten names do not fit in a segmented control |
| 2.3.0 | The Look row is a gallery: a card for each look with a small copy of its painting, the title, the painter and the year (#51). The looks go from night to day, on the page and in Hermes's theme list, and their descriptions name the painting. Atrium Gruvbox is now called Atrium Backwater, with the same colours |
| 2.4.0 | Terminal colours for every look, made by one rule, in light and dark (#52). Backwater has Gruvbox's own. Text follows Panel colour, and the cursor and the selection follow Accent. There is no new setting. Hermes repaints an open terminal of the agent's only when the theme or mode changes |
| 2.5.0 | The first time Atrium is enabled, it switches Hermes to Watzmann, once (#53). It does not when there are saved looks, when its folder is not found, or where the paintings cannot be shown: a folder on a network share, or a browser tab. The README points to Picture visibility near the top |
| 2.6.0 | A card shows the picture its look really uses, at the position it really uses (#57). With the user's own picture, "Your picture" replaces the painting's title, painter and year. The card loads the file at full size, since the SDK has no way to make a small copy. The themes are unchanged |
| 2.6.1 | A saved picture path with invalid Unicode in it, or one that is not text, no longer stops Atrium from loading (#59). It is refused like a web address: the look shows its painting, and **Use the painting** clears it |
| 2.6.2 | The picture is whole again on Hermes 1.1.2, which paints its own artwork in a new way. On the settings page the picture stopped short of the right edge, with Window Glass it had a seam beside the sidebar, and in light mode there were pale corners on the main panel and a pale strip under the composer. On Hermes 1.0.0 and 1.1.1 that strip had a small copy of the picture instead of the part behind it. `look` now checks for all of these |
| 2.6.3 | With Window Glass on the whole window, a new chat and the area around a page show the picture again. The cover that keeps conversations readable was over them too |
| 2.7.0 | The first time Atrium is enabled, it switches Hermes to Calm Sea instead of Watzmann. Nobody who already has Atrium is switched |
| 2.8.0 | Dim picture in dark mode: turns off the dark tint over the user's own picture. It is on by default, and only offered with the user's own picture, in a look that has a tint. The paintings keep theirs, because each one is set by hand. `look` measures the checkerboard with it off, over the style sheets of Hermes 1.0.0 and 1.1.2 |
| 2.8.1 | Every style rule starts from Atrium's own theme name, and finds Hermes's parts by their data attributes. The only class left from Hermes is `.dark` on the root (#66). A test checks both. Nothing looks different |
| 2.8.2 | The settings page is called Hermes Atrium, like the plugin. The themes keep their short names, such as Atrium Calm Sea |

## Next

### 1. Go through the settings page

Decide which settings stay, change or are missing, after using 2.0.0 for a while.

Decided: Panel colour and Accent are the only two colour settings (#48).

- Both take any colour, through the browser's own colour input, as Hermes's own accent picker does.
  Text stays readable because a panel colour leaves the lightness of text and dark panels alone and
  takes light panels no further down than one fixed step, and an accent is made lighter or darker
  until it can be read on the conversation.
- No separate settings for text shades or messages. In the redesigned interface Hermes makes its
  paler text and the user's own messages from the one text colour, so they would change little or
  nothing.
- No separate settings for single panels. Version 1.0.0 had 14 colours per look, which was too many.

### 2. Hermes catalog

The README and its pictures are ready (#44, #67), and Hermes Atrium has been tried in the real Hermes 1.0.0
app on Linux (#69). Every painting is credited to a page that says it is free to share. The README
gives the catalog command first, which works only once Hermes Atrium is listed. So the entry comes right
after #67.

#72 prepares the entry. If the settings page changes before it is made, take the two
`docs/images/settings-*.jpg` again. The owner submits the entry, with `assets/banner.jpg` as its
picture. Its description says that Hermes Atrium switches to Calm Sea once, as the entry of Nord Theme does
for its own switch.

## Smaller items

- Measure how readable accents are as text over a picture. On a plain panel any accent reaches 4.5:1 on
  the conversation and about 4.2:1 on the side panel, but less over a picture.
- The plugin asks the app's own bridge where its paintings are. Use the SDK when it can tell.
