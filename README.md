# Thunder Reef

**English** · [Русский](README.ru.md)

Defend a lighthouse against a fleet in this single-player coastal siege. Close the gaps in your walls, line up your cannons and sink the flagship in the final wave. Have stone and time to spare? Enclose a watchtower to earn another cannon.

**[Play in your browser](https://pavelvasin.github.io/thunder-reef/)** · [Download for Mac with Apple silicon](https://github.com/pavelvasin/thunder-reef/releases/latest/download/ThunderReef-macOS-arm64.zip) · [Download the browser game and source](https://github.com/pavelvasin/thunder-reef/archive/refs/heads/main.zip) · [Listen to the soundtrack and effects](docs/reef-preview.m4a)

![A lightning strike hits the flagship in Cinder Gulf](docs/battle.png)

## Start playing

**Online** — [Start the game on GitHub Pages](https://pavelvasin.github.io/thunder-reef/). No download or sign-in required.

**Offline** — Extract the entire archive and open `index.html` in a modern desktop browser such as Safari or Chrome. The game runs offline without a server or extra software. Sound starts after your first interaction.

**On a Mac** — Unzip the Apple silicon release and open `Thunder Reef.app` on macOS 13 or later. The app has a local signature and has not been notarized by Apple. If macOS blocks it, use the browser version or [build it locally](#build-and-test).

**Language and saves** — English is the default. Switch between EN and RU in the main menu or settings. The game stores your language, settings, high scores and one run locally when `localStorage` is available. The app and browser keep separate saves. Starting a new coast replaces your current run.

## Your first wave

1. Pick **Amber Bay**. Click the upper of the two glowing squares in the right wall to place the starting vertical piece. The first repair timer waits for your first successful move.
2. Turquoise squares show protected ground. You can extend the walls around a watchtower or move on to cannons. Only new wall sections cost stone.
3. Click free squares inside the walls to place cannons. Start the battle at any time to let the game position the rest.
4. Hold the left mouse button over a sail to fire. The bars beneath your cannons show when they can fire again. Save lightning for a cluster of ships.
5. Each surviving ship costs the lighthouse one life. Choose an upgrade between waves, then repair the walls before time runs out. To win, keep the light burning and sink the flagship.

| Control | Action |
| --- | --- |
| Left click | Place a wall piece or cannon. Hold to fire in battle. |
| 1–4 | Choose a wall shape |
| R or right click | Rotate a wall piece |
| Z | Undo the last wall or cannon placement in this phase |
| Enter | Advance to cannon placement or start the battle |
| Space or right click in battle | Call down lightning |
| Esc | Pause or go back |
| F / M | Toggle fullscreen / sound |

## Three coasts

Amber Bay has room to expand inland. On Frostholm Island, ice and cliffs limit your building space on all sides. In Cinder Gulf, enemy ships sail between the two headlands and attack the narrowest part of your defenses.

| Coast | Difficulty | Waves | Repair time | Flagship HP | Local conditions |
| --- | --- | ---: | ---: | ---: | --- |
| Amber Bay | Easy | 4 | 36 s | 10 | One gap in the starting wall |
| Frostholm Island | Medium | 5 | 29 s | 14 | Cannons take 15% longer to reload |
| Cinder Gulf | Hard | 6 | 24 s | 18 | The fleet fires 20% more often |

![Choose between an open coastline, a frozen island and a volcanic gulf](docs/coasts.png)

## Build and test

To build the [Swift and WebKit app](mac/) for your Mac, install Apple’s Command Line Tools and run this from the project root. Choose a new destination if the app already exists.

```sh
./mac/build.sh "$PWD/Thunder Reef.app"
```

To test the [game rules](src/game.js), including full runs on all three coasts, use Node.js 22 or later.

```sh
node --test tests/*.test.js
```

The game uses [Canvas 2D](src/render.js) for the playfield, with separate files for [menus](src/interface.js) and [controls](src/main.js). [Web Audio](src/audio.js) synthesizes the ocean, sound effects and a score in 6/8 that changes with each phase. See the [art notes and ImageGen prompts](ART.md) for the [illustrations](assets/).
