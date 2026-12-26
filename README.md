# Hermes Atrium

Four themes for the Hermes desktop app, each with a painting behind the window. You can swap any of the paintings for a picture of your own.

> **Status: not released yet.** Hermes Atrium is still in development. It has not been published or submitted to the Hermes plugin marketplace. For now it installs straight from this repository.

| Theme | Painting | Dark | Light |
| --- | --- | --- | --- |
| Atrium Gruvbox | *The Backwater*, Charles William Wyllie | Gruvbox dark, orange accent | Gruvbox light, cream |
| Atrium Watzmann | *The Watzmann*, Johan Christian Dahl | Near-black blue, orange accent | White and pale grey |
| Atrium Stalheim | *Stalheim*, Johan Christian Dahl | Olive brown, gold accent | Warm cream |
| Atrium Dresden | *View of Dresden by Moonlight*, Johan Christian Dahl | Near-black, amber accent | Pale blue-grey |

A new chat shows the painting in full. Once there is something to read, the theme's own colour covers most of it, so text stays easy to read.

## Install

Atrium needs Hermes 1.0.0 or newer.

```
hermes plugins install movenstad/hermes-atrium
```

Then enable it among your installed plugins in **Hermes Market**, or answer yes when the installer asks.

## Use

Pick an Atrium theme under **Settings**, **Appearance**, or on Atrium's own page under **Settings**, **Plugins**. Light and dark follow the mode you set in Hermes.

Atrium's page changes the look you have on. Each look keeps its own settings.

| Setting | What it does |
| --- | --- |
| Look | Switches between the four themes. |
| Picture | **Choose picture…** takes a JPEG, PNG, WebP or AVIF file. **Use the painting** goes back. |
| Picture visibility | How much of the picture shows behind conversations and panels: **Low**, **Medium** or **High**. |
| Picture position | Which part stays in view when the window has another shape than the picture. |
| Panel colour | Tints the panels, edges and text. In light mode, very light panels also get a little darker, so the colour shows. Pick a swatch or **Choose your own…**. **Use the look's own** goes back. |
| Accent | The colour of buttons, links and highlights. Pick a swatch or **Choose your own…**. **Use the look's own** goes back. |

The swatches show the colour you get in the mode you are in, so they change between light and dark. A panel swatch shows the edges.

Text is meant to stay readable at every step, over any picture. An accent that would be hard to read is made lighter or darker, but links can still be hard to read over a busy picture, most of all with **High** picture visibility.

Hermes reads your picture from where it is, so if you move or delete it, the theme shows a plain background until you choose again.

You can also ask Hermes in chat for another accent colour. Atrium takes it over as the look's accent the next time you change something on its page.

**The classic layout:** the colours work there, but the painting shows only with **Redesigned interface** turned on.

## What it touches on your computer

- **Network:** no requests. A picture has to be a file on this computer. Web addresses and network shares are refused. Atrium cannot tell a mapped network drive from a disk, so a picture you choose there is read over your network.
- **Files:** Hermes reads the picture on screen, either a shipped one or the one you chose. Atrium writes no files.
- **Storage:** the settings above for each look, with the path of a picture you chose, in the app's local storage.
- **App state:** the name of the theme in use and whether it is light or dark, for Atrium's settings page.

It uses the app's own bridge for one thing the plugin SDK does not cover: finding the folder Hermes installs plugins in, where its paintings are.

An earlier development version also saved `hermes-atrium-theme*.json` files in the Hermes home folder, settings in the app's local storage and uploaded pictures in `plugin-files/data/hermes-atrium/`. This version neither reads nor deletes them.

## Credits

The paintings are in the public domain (Wyllie died in 1923, Dahl in 1857) and are not covered by this repository's licence.

| File in `desktop/assets/` | Source |
| --- | --- |
| `charles-william-wyllie-the-backwater.jpg` | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Charles-william-wyllie-rba_the-backwater_AID483012.jpg) |
| `johan-christian-dahl-the-watzmann.jpg` | [WikiArt](https://www.wikiart.org/en/johan-christian-dahl/der-watzmann-1825) |
| `johan-christian-dahl-stalheim.jpg` | [WikiArt](https://www.wikiart.org/en/johan-christian-dahl/stalheim-1842) |
| `johan-christian-dahl-view-of-dresden-by-moonlight.jpg` | [WikiArt](https://www.wikiart.org/en/johan-christian-dahl/view-of-dresden-by-moonlight) |

The Gruvbox colours are from [gruvbox](https://github.com/morhetz/gruvbox) by Pavel Pertsev.

## Development

`AGENTS.md` has the layout of the repository, the commands and the rules. `docs/PLAN.md` has what is done and what comes next.

```bash
npm --prefix tests test
```

## License

MIT, see [LICENSE](LICENSE). It does not cover the paintings, see Credits.
