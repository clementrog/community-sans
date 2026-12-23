// Runs moves in Node, with nothing to install:
//   node move/run.mjs                     checks the moves of the page
//   node move/run.mjs move/moves/go.js    checks one
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const machine = `const LETTERS = ${read("letters.json")};\n${read("kit.js")}\n${read("frames.js")}`;

// node:vm alone is no wall. So a move runs in a Node of its own, which may not read a file or start a program
// (--permission) and gets no setting, in an empty world that holds nothing of that Node. It is a second lock, not a
// reason to skip reading: watch a stranger's move on the page first.
// Only text comes out of that world, never an object: an object could lead back in. And this Node ends in the same
// breath, before anything the move left for later can run.
const child = `
  import { writeSync } from "node:fs";
  import vm from "node:vm";
  let script = "";
  process.stdin.setEncoding("utf8").on("data", (some) => (script += some)).on("end", () => {
    let said = "-The move did not finish.";
    try {
      const made = vm.runInContext(script, vm.createContext(vm.constants.DONT_CONTEXTIFY), { timeout: Number(process.argv[1]) });
      if (typeof made === "string") said = "+" + made;
    } catch (error) {
      if (typeof error === "string") said = "-" + error;
    }
    for (let left = Buffer.from(said); left.length; ) left = left.subarray(writeSync(1, left));
    process.exit(0);
  });`;

/** The frames of a move, made by the same code as on the page. It gets `limit` milliseconds. */
export function film(code, limit = 8000) {
  const script = `${machine}\ntry { JSON.stringify(film(${JSON.stringify(String(code))})); } catch (error) { throw String(error?.message ?? error); }`;
  const run = spawnSync(process.execPath, ["--permission", "--max-old-space-size=1024", "--input-type=module", "--eval", child, "--", String(limit)], { input: script, encoding: "utf8", env: {}, timeout: limit + 2000, killSignal: "SIGKILL", maxBuffer: 256 * 1024 * 1024 });
  if (run.status !== 0 || !run.stdout) throw new Error("The move did not finish.");
  if (run.stdout[0] !== "+") throw new Error(run.stdout.slice(1, 400));
  return JSON.parse(run.stdout.slice(1));
}

/** How far the last frame is from the first, in pixels, for what shows on the stage. Infinity when their lines differ. */
export function jump({ frames }) {
  const shown = (lines) => lines.filter(([width, ink, ...p]) => ink > 0.05 && p.some((n, i) => i % 2 === 0 && n > -width && n < 1080 + width && p[i + 1] > -width && p[i + 1] < 1080 + width));
  const [last, first] = [shown(frames.at(-1)), shown(frames[0])];
  if (last.length !== first.length) return Infinity;
  return Math.max(0, ...last.map((line, i) => (line.length !== first[i].length ? Infinity : Math.max(...line.slice(2).map((n, j) => Math.abs(n - first[i][j + 2]))))));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = process.argv[2] ? [process.argv[2]] : JSON.parse(read("moves/list.json")).map((name) => fileURLToPath(new URL(`moves/${name}.js`, import.meta.url)));
  for (const path of files) {
    const made = film(readFileSync(path, "utf8"));
    const file = path.split("/").at(-1);
    const end = jump(made);
    console.log(`${file}: "${made.title}" by ${made.by || "nobody yet"}, ${made.seconds} s, last frame ${end === Infinity ? "has other lines than the first" : `${Math.round(end)} px from the first`}`);
  }
}
