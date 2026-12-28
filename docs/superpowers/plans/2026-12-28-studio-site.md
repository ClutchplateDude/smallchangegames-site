# The studio's site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Grow the parked "Coming Soon" page into the studio's two-page site - the game, the studio, the privacy policy - with the game's main-menu scene (terrain, pad, Earth, the Booster flying the menu's descent loop) drawn from the game's own numbers and pinned to them by tests.

**Architecture:** Static files, no build step. The scene is inline SVG generated once by `tools/gen-scene.mjs` from the game's formulas (pinned to `test/menu_scene.golden`, which the game's own functions printed) and pasted into `index.html`; `site.js` adds the menu's `attract_state` loop as pure functions and moves the craft each frame. `privacy.html` shares `styles.css`. Both pages keep every rule of the parked page (self-contained, relative URLs, classic script, opens from disk).

**Tech Stack:** HTML, CSS, a classic ES5-style script, inline SVG, one WebP; Node 22+'s built-in test runner (`node --test`), no dependencies; Godot 4.7.2's console build only to regenerate the golden fixture.

**Spec:** `docs/superpowers/specs/2026-12-28-studio-site-design.md` (figure: `2026-12-28-studio-site-figure.png` beside it)

## Global Constraints

- No framework, no build step, no dependency. Tests run with `node --test "test/*.test.mjs"` from the repo root (quote the glob).
- The page makes no request except for its own files. The only `http(s)://` strings allowed in `index.html`, `privacy.html`, `styles.css`, `site.js`: the SVG namespace `http://www.w3.org/2000/svg` (inside the favicon's data URI), `https://smallchangegames.com/` (Open Graph URL), `https://policies.google.com/technologies/partner-sites` (the policy's one outbound link, with `rel="noopener"`).
- Relative URLs only; `site.js` stays a classic script; both pages open from `file://` (double-click).
- The words are real text; coins, scene and Earth are decoration (`aria-hidden` or empty `alt`).
- Without JavaScript: the scene drawn and still, no stars. Under `prefers-reduced-motion`: the stars drawn once, nothing shimmers, the craft holds the still pose.
- Sizes live in `styles.css`, never inline: landscape hero measures are `calc(N * var(--u))`; the portrait layout uses `--p`; section and document text is in px.
- Line endings LF (`.gitattributes`); the font and the WebP are binary.
- Every commit message ends with `Co-Authored-By: Claude Code <noreply@anthropic.com>`.
- The game repo (`../game-01/lunar-lander`) is read-only.
- `Coming Soon...` is the owner's literal string; CSS sets caps.

## Review Focus

