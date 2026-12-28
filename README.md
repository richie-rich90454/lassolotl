# Lassolotl

Draw around stars and release. Your axolotl swims the path you drew. Circle it again to catch nearby stars in a burst.

## Play offline

Open **dist/Lassolotl.html** in a modern browser. The file contains the game, artwork, icons, and sound effects. You can copy that one file to another device. No installation or account is required.

| Action | Control |
| --- | --- |
| Draw and release a loop | Drag with a mouse or finger, then lift |
| Draw with a keyboard | Hold Space and steer with the arrow keys or WASD |
| Place a circular loop at the keyboard cursor | Tap Space |
| Pause or resume | P or Escape |
| Mute or unmute effects | M |

Play lasts 60 seconds. Daily dive uses the local calendar date to seed a layout for 12 casts. Free swim has no countdown. Stars unlock six buddy colors including the starter. Scores, stars, and preferences use browser storage under `lassolotl-1` where available. Progress stays with the browser and may be separate for different file paths and the local preview.

## Develop and build

Use Node.js 20.19 or newer in the 20.x line, or 22.12 or newer. Install the locked dependencies with `npm ci`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server at [localhost](http://localhost:5173/). |
| `npm run build` | Generate the self-contained `dist/Lassolotl.html` file. |
| `npm run preview` | Preview the production build locally. |
| `npm test` | Run the game simulation tests. |
| `npm run test:browser` | Run the optional browser checks after installing Playwright and Chromium. |
| `npm run format` | Format supported project files with Oxfmt. |
| `npm run format:check` | Check formatting without changing files. |

Vite serves `src/index.html` and bundles the app through `src/entry.js`. The game scripts keep their shared classic-script scope; `entry.js` loads them in order and supplies artwork as inline data URLs. `vite-plugin-singlefile` inlines the JavaScript, CSS, and assets into one HTML file in `dist/`.

GitHub Pages deploys from the `main` branch with `.github/workflows/deploy.yml`. The workflow supplies the repository path to the production build, then publishes the same standalone file as `index.html` so the Pages root opens the game. The Vite config has no project-specific base path.

## Source guide

| File | What to edit |
| --- | --- |
| `src/index.html` | Menu and playfield markup, accessibility labels |
| `src/styles/game.css` | Button shapes, typography, layout, and responsive rules |
| `src/js/engine.js` | Seeded spawning, loop geometry, movement, scoring, timers, and collisions |
| `src/js/assets.js` | Buddy names and colors, unlock thresholds, local saves, and vector icons |
| `src/js/sound.js` | Web Audio sound effects generated on demand |
| `src/js/viewport.js` | Canvas sizing, scenery cache, and home screen composition |
| `src/js/renderer.js` | Underwater scene, animated characters, particles, and trails |
| `src/js/effects.js` | Catch feedback, starbursts, pop-ups, and sound triggers |
| `src/js/gameplay.js` | Loop preview, tutorial, in-game rendering, scoreboard, and rush meter |
| `src/js/menus.js` | Mode selection, help, results, progress, and buddy selection |
| `src/js/input.js` | Pointer and keyboard controls, pause, fullscreen, and score copying |
| `src/js/main.js` | Startup and animation loop with fixed simulation steps |
| `src/entry.js` | Script load order and inline image imports |

The `Dive` class is independent of the browser. Its `cast` method resolves the loop. Its `tick` method advances the simulation at 60 steps per second. Events drive the effects and menus. To adjust the opening timer, change `this.time` and the corresponding instructions in the menus. To tune the burst radius, edit `Dive.pop`.

## Artwork and sound

The five full-resolution source images in `originals/` are flattened PNGs. Their matching runtime copies in `src/art/` are WebP files. The names are `lagoon` for the reef, `pip` for the axolotl, `star` for a collectible, `puff` for a puffer, and `type` for the title. The build inlines the WebP files. Replace a matching WebP after editing a PNG and preserve transparency on everything except the reef.

The six buddy variants are generated in code from Pip. Sound effects use browser oscillators. This release has no separate music track.

## Optional browser checks

The browser checks use Playwright with Chromium. Install them once with `npm install --no-save --package-lock=false playwright`, then run `npx playwright install chromium` and `npm run test:browser`.

The checks launch a temporary Vite server and a fresh headless browser context, then close them. They cover mouse and emulated touch gestures, keyboard input, scores after reload, pause and resume, restart, and all three modes.

The simulation suite includes 75 rounds with 2,750 loop attempts across five aspect ratios. If you change game balance or timing, review the corresponding test expectations.
