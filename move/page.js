// The page: plays a move, lets anyone change it, and sends it on.
// A move's code never runs here. It runs in cage.html, and only its lines come back.
// Its sentences are in English here, and words.js, which comes first, says them in the visitor's language.

import { mp4 } from "./mp4.js";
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

const machine = Promise.all(["letters.json", "kit.js", "frames.js", "pack.js"].map((file) => text(file))).then(([letters, ...scripts]) => `const LETTERS = ${letters};\n${scripts.join("\n")}`);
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
  const { title, by, seconds, starts, numbers } = answer.film;
  if (!(seconds >= 1 && seconds <= 10) || !(starts instanceof Uint32Array) || !(numbers instanceof Float32Array) || !fine(starts, numbers)) throw new Error("Nothing to play.");
  return { title: String(title).slice(0, 80), by: String(by).slice(0, 40), seconds, starts, numbers };
}

/** If every frame of a packed film (pack.js) is whole, and within the limits of frames.js: that file runs beside the stranger's code, this one doesn't. */
function fine(starts, numbers) {
  if (!starts.length || starts.length > 600) return false;
  let total = 0;
  for (let i = 0; i < starts.length; i++) {
    if (i && starts[i] === starts[i - 1]) continue;
    let at = starts[i];
    const count = numbers[at++];
    if (!(count >= 0 && count <= 600)) return false; // nor when there is nothing there
    let size = 0;
    for (let line = 0; line < count; line++) {
      const long = numbers[at++];
      if (!(long >= 4 && long % 2 === 0 && (size += long) <= 2 * (12_000 + 600) && at + long <= numbers.length && numbers[at] <= 2160)) return false;
      for (const end = at + long; at < end; at++) if (!(Math.abs(numbers[at]) <= 100_000)) return false;
    }
    if ((total += size) > 2 * 3_000_000) return false;
  }
  return true;
}

/** One frame of a film as lists again, each line [width, ink, x, y, …]. */
function linesOf({ starts, numbers }, i) {
  let at = starts[i];
  return Array.from({ length: numbers[at++] }, () => {
    const long = numbers[at++];
    return Array.from(numbers.subarray(at, (at += long)));
  });
}

// ---- drawing ----

/** One line of a film, which begins at `at` and stops before `end`, through the middles of its points, as the site draws the letters. */
function trace(pen, numbers, at, end) {
  pen.lineWidth = numbers[at];
  pen.globalAlpha = numbers[at + 1];
  const [first, last] = [at + 2, end - 2];
  pen.beginPath();
  pen.moveTo(numbers[first], numbers[first + 1]);
  if (last === first) pen.lineTo(numbers[first] + 0.01, numbers[first + 1]);
  for (let i = first + 2; i < last; i += 2) pen.quadraticCurveTo(numbers[i], numbers[i + 1], (numbers[i] + numbers[i + 2]) / 2, (numbers[i + 1] + numbers[i + 3]) / 2);
  if (last > first) pen.lineTo(numbers[last], numbers[last + 1]);
  pen.stroke();
}

/** Where a film comes from, small and light in its corner. The loop's lines pass over it. */
function sign(pen) {
  pen.font = '32px "Community Sans", "IBM Plex Sans", sans-serif';
  pen.textAlign = "right";
  pen.fillStyle = "#a3a3a3";
  pen.fillText(PAGE.replace("https://", ""), STAGE - 40, STAGE - 40);
}

function draw(canvas, { starts, numbers }, i, ink, paper, signed) {
  const pen = canvas.getContext("2d");
  const k = canvas.width / STAGE;
  pen.setTransform(k, 0, 0, k, 0, 0);
  pen.globalAlpha = 1;
  if (paper) (pen.fillStyle = paper), pen.fillRect(0, 0, STAGE, STAGE);
  else pen.clearRect(0, 0, STAGE, STAGE);
  if (signed) sign(pen);
  pen.strokeStyle = ink;
  pen.lineCap = pen.lineJoin = "round";
  let at = starts[i];
  for (let left = numbers[at++]; left > 0; left--) {
    const end = at + 1 + numbers[at++];
    if (numbers[at] > 0 && numbers[at + 1] > 0) trace(pen, numbers, at, end);
    at = end;
  }
}

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const phone = matchMedia("(max-width: 860px)");
const dark = matchMedia("(prefers-color-scheme: dark)");
const playing = new Map(); // canvas → { film, from, drawn }
const inSight = new Set();
const sight = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => inSight[isIntersecting ? "add" : "delete"](target)));

