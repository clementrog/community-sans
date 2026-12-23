// Draws the README's graph of how many drawings people sent: `node try/graph.mjs <folder>`, nothing to install.
//
//   growth.json                  [time in seconds, drawings by then], oldest first. Each run adds the number of now
//   growth.svg, growth-dark.svg  the graph, for GitHub's light and dark pages
//
// .github/workflows/graph.yml runs it every hour and keeps these files on the `graph` branch, away from the code.
//
// The graph has no straight line: each piece is a dash or a slash that someone drew, turned to where the number goes,
// and the words are in the letters of that hour. The strokes are kept in try/strokes.json, so that no picture ever
// shows a drawing nobody has looked at.
import { readFileSync, writeFileSync } from "node:fs";
import { toCurve } from "../src/paths.ts";

const THEMES = {
  "": { ink: "#0a0a0a", number: "#3b3f45", label: "#7d838a", axis: "#c4c7cb" },
  "-dark": { ink: "#f0f6fc", number: "#d1d7e0", label: "#848d97", axis: "#3d444d" },
};
const WIDTH = 840; // as the other pictures (pictures.mjs)
const HEIGHT = 400;
const [LEFT, RIGHT, TOP, BOTTOM] = [64, 826, 22, 346];
const DAY = 86_400;
const FIRST = Date.parse("2026-12-17T00:00:00+01:00") / 1000; // the first day, in Paris as on the site
const PEOPLE = 6; // how many strokes lie on top of each other along the line
const SMALL = 17;
const BIG = 42;

const strokes = JSON.parse(readFileSync(new URL("strokes.json", import.meta.url), "utf8"));

/** People's strokes from `a` to `b`, each `long` or so. A stroke is kept as [how far along, how far off] its ends. */
function* pieces(a, b, long, over, turn) {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / long));
  const [dx, dy] = [(b[0] - a[0]) / n, (b[1] - a[1]) / n];
  const hands = strokes[-dy > Math.abs(dx) / 2 ? "/" : "-"];
  for (let i = 0; i < n; i++) {
    const [x, y] = [a[0] + dx * i, a[1] + dy * i];
    // 7 and the number of strokes share no factor, so each comes once before any comes back.
    yield hands[(turn.at++ * 7) % hands.length].map(([along, off]) => {
      const k = along * (1 + 2 * over) - over;
      return [x + dx * k - dy * off, y + dy * k + dx * off];
    });
  }
}
const follow = (points, long, turn, over = 0) => points.slice(1).flatMap((b, i) => [...pieces(points[i], b, long, over, turn)]);

/** The points a line needs to stay within `far` of the real one. */
function corners(points, far) {
  const [a, b] = [points[0], points.at(-1)];
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let [worst, at] = [0, 0];
  points.forEach(([x, y], i) => {
    const off = Math.abs((b[0] - a[0]) * (a[1] - y) - (a[0] - x) * (b[1] - a[1])) / length;
    if (off > worst) [worst, at] = [off, i];
  });
  return worst > far ? [...corners(points.slice(0, at + 1), far).slice(0, -1), ...corners(points.slice(at), far)] : [a, b];
}

/** `words` in the font's letters, as wide as their ink, and their width. */
function set(words, size, letters) {
  const [scale, gap, space] = [size / 210, 34, 88];
  let x = 0;
  const lines = [...words].flatMap((glyph) => {
    if (glyph === " ") return (x += space - gap), [];
    const { paths } = letters[glyph];
    const xs = paths.flat().map(([at]) => at);
    const from = x - Math.min(...xs);
    x += Math.max(...xs) - Math.min(...xs) + gap;
    return paths.map((line) => line.map(([px, py]) => [(px + from) * scale, (py - 258) * scale]));
  });
  return { lines, wide: (x - gap) * scale };
}

