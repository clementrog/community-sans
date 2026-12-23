// Draws the README's pictures: `node try/pictures.mjs`, nothing to install.
//
//   images/hero.svg     one e, and the people who pull it, one after another
//   images/letters.svg  every letter, as the font is right now
//   images/how.svg      one S: a person's drawing, many people's, the letter
//
// Each comes twice, for GitHub's light and dark pages. The drawings of the e
// and the S are kept in try/hands.json, in the order people sent them, so that
// no picture ever shows a drawing nobody has looked at.
import { readFileSync, writeFileSync } from "node:fs";
import { addDrawing, fade, meanLetter, resample } from "../src/mean.ts";
import { fit } from "../src/shape.ts";
import { closeRings } from "../src/ring.ts";
import { standFoot } from "../src/foot.ts";
import { toXHeight } from "../src/xheight.ts";
import { toCurve } from "../src/paths.ts";
import { BOX } from "../src/drawing.ts";

const THEMES = { "": { ink: "#0a0a0a", paper: "#fff" }, "-dark": { ink: "#f0f6fc", paper: "#0d1117" } };
const WIDTH = 840; // about as wide as GitHub shows a README
const PEN = 2.4; // a person's line, in pixels
const LETTER = 10; // the letter's line, in units of the drawing box, as on the site
const CENTRE = BOX.width / 2;

const drawings = JSON.parse(readFileSync(new URL("hands.json", import.meta.url), "utf8"));
const round = (n, digits = 2) => +n.toFixed(digits);
const path = (lines, width = "") => (lines.length ? `<path${width && ` stroke-width="${width}"`} d="${toCurve(lines)}"/>` : "");

