# dev/

Checks for whoever changes the plugin. Nothing here ships with it.

```
npm --prefix dev run check    # syntax
npm --prefix dev test         # themes, the settings page and stored values, in Node
npm --prefix dev install      # once, for the check below
npm --prefix dev run look -- <path to a hermes-agent checkout>
```

`look` draws every theme at every picture visibility over Hermes's real style sheets
and measures the text against what is behind it. It fails when body text is under
7:1 or the faintest text is under 4.5:1. It does the same over a black and white
checkerboard, the hardest picture there is, where all text must reach 4.5:1. It
takes about three minutes. The pictures it takes land in `dev/.work/shots/`. It uses an
installed Chrome, or the browser named in `HERMES_CHROMIUM`. Run it against the
oldest supported Hermes and the newest one.

The page it draws is a small copy of Hermes's layout, so a pass does not replace a
look at the real app.