const short = (n) => (n >= 1e6 ? `${n / 1e6}M` : `${n / 1000}K`);
/** The first round step that puts at most 4 numbers up the side. */
const numbers = (most) => {
  for (let ten = 1000; ; ten *= 10) for (const step of [1, 2.5, 5]) if (most / (step * ten) < 5) return Array.from({ length: Math.floor(most / (step * ten)) }, (_, i) => (i + 1) * step * ten);
};
/** At most 8 days along the bottom, with the month on the first and wherever it changes. */
function days(until) {
  const count = Math.ceil((until - FIRST) / DAY);
  const step = [1, 2, 4, 7, 14, 28, 56, 91, 182].find((s) => count / s <= 8) ?? 365;
  let month;
  return Array.from({ length: Math.ceil(count / step) }, (_, i) => {
    const from = FIRST + i * step * DAY;
    const [day, name] = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", day: "numeric", month: "short" }).format((from + DAY / 2) * 1000).split(" ");
    const words = name === month ? day : `${day} ${name}`;
    month = name;
    return { from, words };
  });
}

/** The graph as an SVG. `letters` is the font: { <glyph>: { paths } }. */
export function draw(growth, letters, { ink, number, label, axis }) {
  const [until, sent] = growth.at(-1);
  const since = FIRST + DAY / 4; // most of the first night is left out: nobody drew
  const x = (at) => LEFT + ((at - since) / (until - since)) * (RIGHT - LEFT);
  const y = (n) => BOTTOM - (n / sent) * (BOTTOM - TOP);
  const path = (lines, colour, width, more = "") => `<path stroke="${colour}" stroke-width="${width}"${more} d="${toCurve(lines)}"/>`;
  const write = (words, size, px, py, side, colour, width) => {
    const { lines, wide } = set(words, size, letters);
    const from = px - wide * side; // side: 0 starts at px, 0.5 is around it, 1 ends there
    return path(lines.map((line) => line.map(([lx, ly]) => [from + lx, py + ly])), colour, width);
  };

  const turn = { at: 0 };
  const line = corners(growth.map(([at, n]) => [x(at), y(n)]), 2.5);
  // Each layer is cut at other places, so that the joins don't meet.
  const crowd = Array.from({ length: PEOPLE }, (_, i) => path(follow(line, 58 + i * 15, turn, 0.05), ink, 1.3, ' opacity=".45"'));
  const axes = [...follow([[LEFT, BOTTOM], [LEFT, TOP - 8]], 90, turn), ...follow([[LEFT, BOTTOM], [RIGHT + 4, BOTTOM]], 90, turn)];

  const total = sent.toLocaleString("en-US");
  // The number goes top left, above the line, and below it once the line is up there.
  const high = growth.findLast(([at]) => x(at) <= LEFT + 50 + set(total, BIG, letters).wide)?.[1] ?? 0;
  const [nx, ny, side] = y(high) > 115 ? [LEFT + 34, 66, 0] : [RIGHT - 10, BOTTOM - 62, 1];

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}" fill="none" stroke-linecap="round" stroke-linejoin="round">
${[
  path(axes, axis, 1.3),
  ...numbers(sent).map((n) => write(short(n), SMALL, LEFT - 14, y(n) + 5, 1, label, 1.4)),
  ...days(until).map(({ from, words }) => write(words, SMALL, x((Math.max(since, from) + Math.min(until, from + DAY)) / 2), BOTTOM + 32, 0.5, label, 1.4)),
  ...crowd,
  write(total, BIG, nx, ny, side, number, 2.6),
  write("drawings", 19, nx, ny + 30, side, label, 1.5),
].join("\n")}
</svg>
`;
}

if (import.meta.main) {
  const folder = process.argv[2];
  if (!folder) throw new Error("Say which folder growth.json is in: node try/graph.mjs <folder>");
  const file = `${folder}/growth.json`;
  const growth = JSON.parse(readFileSync(file, "utf8"));
  const res = await fetch("https://communitysans.com/api/font/averages");
  if (!res.ok) throw new Error(`averages: ${res.status}`);
  const { letters, sent } = await res.json();
  if (!Number.isInteger(sent) || sent <= 0) throw new Error(`No number of drawings in the answer: ${sent}`);
  // Someone can have their drawings taken out: the graph then waits for the number to pass where it was.
  growth.push([Math.round(Date.now() / 1000), Math.max(sent, growth.at(-1)[1])]);
  for (const [suffix, theme] of Object.entries(THEMES)) writeFileSync(`${folder}/growth${suffix}.svg`, draw(growth, letters, theme));
  writeFileSync(file, `[\n${growth.map((point) => JSON.stringify(point)).join(",\n")}\n]\n`);
  console.log(`${growth.at(-1)[1].toLocaleString("en-US")} drawings, ${growth.length} points`);
}
