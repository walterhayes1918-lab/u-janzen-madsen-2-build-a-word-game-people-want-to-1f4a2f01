# WORDWEAVE

[![make.fun bounty](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/walterhayes1918-lab/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/walterhayes1918-lab/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A small word game for the [make.fun word game bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).
Weave one long chain of words — each word starts with the last letter of the one before it.

## How to play

A 7×7 grid of letters hides words from one category (animals, food, things
that fly, sports, music, nature). Find them in a chain: the first word can
start with any letter, but every word after it must start with the last
letter of the word you just found. The chain snakes across the grid — one
continuous thread of words.

- **Spell** a word by clicking adjacent tiles, or by typing its letters.
  Tiles must touch side to side (no diagonals, no jumps).
- **Submit** with `Enter` or the SUBMIT button. A word counts only if it is
  in the shown category and starts with the required letter.
- **Score:** word length × 10 × chain multiplier (the multiplier grows with
  your chain, up to ×5). Every valid word adds 4 seconds to the clock.
- **Hint** (`H`, 3 per game): reveals the length of a hidden word starting
  with the letter you need — costs 25 points.
- **Reshuffle** (2 per game): deals a fresh grid with a new chain in the
  same category. Score, chain and clock are kept.
- **The clock** runs 120 seconds. When it hits zero the game ends: final
  score, words found, longest word and best chain.

The twist is the chain rule: you are never just finding words, you are
steering the snake — a great word that ends on an awkward letter can strand
you, and a short word that ends on a friendly one keeps the chain alive.

**Controls:** mouse to click tiles; keyboard to type letters, `Enter`
submit, `Backspace` undo a letter, `Esc` clear the word, `H` hint,
`R` restart, `M` mute the sound.

## Run it

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

No build step, no network requests, no external assets — plain Canvas 2D,
WebAudio bleeps, and your mouse and keyboard. `main.ts` (Node 22, standard
library only) copies `game/` and `screenshots/` into `MAKEFUN_OUTPUT_DIR`
and writes `dossier.json` with the kit's `buildDossier`.

## Screenshots

Deterministic staging: `?shot=title|play|chain|end&seed=1` rebuilds each
scene from the seeded RNG by playing the real rules forward — see
`game/src/shots.js`.

| Shot | Scene |
| --- | --- |
| `1-title.jpg` | Title screen with the how-to-play panel |
| `2-play.jpg` | Mid-game, a word half-spelled on the grid |
| `3-chain.jpg` | A long chain lit up, many words found |
| `4-end.jpg` | Game-over screen with final stats |

## Layout

- `game/src/config.js` — tuning: grid size, timer, scoring, palette
- `game/src/random.js` — seeded RNG
- `game/src/words.js` — category word lists and chain picker
- `game/src/grid.js` — placement, adjacency, word validation
- `game/src/input.js` — mouse + keyboard
- `game/src/render.js` — all Canvas drawing (HUD, grid, overlays)
- `game/src/audio.js` — WebAudio sound effects
- `game/src/shots.js` — deterministic screenshot staging
- `game/src/main.js` — boot + game loop
