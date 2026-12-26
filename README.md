# Hermes Atrium

Customizable themes for Hermes Agent. It puts a painting, or any picture you
choose, behind the app. The sidebar, cards and composer turn into tinted,
translucent glass, and every reply sits on a panel so it stays readable.

> **Status: not released yet.** Hermes Atrium is still in development. It has
> not been published or submitted to the Hermes plugin marketplace, so it does
> not appear in the marketplace's catalog. For now it installs straight from
> this repository (see [Install](#install)).

<p align="center">
  <img src="docs/images/hero.jpg" alt="Hermes Atrium: the Gruvbox, Watzmann, Stalheim and Dresden looks" width="720">
</p>

**No network access of any kind.** Nothing leaves your computer. What the
plugin does read and write is listed under
[What it touches on your computer](#what-it-touches-on-your-computer).

## Looks

- **Gruvbox**: *The Backwater* by Charles William Wyllie with Gruvbox colours
  for text and surfaces, dark or light.
- **Custom 1, 2 and 3**: three slots, each with its own picture, palettes and
  opacities, switched from the bottom status bar. They arrive as finished
  looks over public-domain paintings by Johan Christian Dahl, and every value
  can be changed.

| Look | Starts as | Reads as |
| --- | --- | --- |
| Custom 1 | Watzmann | Snow peaks and pale sky behind midnight glass, alpenglow orange accent |
| Custom 2 | Stalheim | A storm and a rainbow over sunlit meadows behind olive-brown glass, gold accent |
| Custom 3 | Dresden | The Elbe by moonlight behind near-black glass, lantern amber accent |

| Watzmann | Stalheim | Dresden |
| --- | --- | --- |
| ![Custom 1, Watzmann](docs/images/custom1-watzmann.jpg) | ![Custom 2, Stalheim](docs/images/custom2-stalheim.jpg) | ![Custom 3, Dresden](docs/images/custom3-dresden.jpg) |

**Reset look** returns a slot to the look it started as, in both modes.

### Light and dark

Every look has a light and a dark set of colours over the same picture, and
follows Hermes's **Light**, **Dark** or **System** setting.

| Look | Dark mode | Light mode |
| --- | --- | --- |
| Gruvbox | Gruvbox dark | Gruvbox light: cream, dark brown text |
| Watzmann | Near-black blue glass, orange accent | White and pale grey glass, burnt orange accent |
| Stalheim | Olive-brown glass, gold accent | Warm cream glass, dark olive text |
| Dresden | Near-black glass, lantern amber accent | Pale blue-grey glass, dark amber accent |

In light mode an empty chat shows the picture as painted, with no scrim or tint
over it. The words there sit straight on the picture, so they stay light.
Opening a conversation turns it into frosted, pale glass through Reading focus,
so the dark text has a light ground under it.

Settings edits the set for the mode you are in: the colours, the picture wash,
and the card, message, page and menu rail opacities. The picture, its fit and
position are shared. The table of starting looks above describes dark mode.

![A conversation with reply panels over the picture](docs/images/chat.jpg)

### An accent set in chat

Ask Hermes in chat for another accent colour and Atrium wears it in light and
dark, also after a restart. Picking a look or changing one of the look's colours
brings the look's own accent back. The look and its theme file never take the
chat accent over.

## Install

Atrium needs Hermes 1.0.0 or newer, with the redesigned interface on (see
[The classic layout](#the-classic-layout)).

It is not in the marketplace catalog yet, so install it from this
repository by name:

```
hermes plugins install movenstad/hermes-atrium
```

Then enable it among your installed plugins in **Hermes Market** (or answer
yes when the installer asks).

## Settings

The settings edit whichever look is selected. The other looks keep their own
values. To open them, press Ctrl+K (⌘K on a Mac), type `atrium` and choose
**Open Atrium settings**. You can also find Hermes Atrium in **Hermes Market**,
open its card and press the gear. The settings are three pages, with a switcher
at the top of each one.

| Page | What is in it |
| --- | --- |
| Look & picture | The four looks. Below them the selected look's picture: the **Background** switch, **Choose image…**, the picture's path, fit, position and **Picture wash**, which darkens the whole picture (or pales it in light mode). To soften the picture behind a conversation, use Reading focus. Then the **Hermes Atrium styling** and **App animations** switches, **Theme file** and **Reset look**. |
| Colours & opacity | How much of the picture the sessions panel and cards, your messages, pages and the menu rail let through. Menu rail is the column of destinations, drawn as a rounded card like the frame beside it; the status bar shares its backing. Below that the palette: surfaces (**Ground**, **Shade**, **Card**, **Your messages**, **Edges**) and text and accent. The four steps below Text (**Secondary text**, **Meta text**, **Labels**, **Faintest text**) are folded under **Text shades**. Hover a swatch to see what it paints. |
| Conversation | **Reading focus** and **Reply panels**, with the panel's five dials under **Tune panel**. These apply to every look. For a narrower chat column, use Hermes's own **Reading width** under Settings, Appearance. It replaces Atrium's earlier **Spacious margins** switch. |

![The Hermes Atrium settings page](docs/images/settings.png)

The picture's path box takes a file on your computer (`~/Pictures/x.jpg`) and
applies it on Enter or when you leave the box. A file needs its full path. Web
addresses and network shares such as `\\server\pictures\x.jpg` are refused. A
picture on a drive with a letter of its own works, on a mapped drive too.

**Reset look** opens a dialog that names the look and says what will be lost: its
colours, opacities and picture, in light and dark mode. **Cancel** changes
nothing.

With Hermes's own appearance selected, Look & picture shows only the looks and
**App animations**, and Colours & opacity explains that it has no effect. Reply
panels still work, so Conversation keeps them.

### The classic layout

Hermes can still be switched back to its classic layout. Atrium pauses there: no
picture, no glass, no reply panels and no animations of its own. The theme
colours of your look and the copyable cards in replies stay, and so do the look
picker in the status bar and the **Open Atrium settings** command. The settings
pages say that Atrium is paused, and only the looks can be chosen. Turn
**Redesigned interface** back on under Settings, Appearance, and everything
returns as you left it, without a restart. The popped-out Browser window always
uses the classic layout, so Atrium paints nothing there.

### Reading focus

**Conversation --> Reading focus** calms the picture behind a conversation,
for anyone who finds a painting too detailed to read over. It applies to every
look, and only while a chat is open: a fresh draft keeps the picture sharp, and
the first message fades it back.

| Level | What it does in a conversation |
| --- | --- |
| Off | Nothing. |
| Soft | A light blur, slightly less colour, slightly darker. |
| Medium | A stronger blur, quieter colour, darker. The default. |
| Strong | A heavy blur and muted colour, with most of the picture covered behind the reading column. The sides keep a little more. |
| Solid | Close to a solid page with only a trace of the picture, and every reply on a fully opaque panel. Choosing it turns Reply panels on, and holds Solidity and Maximum opacity at 100%. |

Light mode tones toward the look's light ground instead of darkening, so a
conversation reads as frosted, pale glass.

A conversation sits on the stage, the pane inside the window's
frame. Atrium lays a veil of the look's own ground over it, as thin as the
picture allows: just enough that replies read at 7:1 (WCAG AAA) and
timestamps and labels at 4.5:1. With reply panels on, the panels carry the
replies, so the veil only needs to lift the labels between them. A dark
painting such as Dresden needs no veil at all in dark mode. An empty chat has
no veil, so the painting shows in full.

### Reply panels

**Reply panels** gives every reply a solid panel, so prose never sits directly
on the picture. The panel's tone is solved against the picture actually behind
the reading column, so the same numbers work on a painting and on a photograph
you drop in. The panels are flat cards edged by the frame's
hairline. In dark mode they share a tint with your own messages, or the card
tint where a look's faint text needs it. In light mode they are the look's own
ground, a step lighter than the stage. With it on, five sliders appear under
**Tune panel**:

![The Reply panels settings](docs/images/reply-panels.png)

| Slider | What it does |
| --- | --- |
| Solidity | The floor: a panel is never thinner than this. |
| Maximum opacity | The ceiling, used only when the backdrop is bright enough to need it. |
| Panel tone | How far the panel steps away from the backdrop's own brightness. 0 matches it. |
| Edge definition | How visible the panel's edge must be against the picture, as a contrast ratio. |
| Inner padding | Space between the text and the panel's edge. |

**Reset panel** returns all five to the shipped values.

## Your own pictures

Use **Choose image…** or type a path in the picture box. A path to a file on
disk has no size limit and is the better choice for a large photograph.

A picture you choose with **Choose image…** is copied to Atrium's own data
folder, one for each look (see [What it touches on your
computer](#what-it-touches-on-your-computer)). A file of up to about 3 MB is
kept as it is, and a larger one is made smaller to fit. If it cannot be saved,
the Look & picture page says so, and the picture shows only until Hermes closes.
Pictures from an earlier version of Atrium, which kept them in the app's local
storage, are moved to the folder when this one starts.

**Reset look** moves the uploaded picture to the system's trash, and so does
choosing another picture instead. To get it back, open the file from
the trash in a text editor and paste all of its text into the picture box.

## Theme files

Each look has an editable file in your Hermes home folder:

| Look | File |
| --- | --- |
| Gruvbox | `~/.hermes/hermes-atrium-theme-gruvbox.json` |
| Custom 1 | `~/.hermes/hermes-atrium-theme.json` |
| Custom 2 | `~/.hermes/hermes-atrium-theme-2.json` |
| Custom 3 | `~/.hermes/hermes-atrium-theme-3.json` |

**Theme file --> Show file** on the Look & picture page opens the one for the
selected look, creating it from the look's current values if needed. Every key
is optional; anything left out keeps its default. Edit it in any editor and the
app follows within a couple of seconds. Moving a knob in Settings writes it
back. A Windows path such as `C:\Users\me\Pictures\x.jpg` can be pasted into
`image` with its single backslashes. An `image` that is refused, such as a web
address or a network share, leaves the look the picture it has, and the rest of
the file still applies.

The keys at the top of a file are the dark mode colours and opacities. The
`light` block holds the same keys for light mode. A file from an earlier version
has no such block and uses the look's own light set until you add one or move a
knob. A setting that no longer exists, such as `sidebar`, is ignored.

## Translations

Atrium's own text is in English only. It goes through Hermes's translation
system, so another language is one block of text. In `desktop/plugin.js`, copy the
`EN` block under a new name, translate it, and add it under Hermes's code for the
language to `ctx.i18n.register({ en: EN })`, for example `{ en: EN, de: DE }`. A
code with a hyphen needs quotes: `'zh-hant'`. Keep the keys. A line you leave out
shows in English. Atrium follows the language set in Hermes, without a restart.
The help text in the theme files and the plugin's description in Hermes's plugin
list stay in English.

## What it touches on your computer

Hermes desktop plugins run inside the app with the app's own access, so this is
the full list of what Atrium does outside drawing the window.

- **Network**: none. No request of any kind, no telemetry, no fonts or images
  from the web. A picture has to be a file on this computer, an upload or a
  shipped one. A web address or a network share given instead, in Settings or in
  a theme file, is refused. Atrium cannot tell a mapped or mounted network drive
  from a disk, so a picture there, named by you or by a theme file, is read over
  your network.
- **Its own folder**: it lists `desktop-plugins/hermes-atrium/assets/` to find
  the shipped pictures. It opens no other plugin's folder.
- **Four theme files outside its folder**: `hermes-atrium-theme.json`,
  `hermes-atrium-theme-2.json`, `hermes-atrium-theme-3.json` and
  `hermes-atrium-theme-gruvbox.json` in your Hermes home folder, one per look. It writes one when you move a knob on that
  look or press **Show file**, and reads them back so edits made in an editor
  take effect. **Show file** also asks the system to show the file in your file
  manager.
- **A picture path you choose**: the picture box in Settings or a theme file
  can name a picture anywhere on disk. That file is read by the app's renderer
  to paint it, and nothing else is done with it.
- **Pictures you upload**: kept as text files in the data folder Hermes gives
  the plugin, `plugin-files/data/hermes-atrium/` in Hermes's app data
  (`%APPDATA%\Hermes` on Windows, `~/Library/Application Support/Hermes` on
  macOS, `~/.config/Hermes` on Linux, and `HermesLight` instead of `Hermes` for
  Hermes Light). There is one file for each look, named `gruvbox.txt`,
  `custom.txt`, `custom2.txt` or `custom3.txt`. A new upload is written beside the
  old one first, so the name can also end in `-b.txt`. Atrium reads the files when
  it starts and moves one to the system's trash when its look no longer uses it.
  Hermes leaves the folder in place when you uninstall Atrium, so delete it
  yourself if you want the pictures gone.
- **The app's local storage**: your settings, the four looks, the path of a
  picture you chose by path, and which looks use an uploaded one, all under this
  plugin's own keys. At every start Atrium also deletes the keys that no version
  uses any more. Those are its own old ones and the ones its first version, which
  was called `atrium`, left behind.
- **The blurred picture Reading focus paints**: made in memory, a few tens of
  kilobytes, and never stored. Only the chosen level is saved.
- **Background work**: one timer that checks whether the theme file of the look
  on screen changed: every two seconds while the Hermes window is in front,
  every thirty while it is not. It stops when the plugin is disabled.
- **Reading the app's state**: it follows which chat is focused, by its live and
  its saved session id (to tell a fresh draft from a conversation, and from a
  chat that is still opening), the active theme, whether the app is in light
  or dark mode, the language Hermes is set to, and whether the redesigned
  interface is on (it paints only there). An empty, invisible entry in the title
  bar and the look picker in the status bar report the theme, the mode and the
  layout. It also adds an empty, invisible entry to Hermes's empty-chat slot,
  which tells it when the focused session has no messages yet; it waits a moment
  (150 ms) before acting on that, so a chat that is still loading does not
  flicker. It does not read messages.
- **Clipboard**: the copy button on a card puts the card's text on it. It never
  reads it.
- **Scrolling**: it notices when something other than the chat is scrolled, to
  hold hover animations still until the scroll ends. For that it checks whether
  the scrolled element is the chat.
- **No credentials, no shell commands, no processes.**

It reaches the uploaded pictures through the plugin SDK's folder access. For the
shipped pictures and the theme files it uses the desktop app's own file bridge,
because the SDK's access covers neither a plugin's installed folder (where the
pictures ship) nor the Hermes home folder (where the theme files have always
lived).

## Credits

Every picture in `desktop/assets/` is a reproduction of a public-domain
painting (Wyllie died in 1923, Dahl in 1857). None of them is covered by this
repository's own licence.

| File | Used by | Artist | Source |
| --- | --- | --- | --- |
| `johan-christian-dahl-the-watzmann.jpg` | Custom 1, Watzmann | Johan Christian Dahl, *The Watzmann* (1825) | [WikiArt](https://www.wikiart.org/en/johan-christian-dahl/der-watzmann-1825) |
| `johan-christian-dahl-stalheim.jpg` | Custom 2, Stalheim | Johan Christian Dahl, *Stalheim* (1842) | [WikiArt](https://www.wikiart.org/en/johan-christian-dahl/stalheim-1842) |
| `johan-christian-dahl-view-of-dresden-by-moonlight.jpg` | Custom 3, Dresden | Johan Christian Dahl, *View of Dresden by Moonlight* | [WikiArt](https://www.wikiart.org/en/johan-christian-dahl/view-of-dresden-by-moonlight) |
| `charles-william-wyllie-the-backwater.jpg` | Gruvbox, and every fallback | Charles William Wyllie, *The Backwater* | [WikiArt](https://www.wikiart.org/en/charles-william-wyllie/the-backwater) |

### Inspiration

Hermes Atrium got started after trying [Zephyr](https://github.com/Peteryhs/zephyr)
by Peteryhs, a Hermes Desktop plugin with a live sky background.
Parts of its code are used here under its MIT licence, whose notice is included
in [LICENSE](LICENSE).
