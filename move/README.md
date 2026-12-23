# Make them move

Loops made with the letters of Community Sans. [Play them, and make yours](https://clementrog.github.io/community-sans/move/).

You don't need to code. Type an idea on the page, ask Claude or ChatGPT, paste the answer, and it plays. Then post it, or send it here.

## Send yours

One file in [`moves/`](moves), named after your loop, is the whole pull request. "Send it on GitHub" on the page makes it for you.

To see any pull request play, open `https://clementrog.github.io/community-sans/move/#pr=` with its number at the end.

Your file is under the repository's MIT license, and your name stays in it. The best ones join the page.

## What a move is

A function that gets the time and returns lines.

```js
export const title = "go";
export const by = "Your name";
export const seconds = 4;

export default function move(t) {
  return turn(write("go"), 360 * t);
}
```

`t` goes from 0 to 1, then starts again, so the end has to look like the start. What you can use (`write`, `turn`, `part`, `mix`…) is in [`kit.js`](kit.js), and [`prompt.txt`](prompt.txt) explains it the way we explain it to an AI.

A move can only return lines. It runs in a locked frame with no network, nothing of the page and 6 seconds to answer, so you can play a stranger's.

## Check it

```bash
node move/run.mjs move/moves/go.js
```

It says if the loop plays and how far its last frame is from its first.
