// The page: plays a move, lets anyone change it, and sends it on.
// A move's code never runs here. It runs in cage.html, and only its lines come back.
// Its sentences are in English here, and words.js, which comes first, says them in the visitor's language.

import { still } from "./still.js";

// Without words.js, the page works all the same, in English.
const say = window.say ?? ((english, values = {}) => english.replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all));
const put = window.put ?? ((node, english, values) => void (node.textContent = say(english, values)));

const REPO = "clementrog/community-sans";
const PAGE = "https://communitysans.com/move";
const STAGE = 1080;
const $ = (id) => document.getElementById(id);
const text = async (url, options) => {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.text();
};

// The site passes on the files that GitHub Pages serves. Whoever comes to those goes to the site, loop included.
if (["clementrog.github.io", "clementrog.com"].includes(location.hostname)) location.replace(PAGE + location.hash);

// ---- the cage ----

const machine = Promise.all(["letters.json", "kit.js", "frames.js"].map((file) => text(file))).then(([letters, kit, frames]) => `const LETTERS = ${letters};\n${kit}\n${frames}`);
const waiting = new Map();
const cage = document.createElement("iframe");
cage.setAttribute("sandbox", "allow-scripts");
cage.hidden = true;
const ready = new Promise((resolve) => {
  addEventListener("message", ({ data, source }) => {
    if (source !== cage.contentWindow) return;
    if (data?.ready) return resolve();
    waiting.get(data?.id)?.(data);
    waiting.delete(data?.id);
  });
});
cage.src = "cage.html";
document.body.append(cage);

let asked = 0;
/** A move's film, made in the cage. Whatever comes back is checked: it was made next to a stranger's code. */
async function make(code) {
  const id = ++asked;
  const script = await machine;
  await Promise.race([ready, new Promise((_, stop) => setTimeout(stop, 12_000, new Error(say("The page didn't load in full. Reload it."))))]);
  const answer = await new Promise((resolve) => {
    waiting.set(id, resolve);
    // The cage stops a slow move by itself. This is for a cage that never answers.
    setTimeout(() => waiting.delete(id) && resolve({ error: say("This takes too long to make.") }), 12_000);
    cage.contentWindow.postMessage({ id, machine: script, code }, "*");
  });
  if (answer.error || !answer.film) throw new Error(String(answer.error ?? "Nothing came back."));
  const { title, by, seconds, frames } = answer.film;
  // The limits of frames.js, once more: that file runs beside the stranger's code, this one doesn't.
  let total = 0;
  const all = (list, fine) => Array.from(list).every(fine); // Array.from, as every() skips the holes of a list
  const pair = (line) => Array.isArray(line) && line.length >= 4 && line.length % 2 === 0 && all(line, (n) => Number.isFinite(n) && Math.abs(n) <= 100_000) && line[0] <= 2160;
  const light = (lines) => {
    if (!Array.isArray(lines) || lines.length > 600) return false;
    const size = lines.reduce((sum, line) => sum + (line?.length ?? 0), 0);
    return size <= 2 * (12_000 + 600) && (total += size) <= 2 * 3_000_000 && all(lines, pair);
  };
  if (!(seconds >= 1 && seconds <= 10) || !Array.isArray(frames) || !frames.length || frames.length > 600 || !all(frames, light)) throw new Error("Nothing to play.");
  return { title: String(title).slice(0, 80), by: String(by).slice(0, 40), seconds, frames };
}

// ---- drawing ----

/** One line through the middles of its points, as the site draws the letters. */
function trace(pen, line) {
  pen.lineWidth = line[0];
  pen.globalAlpha = line[1];
  pen.beginPath();
  pen.moveTo(line[2], line[3]);
  const last = line.length - 2;
  if (last === 2) pen.lineTo(line[2] + 0.01, line[3]);
  for (let i = 4; i < last; i += 2) pen.quadraticCurveTo(line[i], line[i + 1], (line[i] + line[i + 2]) / 2, (line[i + 1] + line[i + 3]) / 2);
  if (last > 2) pen.lineTo(line[last], line[last + 1]);
  pen.stroke();
}

