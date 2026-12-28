// The browser check for the site (spec 2026-12-28-studio-site-design.md, §5.6). It loads the
// home page at every viewport below from file:// AND over HTTP (a static server this script
// starts itself), and the privacy page at the same seven; plus a reduced-motion pass on the
// home page at two of them from both. It fails - naming the pass - when a part of the first
// screen leaves the viewport, the pad or the still craft is cropped away, the game block
// reaches the surface line, the horizon does not span the width, anything scrolls sideways,
// Michroma did not load, a console error or a failed request occurs, anything but the page's
// own files is requested, the starfield is dark, or motion runs where it must not (and does
// not run where it must). The still craft is measured under "reduce motion"; the flying one
// is measured once the loop reaches its rest on the pad, waited for by pose, not by a delay.
//
// It needs a Playwright-style runner that hands this file a `page`, e.g. the
// browser-automation skill's:
//   node <skill>/browser.mjs about:blank --script test/viewports.mjs
// Screenshots and a viewports.json report go to SITE_SHOTS (default: <os tmpdir>/scg-site-shots).
// Not part of `node --test`: it needs a browser.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WEB = fileURLToPath(new URL('../', import.meta.url)); // the pages' folder, trailing separator kept
const SHOTS = process.env.SITE_SHOTS || path.join(os.tmpdir(), 'scg-site-shots');
// SITE_VIEWPORTS=1280x720,390x844 narrows the run to those; SITE_REDUCED_ONLY=1 runs only the still-pose passes.
const parse = (s, fallback) => (s ? s.split(',').map((v) => v.split('x').map(Number)) : fallback);
const VIEWPORTS = parse(process.env.SITE_VIEWPORTS, [[1440, 900], [1280, 720], [2560, 1080], [844, 390], [390, 844], [820, 1180], [320, 568], [568, 320], [1280, 501]]);
const REDUCED = VIEWPORTS; // the still pose is measured at every viewport - it is the pose that can crop
const REDUCED_ONLY = process.env.SITE_REDUCED_ONLY === '1';
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.webp': 'image/webp',
};
// The loop's rest pose, as site.js writes it (the game's attract_state at rest, pinned to
// test/menu_scene.golden by motion.test.mjs), per composition; and the loop's length.
const site = createRequire(import.meta.url)(fileURLToPath(new URL('../site.js', import.meta.url)));
const fmt = (v) => String(Math.round(v * 100) / 100);
const pose = (s) => `translate(${fmt(s.x)} ${fmt(s.y)}) rotate(${fmt(s.angle * 180 / Math.PI)})`;
const REST = { landscape: pose(site.attract_state(10, 'landscape')), portrait: pose(site.attract_state(10, 'portrait')) };
const LOOP_S = site.LOOP.LOOP;

// A static server on a loopback port Chrome will open (0 can land on one of its blocked
// "unsafe" ports, such as 6697): a random port from 30000 up, retried if taken.
function serve(dir) {
  return new Promise((resolve, reject) => {
    const handler = (req, res) => {
      const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const file = path.join(dir, rel === '/' ? 'index.html' : rel);
      if (!file.startsWith(dir) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        res.writeHead(404); res.end(); return;
      }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    };
    let tries = 0;
    const attempt = () => {
      const port = 30000 + Math.floor(Math.random() * 30000);
      const server = http.createServer(handler);
      server.once('error', (e) => { if (e.code === 'EADDRINUSE' && tries++ < 20) attempt(); else reject(e); });
      server.listen(port, '127.0.0.1', () => resolve({ server, base: 'http://127.0.0.1:' + port + '/' }));
    };
    attempt();
  });
}

