// tools/gen-scene.mjs - the scene's SVG, generated from the game's own formulas. The terrain
// and the craft are pinned here to what the game printed (test/menu_scene.golden) and to the
// loop in site.js. Run from the repo root: node --test "test/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { GOLDEN } from './golden.mjs';
import * as gen from '../tools/gen-scene.mjs';

const require = createRequire(import.meta.url);
const site = require(fileURLToPath(new URL('../site.js', import.meta.url)));

test('the terrain formulas are the game\'s, sample for sample', () => {
  for (const [x, y] of GOLDEN.ground) assert.ok(Math.abs(gen.ground_y(x) - y) < 1e-6, `ground ${x}`);
  for (const [x, y] of GOLDEN.ridge) assert.ok(Math.abs(gen.ridge_y(x) - y) < 1e-6, `ridge ${x}`);
  assert.equal(gen.ground_y(830), 652); assert.equal(gen.ground_y(890), 652); assert.equal(gen.ground_y(950), 652); // flat across the pad
});

test('the terrain paths sample every 8 px from 0 to the width + 8 and close to the bottom', () => {
  const t = gen.terrainPaths(gen.DESIGN.landscape);
  assert.ok(t.ridge.startsWith('M0 ') && t.ridge.endsWith(' L1288 ' + gen.fmt(gen.ridge_y(1288))), t.ridge.slice(-24));
  assert.ok(t.ground.startsWith('M0 ') && t.ground.endsWith(' L1288 ' + gen.fmt(gen.ground_y(1288))), t.ground.slice(-24));
  assert.equal(t.ridge.split(' L').length, 162); assert.equal(t.ground.split(' L').length, 162); // 0..1288 step 8: 162 points
  assert.ok(t.ridgeFill.startsWith(t.ridge) && t.ridgeFill.endsWith(' L1288 800 L0 800 Z'));
  assert.ok(t.groundFill.startsWith(t.ground) && t.groundFill.endsWith(' L1288 800 L0 800 Z'));
  const p = gen.terrainPaths(gen.DESIGN.portrait);
  assert.ok(p.ground.endsWith(' L808 ' + gen.fmt(gen.ground_y(808, gen.DESIGN.portrait))) && p.groundFill.endsWith(' L808 1280 L0 1280 Z'));
  assert.equal(gen.ground_y(400, gen.DESIGN.portrait), 1152);
});

test('the Booster\'s line art is the game\'s: 14 polylines in the menu\'s order, in metres', () => {
  const polys = gen.boosterPolylines();
  assert.deepEqual(polys.map((p) => p.name), Object.keys(GOLDEN.polys));
  for (const p of polys) {
    assert.equal(p.pts.length, GOLDEN.polys[p.name].length, p.name);
    p.pts.forEach(([x, y], i) => assert.ok(Math.abs(x - GOLDEN.polys[p.name][i][0]) < 1e-6 && Math.abs(y - GOLDEN.polys[p.name][i][1]) < 1e-6, `${p.name}[${i}]`));
  }
});

test('the craft markup bakes a pose: the still pose with its plume, the rest pose without', () => {
  const g = gen.craftMarkup(site.attract_state(site.STILL_AT), 3, gen.DESIGN.landscape);
  assert.ok(g.startsWith('<g class="craft" data-frame="landscape" transform="translate(889.45 443.11) rotate(-0.47)" opacity="1">'), g.slice(0, 140));
  assert.ok(g.includes('<polygon class="plume" points="-14.4,23.04 14.4,23.04 0,85.19" fill="rgba(61,244,110,0.9)" stroke="rgba(176,244,200,0.95)" stroke-width="6" stroke-linejoin="round" visibility="visible"/>'), g.slice(140, 420));
  assert.equal((g.match(/<polyline /g) || []).length, 14);
  assert.ok(g.includes('<polyline data-part="BOOSTER_BODY" points="-12.1,-103.68 12.1,-103.68 12.1,-20.16 -12.1,-20.16 -12.1,-103.68"/>'), 'the hull at 28.8 px per metre, shifted by -0.7 m');
  assert.ok(g.includes('stroke="rgb(240,245,255)" stroke-width="4.8"'));
  const rest = gen.craftMarkup(site.attract_state(10), 3, gen.DESIGN.landscape);
  assert.ok(rest.includes('transform="translate(890 624.06) rotate(0)"') && rest.includes('visibility="hidden"'));
  const fade = gen.craftMarkup(site.attract_state(0.4), 0, gen.DESIGN.landscape);
  assert.ok(fade.includes('transform="translate(700 110) rotate(-22.92)" opacity="0.5"'));
});

