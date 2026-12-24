/**
 * Community Sans: the round part of a tall letter, as tall as an o.
 *
 * `fit` (shape.ts) sets a drawing on the lines whole, from its highest point to
 * its lowest. People draw a longer stem on a b and a longer tail on a g than
 * type does, so the round part came out smaller than an o, and i and j short.
 * `toXHeight` finds where the round part ends (its seam), makes it as tall as
 * an o, and fits the stem or the tail in the room left.
 *
 * It works on a letter's average when it is read, never on what is stored: the
 * sums stay as people drew them.
 *
 * Pure functions with no imports. Drawing-box units, y down (see drawing.ts).
 */

type Point = number[];
type Line = Point[];

const CENTRE = 173;
const X_LINE = 146;
const CAP = 108;
const BASELINE = 258;
const ASCENDER = 96;
const CAP_ACCENT = 72;
const DOT = 104;
/** A line turns back once it has gone this far the other way: less is the hand's wobble. */
const TURN = 25;
/** The round part ends somewhere between these shares of the letter's height. Found elsewhere, it is something else. */
const RANGE = [0.2, 0.85];
/** The most the round part grows: a very small one is left part of the way. */
const MOST = 2.6;
/** How much of its growth in height the round part takes in width: people draw it wider than an o. */
const WIDEN = 0.6;
/** Where `fit` ends tails, and where they end here: a little lower, so that a g's hook has room to turn. */
const FIT_TAIL = 304;
const TAIL = 316;
/** Past the seam, the width goes back to the hand's own over this many units. */
const BLEND = 24;
/** Lowercase and uppercase letters drawn with an accent above them: `fit` scaled base and accent together, crushing the base. */
const LOWER_ACCENTED = new Set("éèàñüäöåáíóúâêîôûëïùãõìò");
const UPPER_ACCENTED = new Set("ÅÄÖÜÉÑ");
const NARROW_ACCENTED = new Set("íìîï");
/** Minimum vertical clearance between a restored base letter and its accent above. */
const LOWER_GAP = 16;
const UPPER_GAP = 16;
/** Strokes whose vertical intervals come within this many units belong to the same part (e.g. an É's bars and stem). */
const CLUSTER_GAP = 10;