// What the page shows right now, read off the DOM and the star canvas.
function measure() {
  const box = (sel) => {
    const e = [...document.querySelectorAll(sel)].find((x) => getComputedStyle(x).display !== 'none');
    if (!e) return null;
    const b = e.getBoundingClientRect();
    return [b.left, b.top, b.right, b.bottom].map((v) => Math.round(v * 100) / 100);
  };
  const canvas = document.getElementById('stars');
  let lit = -1;
  try {
    const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    lit = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) lit++;
  } catch (e) { /* left at -1: unreadable */ }
  const scene = [...document.querySelectorAll('.scene')].find((x) => getComputedStyle(x).display !== 'none');
  let craft = null, transform = null, pad = null, groundTop = null, frame = null;
  if (scene) {
    frame = scene.getAttribute('data-frame');
    const g = scene.querySelector('.craft'), b = g.getBBox(), m = g.getScreenCTM();
    const tl = new DOMPoint(b.x, b.y).matrixTransform(m), br = new DOMPoint(b.x + b.width, b.y + b.height).matrixTransform(m);
    craft = [tl.x, tl.y, br.x, br.y].map((v) => Math.round(v * 100) / 100);
    transform = g.getAttribute('transform');
    const p = scene.querySelector('[data-part="pad"] line').getBoundingClientRect();
    pad = [p.left, p.top, p.right, p.bottom].map((v) => Math.round(v * 100) / 100);
    groundTop = Math.round(scene.querySelector('[data-part="ground"]').getBoundingClientRect().top * 100) / 100;
  }
  const mast = document.querySelector('.mast a');
  return {
    vw: innerWidth, vh: innerHeight, landscape: matchMedia('(orientation: landscape)').matches,
    lock: box('.mast .lockup'), tag: box('.tag'), title: box('.title'), pitch: box('.pitch'), btn: box('.btn'), earth: box('.earth'),
    game: box('.game'), doc: box('.doc'), craft, transform, pad, groundTop, frame,
    fontLoaded: [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Michroma' && f.status === 'loaded'),
    lit, shimmer: document.querySelector('.mast .lockup').style.opacity,
    scrollW: document.documentElement.scrollWidth,
    mastHref: mast ? mast.getAttribute('href') : null,
  };
}

