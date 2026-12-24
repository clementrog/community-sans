import assert from "node:assert/strict";
import test from "node:test";
import { file } from "../move/mp4.js";

/** The boxes of an MP4, by the way that leads to them: moov/trak/mdia… */
function boxes(data, from = 0, to = data.length, way = "", all = {}) {
  const view = new DataView(data.buffer);
  for (let at = from; at < to; ) {
    const size = view.getUint32(at);
    const name = way + String.fromCharCode(...data.subarray(at + 4, at + 8));
    assert.ok(size >= 8 && at + size <= to, `${name} fits in what holds it`);
    all[name] = at + 8;
    if (/(moov|trak|mdia|minf|stbl)$/.test(name)) boxes(data, at + 8, at + size, `${name}/`, all);
    at += size;
  }
  return all;
}

test("a film's file says how long it lasts, and where its frames are", () => {
  const chunks = Array.from({ length: 480 }, (_, i) => ({ data: new Uint8Array(5 + (i % 3)).fill(i % 251), key: i % 60 === 0 }));
  const data = file(chunks, new Uint8Array([1, 100, 0, 42]), 1080);
  const view = new DataView(data.buffer);
  const at = boxes(data);
  assert.equal(view.getUint32(at["moov/mvhd"] + 16) / view.getUint32(at["moov/mvhd"] + 12), 8); // seconds
  const table = "moov/trak/mdia/minf/stbl/";
  assert.equal(view.getUint32(at[`${table}stsz`] + 8), 480);
  assert.equal(view.getUint32(at[`${table}stss`] + 4), 8);
  assert.equal(view.getUint32(at[`${table}stco`] + 8), at.mdat); // the first frame starts there
  assert.equal(data.length - at.mdat, chunks.reduce((sum, chunk) => sum + chunk.data.length, 0));
});
