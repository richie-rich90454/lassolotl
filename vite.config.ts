/** Vite setup for the offline, self-contained production build. */

import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, transformWithOxc, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));
const runtimeDirectory = normalizePath(resolve(projectRoot, "src", "js")) + "/";

function normalizePath(path: string): string {
    return path.replaceAll("\\", "/");
}

/** Convert typed script sources before Vite embeds them as raw text. */
export async function transformRuntimeModule(id: string): Promise<string | null> {
    const [filePath, query = ""] = id.split("?", 2);
    const queryFlags = query.split("&");

    // Vite uses forward slashes in module IDs, including on Windows.
    if (
        !normalizePath(filePath).startsWith(runtimeDirectory) ||
        !filePath.endsWith(".ts") ||
        !queryFlags.includes("raw")
    ) {
        return null;
    }

    const source = readFileSync(filePath, "utf8");
    const { code } = await transformWithOxc(source, filePath, {
        lang: "ts",
        target: "es2022",
    });

    return code;
}

function inlineTypeScriptRuntime(): Plugin {
    return {
        name: "inline-typescript-runtime",
        enforce: "pre",
        async load(id) {
            const code = await transformRuntimeModule(id);
            if (code === null) return null;
            return `export default ${JSON.stringify(code)};`;
        },
    };
}

export default defineConfig({
    root: resolve(projectRoot, "src"),
    plugins: [
        inlineTypeScriptRuntime(),
        viteSingleFile({
            outputFileName: "Lassolotl.html",
            removeViteModuleLoader: true,
        }),
    ],
    build: {
        outDir: resolve(projectRoot, "dist"),
        emptyOutDir: true,
        target: "es2022",
        assetsInlineLimit: Infinity,
        cssCodeSplit: false,
    },
});
