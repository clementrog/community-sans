import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = (file) => readFileSync(new URL(`../move/${file}`, import.meta.url), "utf8");

/** words.js as a browser with these languages runs it: its words, and what it says. */
function open(languages, cookie = "") {
  const page = { cookie, documentElement: { classList: { add() {} } }, addEventListener() {} };
  return vm.runInNewContext(`${read("words.js")}\n({ WORDS, LANGS, lang, say })`, { document: page, navigator: { languages } });
}
const { WORDS, LANGS } = open(["en"]);

/** What index.html and page.js write for people to read, in English. */
function sentences() {
  const html = read("index.html").replace(/<!--[\s\S]*?-->/g, "").replace(/<(svg|script)[\s\S]*?<\/\1>/g, "");
  const shown = [...html.matchAll(/>([^<]+)</g), ...html.matchAll(/ (?:aria-label|placeholder)="([^"]+)"/g)].map(([, words]) => words.trim());
  const said = [...read("page.js").matchAll(/\b(?:say|put|answer)\((.*)/g)].flatMap(([, rest]) => [...rest.matchAll(/"([^"]*[a-z]{3}[^"]*)"/gi)].map(([, words]) => words));
  return [...shown, ...said].filter((words) => /[a-z]{2}/i.test(words));
}

test("every sentence of the page has its line in each language", () => {
  const names = ["Community Sans", "Claude", "ChatGPT", "GitHub", "English", "Français", "Deutsch", "Español", "Italiano", "Nederlands", "Português", "日本語", "한국어", "简体中文", "繁體中文"];
  const ids = [...read("index.html").matchAll(/ id="(\w+)"/g)].map(([, id]) => id);
  const missing = sentences().filter((words) => !Object.hasOwn(WORDS, words) && !names.includes(words) && !ids.includes(words) && words !== "aria-label");
  assert.deepEqual(missing, []);
  for (const [english, lines] of Object.entries(WORDS)) {
    // Drawn in the crowd's letters, so it stays in English where nobody draws the script.
    const spoken = english === "your/turn" ? LANGS.filter((lang) => !/^(ja|ko|zh)/.test(lang)) : LANGS;
    assert.equal(lines.length, LANGS.length - 1, english);
    assert.equal(lines.filter(Boolean).length, spoken.length - 1, english);
  }
});

test("our own loops have a name in each language", () => {
  for (const name of JSON.parse(read("moves/list.json"))) {
    const title = /title = "(.*)"/.exec(read(`moves/${name}.js`))[1];
    assert.ok(title === "go" || Object.hasOwn(WORDS, title), title);
  }
});

test("a line has the same blanks to fill as the English one", () => {
  const blanks = (words) => (words.match(/\{\w+\}/g) ?? []).sort().join();
  for (const [english, lines] of Object.entries(WORDS)) for (const line of lines.filter(Boolean)) assert.equal(blanks(line), blanks(english), line);
});

test("the menu's choice first, then the browser's languages in their order, then English", () => {
  assert.equal(open(["sv-SE", "es-MX", "fr"]).lang, "es");
  assert.equal(open(["pt-BR", "es-MX"]).lang, "pt");
  for (const tag of ["zh-CN", "zh-SG", "zh"]) assert.equal(open([tag]).lang, "zh-Hans", tag);
  for (const tag of ["zh-TW", "zh-HK", "zh-Hant-HK"]) assert.equal(open([tag]).lang, "zh-Hant", tag);
  assert.equal(open(["fr"], "cs-lang=zh-Hant").lang, "zh-Hant");
  assert.equal(open(["fr-FR"], "a=1; cs-lang=de").lang, "de");
  assert.equal(open(["fr-FR"], "cs-lang=xx").lang, "fr");
  assert.equal(open(["sv"]).lang, "en");
});

test("what has no line stays as it is, and a stranger's words are never read as a line", () => {
  const { say } = open(["fr"]);
  assert.equal(say("toString"), "toString");
  assert.equal(say(" Copy "), " Copier ");
  assert.equal(say("“{title}”", { title: "{title} $& Menu" }), "«\u00a0{title} $& Menu\u00a0»");
});
