/**
 * Community Sans: capitals and ligatures whose stems and bars meet.
 *
 * When a letter is drawn in separate strokes (an H's two stems, an I's stem
 * between its serifs, a B's or P's stem beside its bowl, an E's or Œ's bars
 * off its spine), people start and stop each stroke at slightly different
 * heights. Averaged, stems shrink short of the cap line or baseline and bars
 * float detached. `joinStems` brings full-height stems to the lines and pulls
 * nearby open bar or bowl ends onto the stem.
 *
 * Like xheight.ts and bowl.ts, it works on a letter's average when read, never
 * on what is stored: the sums stay as people drew them.
 *
 * Pure functions with no imports. Drawing-box units, y down.
 */

type Line = number[][];

const CAP = 108;
const BASELINE = 258;
const CAP_H = BASELINE - CAP;
/** A stroke taller than this share of cap-height is a full-height body stroke. */
const TALL = 0.65;
/** How far from its end a bar or bowl follows its end onto the stem, as a share of its length. */
const REACH = 0.3;
/** The largest horizontal gap closed between a stem and a nearby bar or bowl end. */
const GAP = 26;
/** A stem that stops further than this from a line was drawn short: it stays. */
const SHORT_OF = 32;

const size = (a: number[], b: number[]) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const lineLength = (line: Line) => line.reduce((d, p, i) => (i ? d + size(line[i - 1], p) : 0), 0);

function box(line: Line) {
  const xs = line.map(([x]) => x);
  const ys = line.map(([, y]) => y);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return { left, right, top, bottom, w: right - left, h: bottom - top };
}

/** True when a stroke is a near-vertical full-height stem (straight down or up). */
function isStem(line: Line): boolean {
  if (line.length < 2) return false;
  const { w, h } = box(line);
  return h >= CAP_H * TALL && w <= h * 0.25 && lineLength(line) <= h * 1.15;
}

/** True when a stroke is a horizontal bar or serif. */
function isBar(line: Line): boolean {
  if (line.length < 2) return false;
  const { w, h } = box(line);
  return w > 24 && w > h * 2;
}

/** Stretches a stroke's y-coordinates smoothly from its current [top, bottom] to [toTop, toBottom]. */
function stretchY(line: Line, toTop: number, toBottom: number): Line {
  const { top, bottom, h } = box(line);
  if (h < 1 || (Math.abs(top - toTop) < 0.1 && Math.abs(bottom - toBottom) < 0.1)) return line;
  const scale = (toBottom - toTop) / h;
  return line.map(([x, y]) => [x, toTop + (y - top) * scale]);
}

/** Where a stem (oriented top-to-bottom) sits horizontally at height `y`. */
function stemAt(stem: Line, y: number): number {
  const down = stem[0][1] <= stem[stem.length - 1][1] ? stem : [...stem].reverse();
  const i = down.findIndex((p) => p[1] >= y);
  if (i < 1) return down[i < 0 ? down.length - 1 : 0][0];
  const [a, b] = [down[i - 1], down[i]];
  return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1] || 1);
}

/** Where a horizontal bar (oriented left-to-right) sits vertically at `x`. */
function barAt(bar: Line, x: number): number {
  const right = bar[0][0] <= bar[bar.length - 1][0] ? bar : [...bar].reverse();
  const i = right.findIndex((p) => p[0] >= x);
  if (i < 1) return right[i < 0 ? right.length - 1 : 0][1];
  const [a, b] = [right[i - 1], right[i]];
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1);
}

/** Pulls the last point of `line` horizontally onto `stem` if it stops to the right of it within `GAP`. */
function pullEndToStem(line: Line, stem: Line): Line {
  if (line.length < 2) return line;
  const end = line[line.length - 1];
  const gap = end[0] - stemAt(stem, end[1]);
  if (gap <= 0 || gap > GAP) return line;
  let left = 0;
  const toEnd = line
    .map((_, i) => i)
    .reverse()
    .map((i) => (left += i < line.length - 1 ? size(line[i], line[i + 1]) : 0))
    .reverse();
  const reach = left * REACH;
  if (reach <= 0) return line;
  return line.map(([x, y], i) => [toEnd[i] < reach ? x - (gap * (1 + Math.cos((Math.PI * toEnd[i]) / reach))) / 2 : x, y]);
}