test('the scene svg carries the terrain, the pad, the x5 label and the still pose, per composition', () => {
  const l = gen.sceneSvg('landscape');
  assert.ok(l.startsWith('<svg class="scene" data-frame="landscape" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">'));
  const t = gen.terrainPaths(gen.DESIGN.landscape);
  assert.ok(l.includes(`<path data-part="ridgeFill" d="${t.ridgeFill}" fill="${gen.COLORS.RIDGE_FILL}"/>`));
  assert.ok(l.includes(`<path data-part="ridge" d="${t.ridge}" fill="none" stroke="${gen.COLORS.RIDGE}" stroke-width="1.5" stroke-linejoin="round"/>`));
  assert.ok(l.includes(`<path data-part="groundFill" d="${t.groundFill}" fill="#000"/>`));
  assert.ok(l.includes(`<path data-part="ground" d="${t.ground}" fill="none" stroke="${gen.COLORS.GROUND}" stroke-width="2" stroke-linejoin="round"/>`));
  assert.ok(l.includes('<g data-part="pad"><line x1="830" y1="652" x2="950" y2="652" stroke="#DEFAE6" stroke-width="4"/><line x1="830" y1="646" x2="830" y2="654" stroke="#DEFAE6" stroke-width="2"/><line x1="950" y1="646" x2="950" y2="654" stroke="#DEFAE6" stroke-width="2"/><text x="890" y="680" text-anchor="middle" font-family="Michroma,system-ui,sans-serif" font-size="13" letter-spacing="2" fill="#DEFAE6">x5</text></g>'));
  assert.ok(l.includes('data-frame="landscape" transform="translate(889.45 443.11)') && l.endsWith('</g></svg>'));
  const p = gen.sceneSvg('portrait');
  assert.ok(p.startsWith('<svg class="scene" data-frame="portrait" viewBox="0 0 800 1280"'));
  assert.ok(p.includes('<line x1="340" y1="1152" x2="460" y2="1152"') && p.includes('<text x="400" y="1180"'));
  assert.ok(p.includes('data-frame="portrait" transform="translate(389.45 767.11) rotate(-0.47)"'));
});

test('sceneBlock wraps a scene in its markers and inject replaces a page\'s marked scenes in place', () => {
  const block = gen.sceneBlock('landscape');
  assert.ok(block.startsWith('<!-- scene:landscape') && block.endsWith('<!-- /scene:landscape -->') && block.includes(gen.sceneSvg('landscape')));
  const page = '<body>\n<!-- scene:landscape: tools/gen-scene.mjs -->\nold\n<!-- /scene:landscape -->\n<p>x</p>\n<!-- /scene:portrait -->\n<!-- /scene:landscape -->\n';
  const out = gen.inject(page);
  assert.ok(out.includes(gen.sceneBlock('landscape')) && !out.includes('old') && out.includes('<p>x</p>'));
  assert.equal((out.match(/<!-- \/scene:landscape -->/g) || []).length, 2, 'a page without a portrait block keeps its stray markers');
  const both = gen.inject('<main>\n<!-- scene:landscape -->\n<!-- /scene:landscape -->\n<!-- scene:portrait -->\n<!-- /scene:portrait -->\n</main>');
  assert.ok(both.includes(gen.sceneBlock('portrait')) && (both.match(/<svg class="scene"/g) || []).length === 2);
});
