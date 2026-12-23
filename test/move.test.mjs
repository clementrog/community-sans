import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { film, jump } from "../move/run.mjs";

const folder = new URL("../move/moves/", import.meta.url);
const read = (file) => readFileSync(new URL(file, folder), "utf8");

for (const file of readdirSync(folder).filter((name) => name.endsWith(".js"))) {
  test(`${file} plays, has a title, and its loop closes`, () => {
    const made = film(read(file));
    assert.ok(made.title);
    // Something fast may move 60 pixels in one frame. More than that is a jump.
    assert.ok(jump(made) < 60, `the last frame is ${Math.round(jump(made))} px from the first`);
  });
}

test("every move on the page has its file", () => {
  for (const name of JSON.parse(read("list.json"))) assert.ok(read(`${name}.js`));
});

test("a move that can't play says why", () => {
  assert.throws(() => film("const a = 1;"), /Nothing to play/);
  assert.throws(() => film('import fs from "node:fs"; export default () => [];'), /can't import/);
  assert.throws(() => film("export default () => [{ points: [[NaN, 1]] }];"), /not a number/);
  assert.throws(() => film("export default (t) => Array.from({ length: 601 }, () => write('i'));"), /Too many lines/);
  assert.throws(() => film('export const seconds = 60; export default () => write("a");'), /1 to 10 seconds/);
});

test("a move sees nothing of Node", () => {
  const made = film('export const title = [typeof process, typeof require, typeof fetch].join(); export default () => write("a");');
  assert.equal(made.title, "undefined,undefined,undefined");
});
