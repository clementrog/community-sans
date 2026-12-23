// The o goes. Then it comes back.
export const title = "go";
export const seconds = 4;

export default function move(t) {
  const word = write("go", { size: 420, y: 640 });
  const g = letter(word, 0);
  const o = letter(word, 1);

  // Out of the stage and back. It turns as far as it goes, so it rolls and never slides.
  const gone = 620 * (ease(between(t, 0.12, 0.45)) - ease(between(t, 0.6, 0.95)));
  const degrees = (gone / (box(o).w / 2)) * (180 / Math.PI);

  return [g, shift(turn(o, degrees), gone)];
}
