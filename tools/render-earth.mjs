// Renders img/earth.webp: the game's Earth, pixel for pixel, from the game's own data.
//
// The game draws Earth as a shader globe (game-01 lunar-lander/shaders/
// earth_globe.gdshader) wrapped with the public-domain land mask
// lunar-lander/assets/textures/earth_land.svg (equirectangular 800 x 400). The mask is 1 MB
// and its country borders are hairline gaps, so it cannot ship; this renders the same
// fragment() once, offline, into a small image the page shows at 2x its CSS size.
//
// It needs a browser canvas. Run it with the browser-automation skill's runner (a
// Playwright-style driver) from the repo root:
//   node <skill>/browser.mjs about:blank --script tools/render-earth.mjs
// Options: EARTH_GAME (the lunar-lander folder; default ../game-01/lunar-lander beside this
// repo), EARTH_OUT (default img/earth.webp), EARTH_PX (side in px, default 256 = 2x the 127.44
// CSS box), EARTH_SPIN (rad, default 0), EARTH_FMT (webp | png, default webp).
// If earth_globe.gdshader or the mask changes in the game, change the constants below to
// match and re-run.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const GAME = process.env.EARTH_GAME || path.resolve(ROOT, '..', 'game-01', 'lunar-lander');
const OUT = process.env.EARTH_OUT || path.join(ROOT, 'img', 'earth.webp');
const PX = Number(process.env.EARTH_PX || 256);
const SPIN = Number(process.env.EARTH_SPIN || 0);
const FMT = process.env.EARTH_FMT || 'webp';

// earth_globe.gdshader's uniforms, as written there.
const HALO = 0.18, TILT = 0.41, SUN = [-0.75, 0.45, 0.5];
const OCEAN_DEEP = [0.04, 0.16, 0.42], OCEAN_SHALLOW = [0.10, 0.36, 0.72];
const LAND_GREEN = [0.20, 0.48, 0.22], LAND_DRY = [0.62, 0.55, 0.36];
const ICE = [0.92, 0.96, 1.0], ATMO = [0.45, 0.70, 1.0];
const MW = 800, MH = 400; // the mask's size