/** The wall and the stage are the other way round: light lines on ink, and ink on light in the dark. */
const line = () => (dark.matches ? "#0a0a0a" : "#fafafa");

function play(canvas, film, from = performance.now()) {
  playing.delete(canvas); // so that the last one to start is the last in the list
  playing.set(canvas, { film, from, drawn: "" });
  canvas.dataset.on = "";
  // Out of sight, it waits on a frame from its middle.
  paint(canvas, film.starts.length >> 1);
  sight.observe(canvas);
  if (canvas !== $("stage")) sizes.observe(canvas);
}

/** Draws a frame of what plays on a canvas, unless it is already there: a loop may rest, and a screen may be faster than the film. */
function paint(canvas, i) {
  const one = playing.get(canvas);
  const frame = `${one.film.starts[i]} ${line()} ${canvas.width}`;
  if (frame === one.drawn) return;
  one.drawn = frame;
  one.i = i;
  draw(canvas, one.film, i, line());
}

/** On the wall, a loop is drawn as large as it is shown, no larger. For two pixels a point at least, so that it stays sharp when the window moves to a finer screen. */
const sizes = new ResizeObserver((entries) => {
  for (const { target: canvas, contentRect: { width, height } } of entries) {
    const size = Math.min(480, Math.ceil(Math.min(width, height) * Math.max(2, devicePixelRatio)));
    if (!size || canvas.width === size) continue;
    canvas.width = canvas.height = size; // which clears it
    if (playing.has(canvas)) paint(canvas, playing.get(canvas).i);
  }
});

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
    else if (inSight.has(canvas) && (!up || canvas === $("stage"))) {
      const k = calm.matches && canvas !== $("stage") ? 0 : (((time - from) / 1000 / film.seconds) % 1 + 1) % 1;
      paint(canvas, Math.floor(k * film.starts.length));
    }
  }
});

// ---- the wall, or a move on stage ----

let now = null; // what plays there: { code, title, by, film, ours, rest }. Our own loops have their names in every language
let mine = null; // the loop this visitor made. `rest` is the end of its address, once it is saved

/** An answer pasted whole: only what is between its ``` marks, when it has some. */
const clean = (code) => `${(code.match(/```\w*\n([\s\S]*?)```/)?.[1] ?? code).trim()}\n`;
/** A move with its film. Its title and its name are the ones it was saved with, or else the ones in its code. */
async function withFilm(move) {
  const film = await make(move.code);
  return { ...move, title: move.title || film.title, by: move.by ?? film.by, film };
}
const nameOf = ({ title, ours }) => (ours || !title ? say(title || "untitled") : title);
const quoted = (move) => say("“{title}”", { title: nameOf(move) });
/** “the H does push-ups” by Ada, the name in one piece. */
const caption = (box, move) =>
  box.replaceChildren(
    Object.assign(document.createElement("b"), { textContent: quoted(move), title: nameOf(move) }),
    " ",
    Object.assign(document.createElement("i"), { textContent: move.by && say("by {name}", { name: move.by }).replace(/ /g, "\u00a0") }),
  );
function named() {
  $("stage").setAttribute("aria-label", nameOf(now));
  caption($("what"), now);
}

// The page is at /move, and a saved loop at /move/<id>.
const home = location.pathname.replace(/\/[\w-]{10}$/, "");
const linked = () => location.pathname.slice(home.length + 1);

