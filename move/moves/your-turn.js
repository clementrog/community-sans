// The last tile of the page.
export const title = "your turn";
export const seconds = 6;

export default function move(t) {
  const words = [write("your", { y: 500, size: 250 }), write("turn", { y: 860, size: 250 })];
  // A pen writes one line after the other, waits, then takes them back.
  const lines = words.flat();
  const pen = between(t, 0.02, 0.4) - between(t, 0.8, 0.98);
  return lines.map((line, n) => part(line, 0, clamp(pen * lines.length - n)));
}
