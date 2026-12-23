// Runs moves in Node, with nothing to install:
//   node move/run.mjs                checks every move
//   node move/run.mjs moves/go.js    checks one
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const machine = `const LETTERS = ${read("letters.json")};\n${read("kit.js")}\n${read("frames.js")}`;

/** The frames of a move, made by the same code as on the page. It gets 10 seconds and nothing of Node. */
export function film(code) {
  const world = vm.createContext({ code }, { codeGeneration: { strings: true, wasm: false } });
  return JSON.parse(vm.runInContext(`${machine}\nJSON.stringify(film(code))`, world, { timeout: 10_000 }));
}

/** How far the last frame is from the first, in pixels, for what shows on the stage. Infinity when their lines differ. */
export function jump({ frames }) {
  const shown = (lines) => lines.filter(([width, ink, ...p]) => ink > 0.05 && p.some((n, i) => i % 2 === 0 && n > -width && n < 1080 + width && p[i + 1] > -width && p[i + 1] < 1080 + width));
  const [last, first] = [shown(frames.at(-1)), shown(frames[0])];
  if (last.length !== first.length) return Infinity;
  return Math.max(0, ...last.map((line, i) => (line.length !== first[i].length ? Infinity : Math.max(...line.slice(2).map((n, j) => Math.abs(n - first[i][j + 2]))))));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = process.argv[2] ? [process.argv[2]] : readdirSync(new URL("moves/", import.meta.url)).filter((f) => f.endsWith(".js")).map((f) => `moves/${f}`);
  for (const file of files) {
    const made = film(readFileSync(process.argv[2] && !file.startsWith("moves/") ? file : new URL(file, import.meta.url), "utf8"));
    const end = jump(made);
    console.log(`${file}: "${made.title}" by ${made.by || "nobody yet"}, ${made.seconds} s, last frame ${end === Infinity ? "has other lines than the first" : `${Math.round(end)} px from the first`}`);
  }
}