export default async function run(page) {
  const maskB64 = fs.readFileSync(path.join(GAME, 'assets', 'textures', 'earth_land.svg')).toString('base64');
  const result = await page.evaluate(async ({ maskB64, size, spin, fmt, U }) => {
    const img = new Image();
    img.src = 'data:image/svg+xml;base64,' + maskB64;
    await img.decode();
    const mw = U.MW, mh = U.MH, mc = document.createElement('canvas');
    mc.width = mw; mc.height = mh;
    const mx = mc.getContext('2d'); mx.drawImage(img, 0, 0, mw, mh);
    const raw = mx.getImageData(0, 0, mw, mh).data;
    // Close the mask's hairline border seams with a one-pixel dilation (a max over the 3x3
    // neighbourhood): the shader's mipmapped filter averages them away, a point sample
    // would weave them into the globe. Coasts move by under one mask pixel.
    const mask = new Uint8ClampedArray(raw.length);
    for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
      let m = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = Math.min(mh - 1, Math.max(0, y + dy));
        for (let dx = -1; dx <= 1; dx++) {
          const a = raw[(yy * mw + ((x + dx + mw) % mw)) * 4 + 3];
          if (a > m) m = a;
        }
      }
      const o = (y * mw + x) * 4;
      mask[o] = mask[o + 1] = mask[o + 2] = 255; mask[o + 3] = m;
    }
    const at = (x, y) => mask[((((y % mh) + mh) % mh) * mw + (((x % mw) + mw) % mw)) * 4 + 3] / 255;

    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const mix = (a, b, t) => a + (b - a) * t;
    const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const sun = norm(U.SUN), hv = norm([sun[0], sun[1], sun[2] + 1]);
    const halo = U.HALO, tilt = U.TILT, ct = Math.cos(tilt), st = Math.sin(tilt);
    const aa = 1.5 * (2 * (1 + halo)) / size; // ~fwidth(r) in the disc's units

    // The shader's fragment(), once, at a point p of the halo-grown quad (disc radius 1).
    function shade(px, py) {
      const r = Math.hypot(px, py);
      if (r > 1) { // atmosphere glow outside the limb, brighter on the sunlit side
        const g = clamp(1 - (r - 1) / halo, 0, 1);
        const lit = clamp(dot(norm([px, -py, 0]), sun) * 0.5 + 0.6, 0, 1);
        return [U.ATMO[0], U.ATMO[1], U.ATMO[2], g * g * 0.45 * lit];
      }
      const n = [px, -py, Math.sqrt(Math.max(0, 1 - r * r))];
      const q = [ct * n[0] + st * n[1], -st * n[0] + ct * n[1], n[2]]; // axial tilt
      const lat = Math.asin(clamp(q[1], -1, 1)), lon = Math.atan2(q[0], q[2]) + spin;
      const uu = ((lon / (2 * Math.PI) + 0.5) % 1 + 1) % 1, vv = 0.5 - lat / Math.PI;
      const fx = uu * mw - 0.5, fy = vv * mh - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
      const land = (at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) + (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty;
      const alat = Math.abs(lat), oz = sstep(0, 0.9, n[2]);
      const ocean = [0, 1, 2].map((k) => mix(U.OCEAN_SHALLOW[k], U.OCEAN_DEEP[k], oz));
      const dry = sstep(0.15, 0.35, alat) * (1 - sstep(0.45, 0.65, alat)); // dry belts near the tropics
      const ground = [0, 1, 2].map((k) => mix(U.LAND_GREEN[k], U.LAND_DRY[k], dry * 0.8));
      const ice = sstep(1.15, 1.30, alat);
      const base = [0, 1, 2].map((k) => mix(mix(ocean[k], ground[k], land), U.ICE[k], ice));
      const diff = dot(n, sun), day = sstep(-0.12, 0.25, diff);
      let col = base.map((c, k) => mix(c * 0.08 + [0.01, 0.03, 0.08][k], c * (0.35 + 0.75 * Math.max(diff, 0)), day));
      const glint = (1 - land) * day * Math.pow(Math.max(0, dot(n, hv)), 40) * 0.35; // specular on the ocean
      col = col.map((c) => c + glint);
      const rim = Math.pow(1 - n[2], 3) * 0.55; // rim haze toward the limb
      col = col.map((c, k) => mix(c, U.ATMO[k] * day, rim));
      return [col[0], col[1], col[2], 1 - sstep(1 - aa, 1, r)];
    }

    // Supersample 3 x 3 per output pixel: the shader's filtered mask, approximated.
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const ctx = c.getContext('2d'), out = ctx.createImageData(size, size), d = out.data, SS = 3;
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      let R = 0, G = 0, B = 0, A = 0;
      for (let sj = 0; sj < SS; sj++) for (let si = 0; si < SS; si++) {
        const px = (((i + (si + 0.5) / SS) / size) * 2 - 1) * (1 + halo), py = (((j + (sj + 0.5) / SS) / size) * 2 - 1) * (1 + halo);
        const s = shade(px, py);
        R += s[0] * s[3]; G += s[1] * s[3]; B += s[2] * s[3]; A += s[3]; // premultiplied average
      }
      const o = (j * size + i) * 4, k = A > 0 ? 1 / A : 0;
      d[o] = Math.round(clamp(R * k, 0, 1) * 255); d[o + 1] = Math.round(clamp(G * k, 0, 1) * 255);
      d[o + 2] = Math.round(clamp(B * k, 0, 1) * 255); d[o + 3] = Math.round(clamp(A / (SS * SS), 0, 1) * 255);
    }
    ctx.putImageData(out, 0, 0);
    return c.toDataURL('image/' + fmt, fmt === 'webp' ? 0.9 : undefined);
  }, { maskB64, size: PX, spin: SPIN, fmt: FMT, U: { HALO, TILT, SUN, OCEAN_DEEP, OCEAN_SHALLOW, LAND_GREEN, LAND_DRY, ICE, ATMO, MW, MH } });

  const bytes = Buffer.from(result.split(',')[1], 'base64');
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, bytes);
  return { out: OUT, px: PX, spin: SPIN, fmt: FMT, bytes: bytes.length };
}
