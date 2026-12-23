// The H drops and gives us three. The last one is hard.
export const title = "the H does push-ups";
export const seconds = 6;

const FLOOR = 850;
const TOE = 275;     // where the back foot stands
const HAND = 750;    // where the front hand stays
const BODY = 580;    // the crossbar
const LEG = 160;     // back stem, below the bar
const HEAD = 190;    // both stems, above the bar
const BONE = 210;    // upper arm and forearm
const WIDTH = 36;

export default function move(t) {
  const H = write("H", { size: 500, y: FLOOR });
  const b = box(H);

  // Find the height of the crossbar, so that it becomes the back.
  const samples = H.map((line) =>
    Array.from({ length: 101 }, (_, i) => along(line, i / 100))
  );
  const middle = samples.flat().filter(([x]) => Math.abs((x - b.x) / b.w - 0.5) < 0.15);
  const bar = middle.length
    ? middle.reduce((sum, p) => sum + (p[1] - b.y) / b.h, 0) / middle.length
    : 0.5;

  // 0 is up, 1 is down.
  const step = (from, to) => ease(between(t, from, to));
  const low =
    step(0.04, 0.13) - step(0.15, 0.24) +
    step(0.29, 0.38) - step(0.40, 0.49) +
    step(0.54, 0.65) - 0.45 * step(0.70, 0.78) - 0.55 * step(0.82, 0.91);

  // The body tips around the toes.
  const a = mixed(26, 1, low) * Math.PI / 180;
  const dir = [Math.cos(a), -Math.sin(a)];
  const up = [-Math.sin(a), -Math.cos(a)];
  const toe = [TOE, FLOOR];
  const hip = [TOE + LEG * up[0], FLOOR + LEG * up[1]];
  const shoulder = [hip[0] + BODY * dir[0], hip[1] + BODY * dir[1]];

  // The hand stays put, so the elbow has to go back.
  const hand = [HAND, FLOOR];
  const dx = hand[0] - shoulder[0];
  const dy = hand[1] - shoulder[1];
  const far = Math.hypot(dx, dy);
  const out = Math.sqrt(Math.max(0, BONE * BONE - (far * far) / 4));
  const elbow = [
    shoulder[0] + dx / 2 - (dy / far) * out,
    shoulder[1] + dy / 2 + (dx / far) * out,
  ];

  const between2 = (p, q, k) => [mixed(p[0], q[0], k), mixed(p[1], q[1], k)];

  const bend = ([x, y]) => {
    const u = (x - b.x) / b.w;
    const v = (y - b.y) / b.h;
    const front = Math.min(1, Math.max(0, (u - 0.2) / 0.6));
    if (v <= bar) {
      const rise = HEAD * (bar - v) / bar;
      return [
        hip[0] + u * BODY * dir[0] + rise * up[0],
        hip[1] + u * BODY * dir[1] + rise * up[1],
      ];
    }
    const k = (v - bar) / (1 - bar);
    const leg = between2(hip, toe, k);
    const arm = k < 0.5
      ? between2(shoulder, elbow, k * 2)
      : between2(elbow, hand, k * 2 - 1);
    // Along the bar, stay on the straight back.
    const along0 = (u - front) * BODY * (1 - k);
    const p = between2(leg, arm, front);
    return [p[0] + along0 * dir[0], p[1] + along0 * dir[1]];
  };

  const body = samples.map((points) => ({
    points: points.map(bend),
    width: WIDTH,
    ink: 1,
  }));

  const floor = {
    points: [[100, FLOOR + WIDTH / 2 + 4], [980, FLOOR + WIDTH / 2 + 4]],
    width: 8,
    ink: 1,
  };

  // The count: written after each push up, wiped before the next one.
  const count = (n, from, to) => {
    const k = step(from, from + 0.04) - step(to, to + 0.03);
    if (k <= 0.001) return [];
    const digit = write(n, { size: 170, x: 540, y: 290 });
    return part(digit, 0, k).map((line) => ({ ...line, width: 22 }));
  };

  return [
    floor,
    ...body,
    ...count("1", 0.23, 0.45),
    ...count("2", 0.48, 0.81),
    ...count("3", 0.90, 0.96),
  ];
}
