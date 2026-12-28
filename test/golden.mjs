// Parses test/menu_scene.golden - what the game's own functions printed through
// test/menu_scene_probe.gd - into the values the site's tests pin against.
// Line kinds: const, color, ground, ridge, pad, rest, start, pose, poly, plume, glow.
import { readFileSync } from 'node:fs';

const tuple = (s) => s.match(/-?\d+(?:\.\d+)?/g).map(Number);
const pairs = (s) => s.split(';').map((p) => p.split(',').map(Number));

// golden text -> { consts, colors, ground, ridge, pad, rest, start, poses, polys, plumes, glows }
export function parseGolden(text) {
  const g = { consts: {}, colors: {}, ground: new Map(), ridge: new Map(), pad: null, rest: null, start: null, poses: [], polys: {}, plumes: [], glows: new Map() };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const [kind, ...rest] = line.split(/\s+/);
    const body = rest.join(' ');
    switch (kind) {
      case 'const': g.consts[rest[0]] = Number(rest[1]); break;
      case 'color': g.colors[rest[0]] = tuple(body.slice(rest[0].length)); break;
      case 'ground': g.ground.set(Number(rest[0]), Number(rest[1])); break;
      case 'ridge': g.ridge.set(Number(rest[0]), Number(rest[1])); break;
      case 'pad': g.pad = [Number(rest[0]), Number(rest[1])]; break;
      case 'rest': g.rest = Number(rest[0]); break;
      case 'start': g.start = [Number(rest[0]), Number(rest[1])]; break;
      case 'pose': { const [at, x, y, angle, throttle, alpha] = rest.map(Number); g.poses.push({ at, x, y, angle, throttle, alpha }); break; }
      case 'poly': g.polys[rest[0]] = pairs(rest[1]); break;
      case 'plume': {
        const m = body.match(/^(\d+) (\S+) (\([^)]*\)) (\([^)]*\)) (\S+)$/);
        g.plumes.push({ tick: Number(m[1]), tri: m[2].split(/[;\s]+/).map((p) => p.split(',').map(Number)), fill: tuple(m[3]), edge: tuple(m[4]), edgeW: Number(m[5]) });
        break;
      }
      case 'glow': g.glows.set(Number(rest[0]), Number(rest[1])); break;
      default: throw new Error('golden: unknown line kind "' + kind + '"');
    }
  }
  return g;
}

export const GOLDEN = parseGolden(readFileSync(new URL('./menu_scene.golden', import.meta.url), 'utf8'));
