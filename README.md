# smallchangegames-site

The website of Small Change Games. Today it is one page: the studio logo centred, `Coming Soon...` beneath it, in the game's dark green monitor look. It holds the studio's domain until the LLC and the developer accounts exist.

`docs/design.md` is the design record.

## Preview

Double-click `index.html`: it opens straight from disk in Chrome and Edge, font included. Or serve the folder (`npx serve .`).

## Deploy

Upload `index.html`, `styles.css`, `site.js` and the whole `fonts/` folder to the web root - nothing else. There is no build step, no server code, no cookie and no request to anyone else's server. Any static host serves it, under any path prefix.

## Tests

From the repo root (Node 22 or newer, no dependencies):

```bash
node --test "test/*.test.mjs"
```

They cover `site.js`: the starfield's constants and its hash against 24 values the game itself printed, the shimmer's rule, and the `start()` contract (one draw and no shimmer under "reduce motion", the drift wraps, a resize follows the device pixel ratio).

`test/starfield_probe.gd` regenerates those 24 values if the game's hash ever changes (it needs the Godot console executable; the command is in its header).

### The browser check

`test/viewports.mjs` loads the page at seven viewports from `file://` and over HTTP (it starts its own static server) and again under emulated "reduce motion". It fails if anything leaves the viewport or is off centre, a console error or a failed request occurs, anything but the page's own files is requested, or the starfield is dark. It needs a Playwright-style runner, for example the browser-automation skill's:

```bash
node <skill>/browser.mjs about:blank --script test/viewports.mjs
```

Screenshots and a `viewports.json` report land in `%TEMP%\scg-site-shots` (or wherever `SITE_SHOTS` points).

## Changing the look

- The logo, palette, scanlines and starfield are the game's; `CLAUDE.md` lists where each value comes from. Change them in the game first, then here.
- Every landscape size is a fraction of the studio card's 1280 px design width; `--u` is one design px. The portrait sizes (`--p`) are the site's own.
- `Coming Soon...` is set in caps by `text-transform`; the text itself is the owner's.
- The font is Michroma under the SIL Open Font License 1.1: keep `fonts/OFL.txt` published beside it.
