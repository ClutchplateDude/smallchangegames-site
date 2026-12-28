// The pages as sources: the lockup, the CSS pins, the scene in the page, the words, the
// links, the one outbound URL. Run from the repo root: node --test "test/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import * as gen from '../tools/gen-scene.mjs';
import { GOLDEN } from './golden.mjs';

const require = createRequire(import.meta.url);
const site = require(fileURLToPath(new URL('../site.js', import.meta.url)));
const file = (p) => new URL('../' + p, import.meta.url);
const read = (p) => readFileSync(file(p), 'utf8');
const html = read('index.html'), css = read('styles.css');
const priv = existsSync(file('privacy.html')) ? read('privacy.html') : '';
const text = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&copy;/g, '©').replace(/&middot;/g, '·').replace(/&amp;/g, '&').replace(/&rsquo;/g, '’').replace(/&ldquo;/g, '“').replace(/&rdquo;/g, '”').replace(/\s+/g, ' ').trim();
// <circle cx cy r [fill="none"] stroke-width> -> [cx, cy, r, stroke-width, 'fill' | 'none']
const circles = (svg) => [...svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"([^>]*)\/>/g)]
  .map((m) => [Number(m[1]), Number(m[2]), Number(m[3]), /stroke-width="([\d.]+)"/.exec(m[4])[1], /fill="none"/.test(m[4]) ? 'none' : 'fill']);

test('the lockup is the studio card\'s: five coins back to front, the words real text, GAMES under it', () => {
  const coins = /<svg class="coins"[^>]*>[\s\S]*?<\/svg>/.exec(html)[0];
  assert.ok(/aria-hidden="true"/.test(coins) && /<g fill="#99FFB3" stroke="#05120A">/.test(coins));
  assert.deepEqual(circles(coins), [
    [29.3, 30.5, 13, '2.5', 'fill'], [29.3, 30.5, 8, '3.2', 'none'],
    [42, 52, 24, '2.5', 'fill'], [42, 52, 15.5, '3.2', 'none'],
    [79.7, 30.25, 16, '2.5', 'fill'], [79.7, 30.25, 10, '3.2', 'none'],
    [55, 17.5, 8, '2', 'fill'], [78, 59, 9, '2', 'fill'],
  ]);
  assert.ok(/<header class="mast">\s*<div class="lockup">[\s\S]*?<div class="words"><span class="w">SMALL<\/span><span class="w">CHANGE<\/span><\/div>\s*<\/div>\s*<p class="tag">GAMES<\/p>\s*<\/header>/.test(html), 'the masthead wraps the lockup and the tag');
});

test('the CSS is pinned to the game: the tokens, the pool, the scanlines, the lockup\'s sizes, the font', () => {
  for (const s of ['--bg:#05120A', '--green:#99FFB3', '--ink:#DEFAE6', '--dim:#80C799', 'rgba(25,80,45,.38)',
                   'rgba(0,0,0,.24) 0 1px,transparent 1px 3px', '249.6', '178.88', '51.2', '110.08', '3.072', '24.32', '33.28',
                   'line-height:1.22', 'letter-spacing:.06em', 'letter-spacing:.6em', 'font-display:swap']) assert.ok(css.includes(s), s);
  assert.ok(/url\('fonts\/Michroma-Regular\.ttf'\) format\('truetype'\)/.test(css));
});

test('the scene in the page is the generator\'s, and so the game\'s: both compositions, the still pose, Earth', () => {
  const svgs = [...html.matchAll(/<svg class="scene" data-frame="(landscape|portrait)"[\s\S]*?<\/svg>/g)];
  assert.deepEqual(svgs.map((m) => m[1]), ['landscape', 'portrait']);
  for (const m of svgs) {
    const frame = m[1], d = gen.DESIGN[frame], t = gen.terrainPaths(d);
    assert.ok(m[0].includes(`<path data-part="ridge" d="${t.ridge}"`), frame + ' ridge');
    assert.ok(m[0].includes(`<path data-part="ground" d="${t.ground}"`), frame + ' ground');
    assert.ok(m[0].includes(`<path data-part="groundFill" d="${t.groundFill}" fill="#000"/>`), frame + ' the rock keeps the stars out');
    assert.ok(m[0].includes(`<line x1="${d.PAD_X0}" y1="${d.GROUND_Y}" x2="${d.PAD_X1}" y2="${d.GROUND_Y}"`), frame + ' pad');
    assert.ok(m[0].includes(gen.craftMarkup(site.attract_state(site.STILL_AT, frame), 3, d)), frame + ' the craft at the still pose');
  }
  assert.ok(html.includes(' L640 ' + gen.fmt(GOLDEN.ridge.get(640)) + ' ') && html.includes(' L640 ' + gen.fmt(GOLDEN.ground.get(640)) + ' '), 'the terrain at x = 640 is the game\'s printed value');
  assert.ok(/<img class="earth" src="img\/earth\.webp" alt="" width="128" height="128">/.test(html), 'Earth is its own layer, decoration');
});

test('the page says what the design says, as text', () => {
  assert.equal(text(/<p class="kicker">(.*?)<\/p>/.exec(html)[1]), 'Our first game · Coming Soon...');
  assert.equal(text(/<h1 class="title"[^>]*>(.*?)<\/h1>/.exec(html)[1]), 'Lunar Commander');
  assert.equal(text(/<p class="pitch">(.*?)<\/p>/.exec(html)[1]), 'A lunar lander where every drop of fuel counts. Steady hands, soft landings. Coming to iPhone, Android and PC.');
  const btn = /<a class="btn" href="([^"]+)">([^<]+)<\/a>/.exec(html);
  assert.deepEqual([btn[1], btn[2]], ['mailto:lutz@smallchangegames.com', 'lutz@smallchangegames.com']);
  assert.deepEqual([...html.matchAll(/<li>(.*?)<\/li>/g)].map((m) => text(m[1])), [
    'Fly your lander down to the moon’s surface and touch down gently, before the fuel runs out.',
    'Missions grow harder as you go, with transports, refueling and more.',
    '40 hand crafted missions',
    'Daily runs challenge for a highscore per day, no two runs are the same.',
    'Score your landings, earn medals, and compare them on the leaderboards.',
    'Touch controls built for phones.',
  ]);
  assert.deepEqual([...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map((m) => text(m[1])), ['About the game', 'About us']);
  const about = /<h2[^>]*>About us<\/h2>([\s\S]*?)<\/section>/.exec(html)[1];
  assert.ok(text(about).includes('Small Change Games LLC is an independent game studio based in Washington State, USA. We’re a small team making games we’d want to play ourselves.'), 'the studio paragraph');
  assert.ok(about.includes('Questions, press or business inquiries: <a href="mailto:lutz@smallchangegames.com">lutz@smallchangegames.com</a>'), 'the contact line');
  const foot = /<footer class="site-foot">([\s\S]*?)<\/footer>/.exec(html)[1];
  assert.equal(text(foot), '© 2026 Small Change Games LLC · Privacy policy');
  assert.ok(/<a href="privacy\.html">Privacy policy<\/a>/.test(foot));
});

