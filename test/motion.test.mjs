// site.js - the starfield and the shimmer. The constants and the hash values
// here were taken from the game (game-01: lunar-lander/scripts/pages/
// starfield.gd, studio_card.gd) on 2026-12-14; if the game changes them,
// change site.js and these pins together.
// Run from the repo root: node --test "test/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { GOLDEN as MENU } from './golden.mjs'; // the scene fixture - GOLDEN here is the starfield's

const require = createRequire(import.meta.url);
const site = require(fileURLToPath(new URL('../site.js', import.meta.url))); // must neither throw nor start anything here

// Printed by the game itself - regenerate with test/starfield_probe.gd (the
// command is in its header; a private APPDATA keeps the player's profile safe).
// y: hash01(0, 2207, i)   f: hash01(0, 77, k)
const GOLDEN = [
  'y0 0.9729592847', 'y1 0.9375376604', 'y2 0.5410969937', 'y3 0.1158243502', 'y4 0.8333696653', 'y5 0.6686854195',
  'y6 0.2446833765', 'y7 0.5970403561', 'y8 0.5682257875', 'y9 0.0012677638', 'y10 0.8694417868', 'y11 0.0657839687',
  'f0 0.0517091900', 'f1 0.7905589337', 'f2 0.9572358597', 'f3 0.6476922375', 'f4 0.0531562045', 'f5 0.3654844356',
  'f6 0.0284864381', 'f7 0.6126348893', 'f8 0.5595181733', 'f9 0.5129922507', 'f10 0.9453313095', 'f11 0.1239122171',
];

test('hash01 is the game\'s hash, value for value', () => {
  for (const line of GOLDEN) {
    const [tag, value] = line.split(' ');
    const i = Number(tag.slice(1));
    assert.equal(site.hash01(0, tag[0] === 'y' ? site.STARFIELD.Y_SALT : site.SHIMMER.SALT, i).toFixed(10), value, line);
  }
});

test('the starfield constants are the game\'s (STAR_COUNT, DRIFT_PX_S, X_STRIDE, SKY_SEED, Y_SALT, COLOR_A, COLOR_B)', () => {
  assert.deepEqual(site.STARFIELD, { COUNT: 110, DRIFT_PX_S: 6, X_STRIDE: 0.618033988749895, SKY_SEED: 0, Y_SALT: 2207, COLOR_A: [140, 217, 166], COLOR_B: [77, 140, 102] });
});

test('the shimmer is the card\'s flicker_at rule: a dip of up to 5%, re-sampled 20 times a second', () => {
  assert.deepEqual(site.SHIMMER, { FULL: 1, DIP: 0.05, SEED: 0, SALT: 77, RATE_HZ: 20 });
  assert.equal(site.shimmer_at(0), site.SHIMMER.FULL - site.SHIMMER.DIP * site.hash01(site.SHIMMER.SEED, site.SHIMMER.SALT, 0));
  assert.equal(site.shimmer_at(1.001), site.shimmer_at(1.049), 'two moments inside one tick agree');
  for (let k = 0; k < 500; k++) {
    const a = site.shimmer_at(k * 0.0137);
    assert.ok(a >= 0.95 - 1e-12 && a <= 1, `shimmer ${a} outside [0.95, 1]`);
  }
});

test('star_positions lays COUNT stars over the view, every 7th bright, x by the stride and y by the hash', () => {
  const S = site.STARFIELD, W = 1280, H = 720;
  const pts = site.star_positions(W, H);
  assert.equal(pts.length, S.COUNT);
  pts.forEach(([x, y, bright], i) => {
    assert.ok(x >= 0 && x < W, `star ${i} x ${x}`);
    assert.ok(y >= 0 && y < H, `star ${i} y ${y}`);
    assert.equal(bright, i % 7 === 0, `star ${i} bright`);
    assert.ok(Math.abs(x - ((i * S.X_STRIDE) % 1) * W) < 1e-9);
    assert.ok(Math.abs(y - site.hash01(S.SKY_SEED, S.Y_SALT, i) * H) < 1e-9);
  });
});

