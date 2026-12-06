# SHIFT — One Letter Away

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/eggyjroot/makefun-word-game-shift/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/eggyjroot/makefun-word-game-shift/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Reach the target word — one letter at a time.** SHIFT is a word-ladder game with a twist:
every step changes exactly ONE letter, and every step must be a real word.
`SNOW → SHOW → SHOP → SHIP → CHIP` in par 4. Beat par for ★★★, chain streaks,
spend rare letters (J Q X Z…) for bonus points, and climb 36 ladders across three worlds.

## How to play

1. **Change ONE letter** — click a tile (or use ←/→), then type a letter or tap the on-screen keyboard.
   The new word must be in the dictionary; repeats are not allowed.
2. **Beat par** — steps toward the target score +100, sideways +25, drifting −10, rare letters +40.
   Finish in par steps for three stars, plus a time bonus.
3. **Stuck?** Press H (or the Hint button, −150) for the next step on a shortest path. Backspace undoes.

## Modes

- **Campaign** — 36 BFS-verified ladders: Meadow (4 letters), Ember (5), Cosmos (6), each with its own palette.
- **Daily Shift** — one seeded ladder per day, same for everyone.
- **Endless Drift** — chain after chain, score keeps climbing.

Progress, streaks and 8 medals (First Shift, Par Perfect, Speed Shifter, Chain Master, …) persist locally.
Sound is synthesized with WebAudio — no audio files. The whole game is static files under `game/`,
runs offline in desktop Chrome with no install and no network.

## Run locally

```sh
node serve.ts          # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in dossier
```

## Layout

```
game/index.html        page + styles
game/src/main.js       state, input, timer, save, screen flow
game/src/engine.js     ladder rules, BFS hints, scoring, daily/endless, medals
game/src/render.js     home poster, play board, win card, level atlas
game/src/audio.js      WebAudio synth SFX
game/src/dictionary.js 3,874-word dictionary + 36 levels + daily pool (BFS-verified)
game/src/shots.js      deterministic screenshot presets (?shot=home|play|win|levels)
main.ts                hand-in program (copies game/ + screenshots/, writes dossier.json)
vendor/makefun-game.ts make.fun kit library (copied unchanged from the kit)
screenshots/           1-home · 2-play · 3-win · 4-levels
```

MIT licensed. Built for the make.fun "Build a Word Game People Want to Play" bounty.