1. **A visitor with JavaScript off** opens either page from disk: the home page must show the masthead, the game block, the scene's still pose, the sections and the footer; the privacy page the whole policy. No blank regions, no broken image icon (Task 5's test asserts the Earth `<img>` has a real `src`; Task 8's reduced-motion pass asserts the scene's craft group carries its transform before any script runs).
2. **A phone held sideways (844x390)**: the first screen must hold - the game block's bottom above the ridge's top, the pad and the still-pose craft inside the viewport, no horizontal scroll (Task 8 measures it at that viewport).
3. **The ultra-wide (2560x1080)** crops the sky: the Earth layer and the still-pose craft must stay inside the viewport, the horizon must span the full width (Task 8).
4. **A visitor who asks for reduced motion**: the craft's transform must not change over time and nothing may shimmer (Task 4's unit test on `start()`, Task 8's reduced-motion pass).
5. **The policy's open facts**: none of the draft's TODO text may be visible on the privacy page, and its headings must all be present in order (Task 7's test reads the rendered text, not the comments).

---

### Task 1: The derived assets, the golden fixture and the ignore file

Already on disk from the brainstorm: `tools/render-earth.mjs`, `img/earth.webp`, `test/menu_scene_probe.gd`, `test/menu_scene.golden`. This task pins them.

**Files:**
- Create: `.gitignore`
- Already created: `tools/render-earth.mjs`, `img/earth.webp`, `test/menu_scene_probe.gd`, `test/menu_scene.golden`
- Create: `test/golden.mjs` (the parser every test uses)
- Test: `test/assets.test.mjs`

**Interfaces:**
- Produces: `parseGolden(text)` in `test/golden.mjs`:
  ```js
  // test/menu_scene.golden -> { consts: {'menu.GROUND_Y': 652, ...}, colors: {'menu.COLOR_GROUND': [0.6, 1, 0.7, 0.9], ...},
  //   ground: Map<x, y>, ridge: Map<x, y>, pad: [x, y], rest: number, start: [x, y],
  //   poses: [{ at, x, y, angle, throttle, alpha }], polys: { NAME: [[x, y], ...] },
  //   plumes: [{ tick, tri: [[x, y], [x, y], [x, y]], fill: [r, g, b, a], edge: [r, g, b, a], edgeW }], glows: Map<tick, glow> }
  export function parseGolden(text) { ... }
  export const GOLDEN = parseGolden(readFileSync(new URL('./menu_scene.golden', import.meta.url), 'utf8'));
  ```
  Line formats (one value per line, space-separated after the kind): `const <name> <v>`, `color <name> (r, g, b, a)`, `ground <x> <y>`, `ridge <x> <y>`, `pad <x> <y>`, `rest <y>`, `start <x> <y>`, `pose <at> <x> <y> <angle> <throttle> <alpha>`, `poly <NAME> <x,y;x,y;...>`, `plume <tick> <x,y x,y x,y> (r, g, b, a) (r, g, b, a) <edgeW>`, `glow <tick> <v>`.

- [ ] **Step 1: Write `.gitignore`** with two lines: `.superpowers/` and `*.stackdump`.
- [ ] **Step 2: Write the failing test** `test/assets.test.mjs`:
  ```js
  test('the golden fixture is the probe\'s output, complete', () => {
    assert.equal(GOLDEN.ground.size, 162); assert.equal(GOLDEN.ridge.size, 162);
    assert.equal(GOLDEN.consts['menu.LOOP'], 13.1); assert.equal(GOLDEN.consts['lander.PPM'], 12);
    assert.deepEqual(GOLDEN.pad, [890, 652]); assert.equal(GOLDEN.rest, 624.064);
    assert.equal(GOLDEN.poses.length, 12); assert.equal(Object.keys(GOLDEN.polys).length, 14);
    assert.deepEqual(GOLDEN.colors['lander.BOOSTER'], [0.94, 0.96, 1.0, 1.0]);
    assert.equal(GOLDEN.plumes.length, 9);
  });
  test('img/earth.webp is a WebP of 256 px and under 30 KB', () => {
    const b = readFileSync(new URL('../img/earth.webp', import.meta.url));
    assert.equal(b.toString('ascii', 0, 4), 'RIFF'); assert.equal(b.toString('ascii', 8, 12), 'WEBP');
    assert.ok(b.length < 30 * 1024, b.length + ' bytes');
    // VP8L (lossless) or VP8 (lossy) chunk -> the dimensions
    const fourcc = b.toString('ascii', 12, 16);
    const w = fourcc === 'VP8L' ? 1 + (b.readUIntLE(21, 3) >>> 14) : b.readUInt16LE(26) & 0x3fff;
    const h = fourcc === 'VP8L' ? 1 + (b.readUIntLE(24, 3) >>> 14) : b.readUInt16LE(28) & 0x3fff;
    assert.deepEqual([w, h], [256, 256]);
  });
  ```
  (The implementer verifies the WebP header offsets against the produced file; the chunk layout is RIFF size WEBP fourcc chunk-size data - adjust the two reads if Chrome emitted an extended header.)
- [ ] **Step 3: Run** `node --test "test/*.test.mjs"` - Expected: the new tests fail (`Cannot find module './golden.mjs'`), the starfield tests pass.
- [ ] **Step 4: Write `test/golden.mjs`** per the Interfaces block; the colour tuple `(0.6, 1.0, 0.7, 0.9)` parses to `[0.6, 1, 0.7, 0.9]`, `poly` points to two-decimal floats, numbers with `Number()`.
- [ ] **Step 5: Run** the tests - Expected: all pass.
- [ ] **Step 6: Commit** `git add .gitignore tools img test && git commit -m "Add the Earth render, the scene probe and its golden fixture"`.

### Task 2: The loop's pure functions in `site.js`

**Files:**
- Modify: `site.js`
- Test: `test/motion.test.mjs`

**Interfaces:**
- Consumes: `GOLDEN` from `test/golden.mjs` (Task 1).
- Produces (added to the `SCG` export; all classic-script `var`/`function`, metres and radians as the game):
  ```js
  SCG.LOOP    // Object.freeze({ FADE_IN: 0.8, DESCENT: 9, REST: 2.6, FADE_OUT: 0.7, LOOP: 13.1, ARRIVE: 0.7, LEAN_MAX: 0.4, CRUISE_THR: 0.45, TOUCH_THR: 0.05 })
  SCG.SCENE   // Object.freeze({ GROUND_Y: 652, PAD_X0: 830, PAD_X1: 950, PAD_MULT: 5, CRAFT_SCALE: 2.4, PPM: 12, FOOT_Y: 1.55, BOOSTER_DY: -0.7, PLANT: 0.12, PX_PER_M: 28.8, PLUME_PULSE_HZ: 3, PLUME_PULSE_DIM: 0.55, PLUME_FILL: [0.25, 1, 0.45, 0.9], PLUME_EDGE: [0.72, 1, 0.82, 0.95], PLUME_EDGE_W: 2.5, PLUME_JITTER: 0.6180339887 })
  SCG.FRAMES  // Object.freeze({ landscape: { START_X: 700, START_Y: 110, LAND_X: 890, GROUND_Y: 652 }, portrait: { START_X: 200, START_Y: 110, LAND_X: 390, GROUND_Y: 1152 } })
  SCG.STILL_AT        // 6.2 = LOOP.FADE_IN + 0.6 * LOOP.DESCENT
  SCG.rest_y(groundY = 652)                       // -> 624.064 for 652 (the Booster's pads on the pad line)
  SCG.attract_state(at, frame = FRAMES.landscape) // -> { x, y, angle, throttle, alpha }; the game's attract_state for the Booster, at in 0..LOOP
  SCG.plume_glow(tick)                            // -> 0.775 at tick 0, the 3 Hz pulse
  SCG.plume_draw(tick, throttle)                  // -> { tri: [[-0.5, 1.5], [0.5, 1.5], [0, 1.5 + length]], fill: [r, g, b, a], edge: [r, g, b, a], edgeW: 2.5 } in METRES, unshifted
  ```

- [ ] **Step 1: Write the failing tests** in `test/motion.test.mjs` (append; import `GOLDEN` from `./golden.mjs`):
  ```js
  test('attract_state is the game\'s, pose for pose (the Booster)', () => {
    for (const p of GOLDEN.poses) {
      const s = site.attract_state(p.at);
      assert.ok(Math.abs(s.x - p.x) < 1e-6 && Math.abs(s.y - p.y) < 1e-6, `pos at ${p.at}: ${s.x},${s.y}`);
      assert.ok(Math.abs(s.angle - p.angle) < 1e-6 && Math.abs(s.throttle - p.throttle) < 1e-6 && Math.abs(s.alpha - p.alpha) < 1e-6, `rest at ${p.at}`);
    }
    assert.equal(site.STILL_AT, 6.2);
  });
  test('rest_y, the loop's constants and the portrait frame', () => {
    assert.equal(site.rest_y(), GOLDEN.rest);
    assert.deepEqual({ ...site.LOOP }, { FADE_IN: 0.8, DESCENT: 9, REST: 2.6, FADE_OUT: 0.7, LOOP: 13.1, ARRIVE: 0.7, LEAN_MAX: 0.4, CRUISE_THR: 0.45, TOUCH_THR: 0.05 });
    const r = site.attract_state(site.LOOP.FADE_IN + site.LOOP.DESCENT, site.FRAMES.portrait);
    assert.ok(Math.abs(r.x - 390) < 1e-9 && Math.abs(r.y - site.rest_y(1152)) < 1e-9 && r.throttle === 0);
  });
  test('plume_glow and plume_draw are the game\'s, tick for tick', () => {
    for (const [t, g] of GOLDEN.glows) assert.ok(Math.abs(site.plume_glow(t) - g) < 1e-6, `glow ${t}`);
    for (const p of GOLDEN.plumes) {
      const d = site.plume_draw(p.tick, 0.45);
      d.tri.forEach((pt, i) => assert.ok(Math.abs(pt[0] * site.SCENE.PPM - p.tri[i][0]) < 1e-6 && Math.abs(pt[1] * site.SCENE.PPM - p.tri[i][1]) < 1e-6, `tri ${p.tick}`));
      [d.fill, d.edge].forEach((c, k) => c.forEach((v, i) => assert.ok(Math.abs(v - (k ? p.edge : p.fill)[i]) < 6e-4, `colour ${p.tick}`)));
      assert.equal(d.edgeW, p.edgeW);
    }
  });
  ```
- [ ] **Step 2: Run** `node --test test/motion.test.mjs` - Expected: the three new tests fail (`site.attract_state is not a function`), the rest pass.
- [ ] **Step 3: Implement** in `site.js` after `shimmer_at`: the constants above; `smoothstep(a, b, x)`; `rest_y`; `attract_state` ported line for line from `menu_scene.gd` 148-188 (`lerp(START, land)` by `ex`, `ey`; `lean = -LEAN_MAX * (1 - ux)^2`; `thr = lerp(CRUISE_THR, TOUCH_THR, smoothstep(0.55, 1, u)) + 0.05 * sin(d * 5) * (1 - smoothstep(0.55, 1, u))`, clamped 0..1); `plume_glow(tick) = PLUME_PULSE_DIM + (1 - PLUME_PULSE_DIM) * (0.5 + 0.5 * sin(TAU * PLUME_PULSE_HZ * tick / 60))`; `plume_draw` with `jitter = frac(tick * PLUME_JITTER)`, `length = (0.6 + 2.8 * throttle) * (0.85 + 0.3 * jitter)`, colours scaled by the glow. Add all to `SCG`.
- [ ] **Step 4: Run** the tests - Expected: all pass.
- [ ] **Step 5: Commit** `git add site.js test/motion.test.mjs && git commit -m "Port the menu's descent loop and plume into site.js"`.

### Task 3: The scene generator and its formulas

**Files:**
- Create: `tools/gen-scene.mjs`
- Test: `test/gen-scene.test.mjs`

**Interfaces:**
- Consumes: `GOLDEN` (Task 1); `attract_state`, `plume_draw`, `STILL_AT`, `SCENE`, `FRAMES` from `site.js` via `createRequire(...)('../site.js')`.
- Produces (ES module exports; the terrain formulas are ported from `menu_scene.gd` 403-421 with the game's constants as defaults):
  ```js
  export const DESIGN = { landscape: { W: 1280, H: 800, PAD_X0: 830, PAD_X1: 950, GROUND_Y: 652 }, portrait: { W: 800, H: 1280, PAD_X0: 340, PAD_X1: 460, GROUND_Y: 1152 } };
  export const COLORS = { GROUND: 'rgba(153,255,179,.9)', RIDGE: 'rgba(77,140,102,.55)', RIDGE_FILL: 'rgb(4,9,6)', PAD: '#DEFAE6', BOOSTER: 'rgb(240,245,255)' };
  export function ground_y(x, d = DESIGN.landscape)  // -> number
  export function ridge_y(x, d = DESIGN.landscape)   // -> number
  export function terrainPaths(d)                     // -> { ridge, ridgeFill, ground, groundFill } SVG path data, sampled x = 0..W+8 step 8, coordinates rounded to 2 decimals; *Fill closes to (W+8, H) and (0, H)
  export function boosterPolylines()                  // -> [{ name, pts: [[x, y], ...] }, ...] 14 entries in art_polylines() order, drawn frame (metres, y shifted by BOOSTER_DY)
  export function craftMarkup(pose, tick, d)          // -> string: `<g class="craft" data-frame="..." transform="translate(X Y) rotate(DEG)" opacity="A">` with the plume `<polygon class="plume" ...>` first (hidden when throttle <= 0.02: `visibility="hidden"`), then one `<polyline data-part="NAME" points="..."/>` per polyline; points in px = metres * SCENE.PX_PER_M, 2 decimals; stroke COLORS.BOOSTER, width 4.8, round joins/caps, fill none; DEG = angle * 180 / PI
  export function sceneMarkup(frame)                  // -> the inner markup of one scene SVG: `<path data-part="ridgeFill">`, `<path data-part="ridge">`, `<path data-part="groundFill">`, `<path data-part="ground">`, `<g data-part="pad">` (band line 4 px, two 2 px posts y-6..y+2, `<text>` "x5" Michroma 13 px at (pad centre, GROUND_Y + 28), stroke/fill COLORS.PAD), then craftMarkup(attract_state(STILL_AT, FRAMES[frame]), 3, DESIGN[frame])
  export function sceneSvg(frame)                     // -> string: `<svg class="scene" data-frame="FRAME" viewBox="0 0 W H" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">` + sceneMarkup(frame) + `</svg>`
  // CLI: node tools/gen-scene.mjs [landscape|portrait] prints sceneSvg(frame) for pasting into index.html
  ```
  Path data format: `M0 617.39 L8 618.21 ... L1288 623.1` (one space between command and numbers, one between pairs); the fill variants append ` L1288 800 L0 800 Z`.

- [ ] **Step 1: Write the failing test** `test/gen-scene.test.mjs`:
  ```js
  test('the terrain formulas are the game\'s, sample for sample', () => {
    for (const [x, y] of GOLDEN.ground) assert.ok(Math.abs(gen.ground_y(x) - y) < 1e-6, `ground ${x}`);
    for (const [x, y] of GOLDEN.ridge) assert.ok(Math.abs(gen.ridge_y(x) - y) < 1e-6, `ridge ${x}`);
    const t = gen.terrainPaths(gen.DESIGN.landscape);
    assert.ok(t.ridge.startsWith('M0 ') && t.ridge.endsWith(' L1288 ' + gen.ridge_y(1288).toFixed(2)));
    assert.ok(t.groundFill.endsWith(' L1288 800 L0 800 Z'));
    assert.equal(gen.ground_y(890), 652, 'flat across the pad');
  });
  test('the Booster\'s line art is the game\'s, 14 polylines at 28.8 px per metre', () => {
    const polys = gen.boosterPolylines();
    assert.deepEqual(polys.map((p) => p.name), Object.keys(GOLDEN.polys));
    for (const p of polys) p.pts.forEach(([x, y], i) => assert.ok(Math.abs(x * 28.8 - GOLDEN.polys[p.name][i][0] * 28.8) < 1e-9 && Math.abs(y * 28.8 - GOLDEN.polys[p.name][i][1] * 28.8) < 1e-9, p.name));
  });
  test('the still pose is baked into the craft markup; the rest pose hides the plume', () => {
    const g = gen.craftMarkup(site.attract_state(site.STILL_AT), 3, gen.DESIGN.landscape);
    assert.ok(g.startsWith('<g class="craft" data-frame="landscape" transform="translate(889.52 443.13) rotate(-0.47)" opacity="1">'), g.slice(0, 120));
    assert.ok(!g.includes('visibility="hidden"') && g.includes('class="plume"'));
    const rest = gen.craftMarkup(site.attract_state(10), 3, gen.DESIGN.landscape);
    assert.ok(rest.includes('translate(890 624.06) rotate(0)') && rest.includes('visibility="hidden"'));
    const svg = gen.sceneSvg('portrait');
    assert.ok(svg.startsWith('<svg class="scene" data-frame="portrait" viewBox="0 0 800 1280" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">'));
    assert.ok(svg.includes('<text x="400" y="1180"'));
  });
  ```
  (The implementer fixes the two expected transform strings to what `attract_state(6.2)` and `attract_state(10)` round to - x and y to 2 decimals, degrees to 2 - after Step 3 runs once; the test then pins them.)
- [ ] **Step 2: Run** `node --test test/gen-scene.test.mjs` - Expected: FAIL (`Cannot find module '../tools/gen-scene.mjs'`).
- [ ] **Step 3: Implement `tools/gen-scene.mjs`** per the Interfaces block. The polylines' constants are the Booster's in `lander.gd` 571-598 plus the shared `NOZZLE` (467) and `PAD_L`/`PAD_R` (472-474), every y plus `SCENE.BOOSTER_DY`; `art_polylines()` order is `BOOSTER_BODY, BOOSTER_BAND, BOOSTER_BAND2, BOOSTER_SKIRT, BOOSTER_OCTA, BOOSTER_FIN_L, BOOSTER_FIN_R, NOZZLE, BOOSTER_LEG_L, BOOSTER_STRUT_L, PAD_L, BOOSTER_LEG_R, BOOSTER_STRUT_R, PAD_R`. The plume polygon: `points` = `plume_draw(tick, throttle).tri` with y + BOOSTER_DY, times PX_PER_M; `fill="rgba(r,g,b,a)"` and `stroke` likewise from the glow-scaled colours (integers 0..255 for r, g, b; a as given), `stroke-width="6"`, `stroke-linejoin="round"`.
- [ ] **Step 4: Run** the tests; fix the two transform strings in the test to the computed values - Expected: all pass.
- [ ] **Step 5: Commit** `git add tools/gen-scene.mjs test/gen-scene.test.mjs && git commit -m "Generate the scene's SVG from the game's formulas"`.

### Task 4: `start()` flies the craft

**Files:**
- Modify: `site.js`
- Test: `test/motion.test.mjs`

**Interfaces:**
- Consumes: Task 2's functions.
- Produces: `start(opts)` gains an optional `opts.crafts`: an array of `{ group, plume, frame }` where `group` and `plume` are elements with `setAttribute(name, value)` and `frame` a key of `FRAMES`. New export `SCG.poseCraft(craft, at, tick)` writes: `transform` = `translate(X Y) rotate(DEG)` (2 decimals), `opacity` = alpha (2 decimals), and the plume - `visibility="hidden"` when `throttle <= 0.02`, else `visibility="visible"`, `points`, `fill`, `stroke`. Under reduced motion `start()` never calls it. In a browser, `site.js` builds `crafts` from every `.scene[data-frame]` on the page: `{ group: scene.querySelector('.craft'), plume: scene.querySelector('.plume'), frame: scene.dataset.frame }`. The shimmer targets become `.mast .lockup, .tag, .title`.

- [ ] **Step 1: Write the failing tests** (append to `test/motion.test.mjs`):
  ```js
  const fakeEl = () => { const attrs = {}; return { attrs, setAttribute(k, v) { attrs[k] = v; } }; };
  test('poseCraft writes the game\'s pose, plume and opacity', () => {
    const group = fakeEl(), plume = fakeEl();
    site.poseCraft({ group, plume, frame: 'landscape' }, site.STILL_AT, 3);
    assert.equal(group.attrs.transform, 'translate(889.52 443.06) rotate(-0.47)'); // the string Task 3's test pinned
    assert.equal(group.attrs.opacity, '1');
    assert.equal(plume.attrs.visibility, 'visible');
    const d = site.plume_draw(3, site.attract_state(site.STILL_AT).throttle);
    assert.ok(plume.attrs.points.startsWith('-14.4,22.8 14.4,22.8 0,'), plume.attrs.points);
    assert.ok(/^rgb\(\d+,\d+,\d+\)$/.test(plume.attrs.fill) && /^rgb\(\d+,\d+,\d+\)$/.test(plume.attrs.stroke));
    site.poseCraft({ group, plume, frame: 'landscape' }, 10, 3);
    assert.equal(plume.attrs.visibility, 'hidden'); assert.equal(group.attrs.opacity, '1');
    site.poseCraft({ group, plume, frame: 'landscape' }, 0.4, 3);
    assert.equal(group.attrs.opacity, '0.5'); assert.equal(group.attrs.transform, 'translate(700 110) rotate(-22.92)');
  });
  test('start never poses the craft under reduced motion; with motion every frame poses it at the loop\'s time', () => {
    const still = fakeEl(), stillPlume = fakeEl();
    site.start({ canvas: fakeCanvas().canvas, targets: [], crafts: [{ group: still, plume: stillPlume, frame: 'landscape' }], reducedMotion: true, raf: () => {}, now: () => 0, size: () => [1280, 720], dpr: () => 1 });
    assert.equal(still.attrs.transform, undefined);
    const group = fakeEl(), plume = fakeEl(); let frame = null, t = 0;
    site.start({ canvas: fakeCanvas().canvas, targets: [], crafts: [{ group, plume, frame: 'landscape' }], reducedMotion: false, raf: (f) => { frame = f; }, now: () => t, size: () => [1280, 720], dpr: () => 1 });
    t = 6.2; frame();
    assert.equal(group.attrs.transform, 'translate(889.52 443.06) rotate(-0.47)');
    assert.equal(plume.attrs.points, site.plume_draw(Math.floor(6.2 * 60), site.attract_state(6.2).throttle).tri.map(([x, y]) => (x * 28.8).toFixed(2) + ',' + ((y - 0.7) * 28.8).toFixed(2)).join(' '));
    t = 6.2 + 13.1; frame();
    assert.equal(group.attrs.transform, 'translate(889.52 443.06) rotate(-0.47)', 'the loop wraps');
  });
  ```
  (The y in `translate` is whatever `attract_state(6.2)` gives to 2 decimals; make both tasks' strings agree.)
- [ ] **Step 2: Run** `node --test test/motion.test.mjs` - Expected: the two new tests fail (`site.poseCraft is not a function`).
- [ ] **Step 3: Implement** in `start()`: after the stars are drawn, when `!opts.reducedMotion && opts.crafts`, for each craft `poseCraft(craft, ((t % LOOP.LOOP) + LOOP.LOOP) % LOOP.LOOP, Math.floor(t * 60))`. Add `poseCraft` to `SCG`. In the browser block, build `crafts` from the `.scene` elements and change the shimmer target selector.
- [ ] **Step 4: Run** the tests - Expected: all pass (`node --test "test/*.test.mjs"`).
- [ ] **Step 5: Commit** `git add site.js test/motion.test.mjs && git commit -m "Fly the Booster through the menu's descent loop"`.

### Task 5: The home page

**Files:**
- Rewrite: `index.html`
- Create: `test/page.test.mjs`
- Generated into `index.html`: `node tools/gen-scene.mjs landscape` and `node tools/gen-scene.mjs portrait`

**Interfaces:**
- Consumes: `sceneSvg(frame)` (Task 3); `attract_state`, `STILL_AT`, `plume_draw` (Task 2).
- Produces (the markup contract every later task and `site.js` rely on): `.mast` > `.lockup` (`.coins` svg + `.words` with two `.w` spans) and `.tag`; `main` > `.hero` containing `img.earth[src="img/earth.webp"][alt=""][width="128"][height="128"]`, the two `svg.scene[data-frame]`, and `.game` with `.kicker`, `h1.title` (two spans, whitespace between), `.pitch`, `a.btn[href="mailto:lutz@smallchangegames.com"]`; `main` > `.below` > `.grid` > two `<section>`s each with `h2.sec`, the first with five `li`, the second with two `p` (the second containing the `mailto:` link); `footer.site-foot` with the `privacy.html` link; `#stars`, `.scanlines`, the classic `site.js`.

- [ ] **Step 1: Write the failing test** `test/page.test.mjs` (imports `GOLDEN`, `gen`, `site`; reads `index.html`, `styles.css`, `privacy.html` if present):
  ```js
  const html = read('index.html'), css = read('styles.css');
  test('the lockup is the studio card\'s: five coins, back to front, and the words are text', () => { /* the eight circles of .coins: (cx, cy, r, stroke-width, fill) in order
      (29.3,30.5,13,2.5) (29.3,30.5,8,3.2,none) (42,52,24,2.5) (42,52,15.5,3.2,none) (79.7,30.25,16,2.5) (79.7,30.25,10,3.2,none) (55,17.5,8,2) (78,59,9,2);
      the group fill="#99FFB3" stroke="#05120A"; aria-hidden; .words holds SMALL and CHANGE as .w spans; .tag reads GAMES */ });
  test('the CSS is pinned to the game: tokens, pool, scanlines, the lockup\'s sizes', () => {
    for (const s of ['--bg:#05120A', '--green:#99FFB3', '--ink:#DEFAE6', '--dim:#80C799', 'rgba(25,80,45,.38)', 'rgba(0,0,0,.24) 0 1px,transparent 1px 3px',
                     '249.6', '178.88', '51.2', '110.08', '3.072', '24.32', '33.28', 'line-height:1.22', 'letter-spacing:.06em']) assert.ok(css.includes(s), s);
  });
  test('the scene in the page is the generator\'s, and so the game\'s', () => {
    const svgs = [...html.matchAll(/<svg class="scene" data-frame="(landscape|portrait)"[\s\S]*?<\/svg>/g)];
    assert.deepEqual(svgs.map((m) => m[1]), ['landscape', 'portrait']);
    for (const [, frame, body] of svgs.map((m) => [0, m[1], m[0]])) {
      const d = gen.DESIGN[frame], t = gen.terrainPaths(d);
      assert.ok(body.includes(`<path data-part="ridge" d="${t.ridge}"`), frame + ' ridge');
      assert.ok(body.includes(`<path data-part="ground" d="${t.ground}"`), frame + ' ground');
      assert.ok(body.includes(`<line x1="${d.PAD_X0}" y1="${d.GROUND_Y}" x2="${d.PAD_X1}" y2="${d.GROUND_Y}"`), frame + ' pad');
      assert.ok(body.includes(gen.craftMarkup(site.attract_state(site.STILL_AT, site.FRAMES[frame]), 3, d)), frame + ' craft');
    }
    assert.ok(/<img class="earth" src="img\/earth\.webp" alt="" width="128" height="128"/.test(html));
  });
  test('the page says what the design says, as text', () => { /* .kicker "Our first game · Coming Soon..."; .title "Lunar Commander"; .pitch "A lunar lander where every drop of fuel counts. Steady hands, soft landings. Coming to iPhone, Android and PC."; .btn text + href; the five li texts; the two about paragraphs; the footer's text and its privacy.html link */ });
  test('no URL leaves the page except the three allowed, and every local link resolves', () => { /* over index.html, privacy.html (if present), styles.css: all http(s):// matches are in {w3.org/2000/svg in the favicon, smallchangegames.com/ og:url, policies.google.com/technologies/partner-sites};
      every href not mailto:/http -> the file exists relative to the page; fonts/Michroma-Regular.ttf and fonts/OFL.txt exist */ });
  ```
  (Each comment is written out as assertions with the spec's exact strings; the implementer fills the bodies with the texts from spec §5.2 and the constants from `GOLDEN`.)
- [ ] **Step 2: Run** `node --test test/page.test.mjs` - Expected: FAIL (the parked page has no `.mast`, no scene).
- [ ] **Step 3: Write `index.html`** per spec §5.2: the head (title, description, theme-color, OG title/description/type/url, the favicon as today, `styles.css`), then the body in the Interfaces block's order with the scene SVGs from `node tools/gen-scene.mjs landscape` / `portrait` pasted verbatim. `lang="en"`, `viewport-fit=cover` kept.
- [ ] **Step 4: Run** the tests - Expected: the scene/text/link tests pass; the CSS-pin test passes (the parked `styles.css` already carries every value).
- [ ] **Step 5: Commit** `git add index.html test/page.test.mjs && git commit -m "Write the home page with the menu's scene"`.

### Task 6: The stylesheet

**Files:**
- Modify: `styles.css`
- Test: `test/page.test.mjs` (one added test), then Task 8's browser check is the real gate.

**Interfaces:**
- Consumes: Task 5's classes.
- Produces: `:root{--u1:min(.078125vw,.125vh);--u:var(--u1);--p:...}` (the parked page's `--u` renamed `--u1`; `--u` the per-subtree scale); `.mast{--u:calc(.55 * var(--u1))}`; `.doc-page .mast{--u:calc(.38 * var(--u1))}`; `.hero{position:relative;min-height:100svh;overflow:hidden}`; `.scene{position:absolute;inset:0;width:100%;height:100%;display:block}` with `.scene[data-frame="portrait"]{display:none}` and the reverse under `@media (orientation: portrait)`; `.earth{position:absolute;width:clamp(72px,calc(127.44 * var(--u)),160px);top:clamp(16px,calc(86.28 * var(--u)),120px);right:clamp(16px,calc(116.28 * var(--u)),160px)}` (portrait: `top:10svh;right:8vw;width:24vw`); `.game{position:absolute;left:calc(96 * var(--u));top:calc(196 * var(--u));width:calc(560 * var(--u))}`; `.kicker`, `.title` (two block spans, outlined, solid fallback under `@supports not`), `.pitch`, `.btn` per spec §5.2/§7; `.below{position:relative;z-index:1;background:#000;padding:72px max(5vw,16px) 0}`, `.grid` two columns (one in portrait), `.sec`, `.below li` with the coin-dot `::before`, `.below p`, `.below a`; `.site-foot`; the `.tag` under the masthead with `margin-top:calc(33.28 * var(--u))`. The `@media (orientation: landscape) and (max-height: 500px)` block: `.game{top:calc(140 * var(--u))}`, `.title span{display:inline}`, `.title{font-size:calc(40 * var(--u))}`, `.kicker,.title,.pitch{margin-bottom:calc(.5 * var(--gap))}` with `--gap` the normal margins (kicker 12u, title 16u, pitch 22u), and pixel floors on every text size. The parked page's `.stage`, `.soon` rules go; `.lockup`, `.coins`, `.words`, `.tag`, `#stars`, `.scanlines`, `@keyframes cardin`, the pool and the reduced-motion block stay.

- [ ] **Step 1: Add the failing test** to `test/page.test.mjs`:
  ```js
  test('the stylesheet lays out the two pages\' parts and keeps motion optional', () => {
    for (const s of ['.mast', '.hero', '.scene', '.earth', '.game', '.kicker', '.title', '.pitch', '.btn', '.below', '.grid', '.sec', '.site-foot', 'orientation: portrait', 'max-height: 500px', 'prefers-reduced-motion', 'min-height:100svh', 'background:#000']) assert.ok(css.includes(s), s);
    assert.ok(/\.scene\[data-frame="portrait"\]\{display:none\}/.test(css));
  });
  ```
- [ ] **Step 2: Run** - Expected: FAIL.
- [ ] **Step 3: Write the CSS** per the Interfaces block and spec §5.2, §5.3 ("Sizing and viewports"), §7's type scale. Pixel floors on text: `max(11px, …)` for the kicker and button, `max(14px, …)` for the pitch, `max(1px, …)` for the title's stroke.
- [ ] **Step 4: Run** `node --test "test/*.test.mjs"` - Expected: all pass.
- [ ] **Step 5: Commit** `git add styles.css test/page.test.mjs && git commit -m "Style the home page: masthead, hero, scene, sections"`.

### Task 7: The privacy page

**Files:**
- Create: `privacy.html`
- Test: `test/page.test.mjs` (added tests)

**Interfaces:**
- Consumes: Task 6's `.doc-page .mast`, `.doc` rules (add them here: `.doc-page` on `<body>`; `.doc{position:relative;max-width:760px;margin:0 auto;padding:40px 16px 72px}`, `.doc h1` Michroma 40 px outlined with solid fallback, `.updated` Michroma 11 px tracked caps dim, `.doc h2` Michroma 18 px caps green with the glow, `.doc p, .doc li` 17 px/1.65 ink, `.doc a` green underlined, `.doc ul{padding-left:22px}`).
- Produces: `<body class="doc-page">` with `#stars`, `<header class="mast">` whose `.lockup` is wrapped in `<a href="index.html" aria-label="Small Change Games - home">` and the `.tag`, `<main class="doc">` with `h1` "Privacy policy", `p.updated` "Last updated: <time datetime="2026-12-28">December 28, 2026</time>", then Appendix A's sections; `<footer class="site-foot">` "© 2026 Small Change Games LLC · <a href="index.html">smallchangegames.com</a>"; `.scanlines`; `site.js`.

- [ ] **Step 1: Write the failing tests** (append to `test/page.test.mjs`; `const priv = read('privacy.html')`):
  ```js
  test('the privacy page carries Appendix A: its headings in order, no TODO as text, the edits applied', () => {
    const headings = [...priv.matchAll(/<h([12])[^>]*>(.*?)<\/h\1>/g)].map((m) => m[2].replace(/<[^>]+>/g, '').trim());
    assert.deepEqual(headings, ['Privacy policy', 'What we collect ourselves', 'Advertising in the free mobile version', 'Purchases', 'Leaderboards', 'This website', 'Children', 'Your choices and requests', 'Changes to this policy', 'Contact']);
    const visible = priv.replace(/<!--[\s\S]*?-->/g, '');
    assert.ok(!visible.includes('TODO') && !visible.includes('Google Fonts'));
    assert.ok((priv.match(/<!-- TODO:/g) || []).length === 3, 'three TODO comments');
    assert.ok(visible.includes('hosted by GitHub Pages, which may log visitors\' IP addresses for security.</p>'));
    assert.ok(/<a href="https:\/\/policies\.google\.com\/technologies\/partner-sites" rel="noopener">/.test(priv));
    assert.ok(/<time datetime="2026-12-28">December 28, 2026<\/time>/.test(priv));
    assert.ok(/<a href="index\.html" aria-label="Small Change Games - home">/.test(priv) && /<a href="index\.html">smallchangegames\.com<\/a>/.test(priv));
    assert.ok(!/href="\.\/"/.test(priv), 'no folder links');
  });
  test('the privacy page is styled as a document', () => { for (const s of ['.doc-page .mast', '.doc h1', '.doc h2', '.updated']) assert.ok(css.includes(s), s); });
  ```
- [ ] **Step 2: Run** - Expected: FAIL (`privacy.html` missing).
- [ ] **Step 3: Write `privacy.html`** per spec §5.5 and Appendix A, verbatim; head per §5.5. Add the `.doc*` rules to `styles.css`.
- [ ] **Step 4: Run** `node --test "test/*.test.mjs"` - Expected: all pass.
- [ ] **Step 5: Commit** `git add privacy.html styles.css test/page.test.mjs && git commit -m "Add the privacy policy page"`.

### Task 8: The browser check, rewritten

**Files:**
- Rewrite: `test/viewports.mjs`

**Interfaces:**
- Consumes: the pages (Tasks 5-7); `site.LOOP`, `site.attract_state` (via `createRequire`) to know when the loop rests.
- Produces: the same runner contract (`export default async function run(page)`), the same seven `VIEWPORTS`, `REDUCED`, screenshots to `SITE_SHOTS`, `viewports.json`, a thrown Error listing every failure. Each pass loads `index.html`; a second loop loads `privacy.html` at the same seven viewports (no reduced-motion variant).

- [ ] **Step 1: Write `test/viewports.mjs`** with `measure()` returning, for the home page: the boxes of `.mast .lockup`, `.tag`, `.title`, `.pitch`, `.btn`, `.earth`, the visible `.scene`'s pad line (`[data-part="pad"] line`), the visible `.craft`'s `getBBox()` mapped through its transform to viewport px, the visible scene's ground path's top at the viewport's left and right edges (`getBoundingClientRect()` of the ground path - its top is the horizon's highest point), `scrollW`, `scrollH`, `vh`, the craft's `transform` attribute, `shimmer`, `lit`, `fontLoaded`; for the privacy page: the `.doc` box, `scrollW`. Checks per viewport, both schemes:
  - home: lockup, tag, title, pitch, btn, earth inside the viewport (4 px margin); the pad line's x-range inside the viewport and its y above the bottom; `.game`'s bottom <= the ground path's top (spec: "the block's bottom above the ridge's top" - measure against the ground path's bounding top, the stricter line); `scrollW === vw`; no horizontal scroll on the document; `lit > 50`; Michroma loaded; zero console errors, zero failed requests, every request under `base`.
  - home, reduced motion: the craft's bbox inside the viewport; the craft's transform identical before and after a 600 ms wait; `shimmer === ''`.
  - home, motion: the craft's transform changes across a 600 ms wait; then `page.waitForFunction` until the pose is at rest (`(() => { const s = window.__scgAttract ? window.__scgAttract(performance.now() / 1000) : null; return s && s.throttle === 0 && s.alpha === 1; })()` - so `site.js` exposes `window.__scgAttract = attract_state` only when `location.search` contains `probe`, or the test computes the rest window itself from `site.LOOP` and the page's start time: the implementer picks the second, waiting with `page.waitForFunction` on `document.querySelector('.scene:not([style*="none"]) .craft').getAttribute('transform')` reaching the rest transform `translate(890 624.06) rotate(0)` for landscape / `translate(390 1124.06) rotate(0)` for portrait, with a timeout of `LOOP * 1000 + 2000`); then the craft's bbox inside the viewport.
  - privacy: `.doc`'s width <= vw, `scrollW === vw`, the masthead link resolves (a request for `index.html` would 200 - check the `href` equals `index.html` instead), no console errors, no failed requests, no requests outside `base`.
- [ ] **Step 2: Run** `node <skill>/browser.mjs about:blank --script test/viewports.mjs` - Expected: failures named per viewport, or green. Fix CSS (Task 6) until green; read every screenshot (`%TEMP%\scg-site-shots`) before calling it done, beside `docs/superpowers/specs/2026-12-28-studio-site-figure.png`.
- [ ] **Step 3: Open both pages from `file://`** in a plain launch if the runner's file:// pass is not enough - the runner covers it; note it in the commit.
- [ ] **Step 4: Commit** `git add test/viewports.mjs styles.css && git commit -m "Rewrite the browser check for the two-page site"`.

### Task 9: The records

**Files:**
- Modify: `CLAUDE.md`, `README.md`, `docs/design.md`

- [ ] **Step 1: Update `CLAUDE.md`** per spec §5.7: the intro ("two pages: the home page - the studio, the game, the menu's scene - and the privacy policy"); the table (`privacy.html`, `img/earth.webp`, `tools/`, `test/menu_scene_probe.gd`, `test/menu_scene.golden`, `test/golden.mjs`); the rule *Nothing is promised or collected* replaced by: "**Nothing is collected.** No analytics, no cookie, no request to anyone else's server. The LLC is formed and the email is live, so the contact address, the © footer and the privacy policy are published; store and social links wait until they exist."; the self-contained rule's `http(s)://` sentence naming the three allowed URLs; new rows in the look table: Scene ridge/surface/pad `menu_scene.gd` `GROUND_Y` `PAD_X0` `PAD_X1` `ground_y` `ridge_y` `COLOR_*`; Craft `lander.gd` Booster constants, `PPM` `LINE_W`, `CRAFT_SCALE`; Loop `menu_scene.gd` `attract_state`, `replay_playback.gd` `FADE_IN` `REST` `FADE_OUT`; Earth `sky_fx.gd` `EARTH_HALO`, `main_menu.tscn` `earth_r 54` `earth_center (1100,150)`, `earth_globe.gdshader`; a "Regenerating" bullet: the probe command (its header) then the tests' golden values; `tools/gen-scene.mjs` then paste; `tools/render-earth.mjs`; the tests and browser-check commands updated (`test/*.test.mjs`); the deploy list.
- [ ] **Step 2: Update `README.md`** the same for a reader: both pages in the intro, preview both, deploy list, tests list, the regenerating steps, "Changing the look" with the scene's sources.
- [ ] **Step 3: Add the note at the top of `docs/design.md`**: "> The parked page this record describes grew into the studio's site on 2026-12-28: `docs/superpowers/specs/2026-12-28-studio-site-design.md`. Sections 5.2-5.4 below describe the page as it was; the look (§5.3, §5.4) still holds."
- [ ] **Step 4: Run** `node --test "test/*.test.mjs"` once more - Expected: green. Read `CLAUDE.md` against the files on disk.
- [ ] **Step 5: Commit** `git add CLAUDE.md README.md docs && git commit -m "Record the studio's site in CLAUDE.md, README and the design record"`.

## Self-review

- **Spec coverage:** §5.1 files (Tasks 1-9), §5.2 home page (5, 6), §5.3 scene (3, 5, 6), §5.4 motion (2, 4), §5.5 policy (7), §5.6 tests (1-8), §5.7 records (9), §7 calls (each lands in the task that owns it: Earth in 1, loop in 2/4, links in 7, CSS pins in 5, type scale in 6/7, gitignore in 1). The spec's "the game's own main-menu capture" comparison in §5.6/§8 - the plan's Task 8 compares against the spec's figure; a Godot capture needs a windowed run, left to the executor's judgement (noted in Task 8 Step 2).
- **Type consistency:** `attract_state(at, frame)` -> `{x, y, angle, throttle, alpha}` used identically in Tasks 2, 3, 4, 5; `plume_draw(tick, throttle)` metres unshifted in 2, shifted by the caller in 3 and 4; `craftMarkup(pose, tick, d)` in 3 and 5; `parseGolden` in 1, 2, 3.
- **Proportion:** the plan is shorter than the code it describes; bodies appear only where the spec fixes copy or an algorithm the signature does not determine.
