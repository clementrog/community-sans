import { test } from "node:test";
import assert from "node:assert/strict";
import { joinStems } from "../src/stems.ts";

const line = (...points) =>
  points
    .slice(1)
    .flatMap(([x, y], i) =>
      Array.from({ length: 10 }, (_, k) => [
        points[i][0] + ((x - points[i][0]) * k) / 10,
        points[i][1] + ((y - points[i][1]) * k) / 10,
      ]),
    )
    .concat([points.at(-1)]);

const ys = (l) => {
  const v = l.map(([, y]) => y);
  return [Math.min(...v), Math.max(...v)].map(Math.round);
};

test("stems: H's shortened stem stands on both lines, whichever way it was drawn", () => {
  const left = line([134, 115], [132, 244]);
  const right = line([210, 108], [215, 258]);
  const bar = line([135, 170], [205, 164]);
  const [l, r, b] = joinStems("H", [left, right, bar]);
  assert.deepEqual(ys(l), [108, 258]);
  assert.deepEqual(ys(r), [108, 258]);
  assert.deepEqual(b, bar);
  assert.deepEqual([...joinStems("H", [[...left].reverse(), right, bar])[0]].reverse(), l);
});

test("stems: I's vertical stem closes the gap to both serifs", () => {
  const top = line([130, 110], [212, 110]);
  const stem = line([173, 116], [173, 248]);
  const bot = line([126, 256], [220, 256]);
  const [, joined] = joinStems("I", [top, stem, bot]);
  assert.deepEqual(ys(joined), [110, 256]);
});

test("stems: B and P stems reach the cap line and open bowls meet the stem", () => {
  const stem = line([140, 122], [142, 258]);
  const bowl = line([150, 112], [210, 130], [210, 170], [150, 186]);
  const [s, b] = joinStems("P", [stem, bowl]);
  assert.deepEqual(ys(s), [108, 258]);
  assert.ok(Math.abs(b[0][0] - 140) < 1, `top end at ${b[0][0]}`);
  assert.ok(Math.abs(b.at(-1)[0] - 141) < 1, `bottom end at ${b.at(-1)[0]}`);
});

test("stems: a stem ends on the bar or bowl that crosses it, and never pokes through", () => {
  const bar = line([109, 120], [173, 113], [236, 108]);
  const [stem] = joinStems("T", [line([169, 116], [172, 250]), bar]);
  const [top, bottom] = [stem[0][1], stem.at(-1)[1]];
  assert.ok(Math.abs(top - 113.4) < 0.5, `the T's stem starts at ${top}`);
  assert.equal(bottom, 258);
  const bowl = line([122, 118], [150, 108], [223, 160], [150, 258], [128, 250]);
  const [d] = joinStems("D", [line([130, 123], [134, 243]), bowl]);
  assert.ok(d[0][1] > 112 && d[0][1] < 118, `the D's stem starts at ${d[0][1]}`);
  assert.ok(d.at(-1)[1] > 250 && d.at(-1)[1] < 256, `and ends at ${d.at(-1)[1]}`);
});

test("stems: a Þ keeps its stem over the bowl, even when the bowl crosses it", () => {
  const bowl = line([128, 140], [190, 150], [190, 210], [128, 222]);
  const [stem] = joinStems("Þ", [line([134, 114], [136, 250]), bowl]);
  assert.deepEqual(ys(stem), [108, 258]);
});

test("stems: an Æ's right leg goes down to its bottom bar, whichever way the A was drawn", () => {
  const a = line([100, 258], [150, 108], [160, 222]);
  const bars = [line([152, 108], [220, 108]), line([120, 200], [210, 180]), line([168, 254], [224, 250])];
  const [body, , , bottom] = joinStems("Æ", [a, ...bars]);
  assert.deepEqual([body[0][1], Math.round(body.at(-1)[1])], [258, 254]);
  assert.ok(Math.abs(bottom[0][0] - body.at(-1)[0]) < 1, `the bar starts at ${bottom[0][0]}`);
  assert.deepEqual([...joinStems("Æ", [[...a].reverse(), ...bars])[0]].reverse(), body);
});

test("stems: E's shortened upright meets its top bar without lifting the bottom", () => {
  const body = line([132, 117], [132, 258], [220, 256]);
  const mid = line([140, 190], [185, 190]);
  const top = line([131, 110], [210, 110]);
  const [eBody, eMid] = joinStems("E", [body, mid, top]);
  assert.deepEqual(ys(eBody), [110, 258]);
  assert.ok(Math.abs(eMid[0][0] - 132) < 1, `mid bar starts at ${eMid[0][0]}`);
});

test("stems: Œ's O and E stem stand on the baseline and E's bars meet its spine", () => {
  const o = line([176, 117], [100, 110], [100, 238], [170, 237]);
  const spine = line([180, 108], [182, 240]);
  const top = line([188, 112], [244, 112]);
  const mid = line([190, 178], [234, 178]);
  const bot = line([192, 256], [250, 256]);
  const [o2, spine2, top2, mid2, bot2] = joinStems("Œ", [o, spine, top, mid, bot]);
  assert.deepEqual(ys(o2), [108, 258]);
  assert.deepEqual(ys(spine2), [108, 258]);
  for (const bar of [top2, mid2, bot2]) assert.ok(bar[0][0] < 184, `bar left at ${bar[0][0]}`);
});

test("stems: other glyphs and single-stroke letters stay as they were", () => {
  const one = [line([140, 120], [140, 250])];
  assert.equal(joinStems("H", one), one);
  const two = [line([130, 120], [130, 250]), line([200, 120], [200, 250])];
  assert.equal(joinStems("a", two), two);
});
