# Thunder Reef

**English** · [Русский](README.ru.md)

Defend a lighthouse across eight coasts in this single-player siege game. Fit tetrominoes into broken walls, enclose watchtowers to earn more cannons and lead your shots against moving ships.

**[Play in your browser](https://pavelvasin.github.io/thunder-reef/)** · [Download for Mac with Apple silicon](https://github.com/pavelvasin/thunder-reef/releases/latest/download/ThunderReef-macOS-arm64.zip) · [Download the browser game and source](https://github.com/pavelvasin/thunder-reef/archive/refs/heads/main.zip) · [Listen to the soundtrack and effects](docs/reef-preview.m4a)

![A lightning strike hits the flagship in Cinder Gulf](docs/battle.png)

## Start playing

**Online** — [Start the game on GitHub Pages](https://pavelvasin.github.io/thunder-reef/). No download or sign-in required.

**Offline** — Extract the entire archive and open `index.html` in a modern desktop browser such as Safari or Chrome. The game runs offline without a server or extra software. Sound starts after your first interaction.

**On a Mac** — Unzip the Apple silicon release and open `Thunder Reef.app` on macOS 13 or later. The app has a local signature and has not been notarized by Apple. If macOS blocks it, use the browser version or [build it locally](#build-and-test).

**Language and saves** — English is the default. Switch between EN and RU in the main menu or settings. The game stores your language, settings, high scores and one run locally when `localStorage` is available. The app and browser keep separate saves. Starting a new coast replaces your current run.

**Version 1.2.0** loads the full coastline when you choose a map, caches the walls and grid between frames, and stops continuous drawing on pause. You can resume runs from 1.1.x. Runs from 1.0 used a smaller board and are incompatible.

## Optional game statistics

Only the GitHub Pages version shares anonymous game statistics, and only if you choose **Allow**. To stop sharing and remove the browser ID, turn off **Settings → Share game stats**. Do Not Track (DNT) and Global Privacy Control (GPC) disable collection. The Mac app and offline copies send no game statistics.

The game reports page opens, the coast and wave, active play time, whether you resumed a save, and the result. It uses random IDs for each page load and run, plus a browser ID that rotates after 90 days. A return means the same browser played on two different UTC dates. Reports contain no names, email addresses or saved games.

## Campaigns

| Campaign | Coasts in order | Waves per coast |
| --- | --- | --- |
| Demo Campaign · Easy | Amber Bay, Frostholm Island, Cinder Gulf | 3, 3, 4 |
| Storm Campaign · Advanced | Cape Saffron, Coral Delta, Jade Cliffs, Amethyst Steps, Storm’s End | 4, 5, 5, 6, 6 |

Start a campaign on its first coast and continue after each victory to add up your score. Each coast starts with fresh upgrades and has its own high score. Pick any coast directly to practise.

![Campaign selection](docs/coasts.png)

## Your first wave

1. Start the **Demo Campaign** in **Amber Bay**. Press Space to place the first vertical piece or click the top tile of the gap. **Now** shows your current piece and **Next** shows the one to follow. All seven shapes can overlap existing walls. Only new blocks cost stone.
2. Close the wall around the lighthouse. The protected ground turns turquoise. If you have time, loop the wall around a watchtower to earn an extra cannon.
3. Click protected tiles to place cannons. Choose **To Battle** to deploy any remaining guns automatically.
4. Watch a ship move and check **Flight time**. Click once where you expect the ship to be when the ball lands. A distant shot arcs higher and takes longer. Each gun reloads separately. If ships bunch up, strike them with lightning.
5. Each ship that gets through costs one life. Pick an upgrade between waves and repair the walls before the timer runs out. To win the coast, keep the lighthouse standing and sink the purple flagship in the final wave.

In the **Storm Campaign**, orange ships fire incendiary rounds. Each impact can leave a burning tile where a wall stood. Build around it during the next repair phase. It cools when battle resumes.

![Two burning gaps on Amethyst Steps during repairs](docs/repair.png)

## Controls

| Control | Action |
| --- | --- |
| Mouse or ← ↑ ↓ → | Move the piece anywhere on the board |
| R or right click | Rotate the piece |
| Left click or Space | Place the piece immediately |
| X | Skip the current piece |
| Z | Undo the last wall or cannon placement in this phase |
| Enter | Advance to cannon placement or start the battle |
| Left click during deployment or battle | Place one cannon or fire one shot |
| Space or right click in battle | Call down lightning |
| Esc | Pause or go back |
| F / M | Toggle fullscreen / sound |

## Build and test

To build the [Swift and WebKit app](mac/) for your Mac, install Apple’s Command Line Tools and run this from the project root. Choose a new destination if the app already exists.

```sh
./mac/build.sh "$PWD/Thunder Reef.app"
```

The browser and Mac app use the same build. All you need for offline play is `index.html` and the `web/` folder. You can [download just those files](https://github.com/pavelvasin/thunder-reef/releases/latest/download/ThunderReef-web.zip).

After editing `src/`, `style.css` or `assets/`, rebuild with Node.js 22.12 or newer. The [build script](tools/build.mjs) minifies scripts and styles with esbuild, encodes WebP images and previews with sharp, and generates `index.html` from its [template](src/index.template.html). Commit the updated `web/` and `index.html` alongside the sources for GitHub Pages. Then you can rebuild the Mac app with the command above.

```sh
npm ci
npm run build
npm test
```

To test the checked-in build, you only need Node.js. No dependency install is required.

```sh
node --test tests/*.test.js
```

The game uses [Canvas 2D](src/render.js) for the playfield, with separate files for [menus](src/interface.js) and [controls](src/main.js). [Web Audio](src/audio.js) synthesizes the ocean, sound effects and a score in 6/8 that changes with each phase. See the [art notes and ImageGen prompts](ART.md) for the [illustrations](assets/).