/** Where a film comes from, small and light in its corner. The loop's lines pass over it. */
function sign(pen) {
  pen.font = '32px "Community Sans", "IBM Plex Sans", sans-serif';
  pen.textAlign = "right";
  pen.fillStyle = "#a3a3a3";
  pen.fillText(PAGE.replace("https://", ""), STAGE - 40, STAGE - 40);
}

function draw(canvas, lines, ink, paper, signed) {
  const pen = canvas.getContext("2d");
  const k = canvas.width / STAGE;
  pen.setTransform(k, 0, 0, k, 0, 0);
  pen.globalAlpha = 1;
  if (paper) (pen.fillStyle = paper), pen.fillRect(0, 0, STAGE, STAGE);
  else pen.clearRect(0, 0, STAGE, STAGE);
  if (signed) sign(pen);
  pen.strokeStyle = ink;
  pen.lineCap = pen.lineJoin = "round";
  for (const line of lines) if (line[0] > 0 && line[1] > 0) trace(pen, line);
}

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const phone = matchMedia("(max-width: 860px)");
const dark = matchMedia("(prefers-color-scheme: dark)");
const playing = new Map(); // canvas → { film, from }
const inSight = new Set();
const sight = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => inSight[isIntersecting ? "add" : "delete"](target)));

/** The stage is the other way round: light lines on ink, and ink on light in the dark. */
const inkOf = (canvas) => (dark.matches === (canvas !== $("stage")) ? "#fafafa" : "#0a0a0a");

function play(canvas, film) {
  playing.delete(canvas); // so that the last one to start is the last in the list
  playing.set(canvas, { film, from: performance.now() });
  // Out of sight, it waits on a frame from its middle.
  draw(canvas, film.frames[film.frames.length >> 1], inkOf(canvas));
  sight.observe(canvas);
}

let before = 0;
let slow = 0;
requestAnimationFrame(function tick(time) {
  requestAnimationFrame(tick); // first, so that one bad frame doesn't stop the others
  // About a second and a half of slow frames in a row, and a loop stops on a still: the one on stage if it isn't ours, or the last to start.
  slow = time - before > 100 ? slow + Math.min(time - before, 500) : 0;
  before = time;
  if (slow >= 1500) {
    const heavy = now && !now.ours && playing.has($("stage")) ? $("stage") : [...playing.keys()].at(-1);
    playing.delete(heavy);
    slow = 0;
    if (heavy === $("stage")) put($("note"), "This is too heavy to play here. Fewer lines, or fewer points, will do it.");
  }
  for (const [canvas, { film, from }] of playing) {
    if (!canvas.isConnected) playing.delete(canvas);
    else if (inSight.has(canvas)) {
      const k = calm.matches && canvas !== $("stage") ? 0 : (((time - from) / 1000 / film.seconds) % 1 + 1) % 1;
      draw(canvas, film.frames[Math.floor(k * film.frames.length)], inkOf(canvas));
    }
  }
});

// ---- the move on stage ----

let now = null; // what plays there: { code, film, ours }. Our own loops have their names in every language
let mine = null; // the loop this visitor made: { code, film }, and its `id` once it is saved

/** An answer pasted whole: only what is between its ``` marks, when it has some. */
const clean = (code) => `${(code.match(/```\w*\n([\s\S]*?)```/)?.[1] ?? code).trim()}\n`;
const nameOf = ({ film: { title }, ours }) => (ours || !title ? say(title || "untitled") : title);
const quoted = (move) => say("“{title}”", { title: nameOf(move) });
/** “the H does push-ups” by Ada, the name in one piece. */
const caption = (box, move) =>
  box.replaceChildren(
    Object.assign(document.createElement("b"), { textContent: quoted(move) }),
    " ",
    Object.assign(document.createElement("i"), { textContent: move.film.by && say("by {name}", { name: move.film.by }).replace(/ /g, "\u00a0") }),
  );

