import { test } from "node:test";
import assert from "node:assert/strict";
import { joinBowl } from "../src/bowl.ts";

const line = (...points) => points.slice(1).flatMap(([x, y], i) => Array.from({ length: 10 }, (_, k) => [points[i][0] + ((x - points[i][0]) * k) / 10, points[i][1] + ((y - points[i][1]) * k) / 10])).concat([points.at(-1)]);
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.001, `${what}: ${a}, not ${b}`);

// The live b of 23 December 2026: its stem stops at 241, and its bowl ends to the right of it.
const stem = [[133, 96], [135, 241]];
const bowl = [[138, 187], [149, 161], [181, 146], [207, 161], [213, 200], [195, 241], [159, 258], [146, 257], [144, 253]];
const drawn = line(...stem, ...bowl);

test("bowl: the stem of a b reaches the baseline, and its bowl ends on the stem", () => {
  const [b] = joinBowl("b", [drawn]);
  near(b[10][1], 258, "the foot");
  assert.deepEqual(b[11], b[10], "the foot counts twice");
  near(b.at(-1)[1], 253, "the bowl's end keeps its height");
  assert.ok(Math.abs(b.at(-1)[0] - 135) < 0.1, `the bowl ends at ${b.at(-1)[0]}`);
  near(Math.min(...b.slice(11).map(([, y]) => y)), 146, "the top of the bowl");
});

test("bowl: the same b whichever way the line was drawn", () => {
  assert.deepEqual([...joinBowl("b", [[...drawn].reverse()])[0]].reverse(), joinBowl("b", [drawn])[0]);
});

test("bowl: a stem and a bowl drawn apart meet too, and a ring stays a ring", () => {
  const apart = joinBowl("b", [line(...bowl), line(...stem)]);
  near(apart[1].at(-1)[1], 258, "the foot");
  for (const [x] of [apart[0][0], apart[0].at(-1)]) assert.ok(x > 132 && x < 136, `an end at ${x}`);
  const ring = line([150, 150], [130, 200], [150, 258], [200, 200], [152, 150]);
  assert.equal(joinBowl("b", [line(...stem), ring])[1], ring);
});

test("bowl: a þ's bowl ends on its stem, which keeps its tail", () => {
  const stem = line([137, 96], [139, 316]);
  const [tail, round] = joinBowl("þ", [stem, line([146, 170], [180, 146], [212, 200], [190, 250], [156, 258])]);
  assert.deepEqual(tail, stem);
  for (const [x] of [round[0], round.at(-1)]) assert.ok(x > 136 && x < 140, `an end at ${x}`);
});

test("bowl: any other glyph, and a b that starts at the bottom, stay as they were", () => {
  for (const glyph of "dhpkB") assert.equal(joinBowl(glyph, [drawn])[0], drawn, glyph);
  const joinedUp = [line([110, 258], [150, 96], [170, 230], [190, 250], [205, 200], [200, 146])];
  assert.equal(joinBowl("b", joinedUp), joinedUp);
  assert.deepEqual(joinBowl("b", []), []);
});
