<p align="center"><img src="assets/banner.jpg" alt="Hermes Atrium: ten Hermes windows, one for each theme, five in dark mode and five in light mode" width="100%"></p>

# Hermes Atrium

[![CI](https://github.com/movenstad/hermes-atrium/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/movenstad/hermes-atrium/actions/workflows/ci.yml) [![Version](https://img.shields.io/badge/dynamic/yaml?url=https%3A%2F%2Fraw.githubusercontent.com%2Fmovenstad%2Fhermes-atrium%2Fmain%2Fplugin.yaml&query=%24.version&label=version)](docs/PLAN.md) [![Supported Hermes versions](https://img.shields.io/badge/dynamic/yaml?url=https%3A%2F%2Fraw.githubusercontent.com%2Fmovenstad%2Fhermes-atrium%2Fmain%2Fplugin.yaml&query=%24.requires_hermes&label=hermes)](plugin.yaml) [![License](https://img.shields.io/github/license/movenstad/hermes-atrium)](LICENSE)

Ten themes for the Hermes desktop app, each with a painting behind the window. You can swap any of the paintings for a picture of your own.

![The same start screen twice, side by side, with the painting Calm Sea: in light mode on the left and in dark mode on the right](docs/images/light-dark.jpg)

Atrium Calm Sea in light and dark mode.

| Theme | Painting | Dark | Light |
| --- | --- | --- | --- |
| Atrium Bognor | *Nocturne: Blue and Silver, Bognor*, James McNeill Whistler, 1870s | Deep blue, light blue accent | Soft blue-grey |
| Atrium Nocturne | *Nocturne in Blue and Silver*, James McNeill Whistler, 1870s | Grey-green, pale teal accent | Soft grey-green |
| Atrium Seashore | *Sea Shore in Moonlight*, Caspar David Friedrich, 1835-36 | Near-black, pale sand accent | Soft grey |
| Atrium Dresden | *View of Dresden by Moonlight*, Johan Christian Dahl, 1839 | Near-black, amber accent | Pale blue-grey |
| Atrium Stalheim | *Stalheim*, Johan Christian Dahl, 1842 | Olive brown, gold accent | Warm cream |
| Atrium Backwater | *The Backwater*, Charles William Wyllie, 1903 | Gruvbox dark, orange accent | Gruvbox light, cream |
| Atrium Calm Sea | *Calm Sea*, Gustave Courbet, 1866 | Warm brown-black, teal accent | Soft warm grey |
| Atrium Passing Storm | *Passing Off of the Storm*, John Frederick Kensett, 1872 | Green-black, copper accent | Soft grey-green |
| Atrium Watzmann | *The Watzmann*, Johan Christian Dahl, 1825 | Near-black blue, orange accent | White and pale grey |
| Atrium Hills | *Landscape*, Vilhelm Hammershøi, 1900 | Violet-black, lavender accent | Soft lavender grey |

Bognor, Nocturne, Seashore, Calm Sea, Passing Storm and Hills have quieter paintings, and their light mode is well below white. The first three of them suit dark mode best, the other three light mode.

A new chat shows the painting in full. Once there is something to read, the theme's own colour covers most of it, so text stays easy to read. If text is still hard to read, or you want to see more of the painting, change **Picture visibility** under **Settings**, **Plugins**, **Atrium**. **Low** is the default and the easiest to read.

![The same part of a conversation three times, at Low, Medium and High picture visibility, with the painting a little clearer each time](docs/images/visibility.jpg)

Atrium Backwater in dark mode with the same conversation at each step.

The terminal in Hermes follows the look too. Red, green and the other colours are calm, and a little stronger in looks with a strong accent. Backwater has the Gruvbox colours. Hermes makes a colour lighter or darker where it would be hard to read. Plain text has the look's text colour, and the cursor and the selection its accent. If you change the panel colour or accent while a terminal the agent runs is open, that terminal shows it after you switch theme or mode, or open it again.

## Install

Atrium needs Hermes 1.0.0 or newer. It has been tried on Windows and Linux, but not on macOS. When Hermes runs in a browser tab, the colours work but the paintings do not show.

For the version that Hermes's reviewers have read:

```
hermes plugins install hermes-atrium
```

For the newest version from this repository, which they may not have read yet:

```
hermes plugins install movenstad/hermes-atrium
```

After either command, restart Hermes if it is open. Then search for Atrium in **Hermes Market** and turn on its switch.

The first time Atrium is enabled, it switches Hermes to the Atrium Calm Sea theme. It does this once, and your light or dark mode stays as it was. To go back, pick another theme under **Settings**, **Appearance**. Atrium does not switch it back, also not after a restart, an update, or turning Atrium off and on. From then on it changes the theme only when you use its settings page.

## Use

Pick an Atrium theme under **Settings**, **Appearance**, or on Atrium's own page under **Settings**, **Plugins**. Light and dark follow the mode you set in Hermes.

Atrium's page changes the look you have on. Each look keeps its own settings.

![The top of Atrium's settings page: a card for each of the ten looks, with its painting, title, painter and year](docs/images/settings-looks.jpg)

![The rest of Atrium's settings page: picture, picture visibility, picture position, panel colour and accent](docs/images/settings-options.jpg)

Atrium's page with Atrium Dresden in dark mode: the looks at the top, and the settings for the look you have on below them.

| Setting | What it does |
| --- | --- |
| Look | A card for each of the ten themes, with the picture it shows: its painting, or your own. Click one to turn it on. |
| Picture | **Choose picture…** takes a JPEG, PNG, WebP or AVIF file. **Use the painting** goes back. |
| Picture visibility | How much of the picture shows behind conversations and panels: **Low**, **Medium** or **High**. |
| Picture position | Which part stays in view when the window has another shape than the picture. The look's card follows it too. |
| Dim picture in dark mode | Only there when you use your own picture. In dark mode, most looks put some of their dark colour over the picture, so that a bright one glares less. **Off** shows your picture as it is. In a new chat, the tab title and window buttons are hard to see on a bright picture, and harder with this off. Seashore and Watzmann do not dim, so they do not have this setting. |
| Panel colour | Tints the panels, edges and text. In light mode, very light panels also get a little darker, so the colour shows. Pick a swatch or **Choose your own…**. **Use the look's own** goes back. |
| Accent | The colour of buttons, links and highlights, and of the cursor and the selection in the terminal. Pick a swatch or **Choose your own…**. **Use the look's own** goes back. |

The swatches show the colour you get in the mode you are in, so they change between light and dark. A panel swatch shows the edges.

Text in conversations and panels is meant to stay readable at every step, over any picture. An accent that would be hard to read is made lighter or darker, but links can still be hard to read over a busy picture, most of all with **High** picture visibility.

Hermes reads your picture from where it is, so if you move or delete it, the theme and its card show a plain colour until you choose again.

You can also ask Hermes in chat for another accent colour. Atrium takes it over as the look's accent the next time you change something on its page. The terminal's cursor changes then too. If you turn Atrium off while an accent from chat is on, the theme and its picture stay until you pick another theme. This is how Hermes works, not something Atrium does: Hermes saves an accent from chat as its own copy of the theme, and keeps that copy when the plugin is off.

**The classic layout:** the colours work there, but the painting shows only with **Redesigned interface** turned on.

## What it touches on your computer

- **Network:** no requests. A picture has to be a file on this computer. Web addresses and network shares are refused. Atrium cannot tell a mapped network drive from a disk, so a picture you choose there is read over your network. That happens when its look is on, and when Atrium's settings page is open, whichever look is on.
- **Files:** Hermes reads the picture on screen, either a shipped one or the one you chose. Atrium's settings page also reads your own picture for every look that has one, not only for the look in use, and a small copy of the painting for the others. Atrium writes no files.
- **Storage:** the settings above for each look, with the path of a picture you chose, in the app's local storage. Also one value that says Atrium's first start is over, so that it does not switch the theme below again.
- **Theme:** the first time it is enabled, Atrium switches Hermes to Atrium Calm Sea, once. Hermes saves that like a theme you pick yourself, so the default agent and agents without a theme of their own get it too. Atrium does not switch if you already have saved Atrium settings, if it cannot find the folder with its paintings, if that folder is on a network share, or when Hermes runs in a browser tab, which cannot show them.
- **App state:** the name of the theme in use and whether it is light or dark, for Atrium's settings page.

While an Atrium theme is picked, it changes this in how Hermes looks. Pick another theme and it is gone.

- **Artwork:** the picture takes the place of Hermes's own background artwork.
- **Panels:** the sidebar, the menu rail, the status bar and the area behind conversations get a see-through colour from the look.
- **Faint text:** most of it gets darker in light mode and lighter in dark mode, so that it stays readable.
- **Window Glass:** when it is on, the picture shows where the desktop would.
- **Terminal:** text gets the look's own colours.

It uses the app's own bridge for one thing the plugin SDK does not cover: finding the folder Hermes installs plugins in, where its paintings are.

An earlier development version also saved `hermes-atrium-theme*.json` files in the Hermes home folder, settings in the app's local storage and uploaded pictures in `plugin-files/data/hermes-atrium/`. This version neither reads nor deletes them.

## Credits

The paintings are in the public domain (the last of the painters, Wyllie, died in 1923) and are not covered by this repository's licence.

| File in `desktop/assets/` | Source |
| --- | --- |
| `charles-william-wyllie-the-backwater.jpg` | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Charles-william-wyllie-rba_the-backwater_AID483012.jpg) |
| `johan-christian-dahl-the-watzmann.jpg` | [Google Art Project, on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Johan_Christian_Dahl_-_Der_Watzmann_-_Google_Art_Project.jpg) |
| `johan-christian-dahl-stalheim.jpg` | [Google Art Project, on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Johan_Christian_Claussen_Dahl_%E2%80%93_View_from_Stalheim_%E2%80%93_Google_Art_Project.jpg) |
| `johan-christian-dahl-view-of-dresden-by-moonlight.jpg` | [Google Art Project, on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Johan_Christian_Dahl_-_View_of_Dresden_by_Moonlight_-_Google_Art_Project.jpg). The copy here has more contrast than that file. |
| `james-mcneill-whistler-nocturne-in-blue-and-silver.jpg` | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:James_McNeill_Whistler_-_Nocturne_in_Blue_and_Silver_-_Google_Art_Project.jpg) |
| `james-mcneill-whistler-nocturne-bognor.jpg` | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:James_McNeill_Whistler_-_Nocturne-_Blue_and_Silver%E2%80%94Bognor_-_Google_Art_Project.jpg) |
| `caspar-david-friedrich-sea-shore-in-moonlight.jpg` | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Caspar_David_Friedrich_-_K%C3%BCste_bei_Mondschein_2.jpg) |
| `gustave-courbet-calm-sea.jpg` | [National Gallery of Art, Washington, on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Gustave_Courbet,_Calm_Sea,_1866,_NGA_66408.jpg) |
| `john-frederick-kensett-passing-off-of-the-storm.jpg` | [The Metropolitan Museum of Art, on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Passing_off_of_the_Storm_MET_ap74.27.jpg) |
| `vilhelm-hammershoi-landscape.jpg` | [Thielska Galleriet, on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Vilhelm_Hammersh%C3%B8i,_Landscape,_1900,_118,_Thielska_Galleriet.jpg) |

`desktop/assets/thumbnails/` has a small copy of each painting, made from the same file.

The Gruvbox colours in Atrium Backwater are from [gruvbox](https://github.com/morhetz/gruvbox) by Pavel Pertsev.

## Development

`AGENTS.md` has the layout of the repository, the commands and the rules. `docs/PLAN.md` has what is done and what comes next.

```bash
npm --prefix tests test
```

## License

MIT, see [LICENSE](LICENSE). It does not cover the paintings, see Credits.
