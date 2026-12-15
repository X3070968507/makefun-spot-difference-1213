# Twin Lanterns — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/X3070968507/makefun-spot-difference-1213/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/X3070968507/makefun-spot-difference-1213/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

A lantern-festival harbour at night, drawn twice — and the right-hand
picture quietly lies. Hunt the differences across three nights (Harbour
Dusk, Lantern Night, Festival Midnight): 5, then 7, then 9 changes hidden
in the moon, the lantern string, the shop sign, the bridge cat's collar,
the boat sails and more, against a shrinking clock.

- Click either picture to mark a difference; found ones ring green on both
  panels with a tick, and a big counter tracks how many remain.
- Wrong clicks cost 5 seconds and break your streak; streaks pay bonus
  points, and leftover time converts to score.
- Hints (H) ring one hiding difference; pause (P), restart (R), nights 1–3.
- Keyboard play: arrow keys steer a magnifier, Tab swaps panels, Enter marks.
- Pure canvas, procedural art, WebAudio chimes — no images, no network.

## Run it

```sh
python3 -m http.server --directory game 8080   # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in dossier
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
