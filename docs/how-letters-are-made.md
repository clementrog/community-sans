# How a letter is made

1. You draw one glyph in a box, with a finger or a pen. `validateStrokes` in [src/drawing.ts](../src/drawing.ts) refuses what no drawing holds (more than 40 lines or 2,000 points, a point well outside the box). The drawing is stored as you made it and never changed.
2. A small image model on the site checks that you drew the glyph you were asked for, and keeps scribbles, words and rude drawings out of the average. It learnt from the drawings people sent. The model is not in this repo.
3. `fit` in [src/shape.ts](../src/shape.ts) scales it evenly and sets it on the lines, like every other letter.
4. [src/field.ts](../src/field.ts) turns it into a distance grid and compares it with the crowd's. A drawing far from everyone else (a scribble, the wrong letter) stays out of the average.
5. [src/mean.ts](../src/mean.ts) makes the letter, point by point. Each drawing's lines are cut into 96 points, lined up with the crowd's (same order, same direction, same start on an o), each point paired with the crowd's matching point, and averaged. Before a drawing joins, the ones already in count 20% less (`PULL`). The letter is mostly the last few hands. Nothing smooths the result, so it keeps the crowd's wobble.
6. [src/xheight.ts](../src/xheight.ts) makes the round part of b d h k g p q y þ ð as tall as an o, and brings the stems of i and j up to the same line. People draw long stems and long tails, so set on the lines whole, a b's bowl came out smaller than an o. It also stands the c of a ç on the baseline, with the cedilla under it, and keeps a flat ~ from being wider than a W.
7. [src/ring.ts](../src/ring.ts) closes the o, and O, Q, 0, 8, the rings of a % and the like. Some people draw an o joined up, with a tail in and a tail out. In the average, the tails pull its two ends apart, and it reads as a u.
8. [src/foot.ts](../src/foot.ts) stands the d and the u on their last leg, and the a. Some people end that leg straight down, some turn it up into a tail. In the average, it stops in the air, or the tail climbs halfway up the letter.
9. [src/bowl.ts](../src/bowl.ts) joins the stem and the bowl of the b, and of the þ. Most people go down the stem, back up it, and round, and they turn back at different heights. In the average, the stem stops in the air and the bowl ends short of it.
10. [src/stems.ts](../src/stems.ts) does the same for capitals drawn in several lines, such as H, B, P, I and Œ. People start and stop each line at a different height, so in the average the stems came out short and the bars came loose.

When the site builds the font, it also makes an accented letter as tall as the plain one, and brings its accent closer. That step is not in this repo, so an é is smaller here than in the font.

People draw some letters with a different number of lines: a t in one line or two. Others use the same number of lines but different parts: a Y as a V and a stem, or as one arm and a long line. Some use the same lines and draw them another way: a two-storey a among one-storey ones, a d begun at the top of its stem instead of round its bowl. A drawing that stays far from the crowd's once lined up counts as drawn another way. The Æ and the Œ are cut up in the most ways, so for them each line must be close to the one it is averaged with. Those can't be lined up with each other, so the letter follows the way most people drew it lately. A way that only 1 or 2 drawings were made in is not shown while another has at least 3, so one person's plane is never everyone's. If about four people in a row draw it another way, that way takes over. An M, N or R in one line can begin at the foot of its stem, or at the top, going down and back up. Those are averaged together, without the way down. About 6 people in 10 draw an æ whose a has an arm over its bowl, and the others a round one, which reads as an œ. So the æ always shows a way that has the arm, when there is one.

A drawing kept out by the model or by the distance grid is stored, but it never joins the average, so its way can't take over. Some ways are kept out on purpose. A z drawn like a 3 shares its top with an ordinary z, so the two mostly end up averaged together, and once enough people draw it, the letter is neither.

## The vote

People drew from 17 to 28 December 2026, and the letters changed every night. Version 1.0 is not the font of one of those nights. From 28 to 30 December, about 900 people voted on it.

- **Letters and digits:** for each of the 62, people chose between 2 of its past versions. The one with the most votes is in the font. Votes from people who had drawn counted 3 times as much, and no letter would be different without that.
- **The #:** people picked it in an earlier vote.
- **Everything else**, such as accented letters, marks and small pictures: the version whose shape is closest to all the others, so the way it usually looked.

## The weights and the italic

All 8 styles come from the same lines, which are in [try/letters.json](../try/letters.json). The Regular is a round pen that follows them.

- **Medium, Semi Bold and Bold** are the same lines with a thicker pen: 1.23, 1.55 and 2.05 times the Regular's.
- **The italic** leans the lines by 19 degrees before the pen follows them, so its strokes stay round. The small pictures stay upright.

People chose these 4 numbers in the same vote. Line up all the answers, and each number is the one in the middle. Votes from people who had drawn counted 3 times as much here too.

A thick pen can fill the hole of an e. In letters and digits, the lines then move out a little to keep it open. A few other characters, such as @, € and \*, get a thinner pen instead.

The space between 2 letters is worked out from their shapes, never set by hand. This step and the weights are made with the site, so their code is not in this repo.
