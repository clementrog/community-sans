// Packs a film for the page: one row of numbers, which the page gets without copying it. A plain script too, after
// frames.js. As lists inside lists, the loops of the wall froze the page while they arrived.

/**
 * `numbers` holds the frames one after another: how many lines, then for each line how many numbers, and
 * width, ink, x, y, x, y, … `starts` says where each frame begins. One that is like the frame before begins at the same
 * place, so the page knows that it has nothing to draw.
 */
function pack({ frames, ...film }) {
  const same = (a, b) => a.length === b?.length && a.every((line, i) => line.length === b[i].length && line.every((n, j) => n === b[i][j]));
  const starts = new Uint32Array(frames.length);
  const fresh = [];
  let size = 0;
  frames.forEach((lines, i) => {
    if (same(lines, frames[i - 1])) return void (starts[i] = starts[i - 1]);
    starts[i] = size;
    size += lines.reduce((sum, line) => sum + 1 + line.length, 1);
    fresh.push(lines);
  });
  const numbers = new Float32Array(size);
  let at = 0;
  for (const lines of fresh) {
    numbers[at++] = lines.length;
    for (const line of lines) {
      numbers[at++] = line.length;
      numbers.set(line, at);
      at += line.length;
    }
  }
  return { ...film, starts, numbers };
}
