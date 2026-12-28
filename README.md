# smallchangegames-site

The website of Small Change Games: the studio, its first game *Lunar Commander*, and its privacy policy, in the game's dark green monitor look. The first screen is the game's own main-menu scene - the ridge, the surface and its pad, Earth, and the Booster flying the menu's descent - drawn from the game's code, with the studio's lockup as a masthead and the game's name beside it. Under the surface line, the page goes inside the moon: *About the game*, *About us*, the footer with the privacy policy.

`docs/design.md` is the record of the parked page it grew from; `docs/superpowers/specs/2026-12-28-studio-site-design.md` is the design of the site.

## Preview

Double-click `index.html` or `privacy.html`: they open straight from disk in Chrome and Edge, font and Earth included. Or serve the folder (`npx serve .`).

## Deploy

Merge to `main`. GitHub Pages publishes the branch's root at smallchangegames.com, about a minute after the merge. A returning browser may keep the previous `styles.css` and `site.js` for up to ten minutes (Pages sends `Cache-Control: max-age=600`); a hard reload shows the new page. Any other static host serves the same files - `index.html`, `privacy.html`, `styles.css`, `site.js`, `img/` and the whole `fonts/` folder - under any path prefix. There is no build step, no server code, no cookie and no request to anyone else's server.

## Tests

From the repo root (Node 22 or newer, no dependencies):

```bash
node --test "test/*.test.mjs"
```

They pin the site to the game: the lockup and the CSS to the game's constants; the scene's terrain paths and the Booster's line art to `test/menu_scene.golden`, which the game's own functions printed; the descent loop and the plume to the same; the starfield's hash against 24 values the game printed; the pages' words; the rule that no URL leaves the page; every link.

`test/menu_scene_probe.gd` prints the scene's golden values from inside the game project (it needs the Godot console build; the command is in its header), and `test/starfield_probe.gd` the starfield's.

### The browser check

`test/viewports.mjs` loads both pages at nine viewports from `file://` and over HTTP (it starts its own static server) and the home page again under emulated "reduce motion" at every one of them. It fails if a part of the first screen leaves the viewport, the pad or the craft is cropped away, the game block reaches the surface line, the horizon fails to span the width, anything scrolls sideways, a console error or a failed request occurs, anything but the page's own files is requested, the starfield is dark, or motion runs where it must not (or fails to run where it must). It needs a Playwright-style runner, for example the browser-automation skill's:

```bash
node <skill>/browser.mjs about:blank --script test/viewports.mjs
```

Screenshots and a `viewports.json` report land in `%TEMP%\scg-site-shots` (or wherever `SITE_SHOTS` points). Read them before calling a visual change done.

## Regenerating from the game

When the game's menu scene, craft or Earth changes, the site follows in three steps (each script's header has the command):

1. Run `test/menu_scene_probe.gd` inside the game project and save its output as `test/menu_scene.golden`; make the tests pass again.
2. `node tools/gen-scene.mjs --write` replaces the marker-wrapped scenes in `index.html`.
3. `tools/render-earth.mjs`, through the browser runner, re-renders `img/earth.webp` from the game's land mask and globe shader.

## Changing the look

- The logo, palette, scanlines, starfield, scene, craft and loop are the game's; `CLAUDE.md` lists where each value comes from. Change them in the game first, then here.
- Every hero size is a fraction of the studio card's 1280 px design width (`--u`, one design px; the masthead scales it down). The portrait (`--p`) and short-landscape sizes are the site's own.
- `Coming Soon...` is set in caps by `text-transform`; the text itself is the owner's.
- The privacy policy's one open fact left, the age rating, is an HTML comment in `privacy.html` until it is decided; the game's data and leaderboard paragraphs are the owner's wording.
- The font is Michroma under the SIL Open Font License 1.1: keep `fonts/OFL.txt` published beside it.