/** Writes a picture for each theme. `draw` is given the colour of the page. */
function save(name, height, draw) {
  for (const [suffix, { ink, paper }] of Object.entries(THEMES)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${height}" width="${WIDTH}" height="${height}" fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
${draw(paper)}
</svg>
`;
    writeFileSync(new URL(`../images/${name}${suffix}.svg`, import.meta.url), svg);
    console.log(`images/${name}${suffix}.svg, ${Math.round(svg.length / 1024)} KB`);
  }
}

/**
 * People's drawings of a glyph, set on the lines, and the letter after each of
 * them, made by the code that makes the font. The row goes round three times:
 * by then the letter comes back to where it was a round before, so a loop closes.
 */
function pull(glyph) {
  const hands = drawings[glyph].map((drawing) => fit(glyph, drawing));
  const groups = {};
  let letters;
  for (let lap = 0; lap < 3; lap++) {
    letters = hands.map((hand) => {
      fade(groups);
      addDrawing(groups, hand);
      return standFoot(glyph, closeRings(glyph, toXHeight(glyph, fit(glyph, meanLetter(groups, glyph)))));
    });
  }
  return { hands, letters };
}

/** A letter with the newest hand across it: ink on the page, paper inside the letter. */
const across = (id, letter, newest, paper) =>
  `${letter}<mask id="${id}" maskUnits="userSpaceOnUse" width="${BOX.width}" height="${BOX.height}"><g stroke="#fff">${letter}</g></mask><g mask="url(#${id})" stroke="${paper}">${newest}</g>`;

/** One e. A hand writes over it, it moves a fifth of the way toward that hand, and the oldest hand goes. */
function drawHero() {
  const HEIGHT = 380;
  const SCALE = 2.8;
  const TURN = 3; // seconds each hand has. The times below are in turns.
  const WRITE = 0.5;
  const FADE = 0.25;
  const AGES = [1, 0.45, 0.3, 0.2, 0.1, 0]; // how dark a hand is, turn after turn
  const OPEN = 0.7; // the picture opens here: the first hand is written, and the letter has moved

  const { hands, letters } = pull("e");
  const turns = hands.length;
  // As many points each time, so that one shape can become the next.
  const shapes = letters.map((lines) => toCurve(lines.map((line) => resample(line, 40))));

  // SMIL and not CSS, since Safari can't move a path in CSS. Every animation has begun when the picture opens.
  const animate = (attribute, turn, times, values, splines) =>
    `<animate attributeName="${attribute}" dur="${turns * TURN}s" begin="${round(((turn - OPEN - turns) % turns) * TURN)}s" repeatCount="indefinite" keyTimes="${times.map((t) => round(t / turns, 5)).join(";")}" values="${values.join(";")}"${splines ? ` calcMode="spline" keySplines="${splines.join(";")}"` : ""}/>`;
  const written = (turn, ages) => {
    const steps = ages.slice(1).flatMap((age, i) => [[i + 1, ages[i]], [i + 1 + FADE, age]]);
    return `<use href="#h${turn}" opacity="0">${
      animate("stroke-dashoffset", turn, [0, WRITE, turns], [1, 0, 0], [".45 0 .4 1", "0 0 1 1"])
    }${
      animate("opacity", turn, [0, ...steps.map(([t]) => t), turns], [ages[0], ...steps.map(([, age]) => age), 0])
    }</use>`;
  };
  // The letter waits for the pen, then leaves slowly and lands softly.
  const moves = animate("d", 0, [...shapes.keys(), turns], [shapes.at(-1), ...shapes], shapes.map(() => "1 0 .4 1"));

  const all = (ages) => hands.map((_, turn) => written(turn, ages)).join("\n");
  const still = AGES.slice(1, -1).map((dark, i) => `<use href="#h${turns - 1 - i}" opacity="${dark}"/>`).join("");
  const middle = (BOX.xHeight + BOX.baseline) / 2;
  const edge = WIDTH / 2 / SCALE;
  const ticks = [BOX.xHeight, BOX.baseline].map((y) => `M${round(CENTRE - edge)} ${y}h5M${round(CENTRE + edge)} ${y}h-5`).join("");

  save("hero", HEIGHT, (paper) => `<style>.still{display:none}@media(prefers-reduced-motion:reduce){.still{display:inline}.moving{display:none}}</style>
<defs>
${hands.map((hand, i) => `<path id="h${i}" pathLength="1" stroke-dasharray="1 2" d="${toCurve(hand)}"/>`).join("\n")}
<path id="moving" stroke-width="${LETTER}" d="${shapes[0]}">${moves}</path>
<path id="still" stroke-width="${LETTER}" d="${shapes[0]}"/>
</defs>
<g transform="translate(${WIDTH / 2} ${HEIGHT / 2}) scale(${SCALE}) translate(${-CENTRE} ${-middle})" stroke-width="${round(PEN / SCALE)}">
<path opacity=".45" stroke-width=".4" d="${ticks}"/>
<g class="moving">${all(AGES)}
${across("a", '<use href="#moving"/>', all([1, 0]), paper)}</g>
<g class="still">${still}<use href="#h0"/>${across("b", '<use href="#still"/>', '<use href="#h0"/>', paper)}</g>
</g>`);
}

/** One S in three steps: the newest hand, the same among the others, and the letter they make. */
function drawHow() {
  const HEIGHT = 250;
  const SCALE = 1.4;
  const { hands, letters } = pull("S");
  const newest = path(hands.at(-1));
  const others = `<g opacity=".35">${path(hands.slice(0, -1).flat(), round(1.6 / SCALE))}</g>`;
  const letter = path(letters.at(-1), LETTER);
  const ys = letters.at(-1).flat().map(([, y]) => y);
  const middle = (Math.min(...ys) + Math.max(...ys)) / 2;
  save("how", HEIGHT, (paper) =>
    [newest, others + newest, newest + across("a", letter, newest, paper)]
      .map((step, i) => `<g transform="translate(${WIDTH * (i / 3 + 1 / 6)} ${HEIGHT / 2}) scale(${SCALE}) translate(${-CENTRE} ${round(-middle)})" stroke-width="${round(PEN / SCALE)}">${step}</g>`)
      .join("\n"),
  );
}

/** Every letter, in rows that end at the same edge: each takes the width of its ink, with an even gap between them. */
async function drawLetters() {
  const ROWS = [
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    "abcdefghijklmnopqrstuvwxyz",
    "0123456789.,:;!?¿¡'\"`*^~-_+=<>/\\|",
    "()[]{}&@#%àáâäãåæçèéêëìíîïñ",
    "òóôöõøœùúûüßþðÄÅÆÇÉÑÖØŒÜÞÐ",
    "€$£♡☆∞☺☮☠♫𝄞☃☂♞♛✂✈☄",
  ];
  const SCALE = 0.23;
  const LINE = 9;
  const DOT = 14; // as thin as a line, a dot would be lost
  const ROW = 288; // from one baseline to the next
  const TOP = 70; // the empty top of the drawing box

  const res = await fetch("https://communitysans.com/api/font/averages");
  if (!res.ok) throw new Error(`averages: ${res.status}`);
  const { letters } = await res.json();
  const room = WIDTH / SCALE - LINE;

  const rows = ROWS.map((row, i) => {
    const set = [...row].map((glyph) => {
      const lines = letters[glyph].paths;
      const xs = lines.flat().map(([x]) => x);
      return { lines, left: Math.min(...xs), wide: Math.max(...xs) - Math.min(...xs) };
    });
    const gap = (room - set.reduce((sum, { wide }) => sum + wide, 0)) / (set.length - 1);
    let x = LINE / 2;
    return set.map(({ lines, left, wide }) => {
      const at = `translate(${round(x - left, 1)} ${i * ROW - TOP})`;
      x += wide + gap;
      return `<g transform="${at}">${path(lines.filter((line) => line.length > 1))}${path(lines.filter((line) => line.length === 1), DOT)}</g>`;
    });
  });
  save("letters", Math.round(ROWS.length * ROW * SCALE), () => `<g transform="scale(${SCALE})" stroke-width="${LINE}">
${rows.flat().join("\n")}
</g>`);
}

drawHero();
drawHow();
await drawLetters();
