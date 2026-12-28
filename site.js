/* Small Change Games - the parked "Coming Soon" page (issue #361).
   The monitor's two moving parts: the menu's starfield and the studio card's
   shimmer, both redrawn from the game's own rules.
   Design record: docs/design.md

   A CLASSIC script on purpose: browsers refuse ES modules from file://, and
   the page must open from disk. Under Node it only exports its API
   (test/motion.test.mjs); in a browser it wires itself to the page at the end.
   Without JavaScript the page is simply starless - the logo and the line are
   plain HTML and CSS. */
(function () {
  'use strict';

  // --- the menu's starfield, as the game draws it (game-01: lunar-lander/scripts/pages/starfield.gd) ---
  var STARFIELD = Object.freeze({
    COUNT: 110,                  // STAR_COUNT
    DRIFT_PX_S: 6.0,             // DRIFT_PX_S: a slow leftward drift, not motion
    X_STRIDE: 0.618033988749895, // X_STRIDE: the golden-ratio stride - stars never bunch in x
    SKY_SEED: 0,                 // SKY_SEED
    Y_SALT: 2207,                // Y_SALT: y comes from the hash
    COLOR_A: [140, 217, 166],    // COLOR_A, the bright specks
    COLOR_B: [77, 140, 102],     // COLOR_B, the dim majority
  });
  // --- the card's phosphor shimmer (studio_card.gd, flicker_at) ---
  var SHIMMER = Object.freeze({ FULL: 1, DIP: 0.05, SEED: 0, SALT: 77, RATE_HZ: 20 });
  // The site's own numbers: where a star twinkles toward, and its phase and rate.
  var INK = [222, 250, 230]; // UiKit.INK
  var PHASE_SALT = 31, RATE_SALT = 37, TAU = Math.PI * 2;

  // The game's hash, 64-bit exact: int64 wraparound through BigInt. The four
  // multipliers are starfield.gd's own literals, kept as written.
  var M64 = (1n << 64n) - 1n, S63 = 1n << 63n, S64 = 1n << 64n;
  function i64(x) { x &= M64; return x >= S63 ? x - S64 : x; }
  var K1 = i64(-0x61C8864680B583EBn), K2 = i64(-0x3D4D51C2D82B14B0n);
  var K3 = i64(-0x40A7B892E31B1A46n), K4 = i64(-0x6B2FB644ECCEEE14n);
  function mix(h) {
    h ^= h >> 30n; h = i64(h * K3);
    h ^= h >> 27n; h = i64(h * K4);
    return h ^ (h >> 31n);
  }
  function hash01(s, a, b) {
    var h = mix(i64(BigInt(s)) ^ i64(BigInt(a) * K1));
    h = mix(h ^ i64(BigInt(b) * K2));
    return Number(h & 0x7FFFFFFFn) * Math.pow(2, -31);
  }

  // The shimmer at a moment, in seconds: up to a DIP dip, re-sampled RATE_HZ
  // times a second - so it flickers like phosphor instead of fading.
  function shimmer_at(t) {
    return SHIMMER.FULL - SHIMMER.DIP * hash01(SHIMMER.SEED, SHIMMER.SALT, Math.floor(t * SHIMMER.RATE_HZ));
  }

  // --- the main menu's attract loop (game-01: lunar-lander/scripts/pages/menu_scene.gd,
  // attract_state; the FADE_IN/REST/FADE_OUT it aliases from replay_playback.gd) and the
  // plume (scripts/sim/lander.gd, plume_draw). The craft is the BOOSTER skin; the site's
  // tests pin every value to what the game printed (test/menu_scene.golden). ---
  var LOOP = Object.freeze({
    FADE_IN: 0.8, DESCENT: 9.0, REST: 2.6, FADE_OUT: 0.7, LOOP: 13.1, // s
    ARRIVE: 0.7,     // the fraction of the descent when x arrives over the pad
    LEAN_MAX: 0.40,  // rad - the retrograde bank against the initial drift
    CRUISE_THR: 0.45, TOUCH_THR: 0.05,
  });
  var SCENE = Object.freeze({
    GROUND_Y: 652, PAD_X0: 830, PAD_X1: 950, PAD_MULT: 5,                              // menu_scene.gd
    CRAFT_SCALE: 2.4, PPM: 12, PX_PER_M: 12 * 2.4, FOOT_Y: 1.55, BOOSTER_DY: -0.7, PLANT: 0.12, // lander.gd, menu_scene.gd; the hero craft draws at the menu's scale
    PLUME_PULSE_HZ: 3.0, PLUME_PULSE_DIM: 0.55,                                       // lander.gd
    PLUME_FILL: [0.25, 1.0, 0.45, 0.9], PLUME_EDGE: [0.72, 1.0, 0.82, 0.95], PLUME_EDGE_W: 2.5,
  });
  // Where a pass begins and lands, in each composition's design px: the menu's own, and
  // the site's portrait composition around its centred pad.
  var FRAMES = Object.freeze({
    landscape: Object.freeze({ START_X: 700, START_Y: 110, LAND_X: 890, GROUND_Y: 652 }),
    portrait: Object.freeze({ START_X: 200, START_Y: 110, LAND_X: 390, GROUND_Y: 1152 }),
  });
  // The still pose - what the page shows before any script runs, and under "reduce
  // motion": 70% through the descent, in frame on every viewport and, held upright,
  // clear of the game block.
  var STILL_AT = LOOP.FADE_IN + 0.7 * LOOP.DESCENT;

  function smoothstep(a, b, x) {
    var t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  // The height (design px) at which the Booster's pads rest on the pad line: the
  // booster's drawn frame hangs its pads BOOSTER_DY above the classic's (rest_y).
  function rest_y(groundY) {
    return (groundY === undefined ? SCENE.GROUND_Y : groundY) - (SCENE.FOOT_Y + SCENE.BOOSTER_DY + SCENE.PLANT) * SCENE.PX_PER_M;
  }

  // The craft's pose at loop time `at` (0..LOOP): x, y in design px, angle in rad,
  // throttle 0..1, alpha 0..1. `frame` is a FRAMES entry or its key. Pure - the same
  // time gives the same pose.
  function attract_state(at, frame) {
    var f = FRAMES[frame] || frame || FRAMES.landscape;
    var lx = f.LAND_X, ly = rest_y(f.GROUND_Y);
    if (at < LOOP.FADE_IN) {
      return { x: f.START_X, y: f.START_Y, angle: -LOOP.LEAN_MAX, throttle: LOOP.CRUISE_THR, alpha: at / LOOP.FADE_IN };
    }
    var d = at - LOOP.FADE_IN;
    if (d < LOOP.DESCENT) {
      var u = d / LOOP.DESCENT;
      var ey = u * u * (3 - 2 * u);            // vertical: smoothstep - fast early, a long flare onto the pad
      var ux = Math.min(u / LOOP.ARRIVE, 1);    // horizontal: arrives over the pad by ARRIVE, then holds
      var ex = 1 - Math.pow(1 - ux, 3);
      var e = smoothstep(0.55, 1, u);           // the throttle settles: cruise, a taper, TOUCH_THR at touchdown
      var thr = LOOP.CRUISE_THR + (LOOP.TOUCH_THR - LOOP.CRUISE_THR) * e + 0.05 * Math.sin(d * 5) * (1 - e);
      return {
        x: f.START_X + (lx - f.START_X) * ex, y: f.START_Y + (ly - f.START_Y) * ey,
        angle: -LOOP.LEAN_MAX * Math.pow(1 - ux, 2), // retrograde: the lean is the braking pose, spent as the drift is
        throttle: Math.min(1, Math.max(0, thr)), alpha: 1,
      };
    }
    d -= LOOP.DESCENT;
    if (d < LOOP.REST) return { x: lx, y: ly, angle: 0, throttle: 0, alpha: 1 };
    d -= LOOP.REST;
    return { x: lx, y: ly, angle: 0, throttle: 0, alpha: Math.min(1, Math.max(0, 1 - d / LOOP.FADE_OUT)) };
  }

  // Deterministic plume brightness for tick t: a sine over tick time (60 ticks a second
  // on the site's clock), swinging PLUME_PULSE_DIM..1.
  function plume_glow(tick) {
    var phase = 0.5 + 0.5 * Math.sin(TAU * SCENE.PLUME_PULSE_HZ * tick / 60);
    return SCENE.PLUME_PULSE_DIM + (1 - SCENE.PLUME_PULSE_DIM) * phase;
  }

  // The plume at a tick and throttle: a triangle spanning the bell's exit rim, in metres
  // in the craft's unshifted frame (the caller shifts it by BOOSTER_DY), its length
  // flickering on the golden ratio and both colours riding the glow.
  function plume_draw(tick, throttle) {
    var jitter = (tick * 0.6180339887) % 1;
    var length = (0.6 + 2.8 * throttle) * (0.85 + 0.3 * jitter);
    var glow = plume_glow(tick);
    var lit = function (c) { return [c[0] * glow, c[1] * glow, c[2] * glow, c[3]]; };
    return { tri: [[-0.5, 1.5], [0.5, 1.5], [0, 1.5 + length]], fill: lit(SCENE.PLUME_FILL), edge: lit(SCENE.PLUME_EDGE), edgeW: SCENE.PLUME_EDGE_W };
  }

  function fmt2(v) { return String(Math.round(v * 100) / 100); }
  function rgba(c) { return 'rgba(' + Math.round(c[0] * 255) + ',' + Math.round(c[1] * 255) + ',' + Math.round(c[2] * 255) + ',' + c[3] + ')'; }

  // Puts one craft on the page at loop time `at` with its plume at `tick`: the group's
  // transform and opacity, then the plume - its points in design px in the shifted frame,
  // both colours at the tick's glow - hidden whenever the engine is off.
  function poseCraft(craft, at, tick) {
    var s = attract_state(at, craft.frame), px = SCENE.PX_PER_M;
    craft.group.setAttribute('transform', 'translate(' + fmt2(s.x) + ' ' + fmt2(s.y) + ') rotate(' + fmt2(s.angle * 180 / Math.PI) + ')');
    craft.group.setAttribute('opacity', fmt2(s.alpha));
    var plume = craft.plume;
    if (s.throttle <= 0.02) {
      plume.setAttribute('visibility', 'hidden');
      return;
    }
    var p = plume_draw(tick, s.throttle), pts = [];
    for (var i = 0; i < p.tri.length; i++) pts.push(fmt2(p.tri[i][0] * px) + ',' + fmt2((p.tri[i][1] + SCENE.BOOSTER_DY) * px));
    plume.setAttribute('visibility', 'visible');
    plume.setAttribute('points', pts.join(' '));
    plume.setAttribute('fill', rgba(p.fill));
    plume.setAttribute('stroke', rgba(p.edge));
  }

  // Star i's base x on a view `width` wide, without the drift.
  function strideX(i, width) { return ((i * STARFIELD.X_STRIDE) % 1) * width; }

  // The stars' base positions on a view of this size: [x, y, bright].
  function star_positions(width, height) {
    var pts = [];
    for (var i = 0; i < STARFIELD.COUNT; i++) {
      pts.push([strideX(i, width), hash01(STARFIELD.SKY_SEED, STARFIELD.Y_SALT, i) * height, i % 7 === 0]);
    }
    return pts;
  }

  function lerp(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  // Draws the starfield on `opts.canvas`, the shimmer on `opts.targets` and the craft of each
  // `opts.crafts` entry ({ group, plume, frame }) through the menu's loop, frame by frame
  // through `opts.raf` - or exactly once under `opts.reducedMotion`, which never moves a
  // craft. `opts.now()` is seconds, `opts.size()` the CSS size of the view, `opts.dpr()` its
  // device pixel ratio. Returns { resize }.
  function start(opts) {
    var canvas = opts.canvas, ctx = canvas.getContext('2d');
    var targets = opts.targets || [], crafts = opts.crafts || [];
    var yf = [], phase = [], rate = [];
    for (var i = 0; i < STARFIELD.COUNT; i++) {
      yf.push(hash01(STARFIELD.SKY_SEED, STARFIELD.Y_SALT, i));
      phase.push(hash01(0, PHASE_SALT, i) * TAU);
      rate.push(0.6 + hash01(0, RATE_SALT, i) * 1.6);
    }
    function draw() {
      var t = opts.now(), wh = opts.size(), w = wh[0], h = wh[1], dpr = opts.dpr();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      var off = (t * STARFIELD.DRIFT_PX_S) % w;
      for (var i = 0; i < STARFIELD.COUNT; i++) {
        var x = (((strideX(i, w) - off) % w) + w) % w; // wrapped at the view's edge, like the menu's
        var bright = i % 7 === 0;
        var tw = 0.5 + 0.5 * Math.sin(t * rate[i] + phase[i]);
        var c = bright ? lerp(STARFIELD.COLOR_A, INK, tw * 0.8) : lerp(STARFIELD.COLOR_B, STARFIELD.COLOR_A, tw * 0.45);
        ctx.fillStyle = 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')';
        ctx.fillRect(Math.floor(x), Math.floor(yf[i] * h), bright ? 2 : 1, bright ? 2 : 1);
      }
      if (!opts.reducedMotion) {
        var a = shimmer_at(t);
        for (var k = 0; k < targets.length; k++) targets[k].style.opacity = a;
        // the loop starts at load; the plume's tick runs 60 a second on the page's clock
        var at = ((t % LOOP.LOOP) + LOOP.LOOP) % LOOP.LOOP, tick = Math.floor(t * 60);
        for (var c = 0; c < crafts.length; c++) poseCraft(crafts[c], at, tick);
      }
    }
    function resize() {
      var wh = opts.size(), dpr = opts.dpr();
      canvas.width = Math.max(1, Math.round(wh[0] * dpr));
      canvas.height = Math.max(1, Math.round(wh[1] * dpr));
      draw();
    }
    function frame() {
      draw();
      opts.raf(frame);
    }
    resize();
    if (!opts.reducedMotion) opts.raf(frame);
    return { resize: resize };
  }

  var SCG = {
    hash01: hash01, STARFIELD: STARFIELD, SHIMMER: SHIMMER,
    shimmer_at: shimmer_at, star_positions: star_positions, start: start,
    LOOP: LOOP, SCENE: SCENE, FRAMES: FRAMES, STILL_AT: STILL_AT,
    rest_y: rest_y, attract_state: attract_state, plume_glow: plume_glow, plume_draw: plume_draw, poseCraft: poseCraft,
  };
  if (typeof module === 'object' && module.exports) module.exports = SCG;

  // The page: the canvas behind everything, the shimmer on the masthead's lockup, the tag and
  // the title, the craft of every scene through the loop; once under "reduce motion" (the
  // craft's baked still pose stays), the window's resizes followed.
  if (typeof document !== 'undefined' && typeof window !== 'undefined') {
    var canvas = document.getElementById('stars');
    if (canvas && canvas.getContext) {
      var crafts = [], scenes = [].slice.call(document.querySelectorAll('.scene[data-frame]'));
      for (var s = 0; s < scenes.length; s++) {
        var group = scenes[s].querySelector('.craft'), plume = scenes[s].querySelector('.plume');
        if (group && plume) crafts.push({ group: group, plume: plume, frame: scenes[s].getAttribute('data-frame') });
      }
      var api = start({
        canvas: canvas,
        targets: [].slice.call(document.querySelectorAll('.mast .lockup, .tag, .title')),
        crafts: crafts,
        reducedMotion: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
        raf: function (f) { window.requestAnimationFrame(f); },
        now: function () { return (window.performance && performance.now ? performance.now() : Date.now()) / 1000; },
        size: function () { return [window.innerWidth, window.innerHeight]; },
        dpr: function () { return Math.min(window.devicePixelRatio || 1, 3); },
      });
      window.addEventListener('resize', api.resize);
    }
  }
})();
