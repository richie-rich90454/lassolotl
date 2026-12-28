/** Runtime assembly checks for the self-contained TypeScript build. */

import assert from "node:assert/strict";
import { test } from "node:test";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { transformRuntimeModule } from "../vite.config.ts";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const runtimeFiles = [
    "engine.ts",
    "assets.ts",
    "sound.ts",
    "viewport.ts",
    "renderer.ts",
    "effects.ts",
    "gameplay.ts",
    "menus.ts",
    "input.ts",
    "main.ts",
];

test("the standalone runtime contains valid JavaScript after type stripping", async () => {
    const runtimeModules: string[] = [];

    for (const fileName of runtimeFiles) {
        // Exercise the slash-normalized module IDs Vite supplies on Windows.
        const filePath = resolve(projectRoot, "src", "js", fileName).replaceAll("\\", "/");
        const source = await transformRuntimeModule(`${filePath}?raw`);
        assert.ok(source, `Vite should transform ${fileName} from its raw module ID.`);
        runtimeModules.push(source);
    }

    const runtime = [
        'const __lassolotlAssets = { lagoon: "", pip: "", puff: "", star: "", type: "" };',
        'const __lassolotlLicense = "";',
        ...runtimeModules,
    ].join("\n");

    // Parsing catches TypeScript syntax that would break the browser's new Function call.
    assert.doesNotThrow(() => new Function(runtime));
});
