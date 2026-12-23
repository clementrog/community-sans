// The page: plays a move, lets anyone change it, and sends it on.
// A move's code never runs here. It runs in cage.html, and only its lines come back.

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
  await Promise.race([ready, new Promise((_, stop) => setTimeout(stop, 12_000, new Error("The page didn't load in full. Reload it.")))]);
  const answer = await new Promise((resolve) => {
    waiting.set(id, resolve);
    // The cage stops a slow move by itself. This is for a cage that never answers.
    setTimeout(() => waiting.delete(id) && resolve({ error: "This takes too long to make." }), 12_000);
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

function draw(canvas, lines, ink, paper) {
  const pen = canvas.getContext("2d");
  const k = canvas.width / STAGE;
  pen.setTransform(k, 0, 0, k, 0, 0);
  pen.globalAlpha = 1;
  if (paper) (pen.fillStyle = paper), pen.fillRect(0, 0, STAGE, STAGE);
  else pen.clearRect(0, 0, STAGE, STAGE);
  pen.strokeStyle = ink;
  pen.lineCap = pen.lineJoin = "round";
  for (const line of lines) if (line[0] > 0 && line[1] > 0) trace(pen, line);
}

const still = matchMedia("(prefers-reduced-motion: reduce)");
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
    if (heavy === $("stage")) $("error").textContent = "This is too heavy to play here. Fewer lines, or fewer points, will do it.";
  }
  for (const [canvas, { film, from }] of playing) {
    if (!canvas.isConnected) playing.delete(canvas);
    else if (inSight.has(canvas)) {
      const k = still.matches && canvas !== $("stage") ? 0 : (((time - from) / 1000 / film.seconds) % 1 + 1) % 1;
      draw(canvas, film.frames[Math.floor(k * film.frames.length)], inkOf(canvas));
    }
  }
});

// ---- the move on stage ----

let now = null; // { code, film, ours, mine }, mine being the one this visitor pasted

/** What shares a move works only for the move on stage: closed from the first key typed until that one plays. */
let filming = false;
function sending(open) {
  $("post").setAttribute("aria-disabled", !open);
  if (!open) $("post").removeAttribute("href");
  $("link").disabled = !open;
  $("film").disabled = !open || filming;
}
sending(false);

