// A u goes sailing. The sea rolls by in tildes.
export const title = "the u goes sailing";
export const seconds = 4;

const TAU = Math.PI * 2;

export default function move(t) {
  // One long swell. The sea and the boat both ride it.
  const swell = (x) => 22 * Math.sin(TAU * (x / 960 + t));

  // The hull: a u, made wide and shallow.
  const u = write("u", { size: 500, y: 800 });
  const b = box(u);
  const hull = u.map((line) => ({
    ...line,
    width: 30,
    ink: 1,
    points: line.points.map(([x, y]) => [
      540 + ((x - b.cx) / b.w) * 580,
      570 + ((y - b.y) / b.h) * 230,
    ]),
  }));

  // A smooth curve from a to c, pulled toward p.
  const curve = (a, p, c) =>
    Array.from({ length: 31 }, (_, i) => {
      const k = i / 30;
      return [0, 1].map((j) => mixed(mixed(a[j], p[j], k), mixed(p[j], c[j], k), k));
    });
  const draw = (points, width) => ({ points, width, ink: 1 });

  const mast = draw([[540, 796], [540, 120]], 16);

  const main = [
    draw(curve([520, 165], [460, 390], [250, 525]), 11),
    draw(curve([250, 525], [385, 550], [520, 525]), 11),
    draw([[520, 525], [520, 165]], 11),
  ];

  const jib = [
    draw(curve([566, 215], [790, 350], [810, 525]), 11),
    draw(curve([810, 525], [690, 550], [566, 505]), 11),
    draw([[566, 505], [566, 215]], 11),
  ];

  // A tilde for a flag, at the top of the mast.
  const tilde = write("~", { size: 300 });
  const small = grow(tilde, 100 / box(tilde).w);
  const f = box(small);
  const flag = shift(small, 548 - f.x, 132 - f.cy + 6 * wave(t, 4)).map((line) => ({
    ...line,
    width: 12,
    ink: 1,
  }));

  const phase = TAU * (540 / 960 + t);
  const rigged = [...hull, mast, ...main, ...jib, ...flag];
  const boat = shift(turn(rigged, 4.5 * Math.cos(phase), 540, 780), 0, swell(540));

  // Three rows of sea. Each moves a whole number of tildes per loop.
  const wide = grow(tilde, 150 / box(tilde).w);
  const w = box(wide);
  const sea = [];
  const rows = [
    { y: 866, start: 0, steps: 1, width: 14, ink: 0.55 },
    { y: 946, start: 108, steps: 1, width: 18, ink: 0.75 },
    { y: 1030, start: 36, steps: 2, width: 22, ink: 1 },
  ];
  for (const row of rows) {
    for (let i = -1; i <= 8; i++) {
      const x = row.start + 216 * (i - row.steps * t);
      for (const line of shift(wide, x - w.cx, row.y - w.cy + swell(x))) {
        sea.push({ ...line, width: row.width, ink: row.ink });
      }
    }
  }

  return [...boat, ...sea];
}