// A canvas double: every 2D call is recorded, every property write kept.
function fakeCanvas() {
  const calls = [], props = {};
  const ctx = new Proxy(props, {
    get: (t, k) => (k in t ? t[k] : (...args) => calls.push([k, ...args])),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  return { canvas: { width: 0, height: 0, getContext: () => ctx }, calls };
}
const fillRects = (calls, from = 0) => calls.slice(from).filter((c) => c[0] === 'fillRect');

test('start draws the stars once, writes no shimmer and starts no loop under reduced motion', () => {
  const { canvas, calls } = fakeCanvas();
  let frames = 0;
  const target = { style: {} };
  site.start({ canvas, targets: [target], reducedMotion: true, raf: () => { frames++; }, now: () => 0, size: () => [1280, 720], dpr: () => 1 });
  assert.equal(canvas.width, 1280); assert.equal(canvas.height, 720);
  assert.equal(fillRects(calls).length, site.STARFIELD.COUNT, 'one fillRect per star');
  fillRects(calls).forEach(([, x, y, w, h], i) => { assert.deepEqual([w, h], i % 7 === 0 ? [2, 2] : [1, 1], `star ${i}: a bright star is 2 px, a dim one 1 px`); });
  assert.equal(frames, 0, 'no animation frame is ever requested');
  assert.equal(target.style.opacity, undefined, 'no shimmer is written without motion');
});

test('start schedules one frame without reduced motion; the frame draws again, writes the shimmer, and keeps the drifting stars in view', () => {
  const { canvas, calls } = fakeCanvas();
  let frame = null, t = 0;
  const target = { style: {} };
  site.start({ canvas, targets: [target], reducedMotion: false, raf: (f) => { frame = f; }, now: () => t, size: () => [1280, 720], dpr: () => 1 });
  assert.equal(typeof frame, 'function');
  const before = calls.length;
  t = 1;
  frame();
  assert.equal(fillRects(calls, before).length, site.STARFIELD.COUNT);
  assert.equal(target.style.opacity, site.shimmer_at(1));
  const later = calls.length;
  t = 1000; // 6000 px of drift on a 1280 px view: the drift must wrap, never leave the view
  frame();
  fillRects(calls, later).forEach(([name, x, y]) => { assert.ok(x >= 0 && x < 1280 && y >= 0 && y < 720, `star at ${x}, ${y} is outside the 1280 x 720 view`); });
});

test('a resized window re-sizes the canvas and spreads the stars over the new width', () => {
  let size = [1280, 720];
  const { canvas, calls } = fakeCanvas();
  const api = site.start({ canvas, targets: [], reducedMotion: true, raf: () => {}, now: () => 0, size: () => size, dpr: () => 2 });
  const before = calls.length;
  size = [390, 844];
  api.resize();
  assert.deepEqual([canvas.width, canvas.height], [780, 1688], 'the backing store follows CSS px x dpr');
  const rects = fillRects(calls, before);
  assert.equal(rects.length, site.STARFIELD.COUNT);
  rects.forEach(([name, x, y]) => { assert.ok(x < 390 && y < 844, `star at ${x}, ${y} is outside the 390 x 844 view`); });
});

test('nothing leaves the page: site.js references no URL', () => {
  const js = readFileSync(new URL('../site.js', import.meta.url), 'utf8');
  assert.deepEqual([...js.matchAll(/\bhttps?:\/\/[^\s"'<>)]+/g)].map((m) => m[0]), []);
});

// --- the menu's descent loop (menu_scene.gd attract_state) and the plume (lander.gd plume_draw), pinned to the game ---

test('attract_state is the game\'s, pose for pose (the Booster)', () => {
  for (const p of MENU.poses) {
    const s = site.attract_state(p.at);
    // Godot keeps a Vector2 in 32 bits, so positions agree to ~1e-4 px, the scalar pose exactly
    assert.ok(Math.abs(s.x - p.x) < 1e-3 && Math.abs(s.y - p.y) < 1e-3, `pos at ${p.at}: ${s.x},${s.y} vs ${p.x},${p.y}`);
    assert.ok(Math.abs(s.angle - p.angle) < 1e-5 && Math.abs(s.throttle - p.throttle) < 1e-5 && Math.abs(s.alpha - p.alpha) < 1e-5, `pose at ${p.at}`);
  }
  assert.ok(Math.abs(site.STILL_AT - 7.1) < 1e-9, "70% of the descent");
});

test('rest_y, the loop\'s constants and the portrait frame', () => {
  assert.equal(site.rest_y(), MENU.rest);
  assert.deepEqual({ ...site.LOOP }, { FADE_IN: 0.8, DESCENT: 9, REST: 2.6, FADE_OUT: 0.7, LOOP: 13.1, ARRIVE: 0.7, LEAN_MAX: 0.4, CRUISE_THR: 0.45, TOUCH_THR: 0.05 });
  assert.equal(site.SCENE.PX_PER_M, site.SCENE.PPM * site.SCENE.CRAFT_SCALE);
  const r = site.attract_state(site.LOOP.FADE_IN + site.LOOP.DESCENT, site.FRAMES.portrait);
  assert.ok(Math.abs(r.x - 390) < 1e-9 && Math.abs(r.y - site.rest_y(1152)) < 1e-9 && r.throttle === 0 && r.alpha === 1);
  const f = site.attract_state(0, site.FRAMES.portrait); // the fade-in begins at the portrait start point
  assert.deepEqual([f.x, f.y, f.alpha], [200, 110, 0]);
});

test('plume_glow and plume_draw are the game\'s, tick for tick', () => {
  for (const [t, g] of MENU.glows) assert.ok(Math.abs(site.plume_glow(t) - g) < 1e-6, `glow ${t}`);
  for (const p of MENU.plumes) {
    const d = site.plume_draw(p.tick, 0.45);
    d.tri.forEach((pt, i) => assert.ok(Math.abs(pt[0] * site.SCENE.PPM - p.tri[i][0]) < 1e-5 && Math.abs(pt[1] * site.SCENE.PPM - p.tri[i][1]) < 1e-5, `tri ${p.tick}`));
    [d.fill, d.edge].forEach((c, k) => c.forEach((v, i) => assert.ok(Math.abs(v - (k ? p.edge : p.fill)[i]) < 6e-4, `colour ${p.tick}`)));
    assert.equal(d.edgeW, p.edgeW);
  }
});

// --- the craft on the page: start() poses it through the loop ---

const fakeEl = () => { const attrs = {}; return { attrs, setAttribute(k, v) { attrs[k] = v; } }; };

test('poseCraft writes the game\'s pose - transform, opacity and plume - and hides the plume at rest', () => {
  const group = fakeEl(), plume = fakeEl();
  site.poseCraft({ group, plume, frame: 'landscape' }, site.STILL_AT, 3);
  assert.equal(group.attrs.transform, 'translate(890 513.03) rotate(0)');
  assert.equal(group.attrs.opacity, '1');
  assert.equal(plume.attrs.visibility, 'visible');
  assert.equal(plume.attrs.points, '-14.4,23.04 14.4,23.04 0,73.32');
  assert.ok(/^rgba\(\d+,\d+,\d+,0\.9\)$/.test(plume.attrs.fill) && /^rgba\(\d+,\d+,\d+,0\.95\)$/.test(plume.attrs.stroke), plume.attrs.fill + ' ' + plume.attrs.stroke);
  site.poseCraft({ group, plume, frame: 'landscape' }, 10, 3);
  assert.equal(group.attrs.transform, 'translate(890 624.06) rotate(0)');
  assert.equal(plume.attrs.visibility, 'hidden');
  site.poseCraft({ group, plume, frame: 'landscape' }, 0.4, 0);
  assert.equal(group.attrs.transform, 'translate(700 110) rotate(-22.92)');
  assert.equal(group.attrs.opacity, '0.5');
  const pg = fakeEl(), pp = fakeEl();
  site.poseCraft({ group: pg, plume: pp, frame: 'portrait' }, 10, 3);
  assert.equal(pg.attrs.transform, 'translate(390 1124.06) rotate(0)');
});

test('start never poses the craft under reduced motion; with motion every frame poses it at the loop\'s time, wrapping', () => {
  const still = fakeEl(), stillPlume = fakeEl();
  site.start({ canvas: fakeCanvas().canvas, targets: [], crafts: [{ group: still, plume: stillPlume, frame: 'landscape' }], reducedMotion: true, raf: () => {}, now: () => 0, size: () => [1280, 720], dpr: () => 1 });
  assert.equal(still.attrs.transform, undefined, 'no pose written without motion');
  const group = fakeEl(), plume = fakeEl(); let frame = null, t = 0;
  site.start({ canvas: fakeCanvas().canvas, targets: [], crafts: [{ group, plume, frame: 'landscape' }], reducedMotion: false, raf: (f) => { frame = f; }, now: () => t, size: () => [1280, 720], dpr: () => 1 });
  t = 7.1; frame();
  assert.equal(group.attrs.transform, 'translate(890 513.03) rotate(0)');
  assert.equal(plume.attrs.points, '-14.4,23.04 14.4,23.04 0,65.53');
  t = 10.5; frame();
  assert.equal(plume.attrs.visibility, 'hidden', 'at rest the engine is off');
  t = 7.1 + 13.1; frame();
  assert.equal(group.attrs.transform, 'translate(890 513.03) rotate(0)', 'the loop wraps');
});
