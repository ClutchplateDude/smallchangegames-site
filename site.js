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

  // Draws the starfield on `opts.canvas` and the shimmer on `opts.targets`,
  // frame by frame through `opts.raf` - or exactly once under
  // `opts.reducedMotion`. `opts.now()` is seconds, `opts.size()` the CSS size
  // of the view, `opts.dpr()` its device pixel ratio. Returns { resize }.
  function start(opts) {
    var canvas = opts.canvas, ctx = canvas.getContext('2d');
    var targets = opts.targets || [];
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
  };
  if (typeof module === 'object' && module.exports) module.exports = SCG;

  // The page: the canvas behind the lockup, the shimmer on the lockup, the tag
  // and the line; once under "reduce motion", the window's resizes followed.
  if (typeof document !== 'undefined' && typeof window !== 'undefined') {
    var canvas = document.getElementById('stars');
    if (canvas && canvas.getContext) {
      var api = start({
        canvas: canvas,
        targets: [].slice.call(document.querySelectorAll('.lockup, .tag, .soon')),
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
