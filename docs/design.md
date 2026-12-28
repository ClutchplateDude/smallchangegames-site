# Small Change Games website: the parked "Coming Soon" page

> The parked page this record describes grew into the studio's site on 2026-12-28: `docs/superpowers/specs/2026-12-28-studio-site-design.md`. §5.2 and §5.5 below describe the page as it was; the look (§5.3, §5.4) still holds and now sits under a masthead, a hero and two more pages' worth of layout.

**Date:** 2026-12-14
**Issue:** #361
**Status:** approved in conversation. The owner approved the mockup and the approach in the brainstorm round ("this is good, go ahead and build it", 2026-12-14). The owner's decisions (§6) and the builder's calls (§7) are listed separately for review.

> Moved here from `game-01` with the page. Paths such as `lunar-lander/...` refer to that repo. §5.1 and §5.5 describe the page as it was built there: `test/page.test.mjs`, which read the game's sources, stayed behind; `test/motion.test.mjs` came along, its two game-reading tests pinned to the values they found.

## 1. Intent

A one-page site that holds the studio's domain until the LLC is formed and the developer accounts exist. It says one thing - this is Small Change Games, something is coming - in the studio's own look, the game's dark green monitor. The real site replaces it later; nothing here is built to outlive that.

## 2. Goals, non-goals, anti-goals

**Goals**

- The logo centered, "Coming Soon..." beneath it.
- The game's CRT look, on brand with the studio card and the main menu: the near-black green screen, the soft green pool, phosphor green ink, scanlines, the menu's starfield, the card's shimmer.
- Reads well on a phone held upright, a phone held sideways, a desktop window and an ultra-wide monitor.
- Loads from any static host or straight from disk, and makes no request except for its own files.
- The words are real text (screen readers, search engines).

**Non-goals**

- Store links, a press kit, a contact address, a sign-up form, a privacy policy, a legal footer (there is no LLC to name yet).
- Analytics, cookies, a font from Google, a framework, a build step, a CMS.
- Deployment: the host and the DNS record are the owner's step. This change delivers an uploadable folder.

**Anti-goals (a failure even if it technically works)**

- A generic registrar parking page (ads, off-brand).
- A logo that blurs on a high-density screen (a bitmap), or whose words are not text (letters converted to outlines).
- A page that shows nothing without JavaScript, or that cannot sit still for a visitor who asks for reduced motion.
- A logo, a palette or a starfield that drifts from the game's because someone retuned one side.

## 3. Constraints the project imposes