/** Pulls either end of `line` onto `stem` when it stops slightly to the right of it. */
function reachStemBoth(line: Line, stem: Line): Line {
  return pullEndToStem([...pullEndToStem([...line].reverse(), stem)].reverse(), stem);
}

/** Pulls the leftmost end of a bar onto `stem` when it stops slightly to the right of it. */
function pullLeftEndToStem(bar: Line, stem: Line): Line {
  const back = bar[0][0] > bar[bar.length - 1][0];
  const ordered = back ? [...bar].reverse() : bar;
  const pulled = [...pullEndToStem([...ordered].reverse(), stem)].reverse();
  return back ? pulled.reverse() : pulled;
}

/** Where a stem ends near `edge`: on the bar or bowl that crosses it there, so that it doesn't poke through, or on the line itself. */
function endOf(stem: Line, others: Line[], edge: number): number {
  const { top, bottom } = box(stem);
  const x = stemAt(stem, edge === CAP ? top : bottom);
  const met = others
    .flatMap((line) =>
      line.slice(1).flatMap((b, i) => {
        const a = line[i];
        return a[0] > x === b[0] > x ? [] : [a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])];
      }),
    )
    .filter((y) => y >= CAP && y <= BASELINE && Math.abs(y - edge) <= SHORT_OF);
  if (!met.length) return edge;
  return edge === CAP ? Math.min(...met) : Math.max(...met);
}

/** The right leg of an Æ's A, down to the bottom bar when it stops over it: the left one has its own foot. */
function standLeg(leg: Line, bars: Line[]): Line {
  const { top, bottom, h } = box(leg);
  const foot = leg.reduce((a, b) => (b[1] > a[1] ? b : a));
  const under = bars.find((bar) => box(bar).top > Math.max(bottom, BASELINE - SHORT_OF) && Math.abs(box(bar).left - foot[0]) <= GAP);
  return under && h >= CAP_H * TALL ? stretchY(leg, top, barAt(under, foot[0])) : leg;
}

const STEM_CAPS = new Set("HBDKPTÞ");
/** The ones whose bar or bowl starts at the top of the stem. A Þ's bowl may cross its stem lower: the stem goes on over it. */
const CROSSED = new Set("BDPT");

