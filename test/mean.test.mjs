import { test } from "node:test";
import assert from "node:assert/strict";
import { addDrawing, fade, lineUp, meanLetter, resample } from "../src/mean.ts";

const line = (x0, y0, x1, y1) => [[x0, y0], [x1, y1]];
const ring = (cx, cy, r, start = 0, n = 60) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = start + (i / n) * 2 * Math.PI;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
const near = (a, b, within = 1) => a.every((p, i) => Math.hypot(p[0] - b[i][0], p[1] - b[i][1]) <= within);

test("a drawing made in another order and direction lines up with the crowd's", () => {
  const t = [line(150, 100, 150, 258), line(120, 150, 200, 150)];
  const drawn = [line(200, 150, 120, 150), line(150, 258, 150, 100)].map((l) => resample(l));
  const lined = lineUp(drawn, t.map((l) => resample(l)));
  assert.ok(near(lined[0], resample(t[0])));
  assert.ok(near(lined[1], resample(t[1])));
});

test("an o started anywhere averages to an o, not a smaller one", () => {
  const groups = {};
  for (const start of [0, 1.5, 3, 4.5]) addDrawing(groups, [ring(173, 202, 56, start)]);
  const [o] = meanLetter(groups);
  for (const [x, y] of o) assert.ok(Math.abs(Math.hypot(x - 173, y - 202) - 56) < 3);
});

test("the average is the mean of the drawings, point by point", () => {
  const groups = {};
  addDrawing(groups, [line(140, 146, 140, 258)]);
  addDrawing(groups, [line(160, 146, 160, 258)]);
  const [mean] = meanLetter(groups);
  assert.ok(mean.every(([x]) => Math.abs(x - 150) < 0.2));
});

test("the letter shows the number of lines most people drew, and a short line is a dot", () => {
  const groups = {};
  addDrawing(groups, [line(170, 104, 172, 106), line(170, 160, 170, 258)]);
  addDrawing(groups, [line(171, 105, 172, 105), line(172, 160, 172, 258)]);
  addDrawing(groups, [line(170, 120, 170, 258)]);
  const lines = meanLetter(groups);
  assert.equal(lines.length, 2);
  assert.equal(lines.filter((l) => l.length === 1).length, 1);
});

test("a hand that starts with a little lead-in still pairs with the crowd's points", () => {
  // Cut by share of length, the lead-in would shift every point along and round the corner off (6.7 units); paired, it stays.
  const corner = [[100, 100], [100, 250], [250, 250]];
  const leadIn = [[60, 100], ...corner];
  const groups = {};
  addDrawing(groups, [corner]);
  addDrawing(groups, [leadIn]);
  const [mean] = meanLetter(groups);
  assert.ok(Math.min(...mean.map(([x, y]) => Math.hypot(x - 100, y - 250))) < 2);
});

test("an odd first drawing is lined up with the good one, not the other way round", () => {
  const seed = [[[150, 100], [150, 258]], [[120, 150], [200, 150]]];
  const groups = {};
  addDrawing(groups, [[[200, 150], [120, 150]], [[150, 258], [150, 100]]], seed);
  addDrawing(groups, seed);
  const [stem, bar] = meanLetter(groups);
  assert.ok(Math.abs(stem[0][0] - 150) < 1 && Math.abs(bar[0][1] - 150) < 1);
});

test("a drawing the site would refuse is refused here too", async () => {
  const { validateStrokes, LIMITS } = await import("../src/drawing.ts");
  const ok = [[[100, 100, 0], [100, 200, 50]]];
  assert.ok(Array.isArray(validateStrokes(ok, "l")));
  assert.equal(validateStrokes(Array.from({ length: LIMITS.strokes + 1 }, () => ok[0]), "l"), "Too many lines.");
  assert.equal(validateStrokes([[[1e12, 100, 0], [100, 200, 50]]], "l"), "Point outside the box.");
  assert.equal(validateStrokes([[[Infinity, 100, 0]]], "."), "Bad point.");
});