let turn = 0; // whatever was loading for an older one is out of date
let up = !!(linked() || /^#(?!waiting$)./.test(location.hash)); // a loop is on stage, or a link is about to put one there
$("player").hidden = !up;
$("wall").inert = up;

/** Where a move hangs on the wall. */
const tileOf = (move) => (move === mine ? yours : [...tiles].find(([, one]) => one.rest === move.rest)?.[0]);
const middle = (box) => [(box.left + box.right) / 2, (box.top + box.bottom) / 2];
function inView(tile) {
  const [x, y] = middle(tile.getBoundingClientRect());
  const { left, right, top, bottom } = $("wall").getBoundingClientRect();
  return x > left && x < right && y > Math.max(top, 0) && y < Math.min(bottom, innerHeight);
}

/**
 * Puts a move on stage, or the wall back when there is none, with `change` made at the same time. It is one movement: the
 * move's tile opens into the stage, or the stage closes into it, and the move goes on playing from where it was.
 */
function turnTo(move, change = () => {}, still = false) {
  turn++;
  const from = move && !up ? tileOf(move) : null;
  const to = !move && now ? tileOf(now) : null;
  const time = (canvas) => playing.get(canvas)?.from;
  now = move;
  up = !!move;
  const show = () => {
    const [left, was] = [$("wall").contains(document.activeElement), $("player").contains(document.activeElement)];
    put($("note"), "");
    change();
    $("player").hidden = !move;
    $("wall").inert = !!move;
    if (move) {
      play($("stage"), move.film, from && from !== yours ? time(from.firstChild) : undefined);
      named();
      scrollTo({ top: phone.matches ? $("wall").parentElement.offsetTop - 6 : 0, behavior: "instant" });
      if (left) $("back").focus({ preventScroll: true });
    } else {
      const film = playing.get($("stage"));
      if (to && film) play(to.firstChild, film.film, film.from);
      playing.delete($("stage"));
      if (to && !inView(to)) $("wall").scrollTo({ top: to.offsetTop, left: to.offsetLeft, behavior: "instant" });
      if (was) to?.focus({ preventScroll: true });
    }
  };
  if (still || !document.startViewTransition) return show();
  const call = (tile, ...names) => tile && !calm.matches && [tile, tile.firstChild].forEach((one, i) => (one.style.viewTransitionName = names[i] ?? ""));
  if (from && inView(from)) call(from, "stage", "loop");
  document.documentElement.toggleAttribute("data-closing", !move);
  const going = document.startViewTransition(() => {
    call(from);
    show();
    call(to, "stage", "loop");
  });
  going.ready.catch(() => {}); // the next one came before its end
  going.finished.finally(() => call(to));
}

/** The stage is one step after the wall, so that Back closes it. */
const address = (rest = "") => history[up ? "replaceState" : "pushState"](up ? history.state : { over: true }, "", home + rest);
function close() {
  if (history.state?.over) return history.back(); // which calls open()
  history.replaceState(null, "", home);
  turnTo(null);
}
$("back").onclick = close;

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
addEventListener("keydown", ({ key, target }) => {
  if (key !== "Escape" || $("menu").matches(":popover-open")) return;
  if (!$("ask").open) return void (up && !target.matches("input, textarea") && close());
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
    mine = await withFilm({ code });
  } catch (error) {
    return /\bexport\s+default\b/.test(code)
      ? put($("trouble"), "It doesn't play. Send this to the AI, and paste its new answer: {error}", { error: error.message })
      : put($("trouble"), "This isn't the answer. Copy everything the AI wrote back.");
  } finally {
    $("play").disabled = $("code").readOnly = false;
  }
  mine.by ||= $("name").value.trim(); // typed for the loop before
  filmed = null;
  if (!filming) put($("film"), "Download the film");
  $("name").value = mine.by;
  $("unsaved").hidden = false;
  $("saved").hidden = true;
  put($("refused"), "Once saved, anyone can watch it and use it.");
  heads[2].disabled = false;
  showMine();
  heads[2].focus({ preventScroll: true }); // the button just pressed is gone
};

function showMine() {
  address(mine.rest);
  const change = () => {
    if (!heads[2].disabled) step(3);
    turnOver();
  };
  if (now === mine) change();
  else turnTo(mine, change);
}

// 3. Saved, it has a link of its own.

$("name").oninput = () => {
  mine.by = $("name").value.trim();
  if (now === mine) named();
  caption(yours.lastChild, mine);
};
$("save").onclick = async () => {
  const made = mine;
  $("save").disabled = $("name").disabled = true;
  const { title, by } = made;
  const saved = await fetch("/api/font/loops", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: made.code, by, title, still: still({ frames: Array.from(made.film.starts, (_, i) => linesOf(made.film, i)) }) }), signal: AbortSignal.timeout(15_000) })
    .then((res) => res.json())
    .catch(() => null);
  $("save").disabled = $("name").disabled = false;
  if (mine !== made) return;
  if (!saved?.id) return put($("refused"), saved?.error ?? "Not saved. Try again.");
  made.rest = `/${saved.id}`;
  const link = location.origin + home + made.rest;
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
  const words = mine.title ? say("{title}, with letters drawn by everyone.", { title: quoted(mine) }) : say("Made with letters drawn by everyone.");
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
  if (up) close();
};

let filming = false;
let filmed = null; // the film of `mine`, once made on a phone
const share = () => navigator.share({ files: [filmed] }).catch(() => {});
$("film").onclick = () => (filmed ? share() : record());

