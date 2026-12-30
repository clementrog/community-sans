# Community Sans

A free font drawn by everyone.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/hero-dark.svg">
  <img alt="A large letter e. One after another, people write their own e over it in a thin line, and each time it moves a little toward theirs." src="images/hero.svg" width="100%">
</picture>

About 51,000 people drew it one letter at a time, with a finger on their phone. Each letter of the font is the average of their drawings.

**Where it stands:** drawing closed on 28 December 2026, after 1.8 million drawings. People vote on the letters of version 1.0 until the end of 30 December, Paris time. The font comes out on 1 January 2027, free for any use.

**[Vote on the letters](https://communitysans.com)** · [Who drew it](https://communitysans.com/contributors) · [Make them move](https://communitysans.com/move)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/letters-dark.svg">
  <img alt="Every character people draw for Community Sans: capitals, lowercase, digits, marks, accented letters, signs and small pictures." src="images/letters.svg" width="100%">
</picture>

To get version 1.0 the day it comes out, watch this repo (Watch, Custom, Releases). If you drew 3 letters or more on your iPhone, you can also add your card to Apple Wallet from [the site's menu](https://communitysans.com). You'll get a notification when the font is out.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/clementrog/community-sans/graph/growth-dark.svg">
  <img alt="A graph of how many drawings people have sent since 17 December 2026, with the number so far." src="https://raw.githubusercontent.com/clementrog/community-sans/graph/growth.svg" width="100%">
</picture>

The lines of this graph are dashes and slashes people drew. It is drawn again every hour.

## How a letter is made

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/how-dark.svg">
  <img alt="Three steps. One person's S in a thin line, the same S among other people's, and the thick S they make together." src="images/how.svg" width="100%">
</picture>

1. **You draw it.** The drawing is kept as you made it.
2. **It is compared with the others.** A scribble or another letter stays out.
3. **It is lined up with them.** Your lines are cut into points, and each point finds its match in the crowd's.
4. **The letter is made again.** The newest drawings count the most. Nothing smooths it, so it keeps the wobble.
5. **People pick it.** The letters changed every night. For version 1.0, each letter and digit is a vote between 2 of those nights.

No AI draws the letters. [The whole method](docs/how-letters-are-made.md) covers the hard cases, such as a t drawn in one line or two.

## Try your own averaging

You need Node 23.6 or later, and nothing to install.

```sh
npm run try
```

It fetches the latest drawings of each letter, averages them with [src/mean.ts](src/mean.ts), and writes `try/out.html`: the live letters next to yours. Change the averaging, run it again, compare. It keeps the drawings it fetched in `try/drawings.json`: delete that file to get new ones. `npm test` runs the tests.

## Contribute

- **Vote.** Pick the letters of version 1.0 until the end of 30 December, Paris time: [communitysans.com](https://communitysans.com)
- **Add your name.** If you drew a letter, you can still join [the credits](https://communitysans.com/contributors), from the phone and browser you drew with.
- **Improve the averaging.** Open a pull request with a before and after from `npm run try`. A change goes in when the letters read better and still look like the crowd drew them.
- **Have an idea** for the font or the site? Tell us in [Discussions](../../discussions).

The website lives in another repo. It runs the files in `src/` to make the font.

## License

The code is under the [MIT license](LICENSE). The font will be under the SIL Open Font License 1.1.

Started by [Clément Rog](https://clementrog.com).
