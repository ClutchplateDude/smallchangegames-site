# The studio's site: the game, the studio, the privacy policy, in the game's own graphics

**Date:** 2026-12-28
**Status:** approved in conversation. The owner picked the first screen's shape, the way the game's graphics reach the site, and the craft ("C", "A", "the Booster ship shape"; "yes, go ahead and write it up", 2026-12-28). The owner's decisions (§6) and the builder's calls (§7) are listed separately for review.

> This grows the parked "Coming Soon" page (recorded in `docs/design.md`) into the studio's site. Everything that record says about the look - the screen, the palette, the lockup, the starfield, the shimmer, the scanlines - still holds; this document adds to it and retires one rule.

## 1. Intent

Small Change Games LLC is formed and smallchangegames.com is live, email and web. Lunar Commander is approaching launch on iPhone, Android and PC, with ads, a purchase and leaderboards - which the stores require a published privacy policy for. The site has to stop holding the domain and start being the studio's: say what the game is, who the studio is, how to reach it, and publish the policy - all in the game's dark green monitor look, and for the first time with the game's own graphics on the page.

The owner pointed at two reference drafts (an `index.html` and a `privacy.html` in the browser's navy-and-orange style) for **the information** to present, and asked for it in the current green retro styling, using graphics from the game (`game-01/lunar-lander`).

## 2. Goals, non-goals, anti-goals

**Goals**

- A first screen that is the game's main menu with the studio's words on it: the lockup as a compact masthead, *Lunar Commander* as the headline with its one-line pitch and the contact email, and the menu's own scene behind them - the far ridge, the moon surface flattened onto its lit pad, Earth in the sky, and the **Booster** flying the menu's descent onto the pad.
- Under the surface line, the page goes inside the moon: *About the game* (the five lines), *About us* (the LLC, Washington State, the email), and a footer with the copyright and the privacy policy link.
- A `privacy.html` page with the draft policy's text, in the look, readable on a phone.
- Every rule of the parked page that still applies: self-contained, relative URLs, a classic script, opens from disk, real text, Michroma shipped with its licence, sizes in `styles.css`, LF line endings.
- Motion stays optional: without JavaScript the scene is drawn and still; under "reduce motion" the craft holds a still pose and nothing shimmers.
- The scene is pinned to the game's own numbers by tests, the way the coins are.

**Non-goals**

- Gameplay screenshots (the owner: "we can always add screenshots later").
- Store and social links, until the accounts and the store page exist.
- Analytics, cookies, a framework, a build step, a CMS, deployment.
- Deciding the policy's open facts (§5.5): they ship as comments.

**Anti-goals (a failure even if it technically works)**

- A lockup or headline that blurs on a high-density screen, or whose words are not text.
- A scene that drifts from the game's because someone retuned one side - the ridge, the surface, the pad, the craft and the loop come from the game's formulas or they don't come.
- Stars showing inside the moon (the game's own taste rule, #114).
- A first screen that hides the game's name, or a page that cannot sit still for a visitor who asks for reduced motion.
- A privacy policy that says something untrue about the site (the draft's "loads fonts from Google Fonts" - this site calls no one), or that publishes an undecided fact.

## 3. Constraints the project imposes

- **The parked page's rules** (`CLAUDE.md`), with one retired: *"Nothing is promised or collected. No store links, no contact address, no privacy policy, no legal footer until there is an LLC to name."* The LLC exists and the email is live, so the contact address, the copyright footer and the privacy policy are published. What remains of the rule: nothing is collected - no analytics, no cookie, no request to anyone else's server. The rule about `http(s)://` in the sources relaxes to allow metadata and anchors that are never fetched: the Open Graph URL and the policy's one outbound link.
- **The game repo is read-only for this change.** The site copies the game's numbers and formulas (cited below by file), not its files. Two derived assets are produced from the game's data by scripts that ship with the site's tests, so they can be regenerated when the game changes: the scene's SVG markup and the Earth image.
- **The game has no image assets to copy.** `assets/` is audio; the lander, the terrain, the sky and the menu are drawn in code (`_draw`), the logo included. The only vectors are `icon.svg` (a stylised craft, not used) and `assets/textures/earth_land.svg` - a 1 MB, 1,615-path country map with hairline borders, far too heavy to ship and, sampled small, woven with seams. Earth therefore ships as a rendered image (§5.3), the one bitmap on an otherwise all-vector page.
- **Michroma is a display face.** Headlines, labels and the policy's headings are Michroma; paragraphs, list items and the policy's body are the system font stack the page already falls back to. No second font ships.
- **Golden values from the game** need its engine: `Source/GameDev/Tools/godot/4.7.2/Godot_v4.7.2-stable_win64_console.exe` (headless, `--script`), as `test/starfield_probe.gd` already assumes.
- House conventions: a spec under `docs/superpowers/specs/`, `CLAUDE.md` updated when it lands.

## 4. Approaches considered

**The first screen's shape** (mocked side by side, all in the current look):

- *A - Studio first:* the screen exactly as today; the game one scroll down. Rejected: the first screen never says what is coming.
- *B - Game first:* the reference's shape - a slim brand header, the game as the headline beside an illustration. Rejected: the lockup the owner built shrinks to a header mark.
- *C - Both on screen:* the lockup as a compact masthead, the game block and the scene beneath, the horizon anchoring the bottom. **Chosen.**

**Getting the game's graphics onto the page:**

- *A - Vector port of the main menu's scene.* Every part computed from the game's own formulas as inline SVG, Earth rendered from the game's mask and shader. Crisp at any density, reflows, animates, renders without JavaScript, pinnable by tests. A redraw, so fidelity rests on the port. **Chosen.**
- *B - A capture of the running game.* Pixel-exact and no porting, but a static ~200 KB bitmap that cannot reflow for phones. Rejected for the hero; remains the right tool for the screenshots that may come later.
- *C - Screenshots only.* Rejected: wastes the menu scene, which is the game's own hero illustration.

**How the scene reaches the page:**

- *Literal SVG in `index.html`, generated once by a script, pinned by tests* - chosen. The same road as the coins. The still pose is baked in; `site.js` only moves it.
- *A canvas drawn at runtime by `site.js`* - rejected: nothing shows without JavaScript, more code for the same picture, and the craft's loop would be the only way to see it.

**The craft:** the owner chose the **Booster** skin over the classic lunar module (the menu's attract craft flies whichever skin the player set; the site fixes on the Booster).

## 5. The design

### 5.1 Files

```
index.html          the home page: masthead, the game block, the scene, the two sections, the footer
privacy.html        the privacy policy: the masthead as the way home, the policy, the footer
styles.css          the look of both pages (one stylesheet): everything in design.md, plus masthead, game block, scene, sections, document
site.js             the motion: the starfield and shimmer as today, plus the Booster's descent loop (the menu's attract_state)
img/earth.webp      the globe, rendered from the game's land mask and shader (about 16 KB)
fonts/              unchanged
test/
  motion.test.mjs     as today, plus the loop: attract_state, rest_y and plume_draw pinned to the game's printed values; poseCraft and start() with the craft
  page.test.mjs       new: the lockup and the CSS pins as the parked page had them; the scene in the page against the generator and the golden values; the pages' words; the no-request rule with its allowed URLs; both pages' links resolve; the privacy page's text
  gen-scene.test.mjs  the generator: its formulas against the golden values, its markup's exact strings
  assets.test.mjs     the golden fixture is complete; img/earth.webp is a 256 px WebP under 30 KB
  menu_scene_probe.gd new: prints the game's own values for the above (constants, colours, ground_y, ridge_y, the pad, rest_y, attract_state, the Booster's polylines, the plume) - runs inside the game project with the Godot console build; the command in its header
  menu_scene.golden   what the probe printed on 2026-12-28, committed: the tests read it
  viewports.mjs       rewritten for the scrolling, two-page shape (§5.6)
  starfield_probe.gd  unchanged
tools/
  gen-scene.mjs       generates the scene's SVG markup (terrain paths, pad, craft, still pose) from the formulas, to paste into index.html
  render-earth.mjs    renders img/earth.webp from the game's land mask with the shader's math (needs a browser canvas; the browser-automation skill's runner does)
docs/design.md      the parked page's record: a note at the top pointing here
docs/superpowers/specs/2026-12-28-studio-site-design.md          this document
docs/superpowers/specs/2026-12-28-studio-site-figure.png          its figure: the mockups the owner approved (the first screen, the whole home page, the privacy page)
CLAUDE.md, README.md   updated (§5.7)
.gitignore          .superpowers/ (the brainstorming companion's working files) and *.stackdump
```

### 5.2 The home page (`index.html`)

**Head.** `lang="en"`; title `Small Change Games | Lunar Commander, coming soon`; description `Small Change Games LLC is an independent game studio in Washington State. Our first game, Lunar Commander, is coming to iPhone, Android and PC.`; `theme-color` the screen colour; Open Graph title, description, type `website`, url `https://smallchangegames.com/` (the domain is the studio's now); the coin favicon as today; `styles.css`, then `site.js` as a classic script from relative paths.

**Body, in order:**

1. `<canvas id="stars" aria-hidden="true">` - unchanged.
2. `<header class="mast">`: the lockup exactly as today (the coin SVG `aria-hidden`, `SMALL` / `CHANGE` real text) at a compact scale, and the `GAMES` tag under it. On the home page it is not a link.
3. `<main>`:
   - `<section class="hero">`: the scene (§5.3) behind; the game block on the left:
     - `<p class="kicker">Our first game · Coming Soon...</p>` - the owner's literal `Coming Soon...`, set in caps by CSS as today;
     - `<h1 class="title">Lunar Commander</h1>` - real text, set on two lines (`LUNAR` / `COMMANDER`, game-logo style: Michroma is too wide for one line beside the scene), outlined in green like the lockup's words, with the glow;
     - `<p class="pitch">A lunar lander where every drop of fuel counts. Steady hands, soft landings. Coming to iPhone, Android and PC.</p>`
     - `<a class="btn" href="mailto:lutz@smallchangegames.com">lutz@smallchangegames.com</a>` - a green outlined box in Michroma caps.
   - `<section class="below">`, under the surface line, on black rock with no stars (an opaque background over the fixed star canvas): two `<section>`s side by side on a desktop, stacked on a phone:
     - *About the game:* `<h2>About the game</h2>` and the five lines, each an `<li>` with a small green coin-dot marker:
       1. Fly your lander down to the moon's surface and touch down gently, before the fuel runs out.
       2. Missions grow harder as you go, including a landing at a refueling station.
       3. New missions are generated as you play, so no two runs are the same.
       4. Score your landings and compare them on the leaderboards.
       5. Touch controls built for phones.
     - *About us:* `<h2>About us</h2>`; `Small Change Games LLC is an independent game studio based in Washington State, USA. We're a small team making games we'd want to play ourselves.`; `Questions, press or business inquiries: lutz@smallchangegames.com` with the address as a `mailto:` link.
   - `<footer>`: `© 2026 Small Change Games LLC · Privacy policy`, the last two words linking to `privacy.html`.
4. `<div class="scanlines" aria-hidden="true">` - unchanged.

**The page scrolls.** The hero fills the first screen (`100svh`); the sections and the footer follow.

### 5.3 The scene

Everything below is the game's, cited. A game `Color(r, g, b, a)` becomes `rgba(round(r·255), round(g·255), round(b·255), a)`. The source of record is `game-01/lunar-lander/scripts/pages/menu_scene.gd` unless noted; line numbers as of 2026-12-28.

**Composition** (`menu_scene.gd` `GROUND_Y`, `PAD_X0`, `PAD_X1`, `PAD_MULT`, lines 36-39): a 1280 x 800 design box. The foreground surface's mean line `GROUND_Y = 652`; the pad spans x 830..950, flat, its multiplier `5`.

- **The far ridge** (`ridge_y`, line 418): `y = 652 - 70 + 34·sin(0.006x + 1.3) + 18·sin(0.017x + 0.2) + 6·sin(0.043x + 3.3)`, sampled every 8 px from x = 0 to 1288 (`_draw`, lines 427-440). A filled silhouette down to the bottom in `COLOR_RIDGE_FILL` `(0.015, 0.035, 0.025, 1)`, then the line in `COLOR_RIDGE` `(0.3, 0.55, 0.4, 0.55)`, 1.5 px.
- **The foreground** (`ground_y`, lines 403-415): `h = 14·sin(0.011x + 0.6) + 8·sin(0.027x + 2.1) + 4·sin(0.061x + 4.0)`; a weight `w` that is 1 across the pad, easing to 0 over 40 px shoulders either side (`w = clamp(1 - distance/40)`, then `w²(3 - 2w)`); `y = (652 + h)·(1 - w) + 652·w`. Filled to the bottom in opaque black (`COLOR_FILL`) - this is what keeps the stars out of the moon - then the line in `COLOR_GROUND` `(0.6, 1.0, 0.7, 0.9)`, 2 px.
- **The pad** (lines 452-456): a band from (830, 652) to (950, 652) in `COLOR_PAD` `(0.87, 0.98, 0.9, 1)`, 4 px; end posts at x = 830 and x = 950 from y 646 to 654, 2 px; the label `x5` centred under the band at y 678 (the game: its default font at 18 px; the site: Michroma at 13 px, tracked). The label is decoration inside the `aria-hidden` SVG.
- **Earth** (`scripts/pages/sky_fx.gd` lines 17-25, `scenes/pages/main_menu.tscn` lines 36-37): centre (1100, 150), radius 54, an atmosphere halo of 18 % of the radius, so a 127.44 px square image centred there. It is `img/earth.webp`: the game's land mask (`assets/textures/earth_land.svg`, equirectangular 800 x 400) shaded per pixel by `shaders/earth_globe.gdshader` - tilt 0.41 rad, sun `(-0.75, 0.45, 0.5)`, the ocean, land, dry-belt, ice, day/night, glint and rim colours as written there - at 256 x 256 (2x the CSS size), spin 0. `tools/render-earth.mjs` does it in a browser canvas: it closes the mask's hairline country-border seams with a one-pixel dilation (the shader's mipmapped filter hides them; a point sample does not) and supersamples 3 x 3. Static: the game's slow spin is a follow-up.
- **The craft: the Booster skin** (`scripts/sim/lander.gd`), drawn at the menu's `CRAFT_SCALE = 2.4` (`menu_scene.gd` line 40) times `PPM = 12` px per metre (line 32), so **28.8 px per metre**; stroke `LINE_W = 2` x 2.4 = 4.8 px (line 437), round joins and caps; ink the Booster's skin colour `(0.94, 0.96, 1.0)` (`SKINS`, line 553) - the one cool white on the page. The Booster's frame hangs `BOOSTER_PIVOT_Y = 0.7` m above its anatomical origin (lines 570, 632-634), so every y below is the constant **plus -0.7**. In metres, origin at the centre of mass, y down:
  - hull `BOOSTER_BODY` (571): (-0.42, -2.9) (0.42, -2.9) (0.42, 0) (-0.42, 0) closed; interstage bands at y = -1.85 and -1.55 (575-576); engine skirt (-0.42, 0) (0.42, 0) (0.42, 0.7) (-0.42, 0.7) closed (582); the octaweb line at y = -0.25 (586); grid fins from the hull wall at y = -2.45 out to x = ±0.9 (589-590);
  - the shared bell `NOZZLE` (467): (-0.3, 0.7) (-0.34, 0.95) (-0.5, 1.5) (0.5, 1.5) (0.34, 0.95) (0.3, 0.7);
  - legs from the skirt's bottom corners to the feet: (-0.42, 0.7) → (-1.45, 1.55) and mirrored (595-596); struts from the skirt wall to each leg's midpoint: (-0.42, 0.35) → (-0.935, 1.125) and mirrored (597-598); foot pads `PAD_L` (-1.65, 1.55) → (-1.25, 1.55) and `PAD_R` mirrored (472-474).
  - No dome window (the Booster has none, line 776). No cold-gas jets: the attract loop applies no torque, so none fire.
- **The plume** (`plume_draw`, lines 847-866; constants 436-454): a triangle from the bell's exit rim (-0.5, 1.5) and (0.5, 1.5) to (0, 1.5 + length); `length = (0.6 + 2.8·throttle)·(0.85 + 0.3·jitter)` with `jitter = frac(tick · 0.6180339887)`; filled in `COLOR_PLUME` `(0.25, 1.0, 0.45, 0.9)` and outlined in `COLOR_PLUME_EDGE` `(0.72, 1.0, 0.82, 0.95)` at 2.5 x 2.4 = 6 px, both scaled by `glow = 0.55 + 0.45·(0.5 + 0.5·sin(2π·3·tick/60))` (`PLUME_PULSE_HZ`, `PLUME_PULSE_DIM`). The plume is drawn under the hull's lines but over the bell. It draws only while `throttle > 0.02`.
- **Draw order:** Earth, ridge, foreground, pad and label, then the craft (the game's World draws the craft above the terrain).

**The still pose** - what the SVG contains before any script runs, what "reduce motion" shows, and the pose every viewport is measured at: the loop's pose at `attract_state(FADE_IN + 0.7 · DESCENT)` = 7.1 s for the Booster, with `tick = 3`. That is u = 0.7 of the descent: the craft over the pad (x = 890), its origin at y ≈ 513 so the hull's top sits about 409 and the plume's tip about 586 - inside the frame on every viewport, the ultra-wide's clipped sky included, and held upright well below the game block - level (the game's retrograde lean is spent by then; the mockup's hand-placed 8° bank tilted the other way and is not the design), throttle ≈ 0.349. `tools/gen-scene.mjs` bakes it in. *(Amended 2026-12-28 during the build: the first draft said 60 % of the descent, which put the still craft behind the game block in the portrait composition and higher in the ultra-wide's cropped sky.)* **On viewports wider than 16:10 the craft enters each loop from above the frame** (its start point, y = 110, lies in the sky that `slice` crops there): the intended look, the game's own descent read on a shorter screen - on the 21:9 the plume tip enters about 2.8 s into the 13.1 s loop and the hull is in frame from about 5 s.

**Sizing and viewports.** The hero measures are design px through `--u` as today (the game block: left 96, top 196, kicker 13, title 46 on two lines at line-height 1.15, pitch 17 with a 24-em measure, the button's label 11; the masthead's `--u` at 0.55 of the lockup's, 24 design px from the top). The scene's design box is anchored to the bottom of the hero and fills it (`xMidYMax slice`), so on every viewport wider than 16:10 the sky crops from the top and the horizon stays. Earth is its own layer near the hero's top-right corner, sized `clamp(72px, 127.44 · u, 160px)` - exactly the menu's (1100, 150) at 1280 x 800, never cropped and never tiny elsewhere. **The game block's bottom stays above the surface line on every viewport**; it may cross the far ridge's dim silhouette, which on a 21:9 it does. **A short landscape window** (height 560 px or less - a phone held sideways, or a half-height browser window; at 1280 x 501 the full-size block crossed the surface line): the masthead drops to 0.34 of the lockup's scale and the game block compacts to keep the first screen - the title on one line, the gaps halved, the pitch in two lines, every text size with a pixel floor - the masthead's tag included, which inherits its size from the base rule. **A phone or tablet held upright is the site's own composition**, as the portrait lockup already is: the lockup stacked, the game block full-width under it, and the scene recomposed for an 800 x 1280 box - the horizon at the bottom, the pad centred, the craft descending onto it from the top (its start point 190 px left of the pad, the game's own offset) - with the terrain formulas evaluated across the portrait width and the pad moved to the centre (the game's own rule is only that the horizon spans the whole width at any size, `menu_scene.gd` line 25). The still pose sits below the words on every upright viewport; with motion the craft passes behind the game block early in each loop. The portrait measure `--p` is capped at 4.6 px so a wide tablet keeps proportionate words. `tools/gen-scene.mjs` emits both compositions; `styles.css` shows one or the other through the existing `@media (orientation: portrait)`.

### 5.4 The motion (`site.js`)

The starfield and the shimmer stay exactly as they are (`motion.test.mjs` unchanged); the shimmer's targets grow to include the masthead and the title. New: **the Booster flies the menu's descent loop**, ported from `attract_state(at, skin_id)` (`menu_scene.gd` lines 148-188) with its constants (lines 36-66 and `scripts/sim/replay_playback.gd` lines 18-20):

- the loop: `FADE_IN = 0.8 s`, `DESCENT = 9.0 s`, `REST = 2.6 s`, `FADE_OUT = 0.7 s`, `LOOP = 13.1 s`;
- `START = (700, 110)` px, the centre of mass where each pass begins; the landing point `land = (890, rest_y)` where `rest_y = GROUND_Y - (FOOT_Y + dy + 0.12) · PPM · CRAFT_SCALE` = `652 - (1.55 - 0.7 + 0.12) · 28.8` = **624.1** for the Booster (`FOOT_Y` in `lander.gd` line 94);
- during `FADE_IN`: at `START`, angle `-LEAN_MAX`, throttle `CRUISE_THR`, alpha `at / FADE_IN`;
- during the descent (`u = d / DESCENT`): vertical `ey = u²(3 - 2u)`; horizontal `ux = min(u / ARRIVE, 1)`, `ex = 1 - (1 - ux)³`; position lerp from `START` to `land` by `ex`, `ey`; the lean `-LEAN_MAX · (1 - ux)²` (retrograde: negative), so the craft levels exactly as it arrives over the pad; the throttle `lerp(CRUISE_THR, TOUCH_THR, smoothstep(0.55, 1, u)) + 0.05 · sin(d · 5) · (1 - smoothstep(0.55, 1, u))`, clamped 0..1 - with `ARRIVE = 0.7`, `LEAN_MAX = 0.40` rad, `CRUISE_THR = 0.45`, `TOUCH_THR = 0.05`;
- during `REST`: at `land`, level, throttle 0, alpha 1; during `FADE_OUT`: alpha `1 - d / FADE_OUT`.

`site.js` keeps this a pure function of time (as the game does, so tests pin it without frames), and each frame writes the craft group's `transform` (`translate` + `rotate`, degrees in SVG) and `opacity`, and the plume polygon's points and two colours from `plume_draw`. The game advances the plume's tick once per frame; the site advances it **60 times a second on its own clock** (`tick = floor(t · 60)`), so the 3 Hz pulse is 3 Hz on any display. The loop starts at `t = 0` on load. Under `prefers-reduced-motion` the baked still pose stays and no frame is requested, as the starfield already behaves. Without JavaScript the SVG's still pose simply shows.

### 5.5 The privacy page (`privacy.html`)

**Head.** Title `Privacy policy | Small Change Games LLC`; description `How Small Change Games LLC handles information in its games and on this website.`; the same theme colour, favicon and stylesheet.

**Body.** The star canvas and scanlines as on the home page (a document in the sky: no scene). `<header class="mast">`: the lockup at a smaller scale than the home page's (the mockups: `--u` at 0.38 of the lockup's), the whole lockup a link to `index.html` - the file, not `./`, so it opens from disk and under any path prefix. Then `<main class="doc">`, a reading measure of about 760 px:

- `<h1>Privacy policy</h1>` in Michroma, outlined like the title; `<p class="updated">Last updated: <time datetime="2026-12-28">December 28, 2026</time></p>` in tracked Michroma caps - the draft's date, the day the owner publishes or after.
- The draft's sections in order, their headings `<h2>` in Michroma green, the body in the system font, links underlined in green. The text verbatim from the draft (`privacy.html` in the owner's Downloads) with these edits:
  1. the Google-Fonts sentence in *This website* is removed; the paragraph reads: `This website sets no cookies of its own and has no ads or analytics. It is hosted by GitHub Pages, which may log visitors' IP addresses for security.` - **the host is the owner's to confirm** (the draft says GitHub Pages; the parked page's record left the host to the owner);
  2. the draft's `TODO` notes ship as HTML comments at their places, never as text: the own-server data question under *What we collect ourselves*, the leaderboard service under *Leaderboards, the age rating under *Children*; the draft's "DRAFT for Lutz and Holly to review" note and its date TODO are dropped;
  3. the one outbound link, `https://policies.google.com/technologies/partner-sites`, gets `rel="noopener"`; the email links are `mailto:`.

**Footer.** `© 2026 Small Change Games LLC · smallchangegames.com`, the last part linking to `index.html`.

The page's full text is in the draft; the builder copies it from there (the owner's file), applying only the edits above.

### 5.6 Tests

`node --test "test/*.test.mjs"` from the repo root, Node 22+, no dependencies:

- `motion.test.mjs`: as today, plus: `attract_state` reproduces the game's printed poses for the Booster at a spread of loop times (`menu_scene_probe.gd`'s golden values); `rest_y` is 624.1 for the Booster; `plume_draw` at a given tick and throttle gives the game's length and colours; `start()` under "reduce motion" draws the stars once, writes no shimmer and never re-poses the craft; without it the loop re-poses the craft once per frame and the pose at `t` equals `attract_state(t mod LOOP)`.
- `page.test.mjs` (new, reading the three source files and `privacy.html`): the coin SVG as the parked page's record pinned it (order, centres, radii, edge and ring widths, group colours - `studio_card.gd` `COINS`); **the CSS pins the parked page's lost test carried**, re-derived from the game as `CLAUDE.md`'s table lists them: the four colour tokens are `round(c · 255)` of `ui_kit.gd` `GREEN` `INK` `DIM` and `studio_card.gd` `EDGE_INK`; the pool is `rgba(25,80,45,.38)` at 50 % / 58 % with a 35 % radius (`studio.gd`); the scanlines a 1 px line at 0.24 every 3 px (`scanlines.gd`); the lockup's sizes are `studio_card.gd` `FRACS` x 1280 - 249.6, 178.88, 51.2, 110.08, 3.072, 24.32, 33.28; the scene's terrain path data equals the formulas above sampled every 8 px and `test/menu_scene.golden`'s values line for line; the craft's polyline points equal the golden polylines x 28.8 px per metre, in the still pose's frame; the pad's lines and the Earth image's box; the masthead's words, the kicker, the title, the pitch and the five lines are real text and read exactly as in §5.2; `privacy.html` carries Appendix A's headings in order and none of the TODO text as visible text; no `http(s)://` in the sources except the SVG namespace, the Open Graph URL and the policy link; every `href` to a local file resolves; the font and its licence are shipped.
- `viewports.mjs`, rewritten for the new shape: nine viewports - the parked page's seven plus the smallest phone held sideways (568 x 320) and a half-height window (1280 x 501) - from `file://` and over HTTP, with the reduced-motion pass at every one of them (the still pose is the pose that can crop), now loading both pages. On the home page: the masthead, the title, the pitch and the button inside the viewport; the pad inside the viewport on every viewport; the horizon spanning the full width (`scrollWidth` equals the viewport); no horizontal scroll; the game block's bottom above the surface line; the sections and the footer reachable by scrolling; Michroma loaded; zero console errors; zero failed requests; the only requests the page's own files; the starfield lit; **in the reduced-motion pass** (the still pose, §5.3) the craft's hull and plume inside the viewport and its transform unchanged over half a second, nothing shimmering; **in the motion pass** the craft's transform changing over half a second (the loop runs) and, when the loop reaches its rest (checked by waiting for the pose, not a fixed delay), the craft resting on the pad inside the viewport. On `privacy.html`: the document no wider than the viewport, no horizontal scroll, the masthead link resolving to `index.html`. Screenshots of every pass, looked at before a visual change is called done, beside the spec's figure and the game's own main-menu capture (the engine is on this machine, §3).

### 5.7 The records

- `CLAUDE.md`: the site is two pages; the table gains `privacy.html`, `img/`, `tools/` and the new test files; the rule *Nothing is promised or collected* becomes *Nothing is collected* with the retired parts named as published (§3); the `http(s)://` rule names its two allowed URLs; the look table gains rows for the scene (`menu_scene.gd`), the craft (`lander.gd`, the Booster), Earth (`sky_fx.gd`, `earth_globe.gdshader`) and the loop (`attract_state`); the deploy list gains `privacy.html` and `img/`.
- `README.md`: the same, for a reader; preview both pages.
- `docs/design.md`: a note at the top that the parked page grew into this, pointing here.

## 6. The owner's decisions

- The first screen is shape C: the lockup as a compact masthead, the game block and the scene beneath, the horizon at the bottom.
- The game's graphics reach the site as a vector port of the main menu's scene (A), not as captures; screenshots can come later.
- The hero craft is the **Booster**.
- The LLC is formed and the domain is live, email and web: the contact address, the copyright footer and the privacy policy are published, and the parked page's rule to the contrary is retired.
- The information is the two reference drafts': the game's description lines, the studio text, the policy.
- `Coming Soon...` stays the owner's wording; it now leads the game block as *Our first game · Coming Soon...*.

## 7. The builder's calls (for review)

- The Booster **flies the menu's descent loop** on the site, as a proposal the owner did not object to; the still pose under "reduce motion" and without JavaScript is the loop's own pose at 70 % of the descent (the reviewer's question 2: the formula wins; the mockup's bank was hand-placed - and amended from 60 % during the build, §5.3).
- On viewports wider than 16:10 the craft enters each loop from above the frame; no third composition (the reviewer's question 1). Short landscape windows get a compact game block instead. The game block clears the surface line; it may cross the far ridge.
- Held upright, the scene fills the first screen like the landscape one (a bottom band was tried and dropped: the craft popped in at its edge); the portrait measure is capped so a wide tablet's words stay proportionate.
- Earth is a **static 16 KB WebP** rendered offline, not a live or spinning globe; the one bitmap, justified in §3. A slow spin is a follow-up.
- The plume's tick runs at 60 a second on the site's clock rather than once per display frame.
- The policy's open facts ship as HTML comments; the Google-Fonts sentence is dropped; the GitHub Pages sentence is kept from the draft for the owner to confirm.
- The Open Graph URL is published (`https://smallchangegames.com/`); the parked page withheld it because the domain was not yet the studio's.
- Both links home from the privacy page go to `index.html`, not `./` (the reviewer's question 3: the file opens from disk; the folder does not).
- The parked page's CSS pins are carried into the new page test, re-derived from the game's constants (the reviewer's question 4: the old test is in neither repo; `CLAUDE.md`'s table lists every value).
- Below the surface line the page is black rock with no stars, carrying the two sections side by side; the privacy page is a document in the sky.
- **The type scale the approved mockups showed**, the builder's starting points, tuned by the screenshot checks: section headings Michroma 22 px outlined 1.4 px, list items and paragraphs 17 px (items in the ink, paragraphs in the dim green), the footer 11 px Michroma tracked 0.18 em with a hairline top border; the policy's title Michroma 40 px outlined, its "last updated" line 11 px Michroma tracked, its headings Michroma 18 px solid green, its body 17 px at a 1.65 line height inside a 760 px measure; the masthead 24 design px from the top on the home page, 28 on the privacy page; the game block 560 design px wide. The mockup files themselves stay out of the repo (the reviewer's question 5); the spec's figure (§5.1) is their record.
- Headlines and section headings are outlined Michroma (the lockup's treatment); the policy's headings are solid Michroma green; body text is the system font. Bullets are small green coin-dots with a glow.
- The pad's `x5` label is kept as part of the scene (decoration, `aria-hidden`).
- The phone-upright composition is the site's own, recomposed around a centred pad.
- The generators live in `tools/`, the probes, the golden fixture and the tests in `test/`; the golden values are printed by the game's own functions, loaded inside the project.
- `.gitignore` gains `.superpowers/` and `*.stackdump`.

## 8. Verification

- `node --test "test/*.test.mjs"` green, the golden vectors regenerated once from the game with the committed probe and matched line for line.
- `test/viewports.mjs` green on every pass; its screenshots looked at beside the game's main-menu capture, both pages opened from `file://` in a plain Chrome launch as well (the separate font and Earth files load there).
- The policy read end to end against the draft: every section present, the three TODOs as comments, the two edits applied.
- `CLAUDE.md`, `README.md` and `docs/design.md` read once more against what shipped.

## 9. Follow-ups (not built)

- Gameplay screenshots (captured from the game, the approach rejected for the hero), when wanted.
- The Steam wishlist link and the social links, when the store page and the accounts exist.
- The policy's three open facts, when the owner decides them.
- A slowly turning Earth.
- The parked page's own follow-ups: a WOFF2 subset of Michroma, a PNG Apple touch icon, device-pixel-exact scanlines.
- Deployment: upload `index.html`, `privacy.html`, `styles.css`, `site.js`, `fonts/` and `img/`.

**Amendments after the build (2026-12-28, in use):**

- The contact button left the first screen - the owner's call; the address stays in *About us*. §2's "and the contact email" and §5.1's game block read without it; the `.btn` styles and the tests' pins went with it.
- *About the game*'s lines are the owner's wording, changed in use: 40 hand crafted missions, daily runs for a highscore per day, transports and refueling as the missions grow, medals beside the leaderboard scores (§5.1).
- Two of the policy's open facts are decided and written into the page (§5.5): flight data under a device ID only, online functionality opt-in, the best flight on each mission kept as a replay, cheating may cost a leaderboard entry. The age-rating comment remains. Appendix A is the draft as it shipped on the first day; `privacy.html` is the record.
- The host is confirmed: GitHub Pages, publishing `main` at smallchangegames.com - a merge is the deploy, about a minute to live. The deployment line above is done.

## Appendix A. The privacy page's text, as it ships

The draft's wording with §5.5's edits applied. Each `<!-- TODO -->` is an HTML comment at that place, never visible text. Links are marked; headings are `<h2>`.

**Privacy policy**
Last updated: December 28, 2026

This policy explains what information Small Change Games LLC ("we", "us") collects in our games, starting with Lunar Commander, and on this website, smallchangegames.com, and how we use it. Small Change Games LLC is a Washington limited liability company in the United States.

**What we collect ourselves**

Our games don't ask you to create an account with us, and we don't ask for your name, email address or other contact details in the game.

If you email us, we keep your email address and your message so we can answer you.

`<!-- TODO: if the game sends any data to a server of ours (crash reports, analytics, cloud saves), describe it here. -->`

**Advertising in the free mobile version**

The free version of Lunar Commander for iPhone and Android shows ads served by Google AdMob. To show and measure ads, and to prevent fraud, Google may collect information from your device such as its advertising identifier, IP address, approximate location, device type and how you interact with ads. Google uses this information as described in [How Google uses information from sites or apps that use our services](https://policies.google.com/technologies/partner-sites).

- On iPhone, the game asks your permission before your device's advertising identifier can be used to track you. If you say no, you still see ads, but they are not personalized using that identifier.
- In the European Economic Area, the UK and Switzerland, the game asks for your consent before personalized ads are shown.
- You can reset your advertising identifier or limit personalized ads in your device's settings at any time.

The PC version has no ads.

**Purchases**

You can buy a one-time upgrade that removes ads. Purchases are handled by the Apple App Store or Google Play, and on PC by Steam. We never see your payment card details. The store tells us only that a purchase was made so the game can unlock it, under the store's own privacy policy.

**Leaderboards**

`<!-- TODO: say which service runs the leaderboards (for example Apple Game Center, Google Play Games, Steam, or our own server). -->`

If you take part in the leaderboards, your score and the player name you use are shown to other players.

**This website**

This website sets no cookies of its own and has no ads or analytics. It is hosted by GitHub Pages, which may log visitors' IP addresses for security.

**Children**

`<!-- TODO: confirm the age rating chosen in the stores matches this. -->`

Our games are not directed at children under 13, and we don't knowingly collect personal information from children under 13. If you believe a child has given us personal information, email us and we will delete it.

**Your choices and requests**

You can ask us what information we hold about you, or ask us to delete it, by emailing [lutz@smallchangegames.com](mailto:lutz@smallchangegames.com). For information collected by Google, Apple, Valve or GitHub, use their own privacy settings and policies.

**Changes to this policy**

If we change this policy, we will post the new version here and update the date at the top.

**Contact**

Small Change Games LLC, Washington State, USA
[lutz@smallchangegames.com](mailto:lutz@smallchangegames.com)
