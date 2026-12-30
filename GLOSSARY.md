# Glossary

Words this project uses with one meaning. Code, tests, docs and issues use them this way.

**Hermes Atrium**: the plugin's name in the app and in the README. `hermes-atrium` is its id, for
code, commands and links. The themes have the short form in their names, such as Atrium Calm Sea.

**Look**: one of Atrium's ten themes, with its colours for light and dark and its painting. An
entry in `LOOKS`. To Hermes it is an ordinary theme.
_Avoid_: preset, skin.

**Painting**: the picture a look ships with, in `desktop/assets/`.

**Thumbnail**: a small copy of a whole painting, in `desktop/assets/thumbnails/` under the same file
name. The card on the settings page shows it when the look uses its painting.

**Picture**: what a look shows behind the window. The painting, or a file the user chose.
_Avoid_: background (Hermes uses it for a colour), wallpaper.

**Artwork layer**: the layer Hermes draws behind its own panels. A look fills it with the picture.

**Veil**: how much of the look's own colour covers the picture where there is text, in percent.
Only in the code. The user sees it as picture visibility.

**Picture visibility**: the setting that picks the veil. Low is 94, Medium is 88, High is 77.
_Avoid_: painting strength, opacity.

**Scrim**: a tint of the sidebar colour over the whole picture, in percent. Set per look and mode.
The only setting for it is **Dim picture in dark mode**, which takes it off the user's own picture.

**Choice**: a setting with a few fixed steps. An entry in `CHOICES`.

**Saved record**: the settings of one look, under its theme name in `looks` in the plugin's storage.

**Panel colour**: a colour that tints a look's panels, edges and text, in light and dark. Text and
dark panels keep their own lightness. Very light panels and their edges go down a little, so the
tint shows. One of the swatches in `PANELS`, or the user's own.
_Avoid_: panel tone, tint (as a name for the setting).

**Accent**: the colour of buttons, links and highlights, and of the terminal's cursor and
selection. The look's own, one of the swatches in `ACCENTS`, or the user's own.

**Chat accent**: an accent the user asked Hermes for in chat. Hermes saves it as a copy of the
theme, named `<theme>-accent-<hex>`. The settings page moves it into the saved record.
