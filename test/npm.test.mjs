import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../npm/cli.js", import.meta.url));
const font = readFileSync(new URL("../npm/CommunitySans.woff2", import.meta.url));
const face = readFileSync(new URL("../npm/index.css", import.meta.url), "utf8");

/** A project with these files, and `npx community-sans` run in it. */
function project(t, files) {
  const dir = mkdtempSync(join(tmpdir(), "community-sans-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  const read = (name) => readFileSync(join(dir, name));
  const run = (args = [], cwd = ".") => {
    const { status, stdout, stderr } = spawnSync(process.execPath, [cli, ...args], { cwd: join(dir, cwd), encoding: "utf8" });
    return { status, text: stdout + stderr };
  };
  return { dir, run, read, text: (name) => read(name).toString(), has: (name) => existsSync(join(dir, name)) };
}

test("adds the font next to the stylesheet and its @font-face at the end, once", (t) => {
  const p = project(t, { "package.json": "{}", "src/index.css": "body { margin: 0 }\n" });
  assert.equal(p.run().status, 0);
  assert.equal(p.text("src/index.css"), `body { margin: 0 }\n\n${face}`);
  assert.deepEqual(p.read("src/CommunitySans.woff2"), font);
  assert.equal(p.run().status, 0);
  assert.equal(p.text("src/index.css"), `body { margin: 0 }\n\n${face}`);
});

test("makes a stylesheet when there is none, and keeps what is added to it", (t) => {
  const p = project(t, { "index.html": "" });
  assert.match(p.run().text, /<link rel="stylesheet"/);
  const mine = `${p.text("community-sans.css")}\nh1 { color: red }\n`;
  writeFileSync(join(p.dir, "community-sans.css"), mine);
  assert.equal(p.run().status, 0);
  assert.equal(p.text("community-sans.css"), mine);
});

test("never replaces another file with the font's name", (t) => {
  const p = project(t, { "style.css": "a {}\n", "CommunitySans.woff2": "mine" });
  assert.equal(p.run().status, 1);
  assert.equal(p.text("CommunitySans.woff2"), "mine");
  assert.equal(p.text("style.css"), "a {}\n");
});

test("a site inside another project gets the font in its own stylesheet", (t) => {
  const p = project(t, { "package.json": "{}", "src/index.css": "a {}\n", "site/index.html": "", "site/style.css": "b {}\n" });
  assert.equal(p.run([], "site").status, 0);
  assert.equal(p.text("src/index.css"), "a {}\n");
  assert.ok(p.has("site/CommunitySans.woff2"));
});

test("a stylesheet with another name inside a project makes it ask", (t) => {
  const p = project(t, { "package.json": "{}", "style.css": "a {}\n", "site/index.css": "b {}\n" });
  const { status, text } = p.run([], "site");
  assert.equal(status, 1);
  assert.match(text, /npx community-sans index\.css\n/);
  assert.equal(p.text("style.css") + p.text("site/index.css"), "a {}\nb {}\n");
  assert.ok(!p.has("CommunitySans.woff2"));
});

test("a stylesheet that is a link is left alone", { skip: process.platform === "win32" }, (t) => {
  const p = project(t, { "package.json": "{}", "theme/base.css": "a {}\n", "src/main.ts": "" });
  symlinkSync("../theme/base.css", join(p.dir, "src/main.css"));
  const { status, text } = p.run();
  assert.equal(status, 1);
  assert.match(text, /npx community-sans theme[\\/]base\.css/);
  assert.equal(p.text("theme/base.css"), "a {}\n");
  assert.equal(p.run(["theme/base.css"]).status, 0);
  assert.ok(p.has("theme/CommunitySans.woff2"));
});

test("a folder that leads out of the project is left alone", { skip: process.platform === "win32" }, (t) => {
  const p = project(t, { "other/index.css": "a {}\n", "app/package.json": "{}" });
  symlinkSync(join(p.dir, "other"), join(p.dir, "app/src"));
  assert.equal(p.run([], "app").status, 1);
  assert.equal(p.text("other/index.css"), "a {}\n");
  assert.ok(!p.has("other/CommunitySans.woff2"));
});

test("only an active @font-face of Community Sans counts", (t) => {
  for (const css of [`/* ${face.replace(/\/\*.*?\*\//s, "")} */\n`, '@font-face { font-family: "Community Sans Display"; src: url(x.woff2) }\n']) {
    const p = project(t, { "style.css": css });
    assert.equal(p.run().status, 0);
    assert.ok(p.text("style.css").endsWith(face));
  }
  const p = project(t, { "style.scss": `a {} // ${face.replace(/\/\*.*?\*\//s, "").replace(/\s+/g, " ")}\n` });
  assert.equal(p.run().status, 0);
  assert.ok(p.text("style.scss").endsWith(face));
});

test("with several stylesheets, takes the one the project loads, or asks", (t) => {
  const vite = project(t, { "package.json": "{}", "src/index.css": "a {}\n", "src/main.css": "b {}\n", "src/main.ts": 'import "./main.css";\n' });
  assert.equal(vite.run().status, 0);
  assert.equal(vite.text("src/index.css"), "a {}\n");
  assert.ok(vite.text("src/main.css").endsWith(face));
  const off = { "src/main.js": '// import "./index.css";\nimport "./main.css";\n', "index.html": '<!-- <link rel="stylesheet" href="community-sans.css"> -->' };
  const old = project(t, { "package.json": "{}", "src/index.css": "a {}\n", "src/main.css": "b {}\n", "community-sans.css": face, ...off });
  assert.equal(old.run().status, 0);
  assert.equal(old.text("src/index.css"), "a {}\n");
  assert.ok(old.text("src/main.css").endsWith(face));
  const one = project(t, { "package.json": "{}", "src/App.css": "a {}\n" });
  assert.match(one.run().text, /in src[\\/]App\.css/);
  const p = project(t, { "style.css": "a {}\n", "main.css": "b {}\n" });
  const { status, text } = p.run();
  assert.equal(status, 1);
  assert.match(text, /npx community-sans style\.css\n/);
  assert.equal(p.text("style.css") + p.text("main.css"), "a {}\nb {}\n");
  assert.equal(p.run(["main.css"]).status, 0);
  assert.ok(p.text("main.css").endsWith(face));
});

test("the stylesheet that is loaded comes before one with a usual name", (t) => {
  const vite = project(t, { "package.json": "{}", "src/App.css": "a {}\n", "src/global.css": "b {}\n", "src/main.tsx": 'import "./global.css";\n' });
  assert.equal(vite.run().status, 0);
  assert.equal(vite.text("src/App.css"), "a {}\n");
  assert.ok(vite.text("src/global.css").endsWith(face));
  const link = (href) => `<link rel="stylesheet" href="${href}">`;
  const site = project(t, { "index.html": link("https://x.com/a.css") + link("css/grid.min.css") + link("index.css"), "css/grid.min.css": "g{}", "index.css": "b {}\n", "two.html": link("style.css"), "style.css": "a {}\n" });
  assert.equal(site.run().status, 0);
  assert.equal(site.text("style.css") + site.text("css/grid.min.css"), "a {}\ng{}");
  assert.ok(site.text("index.css").endsWith(face));
  const lib = "node_modules/lib/lib.css";
  const angular = project(t, { "package.json": "{}", "angular.json": `{"styles": ["${lib}", "src/theme.scss"]}`, [lib]: "l {}", "src/theme.scss": "a {}\n" });
  assert.equal(angular.run().status, 0);
  assert.equal(angular.text(lib), "l {}");
  assert.ok(angular.text("src/theme.scss").endsWith(face));
});

test("keeps the bytes and the line ends of what is there", (t) => {
  const latin = Buffer.from('@charset "latin1";\r\n/* d\xe9j\xe0 */\r\n', "latin1");
  const p = project(t, { "style.css": latin });
  assert.equal(p.run().status, 0);
  assert.deepEqual(p.read("style.css").subarray(0, latin.length), latin);
  assert.ok(!/[^\r]\n/.test(p.read("style.css").toString("latin1")));
  const wide = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from("a { content: 'é' }", "utf16le")]);
  const q = project(t, { "style.css": wide });
  assert.equal(q.run().status, 1);
  assert.deepEqual(q.read("style.css"), wide);
  assert.ok(!q.has("CommunitySans.woff2"));
});

test("a stylesheet that can't be written leaves no font behind", { skip: process.platform === "win32" || process.getuid?.() === 0 }, (t) => {
  const p = project(t, { "style.css": "a {}\n" });
  chmodSync(join(p.dir, "style.css"), 0o444);
  assert.equal(p.run().status, 1);
  assert.ok(!p.has("CommunitySans.woff2"));
});