test('the head names the studio and the game; decorations are hidden; the script is classic', () => {
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<title>Small Change Games \| Lunar Commander, coming soon<\/title>/);
  assert.match(html, /<meta name="description" content="Small Change Games LLC is an independent game studio in Washington State\. Our first game, Lunar Commander, is coming to iPhone, Android and PC\.">/);
  assert.match(html, /<meta property="og:url" content="https:\/\/smallchangegames\.com\/">/);
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">/);
  assert.equal((html.match(/aria-hidden="true"/g) || []).length, 5, 'stars, coins, two scenes, scanlines');
  assert.match(html, /<script src="site\.js"><\/script>/);
  assert.doesNotMatch(html, /type="module"/);
});

test('no URL leaves the page except the three allowed, and every local link resolves', () => {
  const allowed = ['http://www.w3.org/2000/svg', 'https://smallchangegames.com/', 'https://policies.google.com/technologies/partner-sites'];
  for (const [name, src] of [['index.html', html], ['privacy.html', priv], ['styles.css', css]]) {
    if (!src) continue;
    for (const m of src.matchAll(/\bhttps?:\/\/[^\s"'<>)]+/g)) assert.ok(allowed.includes(m[0]), `${name}: ${m[0]}`);
  }
  for (const [name, src] of [['index.html', html], ['privacy.html', priv]]) {
    if (!src) continue;
    for (const m of src.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const u = m[1];
      if (/^(mailto:|https?:|data:)/.test(u)) continue;
      assert.ok(existsSync(fileURLToPath(file(u.replace(/#.*/, '')))), `${name}: ${u}`);
    }
  }
  for (const f of ['fonts/Michroma-Regular.ttf', 'fonts/OFL.txt', 'img/earth.webp', 'site.js', 'styles.css']) assert.ok(existsSync(fileURLToPath(file(f))), f);
});

test('the privacy page carries Appendix A: its headings in order, no TODO as text, the edits applied, the way home', () => {
  assert.ok(priv, 'privacy.html exists');
  const headings = [...priv.matchAll(/<h([12])[^>]*>(.*?)<\/h\1>/g)].map((m) => text(m[2]));
  assert.deepEqual(headings, ['Privacy policy', 'What we collect ourselves', 'Advertising in the free mobile version', 'Purchases', 'Leaderboards', 'This website', 'Children', 'Your choices and requests', 'Changes to this policy', 'Contact']);
  const visible = priv.replace(/<!--[\s\S]*?-->/g, '');
  assert.ok(!visible.includes('TODO') && !visible.includes('Google Fonts') && !visible.includes('DRAFT'), 'no draft note, no TODO, no Google Fonts');
  assert.equal((priv.match(/<!-- TODO:/g) || []).length, 1, 'the one open fact left, the age rating, ships as a comment');
  assert.ok(visible.includes("hosted by GitHub Pages, which may log visitors' IP addresses for security.</p>"), 'the website paragraph without the Google-Fonts sentence');
  assert.ok(/<a href="https:\/\/policies\.google\.com\/technologies\/partner-sites" rel="noopener">How Google uses information from sites or apps that use our services<\/a>/.test(priv));
  assert.ok(/<time datetime="2026-12-28">December 28, 2026<\/time>/.test(priv));
  assert.ok(/<a href="index\.html" aria-label="Small Change Games - home">/.test(priv) && /<a href="index\.html">smallchangegames\.com<\/a>/.test(priv), 'both ways home go to the file');
  assert.ok(!/href="\.\/"/.test(priv), 'no folder links');
  assert.match(priv, /<title>Privacy policy \| Small Change Games LLC<\/title>/);
  assert.match(priv, /<body class="doc-page">/);
  assert.match(priv, /<main class="doc">/);
  assert.equal((priv.match(/aria-hidden="true"/g) || []).length, 3, 'stars, coins, scanlines');
  assert.match(priv, /<script src="site\.js"><\/script>/);
});

test('the stylesheet lays out both pages and keeps motion optional', () => {
  for (const s of ['.mast', '.hero', '.scene', '.earth', '.game', '.kicker', '.title', '.pitch', '.btn', '.below', '.grid', '.sec', '.site-foot',
                   '.doc-page .mast', '.doc h1', '.doc h2', '.updated', '.doc a', 'orientation: portrait', 'max-height: 560px', 'prefers-reduced-motion',
                   'min-height:100svh', 'background:#000', '.mast a', 'outline:']) assert.ok(css.includes(s), s);
  assert.ok(/\.scene\[data-frame="portrait"\]\{display:none\}/.test(css), 'the portrait scene shows only held upright');
  // the parked page's pattern: solid ink by default, the stroke only where @supports has it
  assert.equal((css.match(/@supports \(-webkit-text-stroke: 1px #000\)\{/g) || []).length, 4, 'words, title, section headings, the policy title');
  assert.ok(!css.includes('@supports not'));
  assert.ok(!css.includes('.soon') && !css.includes('.stage'), 'the parked page\'s stage is gone');
  assert.ok(/\.mast\{[^}]*--u:calc\(\.55 \* var\(--u1\)\)/.test(css) && /\.doc-page \.mast\{[^}]*--u:calc\(\.38 \* var\(--u1\)\)/.test(css), 'the masthead\'s two scales');
});

test('every text size in the short-landscape and portrait blocks has a pixel floor', () => {
  const block = (re) => re.exec(css)[1];
  for (const [name, re] of [['short landscape', /@media \(orientation: landscape\) and \(max-height: \d+px\)\{([\s\S]*?)\n\}/], ['portrait', /@media \(orientation: portrait\)\{([\s\S]*?)\n\}/]]) {
    const decls = [...block(re).matchAll(/(?:^|[;{])\s*(font(?:-size)?)\s*:\s*([^;}]+)/g)].map((m) => m[1] + ':' + m[2].trim());
    assert.ok(decls.length >= 2, name + ' has text sizes to check');
    assert.deepEqual(decls.filter((d) => !d.includes('max(')), [], name + ' has a text size without a max() floor');
  }
  // the masthead's tag inherits its size from the base rule, so the block must floor it itself;
  // and the compact layout must reach up to 560 px tall - at 1280 x 501 the full-size block
  // crossed the surface line
  const short = /@media \(orientation: landscape\) and \(max-height: (\d+)px\)\{/.exec(css);
  assert.equal(short[1], '560');
  assert.ok(/\.tag\{font-size:max\(\d+px,calc\(24\.32 \* var\(--u\)\)\)\}/.test(block(/@media \(orientation: landscape\) and \(max-height: \d+px\)\{([\s\S]*?)\n\}/)));
});
