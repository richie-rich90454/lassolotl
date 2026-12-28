import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
    root: resolve(projectRoot, "src"),
    plugins: [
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