let turn = 0;
function stage(move) {
  turn++; // whatever a link was loading is out of date
  now = move;
  put($("note"), "");
  play($("stage"), move.film);
  named();
  mark();
}
function named() {
  $("stage").setAttribute("aria-label", nameOf(now));
  caption($("what"), now);
}
/** On a phone, down to the loop, so that the step under it shows too. */
const toTop = () => scrollTo({ top: phone.matches ? $("stage").closest("section").offsetTop - 6 : 0, behavior: calm.matches ? "auto" : "smooth" });

// The page is at /move, and a saved loop at /move/<id>.
const [, home, linked] = location.pathname.match(/^(.*?)(?:\/([\w-]{10}))?$/);
const address = (rest = "") => history.replaceState(null, "", home + rest);

// ---- the steps ----

const steps = [...$("steps").children];
const heads = steps.map((step) => step.querySelector("h2 button"));
function step(n) {
  document.body.dataset.step = n;
  steps.forEach((one, i) => (i === n - 1 ? one.setAttribute("aria-current", "step") : one.removeAttribute("aria-current")));
}
heads.forEach((head, i) => (head.onclick = () => (i === 2 ? showMine() : step(i + 1))));
/** Step 3 is only ever about the loop that just played: another answer closes it. */
const closeSaving = () => (heads[2].disabled = true);

/** Says how it went on the button itself, for a moment. */
function answer(button, words, label) {
  put(button, words);
  clearTimeout(button.wait);
  button.wait = setTimeout(put, 1800, button, label);
}
/** For a page without https, where the clipboard is closed. */
function copyByHand(words) {
  const box = Object.assign(document.createElement("textarea"), { value: words });
  document.body.append(box);
  box.select();
  const done = document.execCommand("copy");
  box.remove();
  return done;
}
const copy = async (words) => (await navigator.clipboard?.writeText(words).then(() => true, () => false)) || copyByHand(words);

// 1. An idea, and an AI to write it.

const [prompt, example] = [text("prompt.txt"), text("moves/go.js")];
async function asking() {
  const shape = (await example).trim();
  const idea = $("idea").value.trim() || say("the t falls in love with the x");
  const words = (await prompt).replace("{IDEA}", () => idea).replace("{EXAMPLE}", () => shape);
  $("claude").href = `https://claude.ai/new?q=${encodeURIComponent(words)}`;
  $("chatgpt").href = `https://chatgpt.com/?q=${encodeURIComponent(words)}`;
  return words;
}
$("idea").oninput = asking;

// A phone may drop the page while its owner is at the AI's: it comes back to the same step.
let away = false;
function leave() {
  $("ask").open = false;
  put($("trouble"), "");
  away = true;
  try {
    sessionStorage.setItem("move-idea", $("idea").value);
  } catch {}
}
$("claude").onclick = $("chatgpt").onclick = () => {
  leave();
  setTimeout(() => step(2)); // once the link has opened
};
$("copy").onclick = async () => {
  leave();
  const done = await copy(await asking());
  step(2);
  put($("trouble"), done ? "The message is copied. Give it to your AI, then come back with its answer." : "Can't copy here. Try Claude or ChatGPT.");
};
addEventListener("pointerdown", ({ target }) => $("ask").contains(target) || ($("ask").open = false));
addEventListener("keydown", ({ key }) => {
  if (key !== "Escape" || !$("ask").open) return;
  $("ask").open = false;
  $("ask").firstElementChild.focus();
});
addEventListener("focus", () => {
  if (!away) return;
  away = false;
  $("code").focus();
  $("code").select();
});

// 2. Its answer, played.

$("code").oninput = () => {
  closeSaving();
  $("play").disabled = !$("code").value.trim();
  put($("trouble"), "");
};
$("play").onclick = async () => {
  const code = clean($("code").value);
  closeSaving();
  $("play").disabled = $("code").readOnly = true;
  put($("trouble"), "");
  try {
    mine = { code, film: await make(code) };
  } catch (error) {
    return /\bexport\s+default\b/.test(code)
      ? put($("trouble"), "It doesn't play. Send this to the AI, and paste its new answer: {error}", { error: error.message })
      : put($("trouble"), "This isn't the answer. Copy everything the AI wrote back.");
  } finally {
    $("play").disabled = $("code").readOnly = false;
  }
  mine.film.by ||= $("name").value.trim(); // typed for the loop before
  filmed = null;
  if (!filming) put($("film"), "Download the film");
  $("name").value = mine.film.by;
  $("unsaved").hidden = false;
  $("saved").hidden = true;
  put($("refused"), "Once saved, anyone can watch it and use it.");
  heads[2].disabled = false;
  showMine();
  heads[2].focus({ preventScroll: true }); // the button just pressed is gone
};

