/**
 * Community Sans: a b and a þ whose stem and bowl meet at the bottom.
 *
 * Most people draw a b in one line: down the stem, back up it, and round. They
 * turn back at different heights and end the bowl at different places: averaged,
 * the stem stopped in the air and the bowl ended short of it. `joinBowl` brings
 * the stem down to the baseline and the bowl's end across to the stem. A þ's
 * stem already runs under the baseline: only its bowl moves.
 *
 * Like xheight.ts, it works on a letter's average when the site reads it, never
 * on what is stored: the sums stay as people drew them.
 *
 * Pure functions with no imports. Drawing-box units, y down.
 */

type Line = number[][];

const X_LINE = 146;
const BASELINE = 258;
/** A line turns back once it has gone this far the other way: less is the hand's wobble. */
const TURN = 14;
/** The stem starts above this: a line that starts lower is a b drawn some other way, a joined-up one say. */
const STEM = 120;
/** How far from its end the bowl follows it to the stem, as a share of the bowl's length. */
const REACH = 0.25;

const size = (a: number[], b: number[]) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** The furthest point the line reaches from `from` before it turns back. `way`: 1 down, -1 up. */
function turnAfter(line: Line, from: number, way: 1 | -1): number {
  let far = from;
  for (let i = from; i < line.length && (line[far][1] - line[i][1]) * way < TURN; i++) {
    if ((line[i][1] - line[far][1]) * way > 0) far = i;
  }
  return far;
}

/** Where the stem is at a height. */
function stemAt(stem: Line, y: number): number {
  const i = stem.findIndex((p) => p[1] >= y);
  if (i < 1) return stem[i < 0 ? stem.length - 1 : 0][0];
  const [a, b] = [stem[i - 1], stem[i]];
  return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1] || 1);
}

/** The bowl with its last point on the stem, if it stopped to the right of it. The rest follows, less and less. */
function reachStem(bowl: Line, stem: Line): Line {
  const end = bowl[bowl.length - 1];
  const gap = end[0] - stemAt(stem, end[1]);
  if (gap <= 0) return bowl;
  let left = 0;
  const toEnd = bowl.map((_, i) => i).reverse().map((i) => (left += i < bowl.length - 1 ? size(bowl[i], bowl[i + 1]) : 0)).reverse();
  const reach = left * REACH;
  return bowl.map(([x, y], i) => [toEnd[i] < reach ? x - (gap * (1 + Math.cos((Math.PI * toEnd[i]) / reach))) / 2 : x, y]);
}

/** The b or þ with its stem on the baseline or under it, and its bowl closed on it. Any other glyph, or one drawn some other way, as it was. */
export function joinBowl(glyph: string, lines: Line[]): Line[] {
  if (!"bþ".includes(glyph) || !lines.length || lines.length > 2 || lines.some((l) => l.length < 2)) return lines;
  const top = (l: Line) => Math.min(...l.map(([, y]) => y));
  const at = lines.length > 1 && top(lines[1]) < top(lines[0]) ? 1 : 0;
  // The stem starts at the top, whichever way people drew it.
  const back = lines[at][0][1] > lines[at][lines[at].length - 1][1];
  const line = back ? [...lines[at]].reverse() : lines[at];
  const foot = turnAfter(line, 0, 1);
  const [head, floor] = [line[0][1], line[foot][1]];
  if (head > STEM || floor < X_LINE + TURN) return lines;

  // Down to the baseline, and back up from there to the top of the bowl, which stays.
  const crest = turnAfter(line, foot, -1);
  const drop = Math.max(0, BASELINE - floor);
  const down = line.map(([x, y], i) => {
    const share = i <= foot ? (y - head) / (floor - head) : i < crest ? (y - line[crest][1]) / (floor - line[crest][1]) : 0;
    return [x, y + drop * share];
  });
  const stem = down.slice(0, foot + 1);
  const rest = down.slice(foot);
  // Where the pen turned back sharply, the foot counts twice: the site draws its lines as curves, which cut a lone point off.
  const [a, b, c] = [down[foot - 1], down[foot], down[foot + 1]];
  const sharp = a && c && (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) < 0;
  const pen = lines.length > 1 ? down : [...stem.slice(0, sharp ? undefined : -1), ...reachStem(rest, stem)];

  return lines.map((l, i) => {
    if (i === at) return back ? [...pen].reverse() : pen;
    // A bowl of its own: both its ends, unless it is a ring, which crosses the stem.
    if (size(l[0], l[l.length - 1]) < TURN * 2) return l;
    return reachStem([...reachStem([...l].reverse(), stem)].reverse(), stem);
  });
}
