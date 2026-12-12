[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/harryypotterzz/makefun-roguelike-deckbuilder-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/harryypotterzz/makefun-roguelike-deckbuilder-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# 🔥 Emberbound — climb the drowned tower

A roguelike deckbuilder. Nine flooded floors, one lantern, and a song that
must end.

You are **Wren**, last lantern-keeper of the Drowned Tower. The tide took
the lower city a century ago; the great lamp at the tower's crown is the
only thing holding back the dark water — and what sings in it. Choose your
route up a **branching map** of battles, elites, hearths, tide-markets and
omens, build a deck of ember-spells and keeper's tools card by card, and
face **the Drowned Cantor** on floor 10 before her song puts every light
out for good. Die, and the tower keeps your deck — but the seed remembers
the exact tower you fell in.

## How to play

| Input | Action |
| --- | --- |
| **Mouse click** | Choose a glowing room; click a card, then click its target |
| **1–9** | Play the card in that hand slot |
| **E / Space** | End turn |
| **D** | View your deck |
| **Esc** | Deselect card / close overlay |
| **M** | Mute |
| **Enter** | Start the climb / climb again |

## The climb

- **Branching map** — five seeded routes merge and split across nine
  floors to the Crown. Floor 1 is always a battle, the floor below the
  Crown always offers a hearth, and elites haunt the middle floors.
  Routing is a real decision: detour for a relic, or play safe and heal?
- **Rooms** — ⚔ Battle (gold + a card), ♜ Elite (harder, guards a relic),
  ☾ Hearth (heal 30% *or* temper a card into its stronger **+** form),
  ⚖ Tide-Market (cards, relics, potions, forgetting a card), ? Omen
  (authored choices with a price and a prize), ♛ the Crown.

## Combat

Turn-based, intent-driven, and readable at a glance. Every enemy
telegraphs its next move — **⚔ attack for X, ◆ guard, ▲ strengthen,
▽ curse, ♪ ritual, ✚ summon** — and the panel totals the incoming damage
against your Block, so every turn is a small puzzle: spend Energy on
damage now, or on Block that resets next turn?

- **Energy ⚡** refills to 3 each turn; draw 5 cards from your deck, with
  draw / discard / exhaust piles always counted on screen.
- **36 cards** — a 10-card starter deck plus 31 rewards across common,
  uncommon and rare: attacks, skills and fight-long powers. Keywords:
  **Burn** (damage over time), **Weak** (−25% attack), **Vulnerable**
  (+50% taken), **Strength / Dexterity / Thorns / Regen**, AoE, multi-hit,
  draw, Energy gain, **Retain**, **Exhaust**, next-turn **Ward**, and
  HP-for-Energy sacrifice. Every card tempers into a **+** form.
- **11 enemy kinds** with distinct intent patterns that scale by floor —
  Mire Hounds, Bell Wraiths, Choir Husks that ritual themselves stronger,
  a Lantern Eater that wants what you're carrying, two named elites, and
  the Cantor, who summons imps and enters a harder second verse at half
  health.
- **12 relics** (elites + market) with passive hooks — extra Energy, death
  refused once, Burn that bites harder — and **potions** as free actions.
- HP persists between fights. Win a battle, choose **1 of 3 cards** (or
  skip and stay lean). Score rewards floors, elites, relics and HP left.

Sound is synthesised live with WebAudio — a breathing tide-drone, card
chimes, bell tolls, burn crackle — so the game ships zero audio files. A
screen-reader status line announces HP, Energy, hand and enemies as you
play. Floating damage numbers, hit shakes and card-fan hover keep the
fight legible.

Every run is seeded: add `?seed=42` to the URL for a repeatable tower, or
leave it off for a fresh one. `?shot=combat|map|reward|boss&seed=1` loads
the deterministic states used for the screenshots.

Balance is bot-verified: a greedy autoplay keeper (blocks telegraphed
damage, focuses the frailest foe, takes value cards and relics, rests when
hurt) wins **9 of 24 seeds** and reaches floor 8.4 on average — winnable,
never free.

## Run it

No build step, no network, no dependencies — static files only.

```sh
node serve.ts            # http://localhost:8080
# or open game/index.html through any static file server
```

Hand-in (copies `game/` + `screenshots/` to the output dir and writes
`dossier.json` via the vendored make.fun library):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Playtest (headless Chrome: real clicks and keys through title, map,
combat, reward, shop, hearth, omen, elite, boss, defeat, seed
determinism, the 24-seed balance bot, then re-renders the four
screenshots):

```sh
node playtest.mjs
```

## Structure

One job per file under `game/src/`: `config` (constants), `random`
(seeded mulberry32), `cards` (36-card pool, effect DSL), `enemies`
(intents), `relics` (+ omen events), `map` (branching tower), `state`
(engine + balance bot), `render` (DOM screens), `art` (inline SVG),
`audio` (synthesised WebAudio), `input`, `shots`, `main`. All art is
code — no image files, no fonts, no network requests.

MIT licensed — see `LICENSE`.
