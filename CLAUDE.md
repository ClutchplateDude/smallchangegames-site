# smallchangegames-site

The website of **Small Change Games**, the studio behind *Lunar Commander*. Today it is one page: the studio logo centred, `Coming Soon...` beneath it, in the game's dark green monitor look. It holds the studio's domain until the LLC is formed and the developer accounts exist; a real site replaces it later.

`docs/design.md` is the design record (written in the game's repo when the page was built: `game-01`, issue #361).

## The site

Static files at the repo root. No framework, no build step, no server code.

| Path | What it is |
|---|---|
| `index.html` | the page: the coin mark (inline SVG), the words, the tag `GAMES`, the line |
| `styles.css` | the look: the screen, the pool, the lockup, the scanlines, the portrait layout |
| `site.js` | the motion: the starfield and the shimmer |
| `fonts/` | Michroma (SIL OFL 1.1) with its licence and credits |
| `test/` | the `site.js` tests and the browser check - nothing here ships |
| `README.md` | preview, test, deploy |

**Deploy** is an upload: `index.html`, `styles.css`, `site.js` and `fonts/` to the web root. Any static host serves it, under any path prefix.

## Rules the page lives by

- **Self-contained.** The page makes no request except for its own files: no CDN, no Google Fonts, no analytics, no cookie. The only `http(s)://` in the sources is the SVG namespace inside the favicon's data URI.
- **Relative URLs only, and `site.js` stays a classic script.** ES modules do not load from `file://`, and the page must open from disk (double-click `index.html`; verified in Chrome and Edge, the separate font included).
- **The words are real text** - `SMALL`, `CHANGE`, `GAMES`, `Coming Soon...` - and the coins are decoration (`aria-hidden`). `Coming Soon...` is the owner's wording; CSS sets it in caps.
- **Nothing is promised or collected.** No store links, no contact address, no privacy policy, no legal footer until there is an LLC to name.
- **Motion is optional.** Without JavaScript the page is starless and still; under `prefers-reduced-motion` the stars draw once and nothing shimmers.
- **Michroma is OFL:** `fonts/OFL.txt` stays published beside the font.

## Where the look comes from

The page is a vector redraw of the game's studio card (`game-01`, `lunar-lander/scripts/pages/`). When the game's logo, palette or starfield changes, change it here too - nothing ties the two repos together any more.

| On the page | Value | In the game |
|---|---|---|
| Coin mark | five coins in a 120 x 86 box, each drawn whole, back to front (the big coin covers the small one's ring) | `studio_card.gd` `COINS`, `_draw` |
| Screen, green, ink, dim | `#05120A` `#99FFB3` `#DEFAE6` `#80C799` | `studio_card.gd` `EDGE_INK`; `ui_kit.gd` `GREEN` `INK` `DIM` |
| Pool | `rgba(25,80,45,.38)` at 50 % / 58 %, radius 35 % | `studio.gd` `POOL_INK` `POOL_FROM` `POOL_TO` |
| Lockup sizes | the card's `FRACS` x 1280 design px (`--u` is one design px) | `studio_card.gd` `FRACS` |
| Scanlines | a 1 px black line at 0.24 every 3 px | `scanlines.gd` `PERIOD_PX` `ALPHA` |
| Starfield | 110 stars, golden-ratio x, hashed y, every 7th bright, 6 px/s leftward drift | `starfield.gd` |
| Shimmer | up to a 5 % dip, re-sampled 20 times a second | `studio_card.gd` `flicker_at` |

`site.js` carries the game's hash (`hash01`) through `BigInt` with `starfield.gd`'s own four multiplier literals. A game `Color(r, g, b)` becomes `round(c * 255)`.

## Working on it

- **Preview:** double-click `index.html`, or `npx serve .`
- **Tests** (Node 22+, no dependencies), from the repo root: `node --test "test/*.test.mjs"`. Quote the glob - a directory positional does not run the files.
- **Browser check:** `test/viewports.mjs` loads the page at seven viewports from `file://` and over HTTP, plus a reduced-motion pass, and fails on anything clipped, off centre, erroring or reaching outside the page. It needs a Playwright-style runner; on this machine the browser-automation skill's: `node C:/Users/Lutz.KRETZSCHMAR/.claude/skills/browser-automation/browser.mjs about:blank --script test/viewports.mjs`. Read the screenshots it writes (`%TEMP%\scg-site-shots`) before calling a visual change done.
- **Sizes live in `styles.css`**, never inline: landscape measures are `calc(N * var(--u))`; the portrait layout (`--p`, phones held upright) is the site's own.
- **Line endings** are LF and the font is binary (`.gitattributes`).
