/**
 * Community Sans: how far a drawing is from the others, on a distance grid.
 *
 * Each drawing becomes a grid that says, for every cell, how far the ink is (capped). A letter keeps the sum of its
 * drawings' grids and a count, so one drawing in is one grid added. A drawing far from the mean grid of its letter is
 * a scribble or another letter, and stays out of the average (`isOutlier`), which mean.ts makes.
 *
 * Pure functions only, so a test can import this file as is. Units: points are in drawing-box units (346 × 400,
 * y down); grid values are in x-heights (the box's x-height is 112 units).
 */

const BOX_W = 346;
const BOX_H = 400;
const X_HEIGHT = 112;

/** Box units per grid cell. */
const CELL = 3;
const GW = Math.ceil(BOX_W / CELL);
const GH = Math.ceil(BOX_H / CELL);
const CELLS_PER_XH = X_HEIGHT / CELL;

/** Distances are capped at 0.4 x-height: far ink says nothing about the shape. */
const CAP = 0.4;

/**
 * A drawing is stored but not added when it is far from the average, or has far
 * more ink than the letter needs. Before `after` drawings the average is one
 * or two hands, so a drawing is judged against a fixed good one (kept on the site),
 * and only what no honest letter reaches is kept out: measured on
 * 611 letters of 12 fonts and real people, none is refused, and a scribble is.
 * After them, `distance` refuses 2% of those letters, nearly all ornate script.
 */
export const OUTLIER = { after: 20, distance: 0.13, early: 0.22, ink: { times: 2, plus: 2 } } as const;

export type Grid = Float32Array;

/** The distance grid of one drawing. Strokes are lists of [x, y, …] in box units. */
export function drawingField(strokes: number[][][]): Grid {
  const ink = new Uint8Array(GW * GH);
  const mark = (x: number, y: number) => {
    const cx = Math.floor(x / CELL);
    const cy = Math.floor(y / CELL);
    if (cx >= 0 && cx < GW && cy >= 0 && cy < GH) ink[cy * GW + cx] = 1;
  };
  for (const s of strokes) {
    if (s.length === 1) mark(s[0][0], s[0][1]);
    for (let i = 1; i < s.length; i++) {
      const [x0, y0] = s[i - 1];
      const [x1, y1] = s[i];
      const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (CELL / 2)));
      for (let j = 0; j <= steps; j++) mark(x0 + ((x1 - x0) * j) / steps, y0 + ((y1 - y0) * j) / steps);
    }
  }
  const d2 = squaredDistance(ink);
  const out = new Float32Array(GW * GH);
  for (let i = 0; i < out.length; i++) out[i] = Math.min(Math.sqrt(d2[i]) / CELLS_PER_XH, CAP);
  return out;
}

/** A new empty sum. */
export const emptyGrid = (): Grid => new Float32Array(GW * GH);

/** Adds (sign 1) or subtracts (sign -1) one drawing's grid, in place. */
export function addField(sum: Grid, field: Grid, sign: 1 | -1 = 1): Grid {
  for (let i = 0; i < sum.length; i++) sum[i] += sign * field[i];
  return sum;
}

/** How far a drawing is from the current average, in x-heights, over the cells near either one's ink. */
export function fieldDistance(sum: Grid, count: number, field: Grid): number {
  if (!count) return 0;
  let total = 0;
  let n = 0;
  for (let i = 0; i < sum.length; i++) {
    const m = sum[i] / count;
    if (m < CAP / 2 || field[i] < CAP / 2) {
      total += Math.abs(field[i] - m);
      n++;
    }
  }
  return n ? total / n : CAP;
}

/** How long a drawing's lines are in all, in x-heights. */
function inkOf(lines: number[][][]): number {
  let total = 0;
  for (const line of lines) {
    for (let i = 1; i < line.length; i++) total += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  }
  return total / X_HEIGHT;
}

/** A drawing's lines and their distance grid. */
export type Drawn = { lines: number[][][]; field: Grid };

export const drawn = (lines: number[][][]): Drawn => ({ lines, field: drawingField(lines) });

/** True when a drawing stays out of the average (see `OUTLIER`). `reference` is a good drawing of the same glyph. */
export function isOutlier(sum: Grid, count: number, drawing: Drawn, reference: Drawn): boolean {
  if (inkOf(drawing.lines) > inkOf(reference.lines) * OUTLIER.ink.times + OUTLIER.ink.plus) return true;
  return count >= OUTLIER.after
    ? fieldDistance(sum, count, drawing.field) > OUTLIER.distance
    : fieldDistance(reference.field, 1, drawing.field) > OUTLIER.early;
}

export function encodeGrid(grid: Grid): string {
  return Buffer.from(grid.buffer, grid.byteOffset, grid.byteLength).toString("base64");
}

export function decodeGrid(text: string): Grid {
  const bytes = Buffer.from(text, "base64");
  if (bytes.byteLength !== GW * GH * 4) throw new Error("Grid has the wrong size");
  return new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
}

/** Squared distance, in cells, from every cell to the nearest ink cell (Felzenszwalb and Huttenlocher). */
function squaredDistance(ink: Uint8Array): Float64Array {
  const INF = 1e20;
  const grid = new Float64Array(GW * GH);
  for (let i = 0; i < grid.length; i++) grid[i] = ink[i] ? 0 : INF;
  const n = Math.max(GW, GH);
  const f = new Float64Array(n);
  const d = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  const pass = (len: number) => {
    let k = 0;
    v[0] = 0;
    z[0] = -INF;
    z[1] = INF;
    for (let q = 1; q < len; q++) {
      let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) {
        k--;
        s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < len; q++) {
      while (z[k + 1] < q) k++;
      d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
    }
  };
  for (let x = 0; x < GW; x++) {
    for (let y = 0; y < GH; y++) f[y] = grid[y * GW + x];
    pass(GH);
    for (let y = 0; y < GH; y++) grid[y * GW + x] = d[y];
  }
  for (let y = 0; y < GH; y++) {
    for (let x = 0; x < GW; x++) f[x] = grid[y * GW + x];
    pass(GW);
    for (let x = 0; x < GW; x++) grid[y * GW + x] = d[x];
  }
  return grid;
}
