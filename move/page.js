// The page: plays a move, lets anyone change it, and sends it on.
// A move's code never runs here. It runs in cage.html, and only its lines come back.

const REPO = "clementrog/community-sans";
const PAGE = "https://clementrog.github.io/community-sans/move/";
const STAGE = 1080;
const $ = (id) => document.getElementById(id);
const text = async (url, options) => {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.text();
};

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
  await ready;
  const answer = await new Promise((resolve) => {
    waiting.set(id, resolve);
    cage.contentWindow.postMessage({ id, machine: script, code }, "*");
  });
  if (answer.error || !answer.film) throw new Error(String(answer.error ?? "Nothing came back."));
  const { title, by, seconds, frames } = answer.film;
  const fine = seconds >= 1 && seconds <= 10 && Array.isArray(frames) && frames.length > 0 && frames.length <= 600;
  if (!fine || !frames.every((lines) => Array.isArray(lines) && lines.length <= 600 && lines.every((line) => Array.isArray(line) && line.length >= 4 && line.every(Number.isFinite)))) throw new Error("Nothing to play.");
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

const inkNow = () => (dark.matches ? "#fafafa" : "#0a0a0a");

function play(canvas, film) {
  playing.set(canvas, { film, from: performance.now() });
  // Out of sight, it waits on a frame from its middle.
  draw(canvas, film.frames[film.frames.length >> 1], inkNow());
  sight.observe(canvas);
}

requestAnimationFrame(function tick(now) {
  const ink = inkNow();
  for (const [canvas, { film, from }] of playing) {
    if (!canvas.isConnected) playing.delete(canvas);
    else if (inSight.has(canvas)) {
      const k = still.matches && canvas !== $("stage") ? 0 : (((now - from) / 1000 / film.seconds) % 1 + 1) % 1;
      draw(canvas, film.frames[Math.floor(k * film.frames.length)], ink);
    }
  }
  requestAnimationFrame(tick);
});

// ---- the move on stage ----

let now = null; // { code, film }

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

let run = 0;
async function show(given, { typed = false } = {}) {
  const mine = ++run;
  const code = clean(given);
  if (!typed) $("code").value = code;
  let film;
  try {
    film = await make(code);
  } catch (error) {
    if (mine === run) $("error").textContent = error.message;
    return;
  }
  if (mine !== run) return;
  now = { code, film };
  $("error").textContent = "";
  if (document.activeElement !== $("name")) $("name").value = film.by;
  play($("stage"), film);
  $("stage").setAttribute("aria-label", film.title);
  $("what").replaceChildren(film.title || "untitled", " ", Object.assign(document.createElement("span"), { textContent: film.by && `by ${film.by}` }));
  for (const button of $("others").children) button.setAttribute("aria-current", clean(ours.get(button.dataset.name)?.code ?? "") === code);
  const link = await linkTo(code);
  if (mine !== run) return;
  $("post").href = `https://x.com/intent/post?${new URLSearchParams({ text: `${film.title ? `"${film.title}", ` : ""}with letters drawn by everyone. @clementrog`, url: link })}`;
  $("send").href = `https://github.com/${REPO}/new/main/move/moves?${new URLSearchParams({ filename: `${slug(film.title)}.js`, value: code })}`;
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
$("copy").onclick = async () => copy($("copy"), await asking());

// Whoever comes to paste an answer finds the example already selected.
$("code").onfocus = () => now && $("code").value === now.code && !typing && $("code").select();

// The name is a line of the code, so it goes wherever the move goes.
$("name").oninput = () => {
  if (!now) return;
  const name = $("name").value.trim();
  const code = $("code").value.replace(/^export\s+const\s+by\s*=.*\n?/m, "");
  const line = name && `export const by = ${JSON.stringify(name)};\n`;
  $("code").value = /^export\s+const\s+title\s*=.*\n/m.test(code) ? code.replace(/^export\s+const\s+title\s*=.*\n/m, (title) => title + line) : line + code;
  $("code").oninput();
};

let typing;
$("code").oninput = () => {
  clearTimeout(typing);
  typing = setTimeout(() => show($("code").value, { typed: true }), 400);
};

/** The loop as a film, drawn once in real time: at least 5 seconds, so a short loop comes round again. */
$("film").onclick = async () => {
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
  button.disabled = true;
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
  button.disabled = false;
  button.textContent = "Save the film";
  const file = new File(parts, `${slug(film.title)}.${type.includes("mp4") ? "mp4" : "webm"}`, { type: type.split(";")[0] });
  // A phone saves a film through its share sheet, a computer in its downloads.
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    button.textContent = "Share the film";
    button.onclick = () => navigator.share({ files: [file] }).catch(() => {});
    return;
  }
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

// ---- which move ----

function tile(name, move) {
  const button = Object.assign(document.createElement("button"), { type: "button", title: move.film.title });
  button.dataset.name = name;
  const canvas = Object.assign(document.createElement("canvas"), { width: 480, height: 480 });
  button.append(canvas, Object.assign(document.createElement("span"), { textContent: move.film.title || name }));
  button.onclick = () => {
    if (location.hash === `#${name}`) show(move.code);
    else location.hash = name;
    scrollTo({ top: 0, behavior: still.matches ? "auto" : "smooth" });
  };
  $("others").append(button);
  play(canvas, move.film);
}

const github = async (path) => JSON.parse(await text(`https://api.github.com/repos/${REPO}/${path}`));

/** The moves of a pull request, as { name, code }. */
async function movesOf(number) {
  const { head } = await github(`pulls/${number}`);
  const files = await github(`pulls/${number}/files?per_page=100`);
  const names = files.filter(({ filename, status }) => status !== "removed" && /^move\/moves\/[\w-]+\.js$/.test(filename)).slice(0, 6);
  return Promise.all(names.map(async ({ filename }) => ({ name: `pr=${number}`, code: await text(`https://raw.githubusercontent.com/${head.repo.full_name}/${head.sha}/${filename}`) })));
}

async function open() {
  const hash = decodeURIComponent(location.hash.slice(1));
  try {
    if (hash.startsWith("code=")) return await show(await unpack(hash.slice(5)));
    if (/^pr=\d+$/.test(hash)) {
      const [first] = await movesOf(hash.slice(3));
      if (!first) throw new Error("No move in this pull request.");
      return await show(first.code);
    }
  } catch (error) {
    $("error").textContent = error.message;
  }
  const move = ours.get(hash) ?? ours.values().next().value;
  if (move) await show(move.code);
}

const names = JSON.parse(await text("moves/list.json"));
const codes = await Promise.all(names.map((name) => text(`moves/${name}.js`)));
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
const turn = Object.assign(document.createElement("button"), { type: "button" });
turn.setAttribute("aria-label", "Your turn");
turn.append(Object.assign(document.createElement("canvas"), { width: 480, height: 480 }));
turn.onclick = () => $("idea").focus();
$("others").append(turn);
play(turn.firstChild, await make(await text("moves/your-turn.js")));
for (const button of $("others").children) button.setAttribute("aria-current", clean(ours.get(button.dataset.name)?.code ?? "") === now?.code);
// Every move people have sent and nobody has answered yet: the page to look at once a week.
if (location.hash === "#waiting") {
  $("others").replaceChildren();
  for (const { number } of await github("pulls?state=open&per_page=30")) {
    for (const { name, code } of await movesOf(number).catch(() => [])) {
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
