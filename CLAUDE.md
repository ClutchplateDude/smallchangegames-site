# smallchangegames-site

The website of **Small Change Games**, the studio behind *Lunar Commander*. Two pages, in the game's dark green monitor look: the home page - the studio's lockup as a masthead, the game with its description, and the game's own main-menu scene behind them, the **Booster** flying the menu's descent onto the pad - and `privacy.html`, the privacy policy. Under the surface line the home page goes inside the moon with *About the game*, *About us* (where the contact address lives) and the footer.

`docs/design.md` is the record of the parked "Coming Soon" page it grew from; `docs/superpowers/specs/2026-12-28-studio-site-design.md` (with its figure) is the design of the site as it is.

## The site

Static files at the repo root. No framework, no build step, no server code.

| Path | What it is |
|---|---|
| `index.html` | the home page: the masthead (coin mark + words), the game block, the scene (two inline SVGs, landscape and portrait), the two sections, the footer |
| `privacy.html` | the privacy policy: the lockup as the way home, the policy, the footer |
| `styles.css` | the look of both pages: the screen, the pool, the lockup, the masthead, the hero, the sections, the document, the scanlines, the portrait and short-landscape layouts |
| `site.js` | the motion: the starfield, the shimmer, and the Booster's descent loop (the menu's `attract_state`) with its plume |
| `img/earth.webp` | the globe, rendered from the game's land mask and shader - the one bitmap |
| `fonts/` | Michroma (SIL OFL 1.1) with its licence and credits |
| `tools/` | the generators: `gen-scene.mjs` (the scene's SVG from the game's formulas), `render-earth.mjs` |
| `test/` | the tests, the Godot probe and its golden fixture, the browser check - nothing here ships |
| `README.md` | preview, test, regenerate, deploy |

**Deploy** is a merge to `main`: GitHub Pages publishes the branch's root at smallchangegames.com, about a minute after the merge (a returning browser may hold the previous `styles.css` and `site.js` for up to ten minutes; a hard reload shows the new page). Any static host serves the same files - `index.html`, `privacy.html`, `styles.css`, `site.js`, `img/` and `fonts/` - under any path prefix.

## Rules the pages live by

- **Self-contained.** The pages make no request except for their own files: no CDN, no Google Fonts, no analytics, no cookie. The only `http(s)://` in the sources are the SVG namespace inside the favicon's data URI, the Open Graph URL, and the policy's one outbound link - metadata and an anchor, never a request.
- **Relative URLs only, and `site.js` stays a classic script.** ES modules do not load from `file://`, and the pages must open from disk (double-click; verified in Chrome and Edge, the separate font and Earth files included). Links between the pages name the file (`index.html`, `privacy.html`), never the folder.
- **The words are real text** - `SMALL`, `CHANGE`, `GAMES`, `Lunar Commander`, `Coming Soon...`, the sections, the policy - and the coins, the scene and Earth are decoration (`aria-hidden`, empty `alt`). `Coming Soon...` is the owner's wording; CSS sets it in caps.
- **Nothing is collected.** No analytics, no cookie, no request to anyone else's server. The LLC is formed and the email is live, so the contact address, the © footer and the privacy policy are published; store and social links wait until they exist, and the policy's one open fact left, the age rating, ships as an HTML comment until the owner decides it.
- **Motion is optional.** Without JavaScript the pages are starless and still - the scene is drawn, the craft in its still pose. Under `prefers-reduced-motion` the stars draw once, nothing shimmers, the craft does not move.
- **Michroma is OFL:** `fonts/OFL.txt` stays published beside the font.

## Where the look comes from

The pages are a vector redraw of the game's studio card (`game-01`, `lunar-lander/scripts/pages/`) and its main menu. When the game's logo, palette, starfield or menu scene changes, change it here too - nothing ties the two repos together any more.

