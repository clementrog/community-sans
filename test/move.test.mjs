import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { film, jump } from "../move/run.mjs";

const folder = new URL("../move/moves/", import.meta.url);
const read = (file) => readFileSync(new URL(file, folder), "utf8");

// Only the moves someone has looked at and put on the page. A new file runs here once it is in the list.
for (const file of [...JSON.parse(read("list.json")), "your-turn"].map((name) => `${name}.js`)) {
  test(`${file} plays, has a title, and its loop closes`, () => {
    const made = film(read(file));
    assert.ok(made.title);
    // Something fast may move 60 pixels in one frame. More than that is a jump.
    assert.ok(jump(made) < 60, `the last frame is ${Math.round(jump(made))} px from the first`);
  });
}

test("a move that can't play says why", () => {
  assert.throws(() => film("const a = 1;"), /Nothing to play/);
  assert.throws(() => film('import fs from "node:fs"; export default () => [];'), /can't import/);
  assert.throws(() => film("export default () => [{ points: [[NaN, 1]] }];"), /not a number/);
  assert.throws(() => film("export default (t) => Array.from({ length: 601 }, () => write('i'));"), /Too many lines/);
  assert.throws(() => film('export const seconds = 60; export default () => write("a");'), /1 to 10 seconds/);
});

test("a move sees nothing of Node, and finds no way back to it", () => {
  const seen = (what) => film(`export const title = String(${what}); export default () => write("a");`).title;
  assert.equal(seen("[typeof process, typeof require, typeof fetch]"), "undefined,undefined,undefined");
  for (const way of ["globalThis.constructor", "(() => {}).constructor", "LETTERS.constructor.constructor", "Error.constructor"]) {
    assert.match(seen(`(() => { try { return (${way}.constructor ?? ${way})("return typeof process")(); } catch { return "undefined"; } })()`), /undefined/);
  }
});

test("a move hands nothing of itself to Node, and nothing of it runs later", () => {
  const seen = `const saw = (args) => { throw "saw " + args.constructor.constructor("return typeof process")(); };
    const trap = { [Symbol.toPrimitive]: new Proxy(function () {}, { apply: (_, self, args) => saw(args) }) };`;
  assert.throws(() => film(`${seen} export default () => { throw { message: trap }; };`), (error) => !/saw object/.test(error.message));
  const later = film(`export const title = "itself"; import("node:fs").catch((e) => e.constructor.constructor("return process")().exit(1)); export default () => write("a");`);
  assert.equal(later.title, "itself");
});

test("a move that never ends is stopped", () => {
  assert.throws(() => film("export default () => { for (;;); };", 300), /timed out|did not finish/);
});
