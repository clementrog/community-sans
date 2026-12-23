# Make them move

Loops made with the letters of Community Sans. [Play them, and make yours](https://clementrog.github.io/community-sans/move/).

You don't need to code. Type an idea on the page, ask Claude or ChatGPT, paste the answer, and it plays. Then post it, or send it here.

## Send yours

"Suggest it for this page" opens a new file on GitHub with your loop in it. You need a GitHub account. If GitHub asks you to fork the repository, say yes. Then press "Commit changes" and "Propose changes", and open the pull request it offers you. A long loop doesn't fit in the address: the button copies the code, and you paste it into the file.

By hand, it's one file in [`moves/`](moves), named after your loop.

To see any pull request play, open `https://clementrog.github.io/community-sans/move/#pr=` with its number at the end.

The name you type becomes part of the file, which is public and under the repository's MIT license. The best ones join the page.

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

On the page, a move can only return lines. It runs in a locked frame, with no network, nothing of the page and 6 seconds to answer. A stranger's move can't see the page around it or send anything anywhere. A nasty one can still slow your tab down, or crash it. Then close it.

## Check it

```bash
node move/run.mjs move/moves/go.js
```

It says if the loop plays and how far its last frame is from its first. This runs the file on your computer, so do it with your own moves, and play other people's on the page.
