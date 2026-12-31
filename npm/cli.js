#!/usr/bin/env node
// npx community-sans            adds the font to the project you are in
// npx community-sans my.css     the same, in the stylesheet you name
// The font file goes next to your main stylesheet and its @font-face at the end of it. Nothing you have is replaced.
import { accessSync, appendFileSync, constants, copyFileSync, existsSync, lstatSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const FILE = "CommunitySans.woff2";
const face = readFileSync(join(here, "index.css"), "latin1");
const say = (...lines) => console.log(["", ...lines, ""].join("\n"));
const stop = (...lines) => {
  console.error(["", ...lines, ""].join("\n"));
  process.exit(1);
};

if (args.some((a) => a === "-h" || a === "--help")) {
  say("npx community-sans", "  Adds Community Sans to this project.", "", "npx community-sans path/to/styles.css", "  Adds it to the stylesheet you name.", "", "https://communitysans.com/docs");
  process.exit(0);
}

// Where frameworks keep their main stylesheet.
const PLACES = [
  "community-sans.css", // from an earlier run
  "src/app/globals.css", "app/globals.css", "src/app/global.css", "app/global.css", // Next.js
  "app/app.css", "app/tailwind.css", // React Router
  "app/assets/css/main.css", "assets/css/main.css", // Nuxt
  "resources/css/app.css", // Laravel
  "src/routes/layout.css", "src/app.css", // SvelteKit
  "src/styles/global.css", "src/styles/globals.css", "src/styles/main.css", // Astro
  "src/index.css", "src/assets/main.css", "src/style.css", "src/styles.css", "src/main.css", "src/App.css", // Vite, Vue, Angular
  "styles/globals.css", "styles/global.css", "styles/main.css", "styles/style.css",
  "css/style.css", "css/styles.css", "css/main.css", "style.css", "styles.css", "main.css",
].flatMap((p) => [p, p.replace(/\.css$/, ".scss")]);
// The files that load it, the first one to start first.
const ENTRIES = ["src/app/layout", "app/layout", "app/root", "src/routes/+layout", "src/layouts/Layout", "src/main", "src/index", "nuxt.config", "index", "src/App"]
  .flatMap((p) => ["tsx", "ts", "jsx", "js", "mjs", "svelte", "astro", "vue", "html"].map((e) => `${p}.${e}`)).concat("angular.json");

const cwd = process.cwd();
const show = (p) => relative(cwd, p) || ".";
// By its name as it is written, so that App.css isn't also app.css on a disk that takes both
const there = (p) => existsSync(p) && readdirSync(dirname(p)).includes(basename(p));
const sheetsIn = (dir) => PLACES.map((p) => join(dir, p)).filter(there);
const which = (sheets) => stop("Which stylesheet does this project load?", ...sheets.map((p) => `  npx community-sans ${show(p)}`));
const hasPage = (dir) => readdirSync(dir).some((f) => f.endsWith(".html"));

/** The project: this folder when it has a page or a main stylesheet of its own, or else the closest one with a package.json. */
function project() {
  if (hasPage(cwd) || sheetsIn(cwd).length) return cwd;
  for (let d = cwd; ; d = dirname(d)) {
    if (existsSync(join(d, "package.json"))) {
      // A stylesheet here with another name may be a small site's, or one part of the project above
      const mine = d === cwd ? [] : readdirSync(cwd).filter((f) => /\.s?css$/.test(f)).map((f) => join(cwd, f));
      return mine.length ? which([...mine, ...sheetsIn(d)]) : d;
    }
    if (dirname(d) === d) return cwd;
  }
}

/** Without its comments. */
const active = (code) => code.replace(/<!--[\s\S]*?(-->|$)|\/\*[\s\S]*?(\*\/|$)/g, "").replace(/(^|[\s;{}])\/\/.*$/gm, "$1");

/** The stylesheet the project loads, whatever its name, or else the only one with a usual name. Otherwise the person chooses. */
function mainSheet(root) {
  const usual = sheetsIn(root);
  for (const entry of ENTRIES.map((p) => join(root, p)).filter((p) => existsSync(p))) {
    const loaded = [...active(readFileSync(entry, "utf8")).matchAll(/["'`]([^"'`\s]+\.s?css)(?:\?[^"'`]*)?["'`]/g)]
      .filter(([, to]) => !/\.(module|min)\.s?css$|^\w+:|^\/\/|node_modules/.test(to))
      .map(([, to]) => {
        const bare = to.replace(/^[~@]{0,2}\//, "");
        return [resolve(dirname(entry), to), ...["", "src", "app", "public"].map((d) => join(root, d, bare))].find((p) => existsSync(p));
      })
      .filter(Boolean);
    if (loaded.length) return loaded.find((p) => usual.includes(p)) ?? loaded[0];
  }
  return usual.length < 2 ? usual[0] : which(usual);
}

const inside = (p, dir) => {
  const to = relative(realpathSync(dir), realpathSync(p));
  return !to.startsWith("..") && !isAbsolute(to);
};
const use = 'font-family: "Community Sans";';

/** Puts the font file in this folder, unless another one has its name. */
function check(font) {
  if (!lstatSync(font, { throwIfNoEntry: false })) return () => copyFileSync(join(here, FILE), font, constants.COPYFILE_EXCL);
  if (existsSync(font) && readFileSync(font).equals(readFileSync(join(here, FILE)))) return () => {};
  return stop(`${show(font)} is another file. Nothing changed.`, "To get this version, move that file away and run the command again.");
}

let sheet;
let root = cwd;
if (args[0]) {
  sheet = resolve(args[0]);
  if (!existsSync(sheet) || ![".css", ".scss"].includes(extname(sheet))) stop(`No stylesheet at ${args[0]}`);
} else {
  root = project();
  sheet = mainSheet(root);
  if (sheet && !inside(sheet, root)) stop(`${show(sheet)} leads out of this project. Nothing changed.`, "To use it all the same:", `  npx community-sans ${show(sheet)}`);
}

// Its font would be looked for next to the link or next to the file, depending on what loads it
if (sheet && lstatSync(sheet).isSymbolicLink()) stop(`${show(sheet)} is a link. Nothing changed.`, "Name the file it leads to:", `  npx community-sans ${show(realpathSync(sheet))}`);

if (!sheet) {
  // no stylesheet to write in: a new one, next to the page
  const css = join(root, "community-sans.css");
  if (lstatSync(css, { throwIfNoEntry: false })) stop(`${show(css)} leads nowhere. Nothing changed.`);
  check(join(root, FILE))();
  writeFileSync(css, face, { flag: "wx" });
  const page = hasPage(root);
  say(`Added ${show(css)} and ${show(join(root, FILE))}`, "", page ? "In the <head> of your page:" : "Load it once:", `  ${page ? '<link rel="stylesheet" href="community-sans.css">' : 'import "./community-sans.css"'}`, "", "Then in your CSS:", `  ${use}`);
} else {
  // Read byte for byte and only added to, so what is there stays as it is, whatever its encoding
  const before = readFileSync(sheet, "latin1");
  if (/^(\xff\xfe|\xfe\xff)|\0/.test(before)) stop(`${show(sheet)} is in UTF-16. Save it as UTF-8 and run the command again. Nothing changed.`);
  const live = extname(sheet) === ".scss" ? active(before) : before.replace(/\/\*[\s\S]*?(\*\/|$)/g, "");
  const had = /@font-face\s*\{[^}]*font-family\s*:\s*(["']?)Community Sans\1\s*[;}]/i.test(live);
  const font = join(dirname(sheet), FILE);
  const put = check(font);
  try {
    accessSync(sheet, constants.W_OK);
  } catch {
    stop(`${show(sheet)} can't be written to. Nothing changed.`);
  }
  put();
  if (!had) {
    const end = before.includes("\r\n") ? "\r\n" : "\n";
    const gap = !before.trim() ? "" : /\n\s*\n$/.test(before) ? "" : before.endsWith("\n") ? end : end + end;
    appendFileSync(sheet, gap + face.replace(/\n/g, end), "latin1");
  }
  say(had ? `${show(sheet)} already has Community Sans` : `Added ${show(font)} and its @font-face in ${show(sheet)}`, "", "In your CSS:", `  ${use}`);
}
