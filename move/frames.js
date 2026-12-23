// Runs a move and returns its frames: plain numbers, checked. Also a plain script, after kit.js.

const FPS = 60;
const MOST = { seconds: 10, lines: 600, points: 12_000, total: 3_000_000, width: 2160, far: 100_000 };

/** A move's file, as a function of t with its title, its author and its length. */
function read(code) {
  const body = code
    .replace(/\bexport\s+default\s+/, "__move.play = ")
    .replace(/\bexport\s+(?:const|let|var)\s+(title|by|seconds)\s*=/g, "__move.$1 =");
  if (/^\s*import\b/m.test(body)) throw new Error("A move can't import anything. Everything it can use is already there.");
  const move = {};
  new Function("__move", ...KIT_NAMES, `"use strict";\n${body}`)(move, ...KIT);
  if (typeof move.play !== "function") throw new Error("Nothing to play: the file needs `export default function move(t) { … }`.");
  const seconds = Number(move.seconds ?? 5);
  if (!(seconds >= 1 && seconds <= MOST.seconds)) throw new Error(`A loop lasts 1 to ${MOST.seconds} seconds.`);
  return { play: move.play, seconds, title: String(move.title ?? "").slice(0, 80), by: String(move.by ?? "").slice(0, 40) };
}

/** One frame: for each line, [width, ink, x, y, x, y, …]. */
function frame(play, t) {
  const lines = [play(t)].flat(Infinity).filter(Boolean);
  if (lines.length > MOST.lines) throw new Error(`Too many lines in one frame: ${lines.length}, and ${MOST.lines} at most.`);
  let points = 0;
  return lines.map((line) => {
    if (!Array.isArray(line.points)) throw new Error("move(t) must return lines, such as write(\"go\").");
    if (!line.points.length || !line.points.every((p) => Array.isArray(p) && p.length === 2)) throw new Error("Every line needs points, and every point is [x, y].");
    if ((points += line.points.length) > MOST.points) throw new Error(`Too many points in one frame: ${MOST.points} at most.`);
    const flat = [Math.max(0, Number(line.width ?? 20)), clamp(Number(line.ink ?? 1)), ...line.points.flat()].map((n) => Math.round(n * 10) / 10);
    flat[1] = clamp(Number(line.ink ?? 1));
    if (!flat.every(Number.isFinite)) throw new Error(`A line holds something that is not a number, at t = ${t.toFixed(2)}.`);
    if (flat[0] > MOST.width || flat.some((n) => Math.abs(n) > MOST.far)) throw new Error("A line is too wide or too far away.");
    return flat;
  });
}

function film(code) {
  const { play, seconds, title, by } = read(code);
  const count = Math.round(seconds * FPS);
  const frames = [];
  for (let i = 0, total = 0; i < count; i++) {
    frames.push(frame(play, i / count));
    if ((total += frames[i].reduce((sum, line) => sum + line.length, 0)) > 2 * MOST.total) throw new Error("Too many points in all. A shorter loop, or fewer lines, will do it.");
  }
  return { title, by, seconds, frames };
}

const KIT = [STAGE, LETTERS, write, letter, shift, turn, grow, box, along, even, part, mix, mixed, clamp, between, ease, wave, random];
const KIT_NAMES = "STAGE LETTERS write letter shift turn grow box along even part mix mixed clamp between ease wave random".split(" ");
