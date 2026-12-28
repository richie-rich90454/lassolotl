import assets from "./js/assets.js?raw";
import effects from "./js/effects.js?raw";
import engine from "./js/engine.js?raw";
import gameplay from "./js/gameplay.js?raw";
import input from "./js/input.js?raw";
import main from "./js/main.js?raw";
import menus from "./js/menus.js?raw";
import renderer from "./js/renderer.js?raw";
import sound from "./js/sound.js?raw";
import viewport from "./js/viewport.js?raw";

import lagoon from "./art/lagoon.webp?inline";
import pip from "./art/pip.webp?inline";
import puff from "./art/puff.webp?inline";
import star from "./art/star.webp?inline";
import type from "./art/type.webp?inline";
import licenseText from "../LICENSE?raw";

const inlineAssets = { lagoon, pip, puff, star, type };
const gameRuntime = [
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

new Function(gameRuntime)();