- The logo is drawn code, not an asset: `lunar-lander/scripts/pages/studio_card.gd` holds the coin table (`COINS`, a 120 x 86 authoring box, each coin whole and back to front) and the size fractions (`FRACS` of the design width); `studio.gd` styles the wordmark (outlined Michroma, transparent fill, glow) and paints the pool.
- The look's sources: `scripts/pages/ui_kit.gd` (`INK`, `DIM`, `GREEN`), `studio_card.gd` (`EDGE_INK`, the card's ink), `scanlines.gd` (a 1 px line every `PERIOD_PX` at `ALPHA`), `starfield.gd` (`STAR_COUNT`, `X_STRIDE`, `SKY_SEED`, `Y_SALT`, `DRIFT_PX_S`, `COLOR_A`, `COLOR_B`), `studio.gd` (`POOL_INK`, `POOL_FROM`, `POOL_TO`, `FADE_IN_S`).
- The starfield's positions come from a splitmix-style hash with 64-bit wraparound (`starfield.gd` `hash01`); its four multipliers are that file's own literals.
- Michroma (`lunar-lander/assets/fonts/Michroma-Regular.ttf`) is under the SIL Open Font License: `OFL.txt` ships beside the font.
- Everything lives under `website/` at the repo root and is self-contained. It works from `file://`, from any host, under any path prefix (relative URLs only) - which rules out ES modules on the page (browsers refuse them from `file://`).
- House conventions: one GitHub issue (#361), a spec and a plan under `docs/superpowers/`, a CLAUDE.md bullet when it lands.

## 4. Approaches considered

- *A static page, the logo in vectors, the words as live text* - chosen. `index.html` + `styles.css` + a small classic script + the font file. Coins as inline SVG in the game's draw order; the words in Michroma with a CSS text stroke; starfield and shimmer in about a hundred lines of JS carrying the game's own hash. Crisp everywhere, about 10 KB of text plus the 64 KB font, nothing to build.
- *A bitmap export of the studio card* - rejected: it blurs on high-density screens, cannot glow or reflow for phones, and is heavy.
- *The letters converted to SVG outlines* - rejected: the words stop being text, it needs a generator step, and "Coming Soon..." needs the font anyway.
- *A canvas-drawn page (the Godot draw calls ported)* - rejected: hand-drawn text is not text, and it is more code for the same picture.

## 5. The design

### 5.1 Files

```
website/
  index.html            the page: the coin SVG, the words, the tag, the line
  styles.css            the look: screen, pool, lockup, scanlines, the two layouts
  site.js               the motion: starfield + shimmer (the game's hash), classic script
  fonts/
    Michroma-Regular.ttf   the game's own file, byte-identical
    OFL.txt                its licence, byte-identical
    CREDITS.md             where the font comes from
  test/
    page.test.mjs       the page and its look, pinned to the game's sources
    motion.test.mjs     the starfield and the shimmer: constants, the game's hash values, start()
    starfield_probe.gd  prints the game's hash values (regenerates the test's golden vectors)
    viewports.mjs       the browser check (needs a Playwright-style runner)
  README.md             what it is, how to preview, test and deploy
```

### 5.2 The page (`index.html`)

- `lang="en"`; title `Small Change Games`; a one-line description; `theme-color` the screen colour; Open Graph title and description (no image, no URL - the domain is not the page's to know).
- `<main class="stage">`: `.lockup` = the coin SVG (`aria-hidden`, five coins in the game's order, each coin's fill, edge and ring drawn before the next coin) + `.words` (`SMALL`, `CHANGE`, real text); `.tag` = `GAMES`; `.soon` = `Coming Soon...` (the owner's literal string; the CSS sets it in caps).
- The starfield `<canvas aria-hidden>` behind the stage; the scanline overlay in front; neither takes the pointer.
- Favicon: the five coins as an inline SVG data URI (no request).
- `site.js` loads as a classic script from a relative path.

### 5.3 The look (`styles.css`)

- Colour: every token is a game constant rounded to 8-bit (`Math.round(c * 255)`): screen `--bg` = `EDGE_INK` `#05120A`; `--green` = `GREEN` `#99FFB3`; `--ink` = `INK` `#DEFAE6`; `--dim` = `DIM` `#80C799`. The pool = `POOL_INK` `rgba(25,80,45,.38)` fading to nothing, centred at `POOL_FROM` (50 %, 58 %) with a radius of `POOL_TO.x - POOL_FROM.x` (35 %) of the width and height.
- The lockup: every landscape measure is a `FRACS` value times 1280 design px - coins 0.195 x 1280 = 249.6 wide, gap 51.2, word 110.08, line pitch 1.22, tracking 0.06 em, stroke 0.0024 x 1280 = 3.072 px (never under 1 px), tag 24.32 with 0.6 em tracking 33.28 under the lockup. One design px (`--u`) is 1/1280 of the viewport width or 1/800 of its height, whichever is smaller, so the block always fits.
- The words: transparent fill with a text stroke in `--green` and a soft drop shadow. Browsers without a CSS text stroke (`@supports`) show them solid green instead of invisible.
- The line: `Coming Soon...` in Michroma at 44 design px, 0.22 em tracking (the dots tighter), 54 under the tag, `--ink` with a green glow.
- Scanlines: `repeating-linear-gradient`, a 1 px black line at the game's `ALPHA` every `PERIOD_PX`, fixed over the whole viewport.
- Portrait (height >= width): the same parts stacked and sized by the width (`--p` = 1 vw, capped at 0.9 vh so a near-square window still fits): coins 36 p wide, words 12.5 p, tag and line with px floors.

### 5.4 The motion (`site.js`)

- A classic script that assigns its API to `module.exports` under Node and starts itself in a browser - one file, testable without a DOM.
- `hash01(s, a, b)`: the game's hash, 64-bit exact through `BigInt`, with the four multipliers written as the literals `starfield.gd` uses.
- The starfield: `STAR_COUNT` stars, x at the golden-ratio stride drifting `DRIFT_PX_S` left and wrapping, y from `hash01(SKY_SEED, Y_SALT, i)`, every 7th star bright at 2 px in `COLOR_A`, the rest 1 px in `COLOR_B`, a slow colour-only twinkle toward the ink (the builder's addition; the game's menu twinkles too).
- The shimmer: the card's rule - opacity `1 - 0.05 * hash01(0, 77, floor(t * 20))` on the lockup, the tag and the line - after the card's 0.35 s entrance fade (CSS).
- `prefers-reduced-motion`: the stars are drawn once, nothing moves or shimmers. Without JavaScript the stage, the logo, the line and the scanlines still render (CSS only).

### 5.5 Tests (`node --test "website/test/*.test.mjs"`)

Node's built-in runner, no dependencies: `test/page.test.mjs` for the page and its look, `test/motion.test.mjs` for the script. The site is pinned to the game's SOURCES, the way the level editor's `constants` tests are:

- The coin SVG in `index.html` (order, centres, radii, edge widths 2.5 / 2.0, ring stroke 3.2, group colours) equals `studio_card.gd` `COINS` and `_draw`.
- The CSS colour tokens, the pool, the scanlines and the lockup's sizes equal `ui_kit.gd`, `studio_card.gd`, `scanlines.gd`, `studio.gd`.
- `site.js` `STARFIELD` equals `starfield.gd`'s constants; `hash01` reproduces 24 values the game itself printed (`starfield_probe.gd`).
- No URL leaves the page: the only `http(s)://` in the three source files is the SVG namespace inside the favicon.
- The font and its licence are shipped and byte-identical to the game's.
- The page's text is exactly the logo and the line.

## 6. The owner's decisions (from the mockup round)

- The tag line reads `GAMES` - the card's `GAMES · PRESENTS` without "PRESENTS" - so the logo carries the full studio name.
- `Coming Soon...` is set in caps in Michroma (the owner tried the typed case and kept caps).
- Scanlines at the game's strength; the shimmer stays on.
- A phone held upright stacks the lockup (coins above the words).
- The small top-left coin's ring is hidden by the big coin, as in the game (the first mockup painted the rings in a second pass; the owner caught it).

## 7. The builder's calls (for review)

- The font ships as the game's TTF as is, `font-display: swap`. No converter is on this machine; a WOFF2 subset is a follow-up if 64 KB ever matters.
- The words' ink is raised 7.1 design px to sit on the coins' middle (the browser's line box differs from Godot's; the game's own `INK_SHIFT` does not transfer).
- The glow radii around the words, the coins and the line are tuned to the eye against the game's capture; the game's shadow model has no CSS twin.
- Open Graph title and description without an image or URL.
- `color-scheme: dark` on the root.
- No CSP meta tag: `'self'` does not match `file://` in every browser, which would break "open from disk". The no-URL test carries the guarantee; a host can add a CSP header when deploying.

## 8. Verification

- `node --test "website/test/*.test.mjs"` green (17 tests); the golden hash vectors regenerated once from the game with the committed probe and matched line for line.
- `website/test/viewports.mjs` in a headless browser: 18 passes - 1440 x 900, 1280 x 720, 2560 x 1080, 844 x 390, 390 x 844, 820 x 1180 and 320 x 568, each from `file://` and over HTTP, plus emulated "reduce motion" at two of them from both: the lockup, tag and line inside the viewport, the lockup centred to the pixel, the words' ink centred on the coins (landscape), Michroma loaded, zero console errors, zero failed requests, the only requests the page's own files, the starfield lit, nothing shimmering under reduced motion; screenshots looked at beside the game's studio-card capture and the coin comparison.
- Opened from `file://` in a plain Chrome launch as well (the separate font file loads there).
- The Godot suite and the level editor are untouched by construction (no file under `lunar-lander/` changes) and are not run.

## 9. Follow-ups (not built)

- Deployment and DNS (the owner).
- A WOFF2 subset of Michroma; a PNG Apple touch icon.
- Device-pixel-exact scanlines on high-density screens (the lines are 1 CSS px today).