function showMine() {
  if (!heads[2].disabled) step(3);
  address(mine.id && `/${mine.id}`);
  stage(mine);
  turnOver();
  toTop();
}

// 3. Saved, it has a link of its own.

$("name").oninput = () => {
  mine.film.by = $("name").value.trim();
  if (now === mine) named();
};
$("save").onclick = async () => {
  const made = mine;
  $("save").disabled = $("name").disabled = true;
  const { title, by } = made.film;
  const saved = await fetch("/api/font/loops", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: made.code, by, title, still: still(made.film) }), signal: AbortSignal.timeout(15_000) })
    .then((res) => res.json())
    .catch(() => null);
  $("save").disabled = $("name").disabled = false;
  if (mine !== made) return;
  if (!saved?.id) return put($("refused"), saved?.error ?? "Not saved. Try again.");
  made.id = saved.id;
  const link = `${location.origin}${home}/${made.id}`;
  $("address").value = link.replace(/^https?:\/\//, "");
  $("link").onclick = async () => answer($("link"), (await copy(link)) ? "Copied" : "Can't copy", "Copy");
  posting(link);
  $("unsaved").hidden = true;
  $("saved").hidden = false;
  try {
    sessionStorage.removeItem("move-idea");
  } catch {}
  if (heads[2].disabled) return; // busy with another answer by now
  showMine();
  heads[2].focus({ preventScroll: true });
};

/** The post for X, ready to send. */
function posting(link) {
  const words = mine.film.title ? say("{title}, with letters drawn by everyone.", { title: quoted(mine) }) : say("Made with letters drawn by everyone.");
  $("post").href = `https://x.com/intent/post?${new URLSearchParams({ text: `${words} @clementrog @community_sans`, url: link })}`;
}

$("address").onfocus = () => $("address").select();

$("again").onclick = () => {
  $("idea").value = $("code").value = "";
  $("play").disabled = true;
  closeSaving();
  asking();
  step(1);
  $("idea").focus();
};

let filming = false;
let filmed = null; // the film of `mine`, once made on a phone
const share = () => navigator.share({ files: [filmed] }).catch(() => {});
$("film").onclick = () => (filmed ? share() : record());

