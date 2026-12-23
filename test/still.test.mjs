import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { film } from "../move/run.mjs";
import { still } from "../move/still.js";

const line = (...points) => [20, 1, ...points];

test("the picture of a loop is the moment that is like no other", () => {
  const plain = line(100, 100, 900, 100);
  const rare = [plain, line(100, 500, 900, 500)];
  assert.deepEqual(still({ frames: [...Array(20).fill([plain]), rare, ...Array(20).fill([plain])] }), rare);
});

test("only what shows on the stage is in it", () => {
  assert.deepEqual(still({ frames: [[line(-5000, 540, 5000, 540), line(3000, 0, 3000, 900), [20, 0, 1, 1, 9, 9]]] }), [line(-10, 540, 1090, 540)]);
  assert.equal(still({ frames: [[]] }), null);
  assert.equal(still({ frames: [[line(5000, 5000)]] }), null);
});

test("a line is as the page draws it, bent through the middles of its points", () => {
  const [[, , ...points]] = still({ frames: [[line(0, 0, 500, 0, 500, 500)]] });
  assert.deepEqual([...points.slice(0, 2), ...points.slice(-2)], [0, 0, 500, 500]);
  assert.ok(!points.some((x, i) => i % 2 === 0 && x > 480 && points[i + 1] < 20), "it cuts the corner");
});

test("our own loops have light pictures", () => {
  for (const name of JSON.parse(readFileSync(new URL("../move/moves/list.json", import.meta.url), "utf8"))) {
    const lines = still(film(readFileSync(new URL(`../move/moves/${name}.js`, import.meta.url), "utf8")));
    assert.ok(lines.length && JSON.stringify(lines).length < 10_000, name);
  }
});
