import { test } from "node:test";
import assert from "node:assert/strict";
import { toXHeight } from "../src/xheight.ts";

const line = (...points) => points.slice(1).flatMap(([x, y], i) => Array.from({ length: 20 }, (_, k) => [points[i][0] + ((x - points[i][0]) * k) / 20, points[i][1] + ((y - points[i][1]) * k) / 20])).concat([points.at(-1)]);
const arc = (cx, cy, rx, ry, from, to) => Array.from({ length: 41 }, (_, i) => {
  const a = ((from + ((to - from) * i) / 40) * Math.PI) / 180;
  return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
});
const ends = (lines) => {
  const ys = lines.flat().map(([, y]) => y);
  return [Math.min(...ys), Math.max(...ys)].map(Math.round);
};
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1, `${what}: ${a}, not ${b}`);

// A b as people draw it, in one line: down a long stem, back up a little, and round a bowl half the letter tall.
const b = [[...line([140, 96], [140, 258], [140, 220]), ...arc(140, 217.5, 60, 40.5, -90, 90)]];
// A g in one line: a small bowl from its top right, up to the start, then a long tail and its hook.
const g = [[...arc(173, 176, 36, 30, -30, -330), ...line([209, 150], [209, 290]), ...arc(185, 290, 24, 14, 0, 180)]];

test("x-height: a b's bowl and a g's come out as tall as an o, the stem and the tail in the room left", () => {
  const [bowl] = toXHeight("b", b);
  near(Math.min(...bowl.slice(41).map(([, y]) => y)), 146, "the top of the b's bowl");
  assert.deepEqual(ends([bowl]), [96, 258]);
  const [round] = toXHeight("g", g);
  near(Math.max(...round.slice(0, 41).map(([, y]) => y)), 258, "the bottom of the g's bowl");
  assert.deepEqual(ends([round]), [146, 316]);
});

test("x-height: a k reaches the x-height line with its arm, also when its leg is a line of its own", () => {
  const k = [line([140, 96], [140, 258]), line([200, 170], [140, 215]), line([155, 205], [205, 258])];
  near(ends([toXHeight("k", k)[1]])[0], 146, "the k's arm");
});

test("x-height: the hook at the foot of a d is not its bowl", () => {
  // In one line: the bowl from its top right, up the stem, back down, and a hook that turns up.
  const d = [[...arc(170, 218, 40, 40, -60, -360), ...line([210, 218], [210, 96], [210, 258], [226, 258], [232, 222])]];
  const [set] = toXHeight("d", d);
  near(Math.min(...set.slice(0, 41).map(([, y]) => y)), 146, "the top of the d's bowl");
});

test("x-height: a stem stays straight, and an i's and a j's reach the x-height line under their dot", () => {
  const stem = toXHeight("b", b)[0].slice(0, 20).map(([x]) => x);
  near(Math.max(...stem), Math.min(...stem), "the b's stem");
  const [i, dot] = toXHeight("i", [line([173, 180], [173, 258]), [[173, 104]]]);
  assert.deepEqual([ends([i]), ends([dot])], [[146, 258], [104, 104]]);
  const [j, over] = toXHeight("j", [line([173, 175], [173, 290], [140, 304]), [[173, 104]]]);
  assert.deepEqual([ends([j]), ends([over])], [[146, 316], [104, 104]]);
});

test("x-height: a þ's round part goes to both lines, whether it is a line of its own or not", () => {
  // The live þ of 23 December 2026: its bowl is too small and stands 27 units over the baseline.
  const stem = line([139, 96], [141, 304]);
  const bowl = line([139, 174], [157, 160], [182, 156], [207, 170], [209, 200], [190, 221], [152, 231], [142, 225]);
  for (const drawn of [[stem, bowl], [bowl, stem], [[...stem].reverse(), [...bowl].reverse()]]) {
    const set = toXHeight("þ", drawn);
    const round = set[drawn.findIndex((l) => l.some(([x]) => x > 200))];
    assert.deepEqual([ends(set), ends([round])], [[96, 316], [146, 258]]);
  }
  const whole = [...stem, ...line([141, 304], [140, 190]), ...bowl];
  const [down] = toXHeight("þ", [whole]);
  assert.deepEqual([ends([down]), ends([down.slice(-bowl.length)])], [[96, 316], [146, 258]]);
  assert.deepEqual([...toXHeight("þ", [[...whole].reverse()])[0]].reverse(), down);
  // A round part that starts level with the stem's top has no room over it: stretched, it would grow a spike.
  const high = [stem, line([139, 104], [182, 100], [209, 150], [142, 225])];
  assert.equal(toXHeight("þ", high), high);
});

test("x-height: a letter whose round part can't be told stays as it was", () => {
  const straight = [line([173, 96], [173, 258])];
  for (const glyph of "bdhkijþð") assert.equal(toXHeight(glyph, straight), straight, glyph);
  assert.deepEqual(toXHeight("g", []), []);
  const wobble = [line([173, 96], [176, 150], [170, 162], [173, 258], [173, 246])];
  assert.equal(toXHeight("h", wobble), wobble);
});

test("x-height: a ç's and a Ç's c stands on the baseline, with the cedilla under it", () => {
  const c = [arc(173, 192, 40, 46, -40, -320), line([173, 242], [180, 275], [168, 300])];
  const [cBody, cTail] = toXHeight("ç", c);
  assert.deepEqual(ends([cBody]), [146, 258]);
  assert.ok(ends([cTail])[0] >= 258 && ends([cTail])[1] <= 309);
  const C = [arc(173, 171.5, 60, 63.5, -40, -320), line([173, 244], [180, 275], [168, 300])];
  const [CBody, CTail] = toXHeight("Ç", C);
  assert.deepEqual(ends([CBody]), [108, 258]);
  assert.ok(ends([CTail])[0] >= 258 && ends([CTail])[1] <= 309);
  const whole = [line([173, 146], [140, 200], [173, 243], [168, 300])];
  assert.equal(toXHeight("ç", whole), whole, "in one line, the cedilla can't be told from the c");
});

test("x-height: an ð's bowl is as tall as an o", () => {
  const drawn = [line([150, 96], [213, 200]).concat(arc(173, 214, 40, 44, -20, 270)), line([155, 126], [195, 96])];
  const [body] = toXHeight("ð", drawn);
  assert.deepEqual(ends([body]), [96, 258]);
  assert.ok(Math.abs(body.at(-1)[1] - 146) < 3, `bowl top at ${body.at(-1)[1]}`);
});

test("x-height: a flat ~ is no wider than its cap, around the line of a hyphen, and a small one stays as it was", () => {
  const wave = (width, tall) => [Array.from({ length: 41 }, (_, i) => [173 - width / 2 + (width * i) / 40, 206 - (tall / 2) * Math.sin((i / 40) * 2 * Math.PI)])];
  const [flat] = toXHeight("~", wave(180, 32));
  const xs = flat.map(([x]) => x);
  assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - 104) < 0.01);
  const [top, bottom] = ends([flat]);
  assert.ok(Math.abs((top + bottom) / 2 - 206) <= 1);
  const small = wave(90, 32);
  assert.equal(toXHeight("~", small), small);
});
