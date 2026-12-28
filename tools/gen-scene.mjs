// Generates the scene's SVG - the main menu's terrain, pad and the Booster in its still
// pose - from the game's own formulas, for pasting into index.html:
//   node tools/gen-scene.mjs landscape   (or portrait)
// Sources (game-01 / lunar-lander): scripts/pages/menu_scene.gd (ground_y, ridge_y, GROUND_Y,
// PAD_X0/X1/MULT, COLOR_*, CRAFT_SCALE), scripts/sim/lander.gd (the Booster's constants, PPM,
// LINE_W, PLUME_EDGE_W), ported here; the loop and the plume come from ../site.js. The tests
// pin every number to what the game printed (test/menu_scene.golden). If the game changes,
// change the constants below and re-run, then re-paste.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const site = require(fileURLToPath(new URL('../site.js', import.meta.url)));

// Each composition's design box. Landscape is the menu's own 1280-wide scene (the game's
// design rect is 720 tall; the site's box carries the rock to 800). Portrait is the site's:
// 800 wide, the pad centred, the surface near the bottom.
export const DESIGN = Object.freeze({
  landscape: Object.freeze({ W: 1280, H: 800, PAD_X0: 830, PAD_X1: 950, GROUND_Y: 652 }),
  portrait: Object.freeze({ W: 800, H: 1280, PAD_X0: 340, PAD_X1: 460, GROUND_Y: 1152 }),
});
// menu_scene.gd COLOR_*, a game Color(r, g, b, a) as CSS; lander.gd's Booster ink.
export const COLORS = Object.freeze({
  GROUND: 'rgba(153,255,179,.9)', RIDGE: 'rgba(77,140,102,.55)', RIDGE_FILL: 'rgb(4,9,6)',
  PAD: '#DEFAE6', BOOSTER: 'rgb(240,245,255)',
});
const STEP = 8, SHOULDER = 40, RIDGE_LIFT = 70; // menu_scene.gd: the sample step, the pad's eased shoulders, the ridge's mean height

