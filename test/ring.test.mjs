import { test } from "node:test";
import assert from "node:assert/strict";
import { closeRings } from "../src/ring.ts";

const arc = (from, to) => Array.from({ length: 61 }, (_, i) => {
  const a = ((from + ((to - from) * i) / 60) * Math.PI) / 180;
  return [173 + 50 * Math.cos(a), 202 + 56 * Math.sin(a)];
});
const gap = (line) => Math.hypot(line[0][0] - line.at(-1)[0], line[0][1] - line.at(-1)[1]);

test("ring: an o left open closes, each end going half of the way, and the far side stays as drawn", () => {
  const open = arc(-70, 250);
  assert.ok(gap(open) > 30);
  const [closed] = closeRings("o", [open]);
  assert.ok(gap(closed) < 0.001);
  assert.ok(Math.abs(closed[0][0] - 173) < 0.001);
  assert.deepEqual(closed.slice(20, 41), open.slice(20, 41));
  // The line follows its ends: no step jumps.
  const steps = closed.slice(1).map((p, i) => Math.hypot(p[0] - closed[i][0], p[1] - closed[i][1]));
  assert.ok(Math.max(...steps) < 2 * Math.min(...steps));
});

test("ring: an o whose ends pass each other closes too", () => {
  assert.ok(gap(closeRings("o", [arc(-110, 290)])[0]) < 0.001);
});

test("ring: what is not a ring stays as it was", () => {
  const open = [arc(-70, 250)];
  for (const glyph of "cdgpu") assert.equal(closeRings(glyph, open), open, glyph);
  const wide = arc(-30, 210);
  const dot = [[173, 104]];
  const dots = [[150, 104], [160, 110], [151, 105]];
  assert.deepEqual(closeRings("ö", [wide, dot, dots]), [wide, dot, dots]);
  assert.deepEqual(closeRings("o", []), []);
});

test("ring: small rings (% and å) and mixed ring/open glyphs (œ) close rings without closing open letters", () => {
  // Small circle (~88 units perimeter, like %'s rings)
  const small = Array.from({ length: 41 }, (_, i) => {
    const a = ((-20 + (320 * i) / 40) * Math.PI) / 180;
    return [120 + 14 * Math.cos(a), 140 + 14 * Math.sin(a)];
  });
  const slash = [[220, 108], [120, 258]];
  const [s2, r2] = closeRings("%", [slash, small]);
  assert.deepEqual(s2, slash);
  assert.ok(gap(r2) < 0.001);

  // œ: closes a nearly-closed o, leaves an open e (~0.24 gap/len) open
  const nearlyClosedO = Array.from({ length: 61 }, (_, i) => {
    const a = ((10 + (345 * i) / 60) * Math.PI) / 180;
    return [130 + 42 * Math.cos(a), 202 + 54 * Math.sin(a)];
  });
  const openE = arc(-45, 225);
  const [oClosed, eUntouched] = closeRings("œ", [nearlyClosedO, openE]);
  assert.ok(gap(oClosed) < 0.001);
  assert.deepEqual(eUntouched, openE);
});

test("ring: the ring of an Å closes, and the feet of its A stay apart", () => {
  const ring = Array.from({ length: 41 }, (_, i) => {
    const a = ((-70 + (320 * i) / 40) * Math.PI) / 180;
    return [173 + 13 * Math.cos(a), 90 + 13 * Math.sin(a)];
  });
  const leg = (x, down) => Array.from({ length: 30 }, (_, i) => [173 + (x * (down ? i : 29 - i)) / 29, 126 + (132 * (down ? i : 29 - i)) / 29]);
  const narrow = [...leg(-30, false), ...leg(30, true)];
  const [a, closed] = closeRings("Å", [narrow, ring]);
  assert.equal(a, narrow);
  assert.ok(gap(closed) < 0.001);
});
