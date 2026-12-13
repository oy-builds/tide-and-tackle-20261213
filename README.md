[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/oy-builds/tide-and-tackle-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/oy-builds/tide-and-tackle-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# 🌊 Tide & Tackle

A complete fishing game in one static page: three spots around a bay, a full
day cycle from dawn to dusk, twelve species that keep their own hours, and a
catch log + tackle shop that show exactly what the day was worth.

The fish you see cruising under the surface are really there. Cast near one,
watch it swim up to your bobber, nibble, then plunge — hook it on the **!**
and play the tension: hold to reel, ease off when it surges, and never let
the needle sit in the red or the line snaps.

## How to play

- **Hold Space / mouse** — charge the cast (the meter oscillates; the white
  mark is the sweet spot). **Release** to throw. Farther casts reach deeper,
  rarer fish.
- **Tap Space / click** the instant the bobber plunges and **!** appears.
  Hook within a blink for a **★ PERFECT HOOK** head start on the reel.
- **Hold** to reel in, **release** to let tension fall. Fish surge without
  warning; a strained line snaps, a slack one lets the fish shake free.
- **1 / 2 / 3** — move between Sunny Pier, Mangrove Shade and Deep Reef.
  Each spot has its own species, colours and mood.
- **L** — catch log. **B** — tackle shop: rods reel faster, lines hold more
  tension, bait brings quicker bites from rarer fish.
- **M** — mute. **Enter** — start the next day after the dusk summary.

## What's inside

- **Day cycle** — the clock runs 06:00–20:00; sky, sun, stars, lighthouse
  beam and lantern all follow it, and species are only active in their hours
  (catfish and barramundi hunt at dusk; the Golden Arowana shows at golden
  hour, if you're lucky).
- **12 species** across four rarities, each with its own size range, fight
  strength, colours and value in coins. New species are flagged in your book.
- **Daily goals** with a dusk bonus, a catch log with weights and earnings,
  and a 3-track × 4-tier gear shop.
- Original canvas art, tiny WebAudio bleeps, zero network requests.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Or just open `game/index.html` in a desktop browser.

Screenshot scenes (real renders of the game state) live at
`game/index.html?shot=cover|bite|catch|shop`; `shots.json` lists them.

## Layout

- `game/index.html` — page shell
- `game/src/data.js` — spots, species, gear, goals
- `game/src/art.js` — sky, sea, pier, angler and fish painting
- `game/src/game.js` — state machine and simulation
- `game/src/ui.js` — side panel, meters and cards
- `game/src/main.js` — boot, input, sound, screenshot staging
- `main.ts` — hands `game/` + `screenshots/` in and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
