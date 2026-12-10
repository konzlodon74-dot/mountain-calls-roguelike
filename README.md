# When the Mountain Calls: The ASCII Roguelike

[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/konzlodon74-dot/mountain-calls-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/konzlodon74-dot/mountain-calls-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

Bounty: https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890

A seeded ASCII roguelike. Cross nine connected regions of a mountain pass
as the lone `@` adventurer, follow the seed's one true clue, and finish its
one quest: recover the Sun Relic, break the Mountain Curse, or drive out
the Pass Beast. Gear gates the danger (Ice Axe for the glacier, Lantern for
the dark cave, Rope for the chasm, Ward Charm for the cursewood). Ordinary
foes telegraph their intent; every fight is a tactical choice: strike,
brace, use gear, or retreat to cover or high ground, with stamina and
terrain (cover, scree, wind, height) changing the maths. Death ends the
run. Finish the quest and the pass changes for the walk home: an avalanche
seals the old route, a storm rakes the east, and a marked path leads back.

## Play

Open `game/index.html` via any static server (fully offline, no network,
no external assets). Seed via `?seed=7`, shown on screen. Move with
arrows/WASD, bump a foe to fight, choose 1-4 in combat, R for a new seed.
Screenshot staging: `?shot=cover|map|return|end&seed=7`.

## Source layout

- `game/src/rng.js` - seeded RNG and seed parsing
- `game/src/world.js` - nine regions, terrain gates, quest, clue, changed pass
- `game/src/combat.js` - telegraphed intent, tactical choices, terrain maths
- `game/src/render.js` - ASCII map and side panel
- `game/src/main.js` - state, keyboard turns, quest/return flow, shot staging

ASCII art and code: original, no external assets.
