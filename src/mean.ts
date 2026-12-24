/**
 * Community Sans: the average letter, point by point.
 *
 * Every drawing's lines are cut into `POINTS` points each, lined up with the
 * crowd's (same order, same direction, and for a closed line the same start),
 * each point paired with the crowd's matching point even where the hands spent
 * their ink differently (a small inner a in a big @), and added to a running
 * sum. The first drawing of a letter is lined up with a good one (the site
 * keeps one per letter), so that an odd first hand can't set the order for
 * everyone after. The average is the sum divided by the count, and nothing
 * smooths it afterwards, so it keeps the crowd's wobble.
 *
 * Before each drawing joins, `fade` shrinks every sum by `PULL`, so older
 * drawings count less and each new one pulls the letter a fifth of the way
 * closer, the 100,000th as much as the 10th. The letter is mostly its last
 * few hands.
 *
 * Drawings made with a different number of lines can't be lined up with each
 * other, and neither can drawings that build the letter from different parts
 * (a Y as a V and a stem, or as an arm and a long line), so each way of
 * building it keeps its own sum, and the letter shows the one most people
 * drew lately. A drawing that stays far from every sum once lined up (a
 * two-storey a among one-storey ones, a d begun at the top of its stem) was
 * drawn another way too, and starts its own sum. A ☆ drawn as an outline and one
 * drawn as five crossing lines keep their own sums too, however close.
 *
 * A way only one or two drawings were made in is one person's hand, not the
 * crowd's: it is shown only until another has `SHARED` of them.
 *
 * Pure functions with no imports.
 * Points are in drawing-box units.
 */

/** Points per line in the sum. */
export const POINTS = 96;

/** How far each new drawing pulls the letter closer, once the letter has a few. */
export const PULL = 0.2;

const BAND = 18; // how many points ahead or behind a point may pair with the crowd's
const DOT = 12; // an average line shorter than this is a dot
const CLOSED = 0.15; // a line whose ends are this close, as a share of its length, is closed (an o)
const SPLIT = 0.3; // a line whose share of the ink differs by this much from the sum's matching line is another part of the letter
const FORMS = 5; // the most ways of building a letter kept apart, per number of lines
const FAR = 24; // a drawing this far from a sum once lined up (mean paired-point distance, box units) was drawn another way: a two-storey a, a d begun at the top of its stem
const MERGE = 18; // two sums whose averages come this close, sharing their ink alike (within half of `SPLIT`), are one way of drawing after all. At 28, d's begun with the bowl and d's begun with the stem became one, and the d folded (22 December 2026)
const CROSSED = new Set("☆"); // glyphs people draw in one line either as an outline, once round its middle, or crossing it, twice round. Paired, the two are 12 units apart, less than two hands can be, and the average folded (23 December 2026)
const TWICE = 1.5; // a line that goes round its middle more than this goes round twice
const ROUNDS = 0.6; // two lines whose rounds differ by more than this go round differently: one hand stops a little short of another
const JOINED = new Set("ÆŒ"); // two capitals joined, in 3 to 6 lines that people cut up differently: the A's two legs in one line and a crossbar, or each leg on its own and one bar through both letters. The E's arms match so well that `FAR` missed a leg paired with a bar, and the average broke (23 December 2026)
const LINE = 28; // for these, no line may be further than this from the one it is paired with, and there is no `FORMS`: a drawing that fits no sum starts its own, and one nobody draws again fades out in 18 drawings
const OPEN = new Set("p&@"); // glyphs whose line ends near where it began and is no ring all the same. Taken for one, a p was begun again halfway down its stem, the gap between its ends counted as ink, and its bowl crumpled (23 December 2026)
/**
 * Capitals people draw in one line either from the foot of their stem, or from its top, down and back up the same way.
 * Averaged together, the two starts meet halfway: the stem stops short and folds. For these, a line that goes down its
 * stem and back begins at the foot (`fromFoot`).
 */
const FOOTED = new Set("MNR");
const CLIMB = 0.3; // a line goes down a stem, or back up it, once it covers this share of the letter's height
const BESIDE = 0.25; // and goes back up the same stem if it stays this close to the way down, as a share of the letter's width

/**
 * An æ whose a is round reads as an œ. Six people in ten draw the a with an arm over its bowl, in more different ways
 * than the round one, so the round one often had the biggest sum. For this glyph the letter is the biggest sum that has
 * the arm. The sums are the same as without this: only the one shown changes.
 */
const ARMED = new Set("æ");

