# Inkbound Abyss

[![Make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![Rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Andikaraeng008/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![Reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Andikaraeng008/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder set in a drowned library at the bottom of the sea.
You are the Inkbound Scribe: your deck is your character, and every room
rewrites it. Draft cards and relics, read enemy intents before they land,
and climb a branching map of rooms to the Unwritten Leviathan — the room
that ends the run, one way or the other.

- **Hand of 5 cards, 3 Energy a turn.** Deck, draw pile, discard and exhaust
  are always on screen; the energy orb is impossible to miss.
- **Enemies telegraph intents** — attack, block, buff, debuff, Ink — in a
  bubble above their heads, so every turn is a plan, not a guess.
- **26 cards** (attacks, skills, powers) with Ink, Vulnerable, Weak, Block,
  Strength, Thorns, Retain and Exhaust; every card upgrades at rest sites.
- **9 enemies** from Ink Jellies to the 150-HP Leviathan, 8 relics,
  elite rooms, shops, events, and a map where every road ends at the boss.
- Keyboard (1–5 play, Space ends the turn, M sound, R restart) and mouse.
  Synthesized Web Audio and painted art in `game/art/`, fully offline, no network: open `game/index.html` in a
  desktop browser, or run `node serve.ts` and visit http://localhost:8080.
- `?seed=N` deals a different run; the same seed always deals the same run.

Source is split one job per file under `game/src/`: `config.js` tuning,
`random.js` seeded RNG, `cards.js` the pool, `enemies.js` intents,
`map.js` the rooms, `battle.js` the pure combat engine, `run.js` run flow,
`render.js` canvas, `input.js`, `audio.js`, `shots.js` screenshot scenes,
`main.js` wiring. `node test.js` verifies the rules headless and plays
300 full runs with a greedy bot to measure balance.