/** Multi-stroke capitals and ligatures with full-height stems and joined bars/bowls. Other glyphs stay as they were. */
export function joinStems(glyph: string, lines: Line[]): Line[] {
  if (lines.length < 2 || lines.some((l) => l.length < 2)) return lines;

  // Capital I with serifs: stretch the vertical stem so it meets both horizontal serifs cleanly.
  if (glyph === "I" && lines.length === 3) {
    const stemIdx = lines.findIndex(isStem);
    if (stemIdx < 0) return lines;
    const bars = lines.filter((_, i) => i !== stemIdx);
    if (!bars.every(isBar)) return lines;
    const [topBar, botBar] = box(bars[0]).top < box(bars[1]).top ? [bars[0], bars[1]] : [bars[1], bars[0]];
    if (box(topBar).bottom > CAP + SHORT_OF || box(botBar).top < BASELINE - SHORT_OF) return lines;
    const stem = lines[stemIdx];
    const sx = (box(stem).left + box(stem).right) / 2;
    const toTop = Math.max(CAP, barAt(topBar, sx));
    const toBot = Math.min(BASELINE, barAt(botBar, sx));
    return lines.map((l, i) => (i === stemIdx ? stretchY(l, toTop, toBot) : l));
  }

  // Capital E and É (multi-stroke): pull a shortened upright stem up to its top bar, and join bars to the stem.
  if (glyph === "E" || glyph === "É") {
    const out = lines.map((l) => l);
    const bodyFilter = (l: Line) => glyph === "E" || box(l).bottom >= CAP - 2;
    const stemIdx = out.findIndex((l) => bodyFilter(l) && box(l).h >= CAP_H * TALL);
    if (stemIdx < 0) return lines;
    const topBar = out.find((l, i) => i !== stemIdx && bodyFilter(l) && isBar(l) && box(l).top >= CAP - 6 && box(l).bottom < CAP + 30);
    if (topBar && box(out[stemIdx]).top > box(topBar).bottom - 2 && box(out[stemIdx]).top < CAP + 35) {
      const s = out[stemIdx];
      const topAtStart = s[0][1] <= s[s.length - 1][1];
      const end = topAtStart ? s[0] : s[s.length - 1];
      const targetY = Math.max(CAP, barAt(topBar, end[0]));
      // Only raise points in the upper half of the stem so the bottom bar of an L-stroke stays on the baseline.
      const { top } = box(s);
      const midY = (CAP + BASELINE) / 2;
      const lift = top - targetY;
      out[stemIdx] = s.map(([x, y]) => [x, y < midY ? y - lift * ((midY - y) / (midY - top)) : y]);
    }
    const stem = out[stemIdx];
    return out.map((l, i) => (i === stemIdx || !bodyFilter(l) || !isBar(l) ? l : pullLeftEndToStem(l, stem)));
  }

  // Capital stems with bowls or legs (H, B, D, P, K, T, Þ): full-height stems stand on the lines, or on the bar or bowl that crosses them there, and bowls meet their stem.
  if (STEM_CAPS.has(glyph)) {
    const stemIdxs = lines.map((l, i) => (isStem(l) ? i : -1)).filter((i) => i >= 0);
    if (!stemIdxs.length) return lines;
    const out = lines.map((l, i) => {
      if (!stemIdxs.includes(i)) return l;
      const { top, bottom } = box(l);
      if (top > CAP + SHORT_OF || bottom < BASELINE - SHORT_OF) return l;
      const others = CROSSED.has(glyph) ? lines.filter((_, k) => k !== i) : [];
      return stretchY(l, endOf(l, others, CAP), endOf(l, others, BASELINE));
    });
    if ("BDPÞ".includes(glyph) && stemIdxs.length === 1) {
      const stem = out[stemIdxs[0]];
      return out.map((l, i) => {
        if (i === stemIdxs[0]) return l;
        // A closed ring stays as drawn; open bowl ends pull onto the stem.
        if (size(l[0], l[l.length - 1]) < 24) return l;
        return reachStemBoth(l, stem);
      });
    }
    return out;
  }

  // Ligatures Œ and Æ: tall body strokes stand on [CAP, BASELINE], and the E's horizontal bars attach to its spine.
  if (glyph === "Œ" || glyph === "Æ") {
    const out = lines.map((l) => {
      const { top, bottom, h } = box(l);
      if (h >= CAP_H * TALL && top <= CAP + 24 && bottom >= BASELINE - 36) return stretchY(l, CAP, BASELINE);
      return l;
    });
    // Spine of the E: a separate vertical stem if drawn as one, or the right leg of a one-line A in Æ.
    let spine = out.find(isStem);
    const at = spine || glyph === "Œ" ? -1 : out.findIndex((l) => box(l).h >= CAP_H * TALL);
    if (at >= 0) {
      const body = out[at];
      const apex = body.reduce((best, p, i) => (p[1] < body[best][1] ? i : best), 0);
      const legs = [body.slice(0, apex + 1), body.slice(apex)];
      const right = box(legs[1]).right > box(legs[0]).right ? 1 : 0;
      const leg = standLeg(legs[right], out.filter((l) => l !== body && isBar(l)));
      if (leg.length >= 2) spine = leg;
      out[at] = right ? [...legs[0], ...leg.slice(1)] : [...leg, ...legs[1].slice(1)];
    }
    if (!spine) return out;
    const spineX = (box(spine).left + box(spine).right) / 2;
    return out.map((l) => {
      if (l === spine || !isBar(l)) return l;
      if (box(l).left < spineX - 18) return l;
      return pullLeftEndToStem(l, spine);
    });
  }

  return lines;
}