/**
 * How many drawings make a way the crowd's. A ✈ or an Œ is built in so many ways that a single drawing often had the
 * biggest sum: one person's serifs were everyone's Œ, and almost half the time the ✈ was one person's.
 */
const SHARED = 3;

type Line = number[][];

/** The sum of the drawings built one way. `few`: how many there are, only while that is under `SHARED`. */
export type Group = { n: number; sum: Line[]; few?: number };
/** Per way of building the letter: "2" is the first way with 2 lines, "2.1" the next. */
export type Groups = Record<string, Group>;

const length = (line: Line) =>
  line.reduce((d, p, i) => (i ? d + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : d), 0);

/** The line as `count` points at even steps along it. A dot is `count` times the same point. */
export function resample(line: Line, count = POINTS): Line {
  const total = length(line);
  if (line.length < 2 || total < 1) return Array.from({ length: count }, () => [line[0][0], line[0][1]]);
  const out: Line = [];
  let i = 1;
  let walked = 0;
  for (let k = 0; k < count; k++) {
    const want = (total * k) / (count - 1);
    let seg = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    while (i < line.length - 1 && walked + seg < want) {
      walked += seg;
      i++;
      seg = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    }
    const t = seg ? Math.min(1, Math.max(0, (want - walked) / seg)) : 0;
    const [a, b] = [line[i - 1], line[i]];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

/** The line without its way down the stem, when it goes back up the same way: all the ink that shows is still there. */
function fromFoot(line: Line): Line {
  const across = line.map(([x]) => x);
  const width = Math.max(...across) - Math.min(...across);
  const heights = line.map(([, y]) => y);
  const climb = (Math.max(...heights) - Math.min(...heights)) * CLIMB;
  // The foot is the lowest point before the line first climbs.
  let foot = 0;
  const climbed = line.findIndex(([, y], i) => {
    if (y > line[foot][1]) foot = i;
    return line[foot][1] - y > climb;
  });
  if (climbed < 0 || line[foot][1] - line[0][1] < climb) return line;
  const down = line.slice(0, foot + 1);
  // The way back, for as long as it climbs (give or take a unit of shake) and up to where the line began.
  let top = foot + 1;
  while (top + 1 < line.length && line[top + 1][1] <= line[top][1] + 1 && line[top + 1][1] >= line[0][1]) top++;
  const back = line.slice(foot + 1, top + 1);
  const off = back.reduce((sum, [x, y]) => {
    const level = down.reduce((near, p) => (Math.abs(p[1] - y) < Math.abs(near[1] - y) ? p : near));
    return sum + Math.abs(x - level[0]);
  }, 0);
  return off / back.length <= width * BESIDE ? line.slice(foot) : line;
}

const gap = (a: Line, b: Line) => a.reduce((s, p, i) => s + Math.hypot(p[0] - b[i][0], p[1] - b[i][1]), 0);
const isClosed = (line: Line) => {
  const total = length(line);
  return total > DOT * 3 && Math.hypot(line[0][0] - line[line.length - 1][0], line[0][1] - line[line.length - 1][1]) < total * CLOSED;
};

/** The ways one line can be read: both directions, and for a closed line, every start. */
function readings(line: Line, closed: boolean): Line[] {
  const back = [...line].reverse();
  if (!closed) return [line, back];
  const out: Line[] = [];
  const ring = line.slice(0, -1);
  for (const r of [ring, [...ring].reverse()]) {
    for (let s = 0; s < r.length; s += 2) {
      const turned = [...r.slice(s), ...r.slice(0, s)];
      out.push([...turned, turned[0]]);
    }
  }
  return out;
}

function orders(k: number): number[][] {
  if (k === 0) return [[]];
  const out: number[][] = [];
  for (const rest of orders(k - 1)) for (let i = 0; i <= rest.length; i++) out.push([...rest.slice(0, i), k - 1, ...rest.slice(i)]);
  return out;
}

/**
 * The drawing's lines in the order, direction and start closest to `to`, each
 * paired point by point with `to`'s. `asDrawn`: order and direction only, the
 * lines kept as drawn (no new start, no pairing). `open`: no new start, for the
 * `OPEN` glyphs.
 */
export function lineUp(lines: Line[], to: Line[], asDrawn = false, open = false): Line[] {
  const k = lines.length;
  // best[i][j]: drawing line j read the way closest to average line i.
  const best = to.map((target) => {
    const closed = isClosed(target);
    return lines.map((line) => {
      let pick = line;
      let least = Infinity;
      for (const reading of readings(line, !asDrawn && !open && closed && isClosed(line))) {
        const g = gap(reading, target);
        if (g < least) [pick, least] = [reading, g];
      }
      return { line: pick, cost: least };
    });
  });
  if (k <= 6) {
    let order: number[] = [];
    let least = Infinity;
    for (const o of orders(k)) {
      const cost = o.reduce((sum, j, i) => sum + best[i][j].cost, 0);
      if (cost < least) [order, least] = [o, cost];
    }
    return order.map((j, i) => (asDrawn ? best[i][j].line : warp(best[i][j].line, to[i])));
  }
  // Many lines (a # drawn in short strokes): each takes the closest one left.
  const left = new Set(lines.map((_, j) => j));
  return to.map((_, i) => {
    let pick = -1;
    for (const j of left) if (pick < 0 || best[i][j].cost < best[i][pick].cost) pick = j;
    left.delete(pick);
    return asDrawn ? best[i][pick].line : warp(best[i][pick].line, to[i]);
  });
}

/**
 * The line again at `to`'s points, each the mean of the points of `line` that
 * pair with it (dynamic time warping within `BAND`): where one hand drew a part
 * small and another big, the parts still pair, not the points at the same
 * share of the length.
 */
export function warp(line: Line, to: Line): Line {
  const n = to.length;
  const cost = new Float64Array(n * n).fill(Infinity);
  const from = new Int8Array(n * n);
  const d = (i: number, j: number) => Math.hypot(line[i][0] - to[j][0], line[i][1] - to[j][1]);
  for (let i = 0; i < n; i++) {
    for (let j = Math.max(0, i - BAND); j <= Math.min(n - 1, i + BAND); j++) {
      if (!i && !j) {
        cost[0] = d(0, 0);
        continue;
      }
      const moves = [i && j ? cost[(i - 1) * n + j - 1] : Infinity, i ? cost[(i - 1) * n + j] : Infinity, j ? cost[i * n + j - 1] : Infinity];
      const k = moves[0] <= moves[1] && moves[0] <= moves[2] ? 0 : moves[1] <= moves[2] ? 1 : 2;
      cost[i * n + j] = moves[k] + d(i, j);
      from[i * n + j] = k;
    }
  }
  const sum = to.map(() => [0, 0, 0]);
  for (let i = n - 1, j = n - 1; ; ) {
    sum[j][0] += line[i][0];
    sum[j][1] += line[i][1];
    sum[j][2]++;
    if (!i && !j) break;
    const k = from[i * n + j];
    if (k === 0) [i, j] = [i - 1, j - 1];
    else if (k === 1) i--;
    else j--;
  }
  return sum.map(([x, y, c]) => [x / c, y / c]);
}

const tenth = (n: number) => Math.round(n * 10) / 10;

/** How many lines a group's drawings have: its key is "2" for the first way of building with 2 lines, "2.1" for the next. */
const linesOf = (key: string) => parseInt(key, 10);

/** How far apart two lined-up drawings are: the mean distance between paired points, in box units. */
const apart = (a: Line[], b: Line[]) => a.reduce((s, line, i) => s + gap(line, b[i]), 0) / (a.length * POINTS);

/** How differently two lined-up drawings share their ink between their lines: the largest gap between matching lines' shares, from 0 to 1. */
function unlike(a: Line[], b: Line[]): number {
  const shares = (lines: Line[]) => {
    // A dot counts as a dot's length: its own is only the hand's shake.
    const lengths = lines.map((line) => Math.max(DOT, length(line)));
    const total = lengths.reduce((s, l) => s + l, 0);
    return lengths.map((l) => l / total);
  };
  const [x, y] = [shares(a), shares(b)];
  return Math.max(...x.map((share, i) => Math.abs(share - y[i])));
}

/** How many times a line goes round its own middle: once for the outline of a star, twice for a star of five crossing lines. */
function rounds(line: Line): number {
  const [cx, cy] = line.reduce(([a, b], [x, y]) => [a + x / line.length, b + y / line.length], [0, 0]);
  const at = line.map(([x, y]) => Math.atan2(y - cy, x - cx) / (2 * Math.PI));
  // From each point to the next, the short way round.
  return Math.abs(at.slice(1).reduce((sum, a, i) => sum + (a - at[i]) - Math.round(a - at[i]), 0));
}

/** Whether one of two drawings of a `CROSSED` glyph is an outline and the other crosses it. Only drawings in one line can be told, and only before `lineUp`: paired with an outline, a crossing star goes round once too. */
function crossedApart(glyph: string, a: Line[], b: Line[]): boolean {
  if (!CROSSED.has(glyph) || a.length !== 1 || b.length !== 1) return false;
  const [x, y] = [rounds(a[0]), rounds(b[0])];
  return Math.max(x, y) >= TWICE && Math.abs(x - y) > ROUNDS;
}

/**
 * Whether the a of an æ has an arm over its bowl. Straight down through the left third of the letter, the pen then
 * passes three times (the arm, the bowl's top, its bottom), and twice through a round a. Read at several places,
 * because a tail or a crooked bowl can add a pass at one of them.
 */
function hasArm(lines: Line[]): boolean {
  const xs = lines.flat().map(([x]) => x);
  const ys = lines.flat().map(([, y]) => y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [width, height] = [Math.max(...xs) - left, Math.max(...ys) - top];
  const places = Array.from({ length: 13 }, (_, i) => left + width * (0.1 + i * 0.02));
  const armed = places.filter((x) => {
    const passes = lines
      .flatMap((line) =>
        line.slice(1).flatMap((b, i) => {
          const a = line[i];
          return a[0] <= x !== b[0] <= x ? [a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1])] : [];
        }),
      )
      .sort((a, b) => a - b);
    // Ink drawn over other ink, or right beside it, is one pass.
    let [count, last] = [0, -Infinity];
    for (const y of passes) if (y - last > height * 0.12) [count, last] = [count + 1, y];
    return count >= 3;
  });
  return armed.length >= places.length * 0.4;
}

/** Whether two lined-up drawings of a `JOINED` glyph have a pair of lines further apart than `most`: not the same part of the letter. */
const cutApart = (glyph: string, a: Line[], b: Line[], most: number) => JOINED.has(glyph) && a.some((line, i) => gap(line, b[i]) / POINTS > most);

/**
 * Adds one drawing, already set on the lines, to the sum of the drawings built
 * like it. Changes `groups`. `seed`: a good drawing of the letter, that the
 * first drawing with as many lines is lined up with. `glyph`: only for the `CROSSED`, `JOINED`, `OPEN` and `FOOTED` ones.
 *
 * The same number of lines can build a letter from different parts (a Y as an
 * arm and a long line, or as a V and a stem): lined up together, an arm pairs
 * with a V and the average folds. Such drawings share their ink differently
 * between their lines, where a bigger or slanted letter built the same way
 * does not. So a drawing joins the closest sum whose lines share the ink like
 * its own, within `SPLIT`, and stays within `FAR` of it; with none, it starts
 * its own sum, up to `FORMS` per number of lines, past which it joins the
 * closest. Early on a sum is only a drawing or two, so two ordinary hands can
 * start apart: once their averages come within `MERGE`, the two sums become one.
 */
export function addDrawing(groups: Groups, lines: Line[], seed?: Line[], glyph = ""): void {
  let drawn = lines.filter((line) => line.length).map((line) => resample(line));
  if (!drawn.length) return;
  if (drawn.length === 1 && FOOTED.has(glyph)) drawn = [resample(fromFoot(drawn[0]))];
  const keys = Object.keys(groups).filter((key) => linesOf(key) === drawn.length);
  let best: { key: string; group: Group; lined: Line[]; far: number; alike: boolean } | null = null;
  for (const key of keys) {
    const group = groups[key];
    const mean = meanOf(group);
    const lined = lineUp(drawn, mean, false, OPEN.has(glyph));
    const far = apart(lined, mean);
    const alike = unlike(lined, mean) <= SPLIT && far <= FAR && !crossedApart(glyph, drawn, mean) && !cutApart(glyph, lined, mean, LINE);
    if (!best || (alike && !best.alike) || (alike === best.alike && far < best.far)) best = { key, group, lined, far, alike };
  }
  if (best && (best.alike || (keys.length >= FORMS && !JOINED.has(glyph)))) {
    const { key, group, lined } = best;
    add(group, lined, 1, 1);
    mergeNear(groups, key, glyph);
    return;
  }
  // Only the order and direction come from the good drawing: reshaped onto it, an odd hand would start the sum looking like the crowd's.
  const first = !keys.length && seed?.length === drawn.length ? lineUp(drawn, seed.map((line) => resample(line)), true) : drawn;
  let key = String(drawn.length);
  for (let i = 1; key in groups; i++) key = `${drawn.length}.${i}`;
  groups[key] = { n: 1, sum: first.map((line) => line.map(([x, y]) => [tenth(x), tenth(y)])), few: 1 };
}

/**
 * Shrinks every sum by `pull`, so earlier drawings count that much less.
 * Call it before `addDrawing`, and each new drawing weighs `pull` of the letter
 * once it has a few. A way of building the letter nobody has drawn for a while is dropped.
 */
export function fade(groups: Groups, pull = PULL): void {
  const keep = 1 - pull;
  for (const key of Object.keys(groups)) {
    const group = groups[key];
    group.n = Math.round(group.n * keep * 10_000) / 10_000;
    if (group.n < 0.02) {
      delete groups[key];
      continue;
    }
    group.sum = group.sum.map((line) => line.map(([x, y]) => [tenth(x * keep), tenth(y * keep)]));
  }
}

const meanOf = (group: Group): Line[] => group.sum.map((line) => line.map(([x, y]) => [x / group.n, y / group.n]));

/** How many drawings a sum is made of, up to `SHARED`. One stored before `few` was has none, and counts as shared. */
const drawingsIn = (group: Group) => group.few ?? SHARED;

/** Adds drawings whose lined-up mean is `lines` to the sum: `count` is what they weigh by now, `drawings` how many they are. */
function add(group: Group, lines: Line[], count: number, drawings: number): void {
  group.sum = group.sum.map((line, i) => line.map(([x, y], j) => [tenth(x + lines[i][j][0] * count), tenth(y + lines[i][j][1] * count)]));
  group.n += count;
  const many = drawingsIn(group) + drawings;
  if (many < SHARED) group.few = many;
  else delete group.few;
}

/** Joins the sum at `key` with any other sum of as many lines whose average has come within `MERGE` of its own and shares its ink alike: the smaller goes into the bigger. */
function mergeNear(groups: Groups, key: string, glyph: string): void {
  for (const other of Object.keys(groups)) {
    if (other === key || linesOf(other) !== linesOf(key)) continue;
    const [big, small] = groups[key].n >= groups[other].n ? [key, other] : [other, key];
    const to = meanOf(groups[big]);
    const from = meanOf(groups[small]);
    const lined = lineUp(from, to, false, OPEN.has(glyph));
    // Half of `SPLIT`: a Y as a V and a stem and a Y as an arm and a long line blur toward each other as they grow, and must stay apart.
    if (apart(lined, to) > MERGE || unlike(lined, to) > SPLIT / 2 || crossedApart(glyph, from, to) || cutApart(glyph, lined, to, (LINE * MERGE) / FAR)) continue;
    add(groups[big], lined, groups[small].n, drawingsIn(groups[small]));
    delete groups[small];
    return mergeNear(groups, big, glyph);
  }
}

/**
 * The average of the way of building the letter most people drew (fewer lines on a tie), among those `SHARED` drawings
 * were made in, or else the most. A short line is a dot.
 * `glyph`: only for the `ARMED` ones, which show a way with the arm as long as there is one.
 */
export function meanLetter(groups: Groups, glyph = ""): Line[] {
  const armed = ARMED.has(glyph) ? Object.keys(groups).filter((key) => hasArm(meanOf(groups[key]))) : [];
  const [pick] = (armed.length ? armed : Object.keys(groups)).sort(
    (a, b) => drawingsIn(groups[b]) - drawingsIn(groups[a]) || groups[b].n - groups[a].n || Number(a) - Number(b),
  );
  if (!pick) return [];
  const { n, sum } = groups[pick];
  return sum.map((line) => {
    const mean = line.map(([x, y]) => [x / n, y / n]);
    if (length(mean) < DOT) {
      const [x, y] = mean.reduce(([a, b], p) => [a + p[0] / mean.length, b + p[1] / mean.length], [0, 0]);
      return [[x, y]];
    }
    return simplify(mean, 0.3);
  });
}

/** The same line with the points it doesn't need left out (Ramer-Douglas-Peucker): a tenth of a unit is not a shape. */
function simplify(points: Line, tolerance: number): Line {
  if (points.length < 3) return points;
  const [ax, ay] = points[0];
  const [bx, by] = points[points.length - 1];
  const len = Math.hypot(bx - ax, by - ay);
  let worst = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i];
    const d = len ? Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / len : Math.hypot(px - ax, py - ay);
    if (d > worst) [worst, index] = [d, i];
  }
  if (worst <= tolerance) return [points[0], points[points.length - 1]];
  return [...simplify(points.slice(0, index + 1), tolerance).slice(0, -1), ...simplify(points.slice(index), tolerance)];
}