const slug = (title) => title.normalize("NFD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "my-move";

/** A move's code inside a link: squeezed, then written with letters a link can hold. */
async function pack(code) {
  const bytes = new Uint8Array(await new Response(new Blob([code]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());
  return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function unpack(packed) {
  const bytes = Uint8Array.from(atob(packed.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const parts = [];
  for (let size = 0; ; ) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((size += value.length) > 100_000) throw new Error("This link is too long.");
    parts.push(value);
  }
  return new Blob(parts).text();
}

const ours = new Map(); // name → { code, film }
const linkTo = async (code) => {
  const known = [...ours].find(([, move]) => clean(move.code) === code);
  return PAGE + (known ? `#${known[0]}` : `#code=${await pack(code)}`);
};

/** An answer pasted whole: only what is between its ``` marks, when it has some. */
const clean = (code) => `${(code.match(/```\w*\n([\s\S]*?)```/)?.[1] ?? code).trim()}\n`;

const quoted = (title) => `“${title || "untitled"}”`;

let run = 0;
async function show(given, { mine = false } = {}) {
  const turn = ++run;
  const code = clean(given);
  sending(false);
  clearTimeout(typing);
  let film;
  try {
    film = await make(code);
  } catch (error) {
    if (turn === run) $("error").textContent = !mine ? error.message : /\bexport\s+default\b/.test(code) ? `It doesn't play. Send this to the AI, and paste its new answer: ${error.message}` : "This isn't the answer. Copy everything the AI wrote back.";
    return;
  }
  if (turn !== run) return;
  now = { code, film, mine, ours: codes.some((one) => clean(one) === code) };
  filmed = null;
  if (!filming) $("film").textContent = "Save the film";
  $("error").textContent = "";
  const first = mine && !document.body.hasAttribute("data-made");
  document.body.toggleAttribute("data-made", mine);
  if (mine) {
    if (document.activeElement !== $("name")) $("name").value = film.by;
    turnOver(film, code);
  }
  if (first) {
    if (matchMedia("(pointer: coarse)").matches) $("code").blur(); // the keyboard would hide the loop
    $("code").scrollTop = 0;
    scrollTo({ top: 0, behavior: still.matches ? "auto" : "smooth" });
  }
  play($("stage"), film);
  $("stage").setAttribute("aria-label", film.title);
  $("what").replaceChildren(quoted(film.title), " ", Object.assign(document.createElement("span"), { textContent: film.by && `by ${film.by}` }));
  mark();
  const link = await linkTo(code);
  if (turn !== run) return;
  const long = link.length > 4000; // X makes no link of an address over 4,096
  if (long && mine) $("error").textContent = "This loop is too long for a link on X. Save the film, and add it to your post.";
  $("post").href = `https://x.com/intent/post?${new URLSearchParams({ text: `${film.title ? `${quoted(film.title)}, ` : ""}with letters drawn by everyone. @clementrog @community_sans`, ...(!long && { url: link }) })}`;
  sending(true);
}

// ---- buttons ----

function say(button, words) {
  button.dataset.words ??= button.textContent;
  button.textContent = words;
  clearTimeout(button.wait);
  button.wait = setTimeout(() => (button.textContent = button.dataset.words), 1800);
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
async function copy(button, words) {
  const done = await navigator.clipboard?.writeText(words).then(() => true, () => false);
  say(button, done || copyByHand(words) ? "Copied" : "Can't copy here");
}

$("link").onclick = async () => now && copy($("link"), await linkTo(now.code));

const [prompt, example] = [text("prompt.txt"), text("moves/go.js")];
async function asking() {
  const shape = (await example).trim();
  const words = (await prompt).replace("{IDEA}", () => $("idea").value.trim() || $("idea").placeholder).replace("{EXAMPLE}", () => shape);
  $("claude").href = `https://claude.ai/new?q=${encodeURIComponent(words)}`;
  $("chatgpt").href = `https://chatgpt.com/?q=${encodeURIComponent(words)}`;
  return words;
}
$("idea").oninput = asking;
$("copy").onclick = async () => {
  away = true;
  $("ask").open = false;
  copy($("ask").querySelector("span"), await asking());
};

// Back from the AI with an answer, the next box is ready for it.
let away = false;
$("claude").onclick = $("chatgpt").onclick = () => {
  away = true;
  $("ask").open = false;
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

// The name is a line of the code, so it goes wherever the move goes.
$("name").oninput = () => {
  const name = $("name").value.trim();
  const code = $("code").value.replace(/^export\s+const\s+by\s*=.*\n?/m, "");
  const line = name && `export const by = ${JSON.stringify(name)};\n`;
  $("code").value = /^export\s+const\s+title\s*=.*\n/m.test(code) ? code.replace(/^export\s+const\s+title\s*=.*\n/m, (title) => title + line) : line + code;
  $("code").oninput();
};

let typing;
$("code").oninput = () => {
  run++; // whatever was being made is out of date
  sending(false);
  clearTimeout(typing);
  $("error").textContent = "";
  if ($("code").value.trim()) typing = setTimeout(() => show($("code").value, { mine: true }), 400);
};

let filmed = null; // the film of the move on stage, once made on a phone
const share = () => navigator.share({ files: [filmed] }).catch(() => {});
$("film").onclick = () => (filmed ? share() : record());

/** The loop as a film, drawn once in real time: at least 5 seconds, so a short loop comes round again. */
async function record() {
  if (!now) return;
  const { film } = now;
  const button = $("film");
  const canvas = Object.assign(document.createElement("canvas"), { width: STAGE, height: STAGE });
  const type = ["video/mp4;codecs=avc1.640028", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find((t) => window.MediaRecorder?.isTypeSupported(t));
  if (!type || !canvas.captureStream) return say(button, "Can't film here");
  const length = film.seconds * Math.ceil(5 / film.seconds);
  draw(canvas, film.frames[0], "#0a0a0a", "#fff");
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
      draw(canvas, film.frames[Math.floor(((seconds / film.seconds) % 1) * film.frames.length)], "#0a0a0a", "#fff");
      button.textContent = `Filming, ${Math.ceil(length - seconds)}`;
      requestAnimationFrame(shoot);
    })();
  });
  recorder.stop();
  await done;
  filming = false;
  button.disabled = $("link").disabled;
  button.textContent = "Save the film";
  const file = new File(parts, `${slug(film.title)}.${type.includes("mp4") ? "mp4" : "webm"}`, { type: type.split(";")[0] });
  // A phone saves a film through its share sheet, a computer in its downloads.
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    if (now.film !== film) return; // another move is on stage by now
    filmed = file;
    button.textContent = "Share the film";
    return;
  }
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// ---- which move ----

const tiles = new Map(); // button → its code
const mark = () => tiles.forEach((code, button) => button.setAttribute("aria-current", clean(code) === now?.code));

function tile(name, move) {
  const button = Object.assign(document.createElement("button"), { type: "button" });
  tiles.set(button, move.code);
  const canvas = Object.assign(document.createElement("canvas"), { width: 480, height: 480 });
  button.append(canvas, Object.assign(document.createElement("span"), { textContent: quoted(move.film.title || name) }));
  button.onclick = () => {
    history.replaceState(null, "", `${location.pathname}#${name}`); // the whole path: on the site, <base> is another folder
    show(move.code);
    scrollTo({ top: 0, behavior: still.matches ? "auto" : "smooth" });
  };
  $("others").append(button);
  play(canvas, move.film);
}

/** The last tile says "your turn", until the visitor's own loop takes its place. */
const yours = Object.assign(document.createElement("button"), { type: "button" });
yours.append(Object.assign(document.createElement("canvas"), { width: 480, height: 480 }), document.createElement("span"));
yours.setAttribute("aria-label", "Your turn");
yours.onclick = () => $("idea").focus();
function turnOver(film, code) {
  tiles.set(yours, code);
  play(yours.firstChild, film);
  yours.lastChild.textContent = quoted(film.title);
  yours.removeAttribute("aria-label");
  yours.onclick = () => {
    history.replaceState(null, "", location.pathname);
    $("code").value = code;
    show(code, { mine: true });
    scrollTo({ top: 0, behavior: still.matches ? "auto" : "smooth" });
  };
}

const github = async (path) => JSON.parse(await text(`https://api.github.com/repos/${REPO}/${path}`));

/** The moves of a pull request, as { name, code }. */
async function movesOf({ number, head }) {
  const files = await github(`pulls/${number}/files?per_page=100`);
  const names = files.filter(({ filename, status }) => status !== "removed" && /^move\/moves\/[\w-]+\.js$/.test(filename)).slice(0, 6);
  return Promise.all(names.map(async ({ filename }) => ({ name: `pr=${number}`, code: await text(`https://raw.githubusercontent.com/${head.repo.full_name}/${head.sha}/${filename}`) })));
}

async function open() {
  let hash = location.hash.slice(1);
  let wrong = "";
  try {
    hash = decodeURIComponent(hash);
    if (hash.startsWith("code=")) {
      const code = await unpack(hash.slice(5)).catch(() => Promise.reject(new Error("This link is broken.")));
      return await show(code);
    }
    if (/^pr=\d+$/.test(hash)) {
      const [first] = await movesOf(await github(`pulls/${hash.slice(3)}`));
      if (!first) throw new Error("No move in this pull request.");
      return await show(first.code);
    }
  } catch (error) {
    wrong = `${error instanceof URIError ? "This link is broken." : error.message} Here is one of ours.`;
  }
  await show(ours.get(hash)?.code ?? codes[0]);
  if (wrong) $("error").textContent = wrong;
}

// A loop that can't be read is left out, and the others play.
const listed = await Promise.all(JSON.parse(await text("moves/list.json")).map(async (name) => [name, await text(`moves/${name}.js`).catch((error) => console.error(name, error))]));
const names = listed.filter(([, code]) => code).map(([name]) => name);
const codes = listed.map(([, code]) => code).filter(Boolean);
asking();
// The stage first, the others behind it.
if (location.hash && !names.includes(location.hash.slice(1))) open();
else {
  const first = Math.max(0, names.indexOf(location.hash.slice(1)));
  show(codes[first]);
}
for (const [i, name] of names.entries()) {
  try {
    ours.set(name, { code: codes[i], film: await make(codes[i]) });
    tile(name, ours.get(name));
  } catch (error) {
    console.error(name, error);
  }
}
$("others").append(yours);
const invite = await make(await text("moves/your-turn.js"));
if (!tiles.has(yours)) play(yours.firstChild, invite);
mark();
// Every move people have sent and nobody has answered yet: the page to look at once a week.
if (location.hash === "#waiting") {
  $("others").replaceChildren();
  const pulls = await github("pulls?state=open&per_page=50").catch((error) => (($("error").textContent = error.message), []));
  for (const pull of pulls) {
    const sent = await movesOf(pull).catch((error) => (($("error").textContent = `Pull request ${pull.number}: ${error.message}`), []));
    for (const { name, code } of sent) {
      try {
        ours.set(name, { code, film: await make(code) });
        tile(name, ours.get(name));
      } catch (error) {
        console.error(name, error);
      }
    }
  }
}
addEventListener("hashchange", open);
