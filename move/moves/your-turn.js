// The invitation on the wall. It turns.
export const title = "your turn";
export const seconds = 4;

export default function move(t) {
  const words = [write("your", { y: 440, size: 250 }), write("turn", { y: 800, size: 250 })];
  // Still long enough to be read, then once around.
  const { cx, cy } = box(words);
  return turn(words, 360 * ease(between(t, 0.6, 1)), cx, cy);
}