| On the page | Value | In the game |
|---|---|---|
| Coin mark | five coins in a 120 x 86 box, each drawn whole, back to front | `studio_card.gd` `COINS`, `_draw` |
| Screen, green, ink, dim | `#05120A` `#99FFB3` `#DEFAE6` `#80C799` | `studio_card.gd` `EDGE_INK`; `ui_kit.gd` `GREEN` `INK` `DIM` |
| Pool | `rgba(25,80,45,.38)` at 50 % / 58 %, radius 35 % | `studio.gd` `POOL_INK` `POOL_FROM` `POOL_TO` |
| Lockup sizes | the card's `FRACS` x 1280 design px (`--u` is one design px) | `studio_card.gd` `FRACS` |
| Scanlines | a 1 px black line at 0.24 every 3 px | `scanlines.gd` `PERIOD_PX` `ALPHA` |
| Starfield | 110 stars, golden-ratio x, hashed y, every 7th bright, 6 px/s leftward drift | `starfield.gd` |
| Shimmer | up to a 5 % dip, re-sampled 20 times a second | `studio_card.gd` `flicker_at` |
| Scene: ridge, surface, pad | `ground_y`, `ridge_y` every 8 px; `GROUND_Y` 652, the pad 830..950 with its `x5`; `COLOR_*` | `menu_scene.gd` |
| Craft | the Booster's 14 polylines (drawn frame), `PPM` 12 x `CRAFT_SCALE` 2.4, `LINE_W` 2, the plume of `plume_draw` | `lander.gd`, `menu_scene.gd` |
| Descent loop | `attract_state`: fade in 0.8 s, descend 9 s, rest 2.6 s, fade out 0.7 s; `START` (700, 110); `LEAN_MAX`, `ARRIVE`, `CRUISE_THR`, `TOUCH_THR` | `menu_scene.gd`; `replay_playback.gd` |
| Earth | r 54 at (1100, 150), halo 18 %; the globe shader's colours and light | `main_menu.tscn`; `sky_fx.gd`; `earth_globe.gdshader` |

`site.js` carries the game's hash (`hash01`) through `BigInt` with `starfield.gd`'s own four multiplier literals, and the loop and plume as the game wrote them. A game `Color(r, g, b)` becomes `round(c * 255)`. `tools/gen-scene.mjs` ports the menu's terrain formulas and the Booster's constants; `tools/render-earth.mjs` ports the globe shader.

## Working on it

- **Preview:** double-click `index.html` or `privacy.html`, or `npx serve .`
- **Tests** (Node 22+, no dependencies), from the repo root: `node --test "test/*.test.mjs"`. Quote the glob - a directory positional does not run the files. They pin the pages and the script to the game: the lockup and the CSS to the game's constants, the scene's path data and the craft's line art to `test/menu_scene.golden` (what the game's own functions printed), the loop and the plume to the same, the pages' words, the no-request rule, every link.
- **Browser check:** `test/viewports.mjs` loads both pages at nine viewports from `file://` and over HTTP, plus a reduced-motion pass at every viewport, and fails on anything clipped, off the page, overlapping the surface line, erroring or reaching outside the page - and on motion running under "reduce motion" or not running otherwise. It needs a Playwright-style runner; on this machine the browser-automation skill's: `node C:/Users/Lutz.KRETZSCHMAR/.claude/skills/browser-automation/browser.mjs about:blank --script test/viewports.mjs`. Read the screenshots it writes (`%TEMP%\scg-site-shots`) before calling a visual change done.
- **Regenerating from the game**, when the game changes (the command is in each script's header):
  1. `test/menu_scene_probe.gd` inside the game project with the Godot console build prints the game's values; save its lines as `test/menu_scene.golden`, then make the tests pass again.
  2. `node tools/gen-scene.mjs --write` replaces the marker-wrapped scenes in `index.html`.
  3. `tools/render-earth.mjs`, through the browser runner, re-renders `img/earth.webp`.
- **Sizes live in `styles.css`**, never inline: the hero's measures are `calc(N * var(--u))` (the masthead scales `--u` down from `--u1`); the portrait layout (`--p`, capped) and the short-landscape one are the site's own; section and document text is in px.
- **Line endings** are LF and the font and the WebP are binary (`.gitattributes`).
