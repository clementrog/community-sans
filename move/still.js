// One moment of a loop, as lines, for the picture its link shows. The site draws it with the loop's name under it.

const STAGE = 1080;
const SQUARES = 60; // the stage, cut in 60 × 60 to compare moments
const LONGEST = 30_000; // characters, once written as JSON

/** A line, [width, ink, x, y, …], as page.js draws it: bent through the middles of its points. */
function bent([width, ink, ...p]) {
  const line = [width, ink, p[0], p[1]];
  for (let i = 2; i < p.length - 2; i += 2) {
    const [x, y] = line.slice(-2);
    const [toX, toY] = [(p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2];
    for (const k of [0.25, 0.5, 0.75, 1]) line.push((1 - k) ** 2 * x + 2 * k * (1 - k) * p[i] + k ** 2 * toX, (1 - k) ** 2 * y + 2 * k * (1 - k) * p[i + 1] + k ** 2 * toY);
  }
  if (p.length > 2) line.push(...p.slice(-2));
  return line;
}

/** The parts of a line that show on the stage. */
function onStage([width, ink, ...p]) {
  const [low, high] = [-width / 2, STAGE + width / 2];
  if (width <= 0 || ink <= 0.05) return [];
  const inside = (x, y) => x >= low && x <= high && y >= low && y <= high;
  if (p.length === 2) return inside(...p) ? [[width, ink, ...p]] : [];
  const parts = [];
  for (let i = 2; i < p.length; i += 2) {
    const [x, y, dx, dy] = [p[i - 2], p[i - 1], p[i] - p[i - 2], p[i + 1] - p[i - 1]];
    let [from, to] = [0, 1];
    for (const [at, d] of [[x, dx], [y, dy]]) {
      if (d) [from, to] = [Math.max(from, Math.min((low - at) / d, (high - at) / d)), Math.min(to, Math.max((low - at) / d, (high - at) / d))];
      else if (at < low || at > high) to = -1;
    }
    if (from > to) {
      if (parts.length) parts.at(-1).cut = true;
      continue;
    }
    if (from > 0 || !parts.length || parts.at(-1).cut) parts.push([width, ink, x + dx * from, y + dy * from]);
    parts.at(-1).push(x + dx * to, y + dy * to);
    parts.at(-1).cut = to < 1;
  }
  return parts;
}

/** The squares of the stage that lines go through. */
function squares(lines) {
  const on = new Uint8Array(SQUARES * SQUARES);
  const mark = (x, y) => x >= 0 && x < STAGE && y >= 0 && y < STAGE && (on[Math.floor((x / STAGE) * SQUARES) * SQUARES + Math.floor((y / STAGE) * SQUARES)] = 1);
  for (const [, , ...p] of lines) {
    mark(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) {
      const [dx, dy] = [p[i] - p[i - 2], p[i + 1] - p[i - 1]];
      const n = Math.ceil(Math.hypot(dx, dy) / 12);
      for (let j = 1; j <= n; j++) mark(p[i - 2] + (dx * j) / n, p[i - 1] + (dy * j) / n);
    }
  }
  return on;
}

/** The same line with fewer points, never further than `far` from where it was. */
function fewer([width, ink, ...p], far) {
  const kept = new Set([0, p.length / 2 - 1]);
  const todo = [[0, p.length / 2 - 1]];
  while (todo.length) {
    const [a, b] = todo.pop();
    const [ax, ay, dx, dy] = [p[2 * a], p[2 * a + 1], p[2 * b] - p[2 * a], p[2 * b + 1] - p[2 * a + 1]];
    let [most, at] = [far, 0];
    for (let i = a + 1; i < b; i++) {
      const [x, y] = [p[2 * i] - ax, p[2 * i + 1] - ay];
      const k = Math.min(1, Math.max(0, (x * dx + y * dy) / (dx * dx + dy * dy || 1)));
      const off = Math.hypot(x - k * dx, y - k * dy);
      if (off > most) [most, at] = [off, i];
    }
    if (at) kept.add(at), todo.push([a, at], [at, b]);
  }
  const points = [...kept].sort((a, b) => a - b).flatMap((i) => [p[2 * i], p[2 * i + 1]]);
  return [width, ink, ...points].map((n) => Math.round(n * 10) / 10);
}

/**
 * The moment that is the least like the rest of the loop, among those where nearly everything is on the stage: the
 * snake in the middle of its meal, more than the alphabet before it. Null when even this moment is too heavy to send.
 */
export function still({ frames }) {
  const step = Math.max(1, Math.round(frames.length / 48));
  const moments = frames.filter((_, i) => i % step === 0).map((frame) => ({ frame, on: squares(frame.flatMap(onStage)) }));
  const often = new Uint16Array(SQUARES * SQUARES);
  for (const { on } of moments) on.forEach((yes, i) => (often[i] += yes));
  for (const moment of moments) {
    moment.full = moment.on.reduce((sum, yes) => sum + yes, 0);
    moment.rare = moment.on.reduce((sum, yes, i) => sum + (yes && 1 - often[i] / moments.length), 0);
  }
  const most = Math.max(...moments.map(({ full }) => full));
  if (!most) return null;
  const { frame } = moments.filter(({ full }) => full >= most * 0.82).reduce((best, one) => (one.rare > best.rare ? one : best));
  const lines = frame.map(bent).flatMap(onStage);
  for (const far of [0.4, 1, 2, 4]) {
    const light = lines.map((line) => fewer(line, far));
    if (JSON.stringify(light).length <= LONGEST) return light;
  }
  return null;
}
