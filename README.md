# Hermes Atrium

Four themes for the Hermes desktop app, each with a painting behind the window.
You can swap any of the paintings for a picture of your own.

> **Status: not released yet.** Hermes Atrium is still in development. It has
> not been published or submitted to the Hermes plugin marketplace. For now it
> installs straight from this repository.

| Theme | Painting | Dark | Light |
| --- | --- | --- | --- |
| Atrium Gruvbox | *The Backwater*, Charles William Wyllie | Gruvbox dark, orange accent | Gruvbox light, cream |
| Atrium Watzmann | *The Watzmann*, Johan Christian Dahl | Near-black blue, orange accent | White and pale grey |
| Atrium Stalheim | *Stalheim*, Johan Christian Dahl | Olive brown, gold accent | Warm cream |
| Atrium Dresden | *View of Dresden by Moonlight*, Johan Christian Dahl | Near-black, amber accent | Pale blue-grey |

A new chat shows the painting in full. Once there is something to read, the
theme's own colour covers most of it, so text stays easy to read.

## Install

Atrium needs Hermes 1.0.0 or newer.

```
hermes plugins install movenstad/hermes-atrium
```

Then enable it among your installed plugins in **Hermes Market**, or answer yes
when the installer asks.

## Use

Open **Settings**, then **Appearance**, and pick one of the Atrium themes. Light
and dark follow the mode you set in Hermes.

**Your own picture:** with an Atrium theme on, the Appearance page ends with a
row for its picture. **Choose picture…** takes a JPEG, PNG, WebP or AVIF file, and
**Use the painting** goes back. Each theme has its own picture. Hermes reads the
file from where it is, so if you move or delete it, the theme shows a plain
background until you choose again.

**Another accent colour:** ask Hermes in chat. Hermes saves the result as a copy
of the theme. Choosing a new picture goes back to the theme's own accent, and so
does picking the theme again.

**The classic layout:** the colours work there, but the painting shows only with
**Redesigned interface** turned on.

## What it touches on your computer

- **Network:** no requests. A picture has to be a file on this computer. Web
  addresses and network shares are refused. Atrium cannot tell a mapped network
  drive from a disk, so a picture you choose there is read over your network.
- **Files:** Hermes reads the picture on screen, either a shipped one or the one
  you chose. Atrium writes no files.
- **Storage:** the paths of the pictures you chose, in the app's local storage.
- **App state:** the name of the theme in use, for the row in Appearance.

It uses the app's own bridge for one thing the plugin SDK does not cover: finding
the folder Hermes installs plugins in, where its paintings are.

An earlier development version also saved `hermes-atrium-theme*.json` files in
the Hermes home folder, settings in the app's local storage and uploaded pictures
in `plugin-files/data/hermes-atrium/`. This version neither reads nor deletes them.

## Credits

The paintings are in the public domain (Wyllie died in 1923, Dahl in 1857) and
are not covered by this repository's licence.

| File in `desktop/assets/` | Source |
| --- | --- |
| `charles-william-wyllie-the-backwater.jpg` | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Charles-william-wyllie-rba_the-backwater_AID483012.jpg) |
| `johan-christian-dahl-the-watzmann.jpg` | [WikiArt](https://www.wikiart.org/en/johan-christian-dahl/der-watzmann-1825) |
| `johan-christian-dahl-stalheim.jpg` | [WikiArt](https://www.wikiart.org/en/johan-christian-dahl/stalheim-1842) |
| `johan-christian-dahl-view-of-dresden-by-moonlight.jpg` | [WikiArt](https://www.wikiart.org/en/johan-christian-dahl/view-of-dresden-by-moonlight) |

The Gruvbox colours are from [gruvbox](https://github.com/morhetz/gruvbox) by
Pavel Pertsev.