async function check(page, base, name, w, h, reducedMotion) {
  const scheme = base.slice(0, base.indexOf(':'));
  const label = `${scheme} ${name} ${w}x${h}${reducedMotion ? ' reduced-motion' : ''}`;
  const failures = [], errors = [], failed = [], requested = [];
  const onConsole = (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); };
  const onPageError = (e) => errors.push('pageerror: ' + e.message);
  const onRequest = (r) => requested.push(r.url());
  const onFailed = (r) => failed.push(r.url().split('/').pop() + ' ' + ((r.failure() || {}).errorText || ''));
  const onResponse = (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url()); };
  page.on('console', onConsole); page.on('pageerror', onPageError); page.on('request', onRequest);
  page.on('requestfailed', onFailed); page.on('response', onResponse);
  let g, g2 = null;
  try {
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ reducedMotion: reducedMotion ? 'reduce' : 'no-preference' });
    await page.goto(base + name);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(700);
    g = await page.evaluate(measure);
    const shot = `${scheme}-${name.replace('.html', '')}-${w}x${h}${reducedMotion ? '-reduced' : ''}.png`;
    await page.screenshot({ path: path.join(SHOTS, shot) });
    const inside = (b, m) => b && b[0] >= m && b[1] >= m && b[2] <= g.vw - m && b[3] <= g.vh - m;
    if (g.scrollW !== g.vw) failures.push(`${label}: the page scrolls sideways (scrollWidth ${g.scrollW} > ${g.vw})`);
    if (!g.fontLoaded) failures.push(`${label}: Michroma did not load`);
    if (errors.length) failures.push(`${label}: console errors: ${errors.join(' | ')}`);
    if (failed.length) failures.push(`${label}: failed requests: ${failed.join(' | ')}`);
    const outside = requested.filter((u) => !u.startsWith(base));
    if (outside.length) failures.push(`${label}: requests outside the page: ${outside.join(' | ')}`);
    if (name === 'index.html') {
      for (const [part, b] of [['lockup', g.lock], ['tag', g.tag], ['title', g.title], ['pitch', g.pitch], ['button', g.btn], ['Earth', g.earth]]) {
        if (!inside(b, 4)) failures.push(`${label}: the ${part} leaves the viewport (${b && b.join(', ')})`);
      }
      if (!g.pad || g.pad[0] < 0 || g.pad[2] > g.vw || g.pad[3] > g.vh) failures.push(`${label}: the pad is cropped (${g.pad && g.pad.join(', ')})`);
      if (g.lit <= 50) failures.push(`${label}: the starfield is dark (${g.lit} lit pixels)`);
      if (reducedMotion) {
        // the still pose, baked into the markup: in frame, and never moved
        if (!inside(g.craft, 0)) failures.push(`${label}: the still craft is cropped (${g.craft && g.craft.join(', ')})`);
        await page.waitForTimeout(600);
        g2 = await page.evaluate(measure);
        if (g2.transform !== g.transform) failures.push(`${label}: the craft moved under reduced motion ("${g.transform}" -> "${g2.transform}")`);
        if (g.shimmer !== '') failures.push(`${label}: the shimmer is written under reduced motion ("${g.shimmer}")`);
      } else {
        if (g.shimmer === '') failures.push(`${label}: the shimmer never started`);
        await page.waitForTimeout(600);
        g2 = await page.evaluate(measure);
        if (g2.transform === g.transform) failures.push(`${label}: the craft never moved ("${g.transform}")`);
        // the flying craft, measured at its rest on the pad - waited for by pose
        const rest = REST[g.frame];
        try {
          await page.waitForFunction((rest) => [...document.querySelectorAll('.scene')].some((s) => getComputedStyle(s).display !== 'none' && s.querySelector('.craft').getAttribute('transform') === rest), rest, { timeout: LOOP_S * 1000 + 3000 });
        } catch (e) { failures.push(`${label}: the craft never reached its rest "${rest}"`); }
        g2 = await page.evaluate(measure);
        if (!inside(g2.craft, 0)) failures.push(`${label}: the resting craft is cropped (${g2.craft && g2.craft.join(', ')})`);
      }
      if (g.game && g.groundTop !== null && g.game[3] > g.groundTop) failures.push(`${label}: the game block reaches the surface line (${g.game[3]} > ${g.groundTop})`);
    } else {
      if (!g.doc || g.doc[2] > g.vw) failures.push(`${label}: the document is wider than the viewport (${g.doc && g.doc.join(', ')})`);
      if (g.mastHref !== 'index.html') failures.push(`${label}: the masthead does not link home to index.html ("${g.mastHref}")`);
    }
    return { label, ok: failures.length === 0, failures, shot, frame: g.frame, craft: g.craft, groundTop: g.groundTop,
      margins: g.game ? { left: g.game[0], top: g.game[1], right: g.vw - g.game[2], bottomToGround: g.groundTop !== null ? g.groundTop - g.game[3] : null } : null };
  } finally {
    page.removeListener('console', onConsole); page.removeListener('pageerror', onPageError);
    page.removeListener('request', onRequest); page.removeListener('requestfailed', onFailed);
    page.removeListener('response', onResponse);
  }
}

export default async function run(page) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const file = pathToFileURL(WEB).href;
  const { server, base: httpBase } = await serve(WEB);
  const results = [];
  try {
    for (const base of [file, httpBase]) {
      if (!REDUCED_ONLY) {
        for (const [w, h] of VIEWPORTS) results.push(await check(page, base, 'index.html', w, h, false));
        for (const [w, h] of VIEWPORTS) results.push(await check(page, base, 'privacy.html', w, h, false));
      }
      for (const [w, h] of REDUCED) results.push(await check(page, base, 'index.html', w, h, true));
    }
  } finally {
    server.close();
  }
  const failures = results.flatMap((r) => r.failures);
  const report = { ok: failures.length === 0, passes: results.length, failed: results.filter((r) => !r.ok).length, shots: SHOTS, results };
  fs.writeFileSync(path.join(SHOTS, 'viewports.json'), JSON.stringify(report, null, 1));
  if (failures.length) throw new Error(`viewports: ${failures.length} failure(s)\n  - ${failures.join('\n  - ')}`);
  return { ok: true, passes: results.length, shots: SHOTS };
}