/** The loop as a film, drawn once in real time: at least 5 seconds, so a short loop comes round again. */
async function record() {
  const { film } = mine;
  const button = $("film");
  const canvas = Object.assign(document.createElement("canvas"), { width: STAGE, height: STAGE });
  const type = ["video/mp4;codecs=avc1.640028", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find((t) => window.MediaRecorder?.isTypeSupported(t));
  if (!type || !canvas.captureStream) return answer(button, "Can't film here", "Download the film");
  const length = film.seconds * Math.ceil(5 / film.seconds);
  draw(canvas, film.frames[0], "#0a0a0a", "#fff", true);
  const recorder = new MediaRecorder(canvas.captureStream(60), { mimeType: type, videoBitsPerSecond: 12_000_000 });
  const parts = [];
  recorder.ondataavailable = ({ data }) => parts.push(data);
  const done = new Promise((resolve) => (recorder.onstop = resolve));
  button.disabled = filming = true;
  recorder.start();
  const from = performance.now();
  await new Promise((resolve) => {
    (function shoot() {
      const seconds = (performance.now() - from) / 1000;
      if (seconds >= length) return resolve();
      draw(canvas, film.frames[Math.floor(((seconds / film.seconds) % 1) * film.frames.length)], "#0a0a0a", "#fff", true);
      put(button, "Filming, {seconds}", { seconds: Math.ceil(length - seconds) });
      requestAnimationFrame(shoot);
    })();
  });
  recorder.stop();
  await done;
  button.disabled = filming = false;
  put(button, "Download the film");
  const file = new File(parts, `${slug(film.title)}.${type.includes("mp4") ? "mp4" : "webm"}`, { type: type.split(";")[0] });
  // A phone saves a film through its share sheet, a computer in its downloads.
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    if (mine.film !== film) return; // another loop was made meanwhile
    filmed = file;
    put(button, "Share the film");
    return;
  }
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
const slug = (title) => title.normalize("NFD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "my-move";

// ---- the wall ----

const ours = new Map(); // name → { code, film, ours }
const tiles = new Map(); // button → its move
const mark = () => tiles.forEach((move, button) => button.setAttribute("aria-current", move === now || (!!move.id && move.id === now?.id)));

/** A loop of the wall, and what a click does: `rest` is the end of its address, and `show` puts it on stage. */
function tile(rest, move, show = () => stage(move)) {
  const button = Object.assign(document.createElement("button"), { type: "button" });
  tiles.set(button, move);
  button.append(Object.assign(document.createElement("canvas"), { width: 480, height: 480 }), document.createElement("span"));
  caption(button.lastChild, move);
  button.onclick = () => {
    if (document.body.dataset.step === "3") step(1); // which is about another loop
    address(rest);
    show();
    toTop();
  };
  $("others").append(button);
  return button;
}

/** One of ours, or of a pull request. */
function hang(name, move) {
  move.film.title ||= name;
  ours.set(name, move);
  play(tile(`#${name}`, move).firstChild, move.film);
}

/**
 * One that someone saved, picked for the wall. Its film is made when its tile comes near the screen, and dropped when it
 * leaves: all of them together would be too heavy for a phone. One at a time too, or they would all look slow.
 */
let queue = Promise.resolve();
function hangSaved({ id, title, by, code }) {
  const move = { id, code, film: { title, by } };
  const film = async () => ({ ...(await make(code)), title, by });
  const button = tile(`/${id}`, move, async () => {
    const asked = ++turn;
    const made = playing.get(canvas)?.film ?? (await film().catch(() => null));
    if (made && asked === turn) stage({ ...move, film: made });
  });
  const canvas = button.firstChild;
  let near = false;
  const watch = new IntersectionObserver((entries) => {
    near = entries.at(-1).isIntersecting;
    if (!near) return void playing.delete(canvas);
    queue = queue.then(async () => {
      if (!near || playing.has(canvas)) return;
      try {
        const made = await film();
        if (near) play(canvas, made);
      } catch (error) {
        console.error(id, error);
        watch.disconnect();
        tiles.delete(button);
        button.remove();
      }
    });
  }, { rootMargin: "200px" });
  watch.observe(button);
}

/** The last tile says "your turn", until the visitor's own loop takes its place. */
const yours = Object.assign(document.createElement("button"), { type: "button" });
yours.append(Object.assign(document.createElement("canvas"), { width: 480, height: 480 }), document.createElement("span"));
yours.setAttribute("aria-label", "");
put(yours.getAttributeNode("aria-label"), "Your turn");
yours.onclick = () => {
  step(1);
  $("idea").focus();
};
function turnOver() {
  tiles.set(yours, mine);
  play(yours.firstChild, mine.film);
  caption(yours.lastChild, mine);
  yours.removeAttribute("aria-label");
  yours.onclick = showMine;
  mark();
}
/** The invitation, drawn in the visitor's language. */
async function invite() {
  const [above, below] = say("your/turn").split("/");
  const film = await make((await yourTurn).replace('"your"', JSON.stringify(above)).replace('"turn"', JSON.stringify(below)));
  if (!tiles.has(yours)) play(yours.firstChild, film);
}

/** Another language, picked in the menu. words.js has already changed its own sentences. */
document.addEventListener("languagepicked", () => {
  if (now) named();
  tiles.forEach((move, button) => caption(button.lastChild, move));
  if (mine?.id) posting(`${location.origin}${home}/${mine.id}`);
  asking();
  invite();
});

// ---- which move ----

/** The code in a link made before loops were saved: squeezed, then written with letters a link can hold. */
async function unpack(packed) {
  const bytes = Uint8Array.from(atob(packed.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const parts = [];
  for (let size = 0; ; ) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((size += value.length) > 100_000) throw new Error(say("This link is too long."));
    parts.push(value);
  }
  return new Blob(parts).text();
}

const github = async (path) => JSON.parse(await text(`https://api.github.com/repos/${REPO}/${path}`));

/** The moves of a pull request, as { name, code }. */
async function movesOf({ number, head }) {
  const files = await github(`pulls/${number}/files?per_page=100`);
  const names = files.filter(({ filename, status }) => status !== "removed" && /^move\/moves\/[\w-]+\.js$/.test(filename)).slice(0, 6);
  return Promise.all(names.map(async ({ filename }) => ({ name: `pr=${number}`, code: await text(`https://raw.githubusercontent.com/${head.repo.full_name}/${head.sha}/${filename}`) })));
}

/** The loop the address leads to, as { code, by }, when it isn't one of ours. Only a saved one has its name apart. */
async function lead(hash) {
  const broken = () => Promise.reject(new Error(say("This link is broken.")));
  if (hash.startsWith("code=")) return unpack(hash.slice(5)).then((code) => ({ code }), broken);
  if (/^pr=\d+$/.test(hash)) return (await movesOf(await github(`pulls/${hash.slice(3)}`)))[0] ?? Promise.reject(new Error("No move in this pull request."));
  if (linked && !hash) return text(`/api/font/loops?id=${linked}`).then(JSON.parse).catch(broken);
}

async function open() {
  const mark = ++turn;
  let wrong = "";
  let move;
  try {
    const hash = decodeURIComponent(location.hash.slice(1));
    move = ours.get(hash);
    const { code, by } = (!move && (await lead(hash))) || {};
    if (code) move = { code, film: await make(code) };
    if (by !== undefined) (move.film.by = by), (move.id = linked);
  } catch (error) {
    wrong = say("{wrong} Here is one of ours.", { wrong: error instanceof URIError ? say("This link is broken.") : error.message });
  }
  move ??= await first.catch((error) => void (wrong = error.message));
  if (mark !== turn) return;
  if (move) stage(move);
  put($("note"), wrong);
}

// A loop that can't be read is left out, and the others play.
const yourTurn = text("moves/your-turn.js");
const saved = text("/api/font/loops/wall", { signal: AbortSignal.timeout(8000) }).then((answer) => JSON.parse(answer).loops).catch((error) => (console.error("the wall", error), []));
const listed = await Promise.all(JSON.parse(await text("moves/list.json")).map(async (name) => [name, await text(`moves/${name}.js`).catch((error) => console.error(name, error))]));
const names = listed.filter(([, code]) => code).map(([name]) => name);
const codes = listed.map(([, code]) => code).filter(Boolean);
asking();
try {
  const idea = sessionStorage.getItem("move-idea");
  if (idea !== null) ($("idea").value = idea), step(2);
} catch {}

// The stage first, the others behind it.
const start = Math.max(0, names.indexOf(location.hash.slice(1)));
const filmOf = async (i) => ({ code: codes[i], film: await make(codes[i]), ours: true });
const first = filmOf(start);
open();
queue = first.catch(() => {});
(await saved).forEach(hangSaved);
mark();
for (const [i, name] of names.entries()) {
  try {
    hang(name, await (i === start ? first : filmOf(i)));
    mark();
  } catch (error) {
    console.error(name, error);
  }
}
$("others").append(yours);
await invite();
// Every move sent as a pull request that nobody has answered yet.
if (location.hash === "#waiting") {
  $("others").replaceChildren();
  const trouble = (words) => put($("note"), words);
  const pulls = await github("pulls?state=open&per_page=50").catch((error) => (trouble(error.message), []));
  for (const pull of pulls) {
    const sent = await movesOf(pull).catch((error) => (trouble(`Pull request ${pull.number}: ${error.message}`), []));
    for (const { name, code } of sent) {
      try {
        hang(name, { code, film: await make(code) });
      } catch (error) {
        console.error(name, error);
      }
    }
  }
}
addEventListener("hashchange", open);
