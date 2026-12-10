# When the Mountain Calls: The ASCII Roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Nebulanime/when-the-mountain-calls/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Nebulanime/when-the-mountain-calls/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original ASCII roguelike adventure where you cross a seeded mountain pass of nine connected regions.

## The Game

Each seed generates a unique mountain pass with nine regions, each with its own challenges and dangers. Your quest: recover a relic, break a curse, or drive out a beast. A true clue points the way, and gear found in the pass gates danger.

### Features

- **Seeded Generation**: Same seed produces the same pass every time (mulberry32 RNG)
- **Nine Regions**: Connected chain with shortcuts, each with unique properties (darkness, blizzards)
- **Keyboard Turns**: Every move is one turn, enemies act accordingly
- **Quest System**: One of three quests per seed with a true clue to guide you
- **Gear System**: Five types of gear to overcome environmental dangers (Rope, Torch, Warm Cloak, Climbing Picks, Charm of Quiet)
- **Tactical Encounters**: Real choices when facing enemies (Fight, Sneak, Lure, Retreat) with different odds for each
- **Return Journey**: The pass changes when you go back through visited regions (rockfalls, new paths, regrouped enemies)
- **Death & Victory**: Permadeath with detailed outcome screens showing stats

### Controls

- **Movement**: Arrow keys, WASD, or vi-keys (hjkl)
- **g**: Get item at your feet
- **u**: Cycle through and equip gear
- **Space**: Wait/Rest (restores stamina, advances time)
- **?**: Show help overlay
- **r**: Restart game

### Encounters

When adjacent to an enemy, press F/S/T/R:
- **F**: Fight (costs 3 stamina, deal and take damage based on enemy type)
- **S**: Sneak past (better with Torch in dark regions, costs 2 stamina)
- **T**: Throw stone to lure away (costs 1 stone and 1 stamina, 95% success on Rock Troll)
- **R**: Retreat (move away, costs 1 stamina, Frost Wolf will hunt you!)

### Enemy Types

1. **Cave Bat** (b): Easy to fight (80% hit), easy to sneak past (70%), easy to lure (90%). Dangerous in dark without Torch.
2. **Rock Troll** (T): Hard to fight (50% hit), hard to sneak (30%), very easy to lure (95%). Best lured with stones.
3. **Frost Wolf** (w): Medium difficulty, will chase you if you retreat. Hunt in packs.
4. **Mountain Spirit** (s): Hard to hit (40%), easy to sneak past (80%), hard to lure (20%). Ethereal and deadly.

### Gear

- **Rope**: Cross chasms safely
- **Torch**: See in dark regions (visibility > 2 tiles)
- **Warm Cloak**: Survive blizzards (prevents HP drain)
- **Climbing Picks**: Scale rock tiles
- **Charm of Quiet**: Beasts don't wake unless attacked

### Regions

1. Pine Gate - Starting region with clue stone
2. Goat Trail - Open paths
3. Whispering Ridge - Dark, needs Torch
4. The Howling Shelf - Blizzard, needs Warm Cloak
5. Frostfang Pass - Dark and treacherous
6. Riverbend - Water features, quest goal for relic
7. Stonewatch - Rocky terrain, needs Climbing Picks
8. White Pass - Blizzard, quest goal for curse
9. Ninth Shelf - Dark, quest goal for beast

## How to Run

1. Clone this repository
2. Open `game/index.html` in a desktop browser (Chrome recommended)
3. Use `?seed=N` in the URL to play with a specific seed (e.g., `game/index.html?seed=12345`)
4. Press any key on the title screen to begin

## Screenshots

The game includes four deterministic screenshots:
- `screenshots/1-start.jpg`: Title screen with game name, seed, and controls
- `screenshots/2-play.jpg`: Mid-play showing map, HUD, and encounter choice menu
- `screenshots/3-return.jpg`: Changed pass after returning to a visited region
- `screenshots/4-end.jpg`: Death screen with outcome stats

## Credits

All art: original ASCII drawn in code &mdash; no external assets

## License

MIT License - see LICENSE file for details

## Technical Details

- Pure vanilla JavaScript (ES6+), no frameworks or libraries
- Mulberry32 seeded RNG for deterministic generation
- Modular architecture with separate files for config, RNG, world, gear, encounters, rendering, and input
- Responsive design with monospace font for ASCII art
- High contrast colors for readability when screenshots are shrunk
