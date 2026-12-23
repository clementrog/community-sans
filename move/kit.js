// What a move can use. A plain script, no imports: the page runs it in a locked frame (cage.html),
// and Node runs the same text (run.mjs).
//
// The stage is 1080 × 1080, y down. A line is { points: [[x, y], …], width, ink }:
// width in pixels, ink from 0 (invisible) to 1 (black).

const STAGE = 1080;
const BASELINE = 258; // in the drawing box the letters come from
const CAPITAL = 150; // from the baseline to the top of a capital, in the same units
const PEN = 10; // the letters' own thickness, in the same units
const GAP = 26; // between two letters, in the same units
const TAU = Math.PI * 2;

// ---- letters ----

/**
 * The lines of a text, centred on x, standing on y. `size` is the height of a capital, in pixels.
 * Each line knows its letter: `char`, and `at`, the letter's place in the text.
 */
function write(text, { x = STAGE / 2, y = STAGE / 2, size = 300, align = "centre", gap = GAP } = {}) {
  const k = size / CAPITAL;
  const lines = [];
  let pen = 0;
  [...text].forEach((char, at) => {
    const paths = LETTERS[char];
    if (!paths) return void (pen += 70 * k);
    const xs = paths.flat().map((p) => p[0]);
    const left = Math.min(...xs);
    for (const path of paths) lines.push({ points: path.map(([px, py]) => [pen + (px - left) * k, y + (py - BASELINE) * k]), width: PEN * k, ink: 1, char, at });
    pen += (Math.max(...xs) - left + gap) * k;
  });
  const wide = Math.max(0, pen - gap * k);
  return shift(lines, align === "left" ? x : align === "right" ? x - wide : x - wide / 2, 0);
}

/** Only the lines of one letter of a text: the first is 0. */
const letter = (lines, at) => lines.filter((line) => line.at === at);

// ---- moving lines ---- each returns new lines, and takes one line or many

const each = (lines, change) => [lines].flat(Infinity).map((line) => ({ ...line, points: line.points.map((p, i) => change(p, i, line)) }));

const shift = (lines, dx, dy = 0) => each(lines, ([x, y]) => [x + dx, y + dy]);

/** Turns by degrees, clockwise, around (cx, cy), or around the middle. */
function turn(lines, degrees, cx, cy) {
  const b = box(lines);
  const [ox, oy] = [cx ?? b.cx, cy ?? b.cy];
  const [cos, sin] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  return each(lines, ([x, y]) => [ox + (x - ox) * cos - (y - oy) * sin, oy + (x - ox) * sin + (y - oy) * cos]);
}

/** Makes lines k times bigger around (cx, cy), or around the middle. Their thickness follows. */
function grow(lines, k, cx, cy) {
  const b = box(lines);
  const [ox, oy] = [cx ?? b.cx, cy ?? b.cy];
  return each(lines, ([x, y]) => [ox + (x - ox) * k, oy + (y - oy) * k]).map((line) => ({ ...line, width: line.width * Math.abs(k) }));
}

/** The box around lines: { x, y, w, h, cx, cy }. */
function box(lines) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { points } of [lines].flat(Infinity)) for (const [x, y] of points) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

// ---- along a line ----

/** How far each point of a line is from its start. Measured once for each line. */
const measured = new WeakMap();
function lengths(points) {
  let far = measured.get(points);
  if (!far) {
    far = [0];
    for (let i = 1; i < points.length; i++) far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    measured.set(points, far);
  }
  return far;
}

/** The point at k (0 the start, 1 the end) of a line. */
function along({ points }, k) {
  if (points.length < 2) return [...points[0]];
  const far = lengths(points);
  const want = clamp(k) * far.at(-1);
  let [low, high] = [1, points.length - 1];
  while (low < high) {
    const half = (low + high) >> 1;
    if (far[half] < want) low = half + 1;
    else high = half;
  }
  const part = (want - far[low - 1]) / (far[low] - far[low - 1] || 1);
  return [0, 1].map((n) => mixed(points[low - 1][n], points[low][n], part));
}

/** The same line with n points, evenly spaced. */
const even = (line, n = 48) => ({ ...line, points: Array.from({ length: n }, (_, i) => along(line, i / (n - 1))) });

/** The part of lines from k0 to k1, each from 0 to 1: with k1 growing, a pen writes them. */
const part = (lines, k0, k1) =>
  k1 <= k0 ? [] : [lines].flat(Infinity).map((line) => (k0 <= 0 && k1 >= 1) || line.points.length < 2 ? line : { ...line, points: Array.from({ length: 48 }, (_, i) => along(line, mixed(k0, k1, i / 47))) });

/** Between two lines: a at k = 0, b at k = 1. */
function mix(a, b, k) {
  const [p, q] = [even(a), even(b)];
  return { ...a, width: mixed(a.width, b.width, k), points: p.points.map(([x, y], i) => [mixed(x, q.points[i][0], k), mixed(y, q.points[i][1], k)]) };
}

// ---- time ----

const mixed = (a, b, k) => a + (b - a) * k;
const clamp = (k) => Math.min(1, Math.max(0, k));
/** 0 until t reaches `from`, 1 after `to`. */
const between = (t, from, to) => clamp((t - from) / (to - from));
/** Slow, fast, slow. */
const ease = (k) => ((k = clamp(k)), k * k * (3 - 2 * k));
/** From -1 to 1 and back, `times` in the loop. */
const wave = (t, times = 1) => Math.sin(t * times * TAU);
/** A number from 0 to 1, always the same for the same seed. */
const random = (seed) => ((seed = Math.sin(seed * 127.1 + 311.7) * 43758.5453), seed - Math.floor(seed));
