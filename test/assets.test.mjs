// The derived assets and the golden fixture: what tools/render-earth.mjs and
// test/menu_scene_probe.gd produced on 2026-12-28. Run from the repo root:
// node --test "test/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GOLDEN } from './golden.mjs';

test('the golden fixture is the probe\'s output, complete', () => {
  assert.equal(GOLDEN.ground.size, 162); assert.equal(GOLDEN.ridge.size, 162);
  assert.equal(GOLDEN.consts['menu.LOOP'], 13.1); assert.equal(GOLDEN.consts['lander.PPM'], 12);
  assert.deepEqual(GOLDEN.pad, [890, 652]); assert.equal(GOLDEN.rest, 624.064);
  assert.deepEqual(GOLDEN.start, [700, 110]);
  assert.equal(GOLDEN.poses.length, 12); assert.equal(Object.keys(GOLDEN.polys).length, 14);
  assert.deepEqual(GOLDEN.colors['lander.BOOSTER'], [0.94, 0.96, 1, 1]);
  assert.deepEqual(GOLDEN.colors['menu.COLOR_GROUND'], [0.6, 1, 0.7, 0.9]);
  assert.equal(GOLDEN.plumes.length, 9); assert.equal(GOLDEN.glows.size, 9);
  assert.equal(GOLDEN.consts['menu.FADE_IN'] + GOLDEN.consts['menu.DESCENT'] + GOLDEN.consts['menu.REST'] + GOLDEN.consts['menu.FADE_OUT'], GOLDEN.consts['menu.LOOP']);
});

test('img/earth.webp is a WebP of 256 px square and under 30 KB', () => {
  const b = readFileSync(new URL('../img/earth.webp', import.meta.url));
  assert.equal(b.toString('ascii', 0, 4), 'RIFF'); assert.equal(b.toString('ascii', 8, 12), 'WEBP');
  assert.ok(b.length < 30 * 1024, b.length + ' bytes');
  // RIFF size WEBP fourcc chunk-size data. Chrome writes a VP8X extended header first (an
  // ICC profile follows): flags, 3 reserved bytes, then canvas width-1 and height-1 as 24-bit
  // little-endian at 24 and 27. A bare VP8 (lossy) frame carries 14-bit width and height at
  // 26 and 28; a VP8L (lossless) chunk packs width-1 and height-1 as 14-bit fields from 21.
  const fourcc = b.toString('ascii', 12, 16);
  let w, h;
  if (fourcc === 'VP8X') { w = 1 + b.readUIntLE(24, 3); h = 1 + b.readUIntLE(27, 3); }
  else if (fourcc === 'VP8L') { const bits = b.readUIntLE(21, 4); w = 1 + (bits & 0x3fff); h = 1 + ((bits >>> 14) & 0x3fff); }
  else { assert.equal(fourcc, 'VP8'); w = b.readUInt16LE(26) & 0x3fff; h = b.readUInt16LE(28) & 0x3fff; }
  assert.deepEqual([w, h], [256, 256]);
});