export const fmt = (v) => String(Math.round(v * 100) / 100); // two decimals, no trailing zeros
const clamp = (v) => Math.min(1, Math.max(0, v));
const rgba = (c) => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${c[3]})`;

// menu_scene.gd ground_y: a few incommensurate sines, flattened exactly onto GROUND_Y across
// the pad with short eased shoulders.
export function ground_y(x, d = DESIGN.landscape) {
  const h = 14 * Math.sin(x * 0.011 + 0.6) + 8 * Math.sin(x * 0.027 + 2.1) + 4 * Math.sin(x * 0.061 + 4.0);
  let w;
  if (x >= d.PAD_X0 && x <= d.PAD_X1) w = 1;
  else if (x < d.PAD_X0) w = clamp(1 - (d.PAD_X0 - x) / SHOULDER);
  else w = clamp(1 - (x - d.PAD_X1) / SHOULDER);
  w = w * w * (3 - 2 * w);
  return (d.GROUND_Y + h) * (1 - w) + d.GROUND_Y * w;
}

// menu_scene.gd ridge_y: the far ridge, taller and slower.
export function ridge_y(x, d = DESIGN.landscape) {
  return d.GROUND_Y - RIDGE_LIFT + 34 * Math.sin(x * 0.006 + 1.3) + 18 * Math.sin(x * 0.017 + 0.2) + 6 * Math.sin(x * 0.043 + 3.3);
}

const line = (f, d) => { let s = ''; for (let x = 0; x <= d.W + STEP; x += STEP) s += (x ? ' L' : 'M') + x + ' ' + fmt(f(x, d)); return s; };

// The surface lines as SVG path data (every 8 px, 0 to W + 8) and their fills down to the bottom.
export function terrainPaths(d) {
  const ridge = line(ridge_y, d), ground = line(ground_y, d);
  const close = ` L${d.W + STEP} ${d.H} L0 ${d.H} Z`;
  return { ridge, ground, ridgeFill: ridge + close, groundFill: ground + close };
}

const DY = site.SCENE.BOOSTER_DY; // the booster's drawn frame hangs BOOSTER_PIVOT_Y above its anatomical one
const shift = (pts) => pts.map(([x, y]) => [x, y + DY]);

// lander.gd's Booster constants in metres, in art_polylines()'s order, every y shifted by DY.
export function boosterPolylines() {
  return [
    ['BOOSTER_BODY', [[-0.42, -2.9], [0.42, -2.9], [0.42, 0], [-0.42, 0], [-0.42, -2.9]]],
    ['BOOSTER_BAND', [[-0.42, -1.85], [0.42, -1.85]]],
    ['BOOSTER_BAND2', [[-0.42, -1.55], [0.42, -1.55]]],
    ['BOOSTER_SKIRT', [[-0.42, 0], [0.42, 0], [0.42, 0.7], [-0.42, 0.7], [-0.42, 0]]],
    ['BOOSTER_OCTA', [[-0.42, -0.25], [0.42, -0.25]]],
    ['BOOSTER_FIN_L', [[-0.42, -2.45], [-0.9, -2.45]]],
    ['BOOSTER_FIN_R', [[0.42, -2.45], [0.9, -2.45]]],
    ['NOZZLE', [[-0.3, 0.7], [-0.34, 0.95], [-0.5, 1.5], [0.5, 1.5], [0.34, 0.95], [0.3, 0.7]]],
    ['BOOSTER_LEG_L', [[-0.42, 0.7], [-1.45, 1.55]]],
    ['BOOSTER_STRUT_L', [[-0.42, 0.35], [-0.935, 1.125]]],
    ['PAD_L', [[-1.65, 1.55], [-1.25, 1.55]]],
    ['BOOSTER_LEG_R', [[0.42, 0.7], [1.45, 1.55]]],
    ['BOOSTER_STRUT_R', [[0.42, 0.35], [0.935, 1.125]]],
    ['PAD_R', [[1.25, 1.55], [1.65, 1.55]]],
  ].map(([name, pts]) => ({ name, pts: shift(pts) }));
}

// The craft at a pose (site.attract_state) and a plume tick, in the composition `d`: the
// plume under the hull, the hull's 14 polylines over it, at the menu's craft scale.
export function craftMarkup(pose, tick, d = DESIGN.landscape) {
  const PX = site.SCENE.PX_PER_M;
  const name = d === DESIGN.portrait ? 'portrait' : 'landscape';
  const plume = site.plume_draw(tick, pose.throttle);
  const points = (pts) => pts.map(([x, y]) => `${fmt(x * PX)},${fmt(y * PX)}`).join(' ');
  const lines = boosterPolylines().map((p) => `<polyline data-part="${p.name}" points="${points(p.pts)}"/>`).join('');
  return `<g class="craft" data-frame="${name}" transform="translate(${fmt(pose.x)} ${fmt(pose.y)}) rotate(${fmt(pose.angle * 180 / Math.PI)})" opacity="${fmt(pose.alpha)}">` +
    `<polygon class="plume" points="${points(shift(plume.tri))}" fill="${rgba(plume.fill)}" stroke="${rgba(plume.edge)}" stroke-width="${fmt(site.SCENE.PLUME_EDGE_W * site.SCENE.CRAFT_SCALE)}" stroke-linejoin="round" visibility="${pose.throttle > 0.02 ? 'visible' : 'hidden'}"/>` +
    `<g fill="none" stroke="${COLORS.BOOSTER}" stroke-width="${fmt(2 * site.SCENE.CRAFT_SCALE)}" stroke-linejoin="round" stroke-linecap="round">${lines}</g></g>`;
}

// One scene's inner markup: the far ridge, the surface, the pad with its x5, the craft at the
// still pose (what the page shows before any script runs and under "reduce motion").
export function sceneMarkup(frame) {
  const d = DESIGN[frame], t = terrainPaths(d), cx = (d.PAD_X0 + d.PAD_X1) / 2, y = d.GROUND_Y;
  return `<path data-part="ridgeFill" d="${t.ridgeFill}" fill="${COLORS.RIDGE_FILL}"/>` +
    `<path data-part="ridge" d="${t.ridge}" fill="none" stroke="${COLORS.RIDGE}" stroke-width="1.5" stroke-linejoin="round"/>` +
    `<path data-part="groundFill" d="${t.groundFill}" fill="#000"/>` +
    `<path data-part="ground" d="${t.ground}" fill="none" stroke="${COLORS.GROUND}" stroke-width="2" stroke-linejoin="round"/>` +
    `<g data-part="pad"><line x1="${d.PAD_X0}" y1="${y}" x2="${d.PAD_X1}" y2="${y}" stroke="${COLORS.PAD}" stroke-width="4"/>` +
    `<line x1="${d.PAD_X0}" y1="${y - 6}" x2="${d.PAD_X0}" y2="${y + 2}" stroke="${COLORS.PAD}" stroke-width="2"/>` +
    `<line x1="${d.PAD_X1}" y1="${y - 6}" x2="${d.PAD_X1}" y2="${y + 2}" stroke="${COLORS.PAD}" stroke-width="2"/>` +
    `<text x="${cx}" y="${y + 28}" text-anchor="middle" font-family="Michroma,system-ui,sans-serif" font-size="13" letter-spacing="2" fill="${COLORS.PAD}">x5</text></g>` +
    craftMarkup(site.attract_state(site.STILL_AT, frame), 3, d);
}

export function sceneSvg(frame) {
  const d = DESIGN[frame];
  return `<svg class="scene" data-frame="${frame}" viewBox="0 0 ${d.W} ${d.H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${sceneMarkup(frame)}</svg>`;
}

// A scene wrapped in its markers for index.html, and the page with every marked scene replaced
// by the current block - so the scene can be regenerated when the game changes:
//   node tools/gen-scene.mjs --write
export function sceneBlock(frame) {
  return `<!-- scene:${frame}: tools/gen-scene.mjs, from the game's menu_scene.gd and lander.gd -->\n${sceneSvg(frame)}\n<!-- /scene:${frame} -->`;
}
export function inject(html) {
  return Object.keys(DESIGN).reduce((out, frame) => out.replace(new RegExp(`<!-- scene:${frame}[^>]*-->\\n?[\\s\\S]*?<!-- /scene:${frame} -->`), () => sceneBlock(frame)), html);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === '--write') {
    const page = fileURLToPath(new URL('../index.html', import.meta.url));
    const before = fs.readFileSync(page, 'utf8'), after = inject(before);
    fs.writeFileSync(page, after);
    process.stdout.write(JSON.stringify({ wrote: page, changed: before !== after, bytes: after.length }) + '\n');
  } else {
    const frame = process.argv[2] || 'landscape';
    if (!DESIGN[frame]) throw new Error('usage: node tools/gen-scene.mjs [landscape|portrait|--write]');
    process.stdout.write(sceneSvg(frame) + '\n');
  }
}
