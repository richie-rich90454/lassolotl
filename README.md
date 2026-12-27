# Lassolotl

Draw around stars and release. Your axolotl swims the path you drew. Circle it again to catch nearby stars in a burst.

## Play offline

Extract the entire ZIP. Open **dist/Lassolotl.html** in a modern browser. The file contains the game, artwork, icons, and sound effects. You can copy that one file to another device. No installation or account is required.

| Action | Control |
| --- | --- |
| Draw and release a loop | Drag with a mouse or finger, then lift |
| Draw with a keyboard | Hold Space and steer with the arrow keys or WASD |
| Place a circular loop at the keyboard cursor | Tap Space |
| Pause or resume | P or Escape |
| Mute or unmute effects | M |

Play lasts 60 seconds. Daily dive uses the local calendar date to seed a layout for 12 casts. Free swim has no countdown. Stars unlock six buddy colors including the starter. Scores, stars, and preferences use browser storage under `lassolotl-1` where available. Progress stays with the browser and may be separate for different file paths and the local preview.

## Edit and build

Use Node.js 18 or newer. The build, preview server, and simulation tests use Node's built-in libraries. Run the following commands in the directory containing this README.

| Command | Purpose |
| --- | --- |
| `node serve.mjs` | Preview the separate files at [localhost](http://127.0.0.1:4173/). Refresh after edits. Stop with Ctrl+C. |
| `node build.mjs` | Generate or replace the standalone game in `dist/`. |
| `node --test tests/engine.test.mjs` | Check the rules and confirm the bundled game matches the current source. Rebuild first after edits. |
| `node build.mjs --check` | Compare the source and output with the original release fingerprint in `release.sha256`. Intentional edits change that fingerprint. |

Use the preview server when editing the separate files. Browsers can restrict reading pixels from local images under the file protocol. The standalone game embeds its images and works offline.

The build reads the stylesheet and classic scripts in the order declared by `src/index.html`. It replaces artwork paths with data URLs, removes line indentation, and wraps the scripts in one function. Keep the script tags on consecutive lines. Keep WebP paths double-quoted in the asset map. Make changes under `src/` because each build replaces the generated HTML.

## Source guide

| File | What to edit |
| --- | --- |
| `src/index.html` | Menu and playfield markup, accessibility labels, script order |
| `src/styles/game.css` | Button shapes, typography, layout, and responsive rules |
| `src/js/engine.js` | Seeded spawning, loop geometry, movement, scoring, timers, and collisions |
| `src/js/assets.js` | Artwork paths, buddy names and colors, unlock thresholds, local saves, and vector icons |
| `src/js/sound.js` | Web Audio sound effects generated on demand |
| `src/js/viewport.js` | Canvas sizing, scenery cache, and home screen composition |
| `src/js/renderer.js` | Underwater scene, animated characters, particles, and trails |
| `src/js/effects.js` | Catch feedback, starbursts, pop-ups, and sound triggers |
| `src/js/gameplay.js` | Loop preview, tutorial, in-game rendering, scoreboard, and rush meter |
| `src/js/menus.js` | Mode selection, help, results, progress, and buddy selection |
| `src/js/input.js` | Pointer and keyboard controls, pause, fullscreen, and score copying |
| `src/js/main.js` | Startup and animation loop with fixed simulation steps |

The `Dive` class is independent of the browser. Its `cast` method resolves the loop. Its `tick` method advances the simulation at 60 steps per second. Events drive the effects and menus. To adjust the opening timer, change `this.time` and the corresponding instructions in the menus. To tune the burst radius, edit `Dive.pop`.

## Artwork and sound

The five full-resolution source images in `originals/` are flattened PNGs. Their matching runtime copies in `src/art/` are WebP files. The names are `lagoon` for the reef, `pip` for the axolotl, `star` for a collectible, `puff` for a puffer, and `type` for the title. The build uses the WebP files directly. Replace the matching WebP after editing a PNG and preserve transparency on everything except the reef. Keep the WebP copies supplied here for a byte-identical rebuild.

The six buddy variants are generated in code from Pip. Sound effects use browser oscillators. This release has no separate music track.

## Optional browser tests

The browser checks use Playwright with Chromium. From the project directory, run these commands once if Playwright is not installed.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
```

Run `node tests/browser.cjs` to check both the source preview and the offline file. Set `CHROME_PATH` to a local Chrome or Chromium executable to use it instead of the Playwright browser download. The tests launch a temporary loopback server and fresh headless browser contexts, then close them. They check mouse and emulated touch gestures, keyboard input, scores after reload, pause and resume, restart, and all three modes.

The simulation suite includes 75 rounds with 2,750 loop attempts across five aspect ratios. If you change game balance or timing, review the corresponding test expectations.

