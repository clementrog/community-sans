# Community Sans

A free font drawn by everyone.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/hero-dark.svg">
  <img alt="A large letter e. One after another, people write their own e over it in a thin line, and each time it moves a little toward theirs." src="images/hero.svg" width="100%">
</picture>

About 51,000 people drew it one letter at a time, with a finger on their phone. Each letter of the font is the average of their drawings.

**Version 1.0 is out**: 4 weights, each with its italic. The font is free for personal and commercial use, under the [SIL Open Font License](npm/OFL.txt).

**[Get the font](https://communitysans.com/docs)** · [Download the files](https://github.com/clementrog/community-sans/releases/latest) · [Who drew it](https://communitysans.com/contributors) · [Make the letters move](https://communitysans.com/move)

```sh
npx community-sans
```

It puts the font in your web project. For Figma, Canva, Framer or your computer, see [the install page](https://communitysans.com/docs).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/styles-dark.svg">
  <img alt="The 8 styles of Community Sans, each name written in its own style: Regular, Medium, Semi Bold and Bold, and the italic of each." src="images/styles.svg" width="600">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/letters-dark.svg">
  <img alt="The 156 characters of Community Sans 1.0: capitals, lowercase, digits, marks, accented letters, signs and small pictures." src="images/letters.svg" width="100%">
</picture>

## How a letter is made

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/how-dark.svg">
  <img alt="Three steps. One person's S in a thin line, the same S among other people's, and the thick S they make together." src="images/how.svg" width="100%">
</picture>

1. **You draw it.** The drawing is kept as you made it.
2. **It is compared with the others.** A scribble or another letter stays out.
3. **It is lined up with them.** Your lines are cut into points, and each point finds its match in the crowd's.
4. **The letter is made again.** The newest drawings count the most. Nothing smooths it, so it keeps the wobble.
5. **People pick it.** The letters changed every night. For version 1.0, people voted on each letter and digit, between 2 of its past versions. They also chose how thick the 3 heavier weights are, and how far the italic leans.

No AI draws the letters. [The whole method](docs/how-letters-are-made.md) covers the vote, the weights and the hard cases, such as a t drawn in one line or two.

## 12 days of drawing

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/growth-dark.svg">
  <img alt="A graph of how many drawings people sent from 17 to 28 December 2026: few at first, then most of them from the 22nd to the 25th, and 1,811,070 in the end." src="images/growth.svg" width="100%">
</picture>

People sent 1,811,070 drawings from 17 to 28 December 2026. The lines of this graph are dashes and slashes they drew.

If you drew a letter, you can still add your name to [the credits](https://communitysans.com/contributors) from the phone and browser you drew with.

## Try your own averaging

You need Node 23.6 or later, and nothing to install.

```sh
npm run try
```

It fetches the last drawings of each letter, averages them with [src/mean.ts](src/mean.ts), and writes `try/out.html`: the letters as they were when drawing closed, next to yours. Change the averaging, run it again, compare. `npm test` runs the tests.

## Contribute

- **Improve the averaging.** Open a pull request with a before and after from `npm run try`. A change goes in when the letters read better and still look like the crowd drew them.
- **Have an idea** for the font or the site? Tell us in [Discussions](../../discussions).

The website lives in another repo, which is private. It runs the files in `src/` to make the font.

## License

The code is under the [MIT license](LICENSE). The font is under the [SIL Open Font License 1.1](https://communitysans.com/legal#license).

Started by [Clément Rog](https://clementrog.com).
