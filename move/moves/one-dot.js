// The i and the j have one dot for two.
export const title = "one dot for two";
export const seconds = 2.4;

export default function move(t) {
  const ground = 760;
  const [idot, i] = highestFirst(write("i", { x: 350, y: ground, size: 430 }));
  const [jdot, j] = highestFirst(write("j", { x: 730, y: ground, size: 430 }));

  // There and back. Slow at the top, like anything thrown.
  const there = t < 0.5;
  const k = (t % 0.5) * 2;
  const [from, to] = there ? [box(idot), box(jdot)] : [box(jdot), box(idot)];
  const x = mixed(from.cx, to.cx, k);
  const y = mixed(from.cy, to.cy, k) - 900 * k * (1 - k);

  // Both follow it with their heads.
  const lean = 7 * -Math.cos(t * 2 * Math.PI);
  return [turn(i, lean, box(i).cx, ground), turn(j, lean, box(j).cx, ground), { ...idot, points: [[x, y]] }];
}

const highestFirst = (lines) => [...lines].sort((a, b) => box(a).y - box(b).y);
