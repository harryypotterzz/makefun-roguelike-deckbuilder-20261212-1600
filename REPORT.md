# Emberbound — build report

Entry for Make.fun bounty `best-roguelike-deckbuilder-game-20261212-1600`
("Make the best roguelike deckbuilder game", $100, no entry fee). Built
12 Dec 2026 in one agent session; all game code written in-session,
`vendor/makefun-game.ts` copied byte-identical from the kit starter
(sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`).

## The game

**Emberbound**: Wren, last lantern-keeper, climbs nine flooded floors of
the Drowned Tower to relight the crown lamp and silence the Drowned
Cantor. Original theme, names and inline-SVG art throughout.

- **Branching run map**: five seeded routes merge/split across 9 floors
  (7 lanes) to the Crown boss room; battle / elite / hearth / tide-market /
  omen nodes with a legend, path-taken highlighting, floor 1 always a
  battle, pre-boss floor always rest-or-shop, elites from floor 3.
- **Turn-based combat**: HP/block, 3 Energy/turn with lit orbs + counter,
  hand of 5 fanned cards, draw/discard/exhaust piles counted on screen,
  click-card-then-target (auto-target vs one foe), End Turn button,
  1–3 enemies with HP bars, block/status chips and **intent badges**
  (⚔ X / ⚔ X×N / ◆ / ▲ / ▽ / ♪ / ✚) that execute; incoming-damage total
  vs your Block; combat log; floating damage numbers; hit shake/flash;
  card hover lift + selected raise.
- **Cards**: 10-card starter deck, 31-card reward pool (36 distinct cards
  total; attack/skill/power, costs 0–3, rarity frames). Keywords: Block,
  Ward (next-turn Block), Burn DoT, Weak, Vulnerable, Strength, Dexterity,
  Thorns, Regen, draw, Energy gain, AoE, multi-hit, Exhaust, Retain,
  HP sacrifice. Every card has a tempered **+** form via hearths.
- **Run systems**: 1-of-3 card reward (or skip) + gold after battles;
  elite = relic; shop (4 cards, relic, potion, card removal); hearth
  (heal 30% or upgrade); 4 authored omen events with informed trades;
  **12 passive relics** with real hooks shown in the HUD with tooltips;
  4 potion types, 3 slots, free actions in combat; HP persists, score,
  victory/defeat screens with full run stats + restart/replay-seed.
- **Enemies**: 8 normal kinds + 2 elites + boss, distinct intent bags,
  floor scaling, summoners, ritual scaling, boss second phase at 50% HP
  (+Strength, +Block, hotter intents).
- Title screen with how-to-play, `?seed=` deterministic mulberry32,
  `?shot=combat|map|reward|boss` states, synthesised WebAudio + mute (M),
  keyboard (1–9, E/Space, D, Esc, Enter), screen-reader status line,
  zero network / external assets. Source split one-job-per-file under
  `game/src/` (config/random/cards/enemies/relics/map/state/render/art/
  audio/input/shots/main).

## Verification (final code, 12 Dec 2026)

- `node playtest.mjs` — **37 passed, 0 failed**. Drives headless Chrome
  with real clicks/keys: title → Enter, map shape + reachable rooms, deck
  overlay (D/Esc), node click into combat (hand 5, 3 lit energy orbs,
  deck pile 5, intent badges per enemy), card click + target click
  (energy spent, effect lands), potion drink, E end-turn (intent
  executes, energy/hand refill), battle win → 1-of-3 reward → deck grows,
  shop buy + forget + leave, hearth heal + temper, omen trade, elite
  relic, reward skip, boss intent + kill → victory with score, restart,
  lethal intent → defeat, same-seed map determinism (and different-seed
  divergence), four screenshots with per-shot DOM assertions (hand/orbs/
  intents/deck pile/relics; map nodes/legend/Crown; 3 big reward cards;
  boss + hand + orbs), **zero console/page errors, zero external
  requests**.
- **Balance bot**: greedy autoplay (`autoplayRun` in `state.js`) over
  seeds 1–24 — **9 wins (37.5%), average floor 8.4/10, minimum floor 3**.
  Winnable with reasonable play, challenging enough to lose.
- Screenshots (1280×720 JPEG, real renders via `?shot=…&seed=1`):
  `1-combat.jpg` 134,715 B (floor 5, 3 enemies with intents, fanned hand,
  3/3 energy orbs, deck pile 12, discard/exhaust counts, 3 relics,
  potions, HP/block/status), `2-map.jpg` 139,240 B (branching tower,
  path taken, available rooms glowing, legend, Crown), `3-reward.jpg`
  91,451 B (1-of-3 big cards + gold + potion), `4-boss.jpg` 133,532 B
  (Cantor phase II + summoned imp, rare-heavy hand). All < 256 KiB.
  Visually inspected; boss silhouette, hand cropping and incoming-damage
  copy fixed after first render.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` run twice into separate dirs:
  `diff -r` clean (byte-identical), `dossier.json` written (806,252 B;
  dossier text 136,367 chars of the 163,840 cap — all 14 game source
  files included, 135,830 B). `out/` dirs removed after verification.
- No network references in `game/` (no http(s), fetch, XHR, WebSocket);
  every asset is code — DOM/CSS/SVG art and synthesised audio.

## File inventory

`game/index.html` (24,780 B) + `game/src/{config,random,cards,enemies,
relics,map,state,render,art,audio,input,shots,main}.js` (135,830 B game
total), `main.ts`, `serve.ts`, `playtest.mjs`, `shots.json`, `prompt.txt`,
`README.md`, `REPORT.md`, `LICENSE` (MIT), `screenshots/` (4 JPEGs),
`vendor/makefun-game.ts` (kit copy, unchanged).

## Notes for submission

- README carries the three make.fun badges for
  `harryypotterzz/makefun-roguelike-deckbuilder-20261212-1600` at the top.
- `prompt.txt` holds the commissioning instruction verbatim.
- Repo creation, transcript bundle and CLI submit are handled by the
  parent agent; nothing was submitted from this build session.
