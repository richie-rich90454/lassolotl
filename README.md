# Lassolotl

<p align="center">
  <img src="src/art/type.webp" alt="Lassolotl logo" width="800">
</p>

<p align="center"><strong>Draw a loop. Lasso stars. Watch a tiny axolotl swim your line.</strong></p>

<p align="center">
  <a href="https://richie-rich90454.github.io/lassolotl/">Play in your browser</a>
  ·
  <a href="https://github.com/richie-rich90454/lassolotl/releases">Download the standalone game</a>
</p>

<p align="center">
  <a href="https://github.com/richie-rich90454/lassolotl/actions/workflows/deploy.yml">
    <img src="https://github.com/richie-rich90454/lassolotl/actions/workflows/deploy.yml/badge.svg" alt="GitHub Pages deployment status">
  </a>
  <a href="https://github.com/richie-rich90454/lassolotl/stargazers">
    <img src="https://img.shields.io/github/stars/richie-rich90454/lassolotl?style=flat" alt="GitHub stars">
  </a>
</p>

Lassolotl is a small browser arcade game about drawing loops, catching stars, and helping an axolotl swim the paths you make. Play a timed round, take on the daily dive, or swim without a timer.

## Play

Open [Lassolotl on GitHub Pages](https://richie-rich90454.github.io/lassolotl/) to play in a browser. The first push to `main` runs the Pages workflow and publishes the game.

For offline play, download [`dist/Lassolotl.html`](dist/Lassolotl.html) or get it from [GitHub Releases](https://github.com/richie-rich90454/lassolotl/releases). The standalone file includes the game and its artwork. It needs no install, server, or external CDN.

| Action                       | Control                                      |
| ---------------------------- | -------------------------------------------- |
| Draw a loop                  | Drag with a mouse or finger, then release    |
| Aim with a keyboard          | Hold Space and steer with arrow keys or WASD |
| Cast a circular loop         | Tap Space                                    |
| Pause or resume              | P or Escape                                  |
| Mute or unmute sound effects | M                                            |

## What’s in the game

- Three modes: timed play, daily dive, and free swim
- Six axolotl colors to unlock
- A daily layout shared by the local calendar date
- Sound effects generated in the browser
- Local saves for scores, stars, and preferences
- One self-contained HTML build for offline play

## Build from source

Use Node.js 20.19 or newer in the 20.x line, or 22.12 or newer. Install the locked development dependencies with `npm ci`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server at `http://localhost:5173/` |
| `npm test` | Typecheck the project and run the game simulation checks |
| `npm run typecheck` | Check the TypeScript source |
| `npm run build` | Build the standalone file at `dist/Lassolotl.html` |
| `npm run preview` | Preview the production build locally |
| `npm run test:browser` | Run optional mouse, touch, menu, and offline checks (requires Playwright and Chromium) |

Vite serves `src/index.html`. `src/entry.ts` loads the typed game scripts in order, and the build strips their type syntax before the single-file plugin embeds their code, CSS, and artwork in the production HTML. Vite, Oxfmt, TypeScript, and tsx are development dependencies; the game has no runtime package dependencies.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the contribution workflow. Use [GitHub Issues](https://github.com/richie-rich90454/lassolotl/issues) for bugs and ideas, and [Discussions](https://github.com/richie-rich90454/lassolotl/discussions) for questions and gameplay feedback.

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md). See [SUPPORT.md](SUPPORT.md) for help and [SECURITY.md](SECURITY.md) for private vulnerability reports. If you enjoy the game, a [star](https://github.com/richie-rich90454/lassolotl/stargazers) helps other players find it.

## Privacy

The game runs in your browser. It stores progress in local browser storage and does not send scores or preferences to a server. The standalone file makes no external requests.

## Artwork

The five runtime images are in `src/art/`. The flattened PNG source images are in `originals/`. Sound effects use browser oscillators; this game has no separate music track.

## License

Copyright © 2026 richie-rich90454. Lassolotl is licensed under the GNU Affero General Public License v3.0 only. See [LICENSE](LICENSE).