test("the 156 glyphs keep their order and capitals still fit like digits and need ink", async () => {
  const { GLYPHS, validateStrokes } = await import("../src/drawing.ts");
  const { fit } = await import("../src/shape.ts");
  assert.equal(GLYPHS.length, 156);
  assert.equal(GLYPHS.slice(0, 50).join(""), "abcdefghijklmnopqrstuvwxyz0123456789.,'!?-&():;\"@#");
  assert.equal(GLYPHS.slice(50, 76).join(""), "ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  assert.equal(GLYPHS.slice(76).join(""), "éèàçñüß¿¡€$£%+=/♡∞☺☆♫☮☃𝄞äöåøæáíóú☂♞☠âêîôûëïùœãõìòÆØÅÄÖÜÉ✂♛✈☄*<>[\\]^_`{|}~ÑÇŒþÞðÐ");
  assert.equal(GLYPHS[99], "\u{1D11E}");
  assert.doesNotMatch(GLYPHS.join(""), /[\uFE0E\uFE0F]/);
  const ys = fit("H", [line(150, 150, 150, 200), line(190, 150, 190, 200), line(150, 175, 190, 175)]).flat().map(([, y]) => y);
  assert.deepEqual([Math.min(...ys), Math.max(...ys)], [108, 258]);
  assert.equal(validateStrokes([[[173, 250, 0]]], "A"), "Too little ink.");
});

test("the new glyphs fit their own heights and need ink like letters", async () => {
  const { validateStrokes } = await import("../src/drawing.ts");
  const { fit } = await import("../src/shape.ts");
  for (const [glyph, top, bottom] of [["𝄞", 86, 304], ["=", 180, 220], ["ç", 146, 300], ["ö", 96, 258], ["ø", 136, 268], ["Å", 78, 258], ["Ç", 108, 300], ["[", 92, 286], ["þ", 96, 304], ["ð", 96, 258], ["Ð", 108, 258]]) {
    const [stroke] = fit(glyph, [line(173, 150, 173, 214)]);
    assert.deepEqual(stroke.map(([, y]) => y), [top, bottom]);
  }
  assert.equal(validateStrokes([[[173, 200, 0]]], "+"), "Too little ink.");
});

test("a Y built as a V and a stem keeps apart from one built as an arm and a long line", () => {
  const armAndLine = [[[120, 108], [173, 186]], [[226, 108], [173, 186], [173, 258]]];
  const vAndStem = [[[120, 108], [173, 186], [226, 108]], [[173, 186], [173, 258]]];
  const groups = {};
  for (let i = 0; i < 3; i++) addDrawing(groups, armAndLine);
  for (let i = 0; i < 2; i++) addDrawing(groups, vAndStem);
  assert.deepEqual(Object.values(groups).map((g) => g.n).sort(), [2, 3]);
  // The shown Y keeps both arms: its lines reach both top corners.
  const tops = meanLetter(groups).flat().filter(([, y]) => y < 120).map(([x]) => x);
  assert.ok(tops.some((x) => x < 130) && tops.some((x) => x > 216));
});

test("the same letter drawn bigger joins the same sum", () => {
  const groups = {};
  addDrawing(groups, [[[150, 146], [150, 258]], [[130, 170], [170, 170]]]);
  addDrawing(groups, [[[140, 100], [140, 258]], [[100, 150], [180, 150]]]);
  assert.deepEqual(Object.keys(groups), ["2"]);
});

test("a two-storey a drawn in one line keeps apart from the one-storey a's, and the letter shows the crowd's", () => {
  // One line each: a ring then the stem, against a hook over the top, the stem, and the lower bowl.
  const oneStorey = (dx) => [[...ring(160 + dx, 202, 50, -Math.PI / 4).reverse(), [210 + dx, 146], [210 + dx, 258]]];
  const twoStorey = [[[130, 160], [170, 140], [210, 170], [210, 258], [210, 205], [150, 210], [135, 240], [160, 258], [210, 240]]];
  const groups = {};
  for (const dx of [0, 4, -4]) addDrawing(groups, oneStorey(dx));
  for (let i = 0; i < 2; i++) addDrawing(groups, twoStorey);
  assert.deepEqual(Object.values(groups).map((g) => g.n).sort(), [2, 3]);
  const [a] = meanLetter(groups);
  assert.ok(a.some(([x, y]) => Math.abs(Math.hypot(x - 160, y - 202) - 50) < 4 && x < 120)); // the ring's left side, which no two-storey a has
});

// Four real d's, two of them begun at the top of the stem.
const DS = [
  [[[191,177],[174,172],[159,168],[148,169],[136,172],[127,177],[121,186],[116,195],[113,207],[113,218],[114,227],[117,234],[122,241],[127,248],[135,251],[143,253],[149,250],[156,241],[161,227],[165,207],[168,184],[172,161],[172,142],[172,125],[172,112],[170,101],[169,96],[170,105],[172,120],[173,139],[177,161],[182,182],[187,202],[194,219],[202,233],[211,245],[220,254],[229,258],[233,258]]],
  [[[193,96],[193,103],[194,110],[195,116],[196,126],[198,137],[199,146],[200,156],[201,164],[204,173],[206,181],[207,189],[208,195],[209,201],[209,207],[210,214],[209,220],[209,226],[208,231],[207,236],[205,233],[203,227],[199,218],[195,207],[190,196],[186,188],[180,180],[173,176],[166,173],[161,173],[156,175],[150,180],[145,185],[142,191],[139,197],[137,203],[137,210],[136,218],[136,225],[138,234],[141,241],[143,246],[146,252],[151,256],[157,257],[162,258],[167,258],[172,256],[178,251],[183,245],[186,242],[188,237],[190,230],[190,223],[193,217],[197,211],[201,208],[206,204],[210,199]]],
  [[[178,217],[177,212],[173,207],[169,203],[164,198],[158,196],[153,197],[148,199],[142,202],[137,206],[133,211],[129,217],[126,222],[125,227],[125,233],[126,240],[129,243],[132,246],[135,248],[142,251],[147,252],[155,251],[160,249],[163,247],[169,240],[175,225],[177,210],[178,195],[178,181],[179,167],[180,154],[181,139],[181,124],[180,114],[180,105],[180,98],[180,96],[178,108],[176,124],[177,141],[177,157],[177,173],[178,187],[180,199],[181,210],[182,218],[183,225],[184,233],[185,240],[186,246],[188,252],[189,256],[193,258],[199,257],[209,251],[221,246]]],
  [[[207,221],[194,210],[182,201],[169,193],[153,192],[138,210],[135,232],[136,251],[149,258],[164,258],[182,251],[197,241],[207,227],[211,202],[211,175],[202,147],[189,123],[181,105],[180,96]]],
];

test("d's begun with the bowl and d's begun with the stem don't fold into one", () => {
  const groups = {};
  for (const d of DS) {
    fade(groups);
    addDrawing(groups, d);
  }
  const points = meanLetter(groups).flatMap((l) => resample(l));
  // How far the average is from a drawing: every point of one to the closest of the other, both ways.
  const from = (a, b) => a.reduce((sum, [x, y]) => sum + Math.min(...b.map(([u, v]) => Math.hypot(x - u, y - v))), 0) / a.length;
  const off = DS.map((d) => d.flatMap((l) => resample(l))).map((d) => Math.max(from(points, d), from(d, points)));
  assert.ok(Math.min(...off) < 9, `the d is ${Math.min(...off).toFixed(1)} from the closest hand`);
});

test("a star's outline and a star of five crossing lines don't fold into one", () => {
  const point = (r, turn) => [173 + r * Math.sin(2 * Math.PI * turn), 185 - r * Math.cos(2 * Math.PI * turn)];
  const outline = (r) => [Array.from({ length: 11 }, (_, i) => point(i % 2 ? r * 0.45 : r, i / 10))];
  const crossing = (r) => [Array.from({ length: 6 }, (_, i) => point(r, (i * 2) / 5))];
  const groups = {};
  for (let i = 0; i < 40; i++) {
    fade(groups);
    addDrawing(groups, (i % 3 ? crossing : outline)(40 + (i % 5) * 4), undefined, "☆");
  }
  assert.equal(Object.keys(groups).length, 2);
  // Its five tips all reach as far: folded, the ones at the sides fell short.
  const [star] = meanLetter(groups);
  for (let tip = 0; tip < 5; tip++) {
    const [x, y] = point(48, tip / 5);
    assert.ok(Math.min(...star.map((p) => Math.hypot(p[0] - x, p[1] - y))) < 12);
  }
});

test("a flat star of crossing lines begun at another tip stays apart from an outline too", () => {
  // Lined up with an outline, this one goes round its middle once: it has to be told before.
  const point = (r, turn, high = 1) => [173 + r * Math.sin(2 * Math.PI * turn), 185 - r * high * Math.cos(2 * Math.PI * turn)];
  const outline = (r) => [Array.from({ length: 11 }, (_, i) => point(i % 2 ? r / 2 : r, i / 10))];
  const crossing = (r) => [Array.from({ length: 6 }, (_, i) => point(r, (3 - i * 2) / 5, 0.7))];
  const groups = {};
  for (let i = 0; i < 40; i++) {
    fade(groups);
    addDrawing(groups, (i % 2 ? outline : crossing)(44 + (i % 5) * 4), undefined, "☆");
  }
  assert.equal(Object.keys(groups).length, 2);
});

test("an Æ with its A's legs in one line and an Æ with a bar through both letters don't fold into one", () => {
  // Both in five lines, with the same three arms: only the A's left leg and the bar are cut up differently.
  const arms = (x) => [line(x, 108, x + 58, 108), line(x, 258, x + 60, 258)];
  const legs = (x) => [[[x - 58, 258], [x, 108], [x + 4, 258]], line(x - 36, 206, x, 204), line(x, 184, x + 46, 182), ...arms(x)];
  const bar = (x) => [line(x, 108, x, 258), line(x, 108, x - 58, 258), line(x - 36, 206, x + 46, 200), ...arms(x)];
  const groups = {};
  for (let i = 0; i < 12; i++) {
    fade(groups);
    addDrawing(groups, (i % 2 ? legs : bar)(170 + (i % 3)), undefined, "Æ");
    // The left leg reaches the baseline, and the upright runs its whole height, whichever way shows.
    const ink = meanLetter(groups).flatMap((l) => resample(l));
    for (const [x, y] of [[113, 256], [142, 183], [172, 233]]) assert.ok(Math.min(...ink.map((p) => Math.hypot(p[0] - x, p[1] - y))) < 8, `nothing near ${x},${y} after ${i + 1}`);
  }
  assert.equal(Object.keys(groups).length, 2);
});

test("an Æ that fits none of five ways of drawing it starts a sixth, where another letter joins the closest", () => {
  const ways = (glyph) => {
    const groups = {};
    for (let i = 0; i < 6; i++) addDrawing(groups, [line(60 + i * 40, 108, 60 + i * 40, 258)], undefined, glyph);
    return Object.keys(groups).length;
  };
  assert.deepEqual([ways("Æ"), ways("Œ"), ways("H")], [6, 6, 5]);
});

test("a p drawn in one line is no ring: begun high or low on its stem, its bowl keeps its shape", () => {
  // Down the stem from `top`, back up, and round the bowl, which ends near where the line began.
  const p = (top) => [[[140, top], [140, 330], [140, 146], ...Array.from({ length: 13 }, (_, i) => [144 + 80 * Math.sin((Math.PI * i) / 12), 146 + (49 * (1 - Math.cos((Math.PI * i) / 12))) / 2])]];
  const groups = {};
  for (let i = 0; i < 16; i++) {
    fade(groups);
    addDrawing(groups, p(i % 2 ? 205 : 130), undefined, "p");
  }
  const shown = resample(meanLetter(groups)[0]);
  const drawn = resample(p(130)[0]);
  const from = (a, b) => Math.max(...a.map(([x, y]) => Math.min(...b.map(([u, v]) => Math.hypot(x - u, y - v)))));
  const bowl = (line) => line.filter(([x]) => x > 150);
  assert.ok(Math.max(from(bowl(shown), drawn), from(bowl(drawn), shown)) < 8);
});

test("an M, N or R begun at the foot of its stem and one begun at the top make one letter, with a whole stem", () => {
  const rest = {
    M: [[130, 108], [173, 200], [216, 108], [216, 258]],
    N: [[130, 108], [216, 258], [216, 108]],
    R: [[130, 108], [200, 120], [205, 150], [135, 185], [210, 258]],
  };
  for (const [glyph, after] of Object.entries(rest)) {
    const foot = [[[130, 258], ...after]];
    const top = [[[126, 108], [128, 258], ...after]];
    const groups = {};
    for (let i = 0; i < 16; i++) {
      fade(groups);
      addDrawing(groups, i % 3 ? foot : top, undefined, glyph);
      if (i % 3) continue;
      const stem = resample(meanLetter(groups)[0]).filter(([x]) => x < 140);
      assert.ok(Math.max(...stem.map(([, y]) => y)) > 250, `${glyph}, drawing ${i + 1}`);
    }
    assert.equal(Object.keys(groups).length, 1, glyph);
  }
});

test("a line that goes down and comes back up elsewhere keeps its way down", () => {
  // An N the wrong way round: the 2nd line climbs across the letter.
  const groups = {};
  addDrawing(groups, [[[130, 108], [130, 258], [216, 108], [216, 258]]], undefined, "N");
  const [first] = meanLetter(groups)[0];
  assert.ok(first[1] < 115, `${first}`);
});

test("two sums that start apart become one once their averages come close", () => {
  const stem = (x) => [line(x, 146, x, 258)];
  const groups = {};
  for (const x of [100, 130]) addDrawing(groups, stem(x)); // 30 apart: two sums
  assert.equal(Object.keys(groups).length, 2);
  for (const x of [115, 120]) addDrawing(groups, stem(x)); // their averages close in: 107.5 and 125
  assert.deepEqual(Object.values(groups).map((g) => g.n), [4]);
  const [mean] = meanLetter(groups);
  assert.ok(mean.every(([x]) => Math.abs(x - 116.25) < 0.5));
});

test("a Y's two ways stay apart even once their averages blur toward each other", () => {
  const armAndLine = [[[120, 108], [173, 186]], [[226, 108], [173, 186], [173, 258]]];
  const vAndStem = [[[120, 108], [173, 186], [226, 108]], [[173, 186], [173, 258]]];
  const arm = armAndLine.map((l) => resample(l));
  const v = lineUp(vAndStem.map((l) => resample(l)), arm);
  // Ten of each, the V's average blurred 30% toward the arm's: close in place (12 units), still sharing the ink another way.
  const blurred = arm.map((l, i) => l.map(([x, y], j) => [x * 0.3 + v[i][j][0] * 0.7, y * 0.3 + v[i][j][1] * 0.7]));
  const times = (lines, n) => lines.map((l) => l.map(([x, y]) => [x * n, y * n]));
  const groups = { 2: { n: 10, sum: times(arm, 10) }, "2.1": { n: 10, sum: times(blurred, 10) } };
  addDrawing(groups, armAndLine);
  assert.deepEqual(Object.values(groups).map((g) => g.n).sort((a, b) => a - b), [10, 11]);
});

test("with fade, the 1,000th drawing moves its letter as far as the 10th: a fifth of the way", () => {
  const groups = {};
  for (let i = 0; i < 1000; i++) {
    fade(groups);
    addDrawing(groups, [line(140, 146, 140, 258)]);
  }
  fade(groups);
  addDrawing(groups, [line(160, 146, 160, 258)]);
  const [mean] = meanLetter(groups);
  // 140 + 0.2 × 20 (a line 50 away would be drawn another way, and start its own sum)
  assert.ok(mean.every(([x]) => Math.abs(x - 144) < 0.5), `x ${mean[0][0]}`);
});

test("with fade, a way of drawing nobody uses any more goes", () => {
  const groups = {};
  fade(groups);
  addDrawing(groups, [line(170, 104, 172, 106), line(170, 160, 170, 258)]);
  for (let i = 0; i < 30; i++) {
    fade(groups);
    addDrawing(groups, [line(170, 120, 170, 258)]);
  }
  assert.deepEqual(Object.keys(groups), ["1"]);
});

test("an æ shows an a with an arm, even when more people drew it round, and any other letter shows what most drew", () => {
  // The same e after a round a, in two lines, or after an a with an arm over its bowl, in one.
  const e = [[176, 205], [240, 200], [236, 165], [208, 146], [182, 165], [177, 205], [190, 248], [215, 258], [245, 245]];
  const round = [[[172, 160], [140, 146], [112, 165], [106, 205], [118, 248], [145, 256], [170, 225], [174, 150], [178, 256]], e];
  const armed = [[[112, 160], [140, 146], [168, 158], [174, 205], [174, 256], [174, 200], [135, 200], [108, 225], [120, 254], [150, 256], [174, 235], ...e]];
  const groups = {};
  for (const drawing of [armed, round, round, round]) {
    fade(groups);
    addDrawing(groups, drawing, undefined, "æ");
  }
  assert.equal(Object.keys(groups).length, 2);
  // The top of the bowl, halfway up the left of the letter: only the a with an arm has ink there.
  const bowl = (glyph) => Math.min(...meanLetter(groups, glyph).flatMap((l) => resample(l)).map(([x, y]) => Math.hypot(x - 140, y - 200)));
  assert.ok(bowl("æ") < 8);
  assert.ok(bowl("œ") > 20);

  const only = {};
  addDrawing(only, round, undefined, "æ");
  assert.equal(meanLetter(only, "æ").length, 2, "round when nobody drew the arm");
});

test("a way only one or two people drew is not shown while another is shared, and is from its third drawing", () => {
  const plain = [line(120, 110, 120, 258)];
  const crossed = [line(120, 110, 120, 258), line(100, 180, 220, 180)];
  const groups = {};
  const draw = (lines) => {
    fade(groups);
    addDrawing(groups, lines);
    return meanLetter(groups).length;
  };
  // Alone, a first drawing is the letter.
  assert.equal(draw(plain), 1);
  for (let i = 0; i < 3; i++) draw(plain);
  // The shared way fades while others draw in ways of their own: the newest of them weighs more, and stays out.
  const ways = [3, 4, 5, 6, 7].map((n) => Array.from({ length: n }, (_, i) => line(100, 110 + i * 20, 220, 110 + i * 20)));
  for (const way of ways) assert.equal(draw(way), 1);
  assert.ok(groups["7"].n > groups["1"].n);
  assert.deepEqual([draw(crossed), draw(crossed), draw(crossed)], [1, 1, 2]);
  assert.equal(groups["2"].few, undefined);
});

test("a sum stored before drawings were counted is a shared one", () => {
  const groups = {};
  for (let i = 0; i < 4; i++) addDrawing(groups, [line(120, 110, 120, 258)]);
  fade(groups, 0.9);
  assert.equal(groups["1"].few, undefined);
  addDrawing(groups, [line(120, 110, 120, 258), line(100, 180, 220, 180)]);
  assert.ok(groups["2"].n > groups["1"].n);
  assert.equal(meanLetter(groups).length, 1);
});