/** The loop as a film of at least 5 seconds, so a short loop comes round again. */
async function record() {
  const { film, title } = mine;
  const button = $("film");
  const canvas = Object.assign(document.createElement("canvas"), { width: STAGE, height: STAGE });
  const once = film.starts.length;
  const count = once * Math.ceil(5 / film.seconds);
  const shoot = (i) => {
    draw(canvas, film, i % once, "#0a0a0a", "#fff", true);
    put(button, "Filming, {seconds}", { seconds: Math.ceil((count - i) / 60) });
  };
  button.disabled = filming = true;
  const made = await mp4(canvas, count, shoot)
    .catch((error) => (console.warn("filming live", error), live(canvas, count, shoot)))
    .catch((error) => console.error("the film", error));
  button.disabled = filming = false;
  if (!made) return answer(button, "Can't film here", "Download the film");
  put(button, "Download the film");
  const file = new File([made], `${slug(title)}.${made.type.includes("mp4") ? "mp4" : "webm"}`, { type: made.type });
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
/** For a browser that can't make an MP4 by itself: the canvas recorded in real time. Out of sight it stands still, so that take is thrown away, and another one starts once the page is back. */
async function live(canvas, count, shoot) {
  const type = ["video/mp4;codecs=avc1.640028", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find((t) => window.MediaRecorder?.isTypeSupported(t));
  if (!type || !canvas.captureStream) return null;
  let cut;
  const hide = () => (cut ||= document.hidden);
  document.addEventListener("visibilitychange", hide);
  let parts;
  do {
    cut = document.hidden;
    parts = [];
    shoot(0);
    const recorder = new MediaRecorder(canvas.captureStream(60), { mimeType: type, videoBitsPerSecond: 12_000_000 });
    recorder.ondataavailable = ({ data }) => parts.push(data);
    const done = new Promise((resolve) => (recorder.onstop = resolve));
    recorder.start();
    const from = performance.now();
    await new Promise((resolve) => {
      requestAnimationFrame(function next() {
        const i = Math.floor(((performance.now() - from) / 1000) * 60);
        if (cut || i >= count) return resolve();
        shoot(i);
        requestAnimationFrame(next);
      });
    });
    recorder.stop();
    await done;
  } while (cut);
  document.removeEventListener("visibilitychange", hide);
  return new Blob(parts, { type: type.split(";")[0] });
}
const slug = (title) => title.normalize("NFD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "my-move";

// ---- what hangs on the wall ----

const ours = new Map(); // name → { code, title, ours, rest }
const tiles = new Map(); // button → its move

/**
 * A move on the wall. Its film is made when its tile comes near the screen, and dropped when it leaves: all of them
 * together would be too heavy for a phone. One at a time too, or they would all look slow.
 */
let queue = Promise.resolve();
function hang(move) {
  const button = Object.assign(document.createElement("button"), { type: "button" });
  const canvas = Object.assign(document.createElement("canvas"), { width: 480, height: 480 });
  tiles.set(button, move);
  button.append(canvas, document.createElement("span"));
  caption(button.lastChild, move);
  button.onclick = async () => {
    const asked = ++turn;
    const film = playing.get(canvas)?.film;
    const made = film ? { ...move, film } : await withFilm(move).catch(() => null);
    if (!made || asked !== turn) return;
    address(move.rest);
    turnTo(made, () => document.body.dataset.step === "3" && step(1)); // step 3 is about another loop
  };
  // The second place is the visitor's.
  if ($("others").firstChild === yours) yours.before(button);
  else $("others").append(button);

  let near = false;
  const watch = new IntersectionObserver((entries) => {
    near = entries.at(-1).isIntersecting;
    if (!near) return void playing.delete(canvas);
    queue = queue.then(async () => {
      if (!near || playing.has(canvas)) return;
      try {
        const { film } = await withFilm(move);
        if (near) play(canvas, film);
      } catch (error) {
        console.error(move.rest, error);
        watch.disconnect();
        tiles.delete(button);
        button.remove();
        fit();
      }
    });
  }, { rootMargin: "200px", scrollMargin: "200px" });
  watch.observe(button);
}

const WORDS_HIGH = 30; // the line under each loop, as in page.css
const SMALLEST = 110;

/**
 * Fills the wall with its loops, as large as they can be with no need to scroll. A last row with fewer of them shares
 * the width. When there are too many to see them well, the last ones are left out, as long as they are ours. Then the
 * wall scrolls.
 */
function fit() {
  const all = [...$("others").children];
  const { clientWidth: wide, clientHeight: high } = $("wall");
  const spare = all.filter((button) => tiles.get(button)?.ours).length;
  let [shown, columns, most] = [all.length, 0, 0];
  if (!phone.matches) {
    for (let n = all.length; !columns && n >= Math.max(1, all.length - spare); n--) {
      for (let across = 1; across <= n; across++) {
        const rows = Math.ceil(n / across);
        const size = Math.min(wide / across, high / rows - WORDS_HIGH);
        const good = size * size * (n - (rows * across - n) / 2); // a place left empty costs half a loop
        if (size >= SMALLEST && good > most) [shown, columns, most] = [n, across, good];
      }
    }
  }
  const full = columns > 0;
  columns ||= Math.max(1, Math.floor(wide / (SMALLEST * 1.3)));
  const last = (full && shown % columns) || columns;
  $("others").style.setProperty("--columns", columns * last);
  $("others").style.setProperty("--row", full ? "minmax(0, 1fr)" : `${wide / columns + WORDS_HIGH}px`);
  all.forEach((button, i) => {
    button.hidden = i >= shown;
    button.style.setProperty("--span", i < shown - last ? last : columns);
    const [row, column] = phone.matches ? [i % 2, i >> 1] : [Math.floor(i / columns), i % columns];
    button.toggleAttribute("data-odd", (row + column) % 2 === 0);
  });
}
new ResizeObserver(fit).observe($("wall"));

/** One tile says "your turn", until the visitor's own loop takes its place. */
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
  if (mine?.rest) posting(location.origin + home + mine.rest);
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

/** The loop the address leads to, as { code, by }, when it isn't on the wall. Only a saved one has its name apart. */
async function lead(hash) {
  const broken = () => Promise.reject(new Error(say("This link is broken.")));
  if (hash.startsWith("code=")) return unpack(hash.slice(5)).then((code) => ({ code }), broken);
  if (/^pr=\d+$/.test(hash)) return (await movesOf(await github(`pulls/${hash.slice(3)}`)))[0] ?? Promise.reject(new Error("No move in this pull request."));
  if (linked() && !hash) return text(`/api/font/loops?id=${linked()}`).then(JSON.parse).catch(broken);
}

/** Shows what the address says: a loop, or the wall. */
async function open({ hasUAVisualTransition: still } = {}) {
  const asked = ++turn;
  let wrong = "";
  let move;
  try {
    const hash = decodeURIComponent(location.hash.slice(1));
    move = ours.get(hash) ?? [...tiles.values()].find(({ rest }) => linked() && rest === `/${linked()}`);
    if (!move) {
      const { code, by } = (await lead(hash)) ?? {};
      if (code) move = { code, by, rest: linked() ? `/${linked()}` : `#${hash}` };
    }
    if (move && !move.film) move = await withFilm(move);
  } catch (error) {
    wrong = say("{wrong} Here is one of ours.", { wrong: error instanceof URIError ? say("This link is broken.") : error.message });
    move = await withFilm([...ours.values()][0]).catch((error) => void (wrong = error.message));
  }
  if (asked !== turn) return;
  if (move || up) turnTo(move ?? null, () => put($("note"), wrong), still);
}

// A loop that can't be read is left out, and the others play.
const yourTurn = text("moves/your-turn.js");
const saved = text("/api/font/loops/wall", { signal: AbortSignal.timeout(8000) }).then(JSON.parse).catch((error) => (console.error("the wall", error), {}));
const listed = await Promise.all(JSON.parse(await text("moves/list.json")).map(async (name) => [name, await text(`moves/${name}.js`).catch((error) => console.error(name, error))]));
const titleIn = (code) => /^export const title = "(.*)";$/m.exec(code)?.[1];
for (const [name, code] of listed) if (code) ours.set(name, { code, title: titleIn(code) ?? name, by: "", ours: true, rest: `#${name}` });
asking();
try {
  const idea = sessionStorage.getItem("move-idea");
  if (idea !== null) ($("idea").value = idea), step(2);
} catch {}

// The loop of a link first, the wall behind it.
if (up) open();
if (location.hash !== "#waiting") {
  const { loops: people = [], off = [] } = await saved; // off: those of ours that were taken off the wall
  $("others").append(yours);
  for (const { id, title, by, code } of people) hang({ code, title, by, rest: `/${id}` });
  ours.forEach((move) => off.includes(move.rest) || hang(move));
  fit();
  await invite();
} else {
  // Every move sent as a pull request that nobody has answered yet.
  const trouble = (words) => $("others").append(words);
  const pulls = await github("pulls?state=open&per_page=50").catch((error) => (trouble(error.message), []));
  for (const pull of pulls) {
    const sent = await movesOf(pull).catch((error) => (trouble(`Pull request ${pull.number}: ${error.message}`), []));
    for (const { name, code } of sent) hang({ code, title: titleIn(code) ?? name, by: /^export const by = "(.*)";$/m.exec(code)?.[1] ?? "", rest: `#${name}` });
    fit();
  }
}
addEventListener("popstate", open);
