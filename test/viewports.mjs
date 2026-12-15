// The browser check for the site (spec §8). It loads the page at every
// viewport below from file:// AND over HTTP (a static server this script
// starts itself), and fails - naming the viewport - when the lockup, the tag
// or the line leaves the viewport, the lockup is not centred, the words' ink
// is off the coins' middle (landscape), Michroma did not load, a console
// error or a failed request occurs, anything but the page's own files is
// requested, or the starfield is dark. A separate reduced-motion pass checks
// that the stars still draw and that nothing ever shimmers.
//
// It needs a Playwright-style runner that hands this file a `page`, e.g. the
// browser-automation skill's:
//   node <skill>/browser.mjs about:blank --script test/viewports.mjs
// Screenshots and a viewports.json report go to SITE_SHOTS (default:
// <os tmpdir>/scg-site-shots). Not part of `node --test`: it needs a browser.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WEB = fileURLToPath(new URL('../', import.meta.url)); // the page's folder, trailing separator kept
const SHOTS = process.env.SITE_SHOTS || path.join(os.tmpdir(), 'scg-site-shots');
const VIEWPORTS = [[1440, 900], [1280, 720], [2560, 1080], [844, 390], [390, 844], [820, 1180], [320, 568]];
const REDUCED = [[390, 844], [1440, 900]];
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
};

function serve(dir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const file = path.join(dir, rel === '/' ? 'index.html' : rel);
      if (!file.startsWith(dir) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        res.writeHead(404); res.end(); return;
      }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, base: 'http://127.0.0.1:' + server.address().port + '/' }));
  });
}

// What the page shows right now, read off the DOM and the star canvas.
function measure() {
  const r = (sel) => {
    const b = document.querySelector(sel).getBoundingClientRect();
    return [b.left, b.top, b.right, b.bottom].map((v) => Math.round(v * 100) / 100);
  };
  const cv = document.createElement('canvas').getContext('2d');
  const ink = {};
  for (const el of document.querySelectorAll('.w')) {
    const cs = getComputedStyle(el);
    cv.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    const m = cv.measureText(el.textContent);
    const box = el.getBoundingClientRect();
    const baseline = box.top + (parseFloat(cs.lineHeight) - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
    ink[el.textContent] = [baseline - m.actualBoundingBoxAscent, baseline + m.actualBoundingBoxDescent];
  }
  const canvas = document.getElementById('stars');
  let lit = -1;
  try {
    const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    lit = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) lit++;
  } catch (e) { /* left at -1: unreadable */ }
  return {
    vw: innerWidth, vh: innerHeight, landscape: matchMedia('(orientation: landscape)').matches,
    lock: r('.lockup'), tag: r('.tag'), soon: r('.soon'), coins: r('.coins'), ink,
    fontLoaded: [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Michroma' && f.status === 'loaded'),
    lit, shimmer: document.querySelector('.lockup').style.opacity,
    scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight,
  };
}

async function check(page, base, w, h, reducedMotion) {
  const scheme = base.slice(0, base.indexOf(':'));
  const name = `${scheme} ${w}x${h}${reducedMotion ? ' reduced-motion' : ''}`;
  const failures = [], errors = [], failed = [], requested = [];
  const onConsole = (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); };
  const onPageError = (e) => errors.push('pageerror: ' + e.message);
  const onRequest = (r) => requested.push(r.url());
  const onFailed = (r) => failed.push(r.url().split('/').pop() + ' ' + ((r.failure() || {}).errorText || ''));
  const onResponse = (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url()); };
  page.on('console', onConsole); page.on('pageerror', onPageError); page.on('request', onRequest);
  page.on('requestfailed', onFailed); page.on('response', onResponse);
  let g;
  try {
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ reducedMotion: reducedMotion ? 'reduce' : 'no-preference' });
    await page.goto(base + 'index.html');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(700);
    g = await page.evaluate(measure);
    const shot = `${scheme}-${w}x${h}${reducedMotion ? '-reduced' : ''}.png`;
    await page.screenshot({ path: path.join(SHOTS, shot) });
    const inside = (b, m) => b[0] >= m && b[1] >= m && b[2] <= g.vw - m && b[3] <= g.vh - m;
    for (const [label, b] of [['lockup', g.lock], ['tag', g.tag], ['line', g.soon]]) {
      if (!inside(b, 4)) failures.push(`${name}: the ${label} leaves the viewport (${b.join(', ')})`);
    }
    const dx = (g.lock[0] + g.lock[2]) / 2 - g.vw / 2;
    if (Math.abs(dx) > 1) failures.push(`${name}: the lockup is off centre by ${dx.toFixed(2)} px`);
    const dy = (g.lock[1] + g.soon[3]) / 2 - g.vh / 2;
    if (Math.abs(dy) > 1) failures.push(`${name}: the block is off centre vertically by ${dy.toFixed(2)} px`);
    let inkDy = null;
    if (g.landscape) {
      inkDy = (g.ink.SMALL[0] + g.ink.CHANGE[1]) / 2 - (g.coins[1] + g.coins[3]) / 2;
      if (Math.abs(inkDy) > 1) failures.push(`${name}: the words' ink is ${inkDy.toFixed(2)} px off the coins' middle`);
    }
    if (!g.fontLoaded) failures.push(`${name}: Michroma did not load`);
    if (errors.length) failures.push(`${name}: console errors: ${errors.join(' | ')}`);
    if (failed.length) failures.push(`${name}: failed requests: ${failed.join(' | ')}`);
    const outside = requested.filter((u) => !u.startsWith(base));
    if (outside.length) failures.push(`${name}: requests outside the page: ${outside.join(' | ')}`);
    if (g.lit <= 50) failures.push(`${name}: the starfield is dark (${g.lit} lit pixels)`);
    if (reducedMotion && g.shimmer !== '') failures.push(`${name}: the shimmer is written under reduced motion ("${g.shimmer}")`);
    if (!reducedMotion && g.shimmer === '') failures.push(`${name}: the shimmer never started`);
    return { name, ok: failures.length === 0, failures, shot, inkDy, lit: g.lit,
      margins: { left: g.lock[0], right: g.vw - g.lock[2], top: g.lock[1], bottom: g.vh - g.soon[3] } };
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
      for (const [w, h] of VIEWPORTS) results.push(await check(page, base, w, h, false));
    }
    for (const base of [file, httpBase]) {
      for (const [w, h] of REDUCED) results.push(await check(page, base, w, h, true));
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
