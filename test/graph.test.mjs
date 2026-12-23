import assert from "node:assert/strict";
import test from "node:test";
import { draw } from "../try/graph.mjs";

const theme = { ink: "#111", number: "#222", label: "#333", axis: "#444" };
// Every glyph the graph can write, as a box.
const letters = Object.fromEntries([..."0123456789,.KMabcdefghijklmnopqrstuvwxyzADFJNOS"].map((g) => [g, { paths: [[[100, 100], [180, 100], [180, 258], [100, 258]]] }]));
const FIRST = Date.parse("2026-12-17T11:00:00+01:00") / 1000;
const growth = (days, total) => Array.from({ length: 200 }, (_, i) => [FIRST + (i / 199) * days * 86_400, Math.max(1, Math.round(total * (i / 199) ** 3))]);
/** Where each piece of text or line of a colour starts and ends, left to right. */
const spans = (svg, colour) => [...svg.matchAll(new RegExp(`stroke="${colour}"[^>]* d="([^"]+)"`, "g"))].map(([, d]) => {
  const xs = d.match(/-?[\d.]+ -?[\d.]+/g).map((p) => p.split(" ").map(Number));
  return { left: Math.min(...xs.map((p) => p[0])), right: Math.max(...xs.map((p) => p[0])), low: Math.max(...xs.map((p) => p[1])) };
});

test("the graph is whole and its days never touch, from the first day to years later", () => {
  for (const days of [0.5, 1, 3, 7, 8, 9, 15, 16, 30, 60, 120, 366, 800, 4000]) {
    for (const total of [3, 900, 1_250_000, 98_765_432]) {
      const svg = draw(growth(days, total), letters, theme);
      assert.doesNotMatch(svg, /NaN|undefined|Infinity/, `${days} days, ${total}`);
      const under = spans(svg, theme.label).filter(({ low }) => low > 360).sort((a, b) => a.left - b.left);
      assert.ok(under.length >= 1 && under.length <= 12, `${under.length} days shown after ${days}`);
      under.slice(1).forEach((day, i) => assert.ok(day.left > under[i].right + 4, `days touch after ${days}`));
    }
  }
});

test("the number leaves the top left once the line is there", () => {
  const [low] = spans(draw(growth(7, 1e6), letters, theme), theme.number);
  const fast = [[FIRST, 1], [FIRST + 86_400, 1_000_000], [FIRST + 40 * 86_400, 1_100_000]];
  const [high] = spans(draw(fast, letters, theme), theme.number);
  assert.ok(low.left < 120 && low.low < 100);
  assert.ok(high.left > 400 && high.low > 250);
});
