/** Browser entry point: bundle artwork and assemble the standalone game script. */

import assets from "./js/assets.ts?raw";
import effects from "./js/effects.ts?raw";
import engine from "./js/engine.ts?raw";
import gameplay from "./js/gameplay.ts?raw";
import input from "./js/input.ts?raw";
import main from "./js/main.ts?raw";
import menus from "./js/menus.ts?raw";
import renderer from "./js/renderer.ts?raw";
import sound from "./js/sound.ts?raw";
import viewport from "./js/viewport.ts?raw";

import lagoon from "./art/lagoon.webp?inline";
import pip from "./art/pip.webp?inline";
import puff from "./art/puff.webp?inline";
import star from "./art/star.webp?inline";
import type from "./art/type.webp?inline";
import licenseText from "../LICENSE?raw";

const inlineAssets: RuntimeAssets = { lagoon, pip, puff, star, type };
const gameRuntime: string = [
    `const __lassolotlAssets = ${JSON.stringify(inlineAssets)};`,
    `const __lassolotlLicense = ${JSON.stringify(licenseText)};`,
    engine,
    assets,
    sound,
    viewport,
    renderer,
    effects,
    gameplay,
    menus,
    input,
    main,
].join("\n");

// The standalone build has no script loader, so these typed scripts share one scope.
new Function(gameRuntime)();
