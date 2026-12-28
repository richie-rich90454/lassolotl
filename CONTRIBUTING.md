# Contributing

Thanks for helping improve Lassolotl. Start an issue before large changes so we can agree on the direction.

## Set up the project

Use Node.js 20.19 or newer in the 20.x line, or 22.12 or newer. Then install dependencies and start the Vite server:

```sh
npm ci
npm run dev
```

## Make a change

- Keep the game playable offline from one HTML file.
- Don’t add runtime requests to CDNs or remote services.
- Keep source artwork in `originals/` and runtime WebP files in `src/art/`.
- Preserve mouse, touch, and keyboard controls when changing gameplay.
- Use a Conventional Commit message such as `fix: prevent empty loops from spending a turn`.

## Check your change

Run the simulation tests and build before opening a pull request:

```sh
npm test
npm run build
```

For a visual change, check the game at desktop and phone sizes. Include a screenshot or short recording in the pull request when it helps explain the change. Commit the regenerated `dist/Lassolotl.html` when a source change affects the playable build.

## Open a pull request

Explain the player problem, describe the change, and list the checks you ran. Link a related issue when one exists. Keep each pull request focused on one change.
