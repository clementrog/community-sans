// The s eats the rest of the alphabet.
export const title = "the s is hungry";
export const seconds = 9;

const CELL = 196;
const FIRST = 540 - 2 * CELL;
const ROWS = ["abcde", "fghij", "klmno", "pqrtu", "vwxyz"];

// The way it goes: row after row, turning round at each end.
const way = [[-900, FIRST], [-60, FIRST]];
ROWS.forEach((_, row) => {
  const y = FIRST + row * CELL;
  const right = row % 2 === 0;
  way.push([FIRST - 20, y], [FIRST + 4 * CELL + 20, y]);
  if (!right) way.push(...way.splice(-2).reverse());
  if (row < 4) for (let a = 1; a < 8; a++) {
    const turn = (a / 8) * Math.PI;
    way.push([right ? FIRST + 4 * CELL + 20 + Math.sin(turn) * 70 : FIRST - 20 - Math.sin(turn) * 70, y + (CELL / 2) * (1 - Math.cos(turn))]);
  }
});
way.push([STAGE + 60, FIRST + 4 * CELL], [STAGE + 2300, FIRST + 4 * CELL]);
const path = even({ points: way }, 900);
const long = path.points.slice(1).reduce((sum, p, n) => sum + Math.hypot(p[0] - path.points[n][0], p[1] - path.points[n][1]), 0);

export default function move(t) {
  const head = mixed(840, long - 100, t);
  const lines = [];
  let eaten = 0;

  ROWS.forEach((row, r) => [...row].forEach((char, c) => {
    const x = FIRST + c * CELL;
    const y = FIRST + r * CELL;
    const place = placeOf(x, y);
    if (head > place - 40) eaten++;
    // Someone writes it again once the snake is far enough.
    const again = ease((head - place - 1500) / 500);
    const here = write(char, { x, y: y + 42, size: 112 });
    if (head <= place - 40) lines.push(here);
    else if (again > 0) lines.push(part(here, 0, again));
  }));

  // It gets longer with each letter, and each letter goes down its body.
  const size = 300 + eaten * 34;
  const pieces = 70;
  const at = (k) => {
    const d = head - k * size;
    const [x, y] = along(path, d / long);
    const [x2, y2] = along(path, (d + 4) / long);
    const across = Math.atan2(y2 - y, x2 - x) + Math.PI / 2;
    const sway = 24 * Math.sin(d / 38) * Math.min(1, k * 6);
    return [x + Math.cos(across) * sway, y + Math.sin(across) * sway];
  };
  for (let n = 0; n < pieces; n++) {
    const k = n / pieces;
    const meal = Math.max(0, Math.sin((head - k * size * 0.4) / 31)) ** 6 * (k < 0.8 ? 1 : 0);
    lines.push({ points: [at(k), at(k + 1 / pieces)], width: mixed(30, 9, k ** 3) + (eaten ? 10 * meal * (1 - k) : 0) });
  }
  return lines;
}

const known = {};
function placeOf(x, y) {
  return (known[`${x} ${y}`] ??= (long * path.points.reduce((best, p, n) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(path.points[best][0] - x, path.points[best][1] - y) ? n : best), 0)) / 899);
}
