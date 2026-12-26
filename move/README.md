# Make them move

Loops made with the letters of Community Sans. [Play them, and make yours](https://communitysans.com/move).

You don't need to code. Type an idea on the page, ask Claude or ChatGPT, paste the answer, and it plays. Save it, and it has its own link.

## Send yours

Save it on the page. The best ones join the wall, with the name you typed.

Post it on X too, and tag [@clementrog](https://x.com/clementrog) and [@community_sans](https://x.com/community_sans). The page films your loop and writes the post for you.

You can also open a pull request with one file in [`moves/`](moves), named after your loop.

To see any pull request play, open `https://communitysans.com/move#pr=` with its number at the end.

In a pull request, your name is part of the file, which is public and under the repository's MIT license. To put it on the wall, add the file's name to [`moves/list.json`](moves/list.json), which is the order of the ones that come from here.

## Fix a translation

The page speaks English, French, German, Spanish, Italian, Dutch, Portuguese, Japanese, Korean and Chinese (simplified and traditional). Every line is in [`words.js`](words.js), side by side. If one sounds wrong in your language, open a pull request.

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