const length = (line: Line) => line.reduce((d, p, i) => (i ? d + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0);

/** The heights where a line turns back down, its ends included. */
function peaks(heights: number[]): number[] {
  const out: number[] = [];
  let rising = true;
  let far = heights[0];
  for (const h of heights) {
    if (rising ? h > far : h < far) far = h;
    else if (Math.abs(h - far) > TURN) {
      if (rising) out.push(far);
      rising = !rising;
      far = h;
    }
  }
  return rising ? [...out, far] : out;
}

/**
 * How each letter is read: the line it is measured from, which way is up from
 * there, and the lines its round part and its far end go to. A g hangs from
 * the x-height line, so its up is down. An i and a j have a stem in place of a
 * round part, which grows taller and no wider; a j's stem includes its tail.
 */
type Side = { from: number; way: 1 | -1; start: number; part: number; end: number; round: boolean };
function sideOf(glyph: string): Side | null {
  if ("bdhkð".includes(glyph)) return { from: BASELINE, way: -1, start: BASELINE, part: X_LINE, end: ASCENDER, round: true };
  if ("gpqy".includes(glyph)) return { from: X_LINE, way: 1, start: X_LINE, part: BASELINE, end: TAIL, round: true };
  if (glyph === "i") return { from: BASELINE, way: -1, start: BASELINE, part: X_LINE, end: DOT, round: false };
  if (glyph === "j") return { from: FIT_TAIL, way: -1, start: TAIL, part: X_LINE, end: DOT, round: false };
  return null;
}

/**
 * An accented letter (`é`, `û`, `É`, `Å`, …) whose base was shrunk to make room for the accent:
 * restores the base to the x-height or cap-height line and keeps the accent clear above it.
 */
function setAccented(glyph: string, lines: Line[]): Line[] {
  if (lines.length < 2 || lines.some((l) => !l.length)) return lines;
  const upper = UPPER_ACCENTED.has(glyph);
  const target = upper ? CAP : X_LINE;
  const ceiling = upper ? CAP_ACCENT : ASCENDER - 2;
  const gap = upper ? UPPER_GAP : LOWER_GAP;

  // Group strokes into vertical clusters separated by whitespace: the lowest cluster is the base letter, the rest are accents.
  const spans = lines
    .map((line, i) => {
      const ys = line.map(([, y]) => y);
      return { i, min: Math.min(...ys), max: Math.max(...ys) };
    })
    .sort((a, b) => a.min - b.min);
  const clusters: { items: number[]; min: number; max: number }[] = [];
  for (const s of spans) {
    const last = clusters[clusters.length - 1];
    if (last && s.min <= last.max + CLUSTER_GAP) {
      last.items.push(s.i);
      last.max = Math.max(last.max, s.max);
    } else {
      clusters.push({ items: [s.i], min: s.min, max: s.max });
    }
  }
  if (clusters.length < 2) return lines;
  const bodyCluster = clusters[clusters.length - 1];
  const bodySet = new Set(bodyCluster.items);
  const [bodyTop, bodyBottom] = [bodyCluster.min, bodyCluster.max];
  if (bodyBottom < BASELINE - 25 || bodyTop <= target) return lines;

  const taller = (BASELINE - target) / (bodyBottom - bodyTop);
  if (!(taller > 1 && taller <= MOST)) return lines;
  const wider = NARROW_ACCENTED.has(glyph) ? 1 : taller ** WIDEN;
  const bodyXs = bodyCluster.items.flatMap((i) => lines[i].map(([x]) => x));
  const mid = (Math.min(...bodyXs) + Math.max(...bodyXs)) / 2;

  const accYs = lines.flatMap((line, i) => (bodySet.has(i) ? [] : line.map(([, y]) => y)));
  const [accTop, accBottom] = [Math.min(...accYs), Math.max(...accYs)];
  const accMaxBottom = target - gap;
  const shiftY = accBottom > accMaxBottom ? accMaxBottom - accBottom : 0;
  const newAccTop = accTop + shiftY;
  const newAccBottom = accBottom + shiftY;
  const accRoom = accMaxBottom - ceiling;
  const accH = newAccBottom - newAccTop;
  const accScaleY = newAccTop < ceiling && accH > 0 ? Math.min(1, accRoom / accH) : 1;
  const accScaleX = Math.sqrt(accScaleY);
  const accXs = lines.flatMap((line, i) => (bodySet.has(i) ? [] : line.map(([x]) => x)));
  const accMid = (Math.min(...accXs) + Math.max(...accXs)) / 2;

  const set = lines.map((line, i) => {
    if (bodySet.has(i)) {
      return line.map(([x, y]) => [mid + (x - mid) * wider, BASELINE - (bodyBottom - y) * taller]);
    }
    const anchorX = mid + (accMid - mid) * wider;
    const baseY = newAccTop < ceiling ? accMaxBottom : newAccBottom;
    return line.map(([x, y]) => [
      anchorX + (x - accMid) * (accScaleY < 1 ? accScaleX : wider),
      baseY - (newAccBottom - (y + shiftY)) * accScaleY,
    ]);
  });
  return centred(set);
}

/**
 * A ç or Ç whose c/C was shrunk above the baseline to make room for the cedilla:
 * brings the c/C down to the baseline and keeps the cedilla attached underneath it.
 */
function setCedilla(glyph: string, lines: Line[]): Line[] {
  if (lines.length < 2 || lines.some((l) => !l.length)) return lines;
  const start = glyph === "Ç" ? CAP : X_LINE;
  const ys = lines.flat().map(([, y]) => y);
  const [top, foot] = [Math.min(...ys), Math.max(...ys)];
  const midY = (top + foot) / 2;
  const bodyIdx = lines.map((l, i) => (Math.min(...l.map(([, y]) => y)) < midY ? i : -1)).filter((i) => i >= 0);
  if (!bodyIdx.length || bodyIdx.length === lines.length) return lines;
  const bodySet = new Set(bodyIdx);
  const bodyYs = bodyIdx.flatMap((i) => lines[i].map(([, y]) => y));
  const [bodyTop, bodyBottom] = [Math.min(...bodyYs), Math.max(...bodyYs)];
  if (bodyBottom >= BASELINE - 1 || bodyBottom - bodyTop < 20) return lines;

  const taller = (BASELINE - start) / (bodyBottom - bodyTop);
  if (!(taller > 1 && taller <= MOST)) return lines;
  const wider = taller ** WIDEN;
  const bodyXs = bodyIdx.flatMap((i) => lines[i].map(([x]) => x));
  const mid = (Math.min(...bodyXs) + Math.max(...bodyXs)) / 2;

  const tailYs = lines.flatMap((l, i) => (bodySet.has(i) ? [] : l.map(([, y]) => y)));
  const [tailTop, tailBottom] = [Math.min(...tailYs), Math.max(...tailYs)];
  const tailTargetTop = BASELINE + Math.max(0, tailTop - bodyBottom);
  const tailRoom = Math.max(20, FIT_TAIL + 4 - tailTargetTop);
  const tailH = Math.max(1, tailBottom - tailTop);
  const tailScale = tailTargetTop + tailH > FIT_TAIL + 4 ? tailRoom / tailH : 1;

  const set = lines.map((line, i) => {
    if (bodySet.has(i)) {
      return line.map(([x, y]) => [mid + (x - mid) * wider, start + (y - bodyTop) * taller]);
    }
    return line.map(([x, y]) => [mid + (x - mid) * wider, tailTargetTop + (y - tailTop) * tailScale]);
  });
  return centred(set);
}

/**
 * A þ has a stem over its round part and a tail under it: the round part goes to both lines, and the stem and the tail
 * fit the room left on either side. One whose round part can't be told, or that has a part too small to grow that much,
 * stays as it was.
 */
function setThorn(lines: Line[]): Line[] {
  if (!lines.length || lines.length > 2) return lines;
  const ends = (line: Line) => [Math.min(...line.map(([, y]) => y)), Math.max(...line.map(([, y]) => y))];
  const tall = (line: Line) => ends(line)[1] - ends(line)[0];
  const [head, foot] = ends(lines.flat());
  const [top, bottom] =
    lines.length > 1
      ? ends(tall(lines[1]) < tall(lines[0]) ? lines[1] : lines[0])
      : // Drawn in one line, it turns twice more, over the round part and under it.
        [-Math.min(...peaks(lines[0].map(([, y]) => -y))), Math.min(...peaks(lines[0].map(([, y]) => y)))];
  const taller = (BASELINE - X_LINE) / (bottom - top);
  const [over, under] = [(X_LINE - ASCENDER) / (top - head), (TAIL - BASELINE) / (foot - bottom)];
  if ([taller, over, under].some((growth) => !(growth > 0 && growth <= MOST))) return lines;

  const wider = taller ** WIDEN;
  const above = lines.flat().filter(([, y]) => y < top).map(([x]) => x);
  const stem = above.reduce((a, b) => a + b, 0) / above.length;
  const set = lines.map((line) =>
    line.map(([x, y]) => {
      const wide = wider + (1 - wider) * Math.min(1, Math.max(0, top - y, y - bottom) / BLEND);
      const to = y < top ? ASCENDER + (y - head) * over : y > bottom ? BASELINE + (y - bottom) * under : X_LINE + (y - top) * taller;
      return [stem + (x - stem) * wide, to];
    }),
  );
  return centred(set);
}

/** The letter in the middle of the box. */
function centred(lines: Line[]): Line[] {
  const xs = lines.flat().map(([x]) => x);
  const shift = CENTRE - (Math.min(...xs) + Math.max(...xs)) / 2;
  return lines.map((line) => line.map(([x, y]) => [x + shift, y]));
}

/** The letter with its round part as tall as an o. Any other glyph, or one whose round part can't be told, as it was. */
export function toXHeight(glyph: string, lines: Line[]): Line[] {
  if (glyph === "þ") return setThorn(lines);
  if (LOWER_ACCENTED.has(glyph) || UPPER_ACCENTED.has(glyph)) return setAccented(glyph, lines);
  if (glyph === "ç" || glyph === "Ç") return setCedilla(glyph, lines);
  const side = sideOf(glyph);
  const points = lines.flat();
  if (!side || !points.length) return lines;
  const { from, way, start, part, end, round } = side;
  const up = ([, y]: Point) => (y - from) * way;
  const tall = Math.max(...points.map(up));
  const seams = round
    ? lines.flatMap((line) => peaks(line.map(up))).filter((h) => h > tall * RANGE[0] && h < tall * RANGE[1])
    : lines.length > 1
      ? [Math.max(...lines.reduce((a, b) => (length(b) > length(a) ? b : a)).map(up))]
      : [];
  if (!seams.length) return lines;
  // A k's leg may be its own line, starting under the arm: the arm's end is the one that counts.
  // A d's stem may end in a hook that turns up: the bowl is the higher of the two.
  const seam = "dk".includes(glyph) ? Math.max(...seams) : Math.min(...seams);
  if (seam <= 0 || seam >= tall) return lines;

  const taller = Math.min(MOST, Math.abs(part - start) / seam);
  const wider = round ? taller ** WIDEN : 1;
  const grown = seam * taller;
  const rest = (Math.abs(end - start) - grown) / (tall - seam);

  // Where the stem or tail leaves the round part: past there, it keeps the width the hand gave it.
  const leaves = lines.flatMap((line) =>
    line.slice(1).flatMap((p, i) => {
      const [a, b] = [up(line[i]), up(p)];
      return a > seam === b > seam ? [] : [line[i][0] + ((p[0] - line[i][0]) * (seam - a)) / (b - a)];
    }),
  );
  const stem = leaves.length ? leaves.reduce((a, b) => a + b, 0) / leaves.length : CENTRE;
  const set = lines.map((line) =>
    line.map((p) => {
      const h = up(p);
      const past = Math.min(1, Math.max(0, (h - seam) / BLEND));
      const wide = wider + (1 - wider) * past;
      return [stem + (p[0] - stem) * wide, start + way * (h <= seam ? h * taller : grown + (h - seam) * rest)];
    }),
  );
  return centred(set);
}
