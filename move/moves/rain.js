// It rains commas. The i has an umbrella.
export const title = "it's raining commas";
export const seconds = 6;

export default function move(t) {
  const ground = 930;
  const pen = 24;
  const umbrella = write("☂", { x: 500, y: ground - 110, size: 660 }).map((line) => ({ ...line, width: pen }));
  const i = write("i", { x: 690, y: ground, size: 350 });
  const roof = box(umbrella);

  const rain = Array.from({ length: 36 }, (_, n) => {
    const x = ((n + 0.5) / 36) * STAGE;
    // Each one lets go of the roof at its own place, a bit past the edge.
    const half = roof.w / 2 + 40 + 70 * random(n + 50);
    const edge = (x - roof.cx) / half;
    const way = [[x, -120]];
    if (Math.abs(edge) < 1) {
      for (let k = 0; k <= 12; k++) {
        const e = mixed(edge, Math.sign(edge) || 1, k / 12);
        way.push([roof.cx + e * half, roof.y - 70 + 270 * e * e]);
      }
    }
    way.push([way.at(-1)[0], STAGE + 120]);
    // Each one falls twice in a loop, one after another, so the rain has no start and no end.
    const [cx, cy] = along({ points: way }, (t * 2 + ((n * 13) % 36) / 36) % 1);
    return write(",", { x: cx, y: cy, size: 250 }).map((line) => ({ ...line, width: pen * 0.8 }));
  });
  return [rain, turn(umbrella, 1.2 * wave(t), 500, ground), i];
}
