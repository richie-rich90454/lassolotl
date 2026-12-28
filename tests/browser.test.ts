/** Optional end-to-end checks for input, menus, saves, and offline loading. */

import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";

interface RequestLike {
    url(): string;
}

interface CdpSessionLike {
    send(command: string, parameters: Record<string, unknown>): Promise<unknown>;
    detach(): Promise<void>;
}

interface LocatorLike {
    first(): LocatorLike;
    click(): Promise<void>;
    innerText(): Promise<string>;
}

interface PageLike {
    viewportSize(): { width: number; height: number };
    context(): BrowserContextLike;
    setDefaultTimeout(timeout: number): void;
    on(event: "pageerror", listener: (error: Error) => void): void;
    on(event: "request", listener: (request: RequestLike) => void): void;
    locator(selector: string): LocatorLike;
    goto(url: string): Promise<void>;
    waitForSelector(selector: string): Promise<unknown>;
    waitForFunction(predicate: () => boolean): Promise<unknown>;
    reload(): Promise<void>;
    keyboard: { press(key: string): Promise<void> };
    mouse: {
        move(x: number, y: number): Promise<void>;
        down(): Promise<void>;
        up(): Promise<void>;
    };
}

interface BrowserContextLike {
    newPage(): Promise<PageLike>;
    newCDPSession(page: PageLike): Promise<CdpSessionLike>;
    close(): Promise<void>;
}

interface BrowserLike {
    newContext(options: {
        offline: boolean;
        hasTouch: boolean;
        viewport: { width: number; height: number };
    }): Promise<BrowserContextLike>;
    close(): Promise<void>;
}

interface ChromiumLike {
    launch(options: { headless: boolean; executablePath?: string }): Promise<BrowserLike>;
}

const require = createRequire(import.meta.url);
const { chromium } = require("playwright") as { chromium: ChromiumLike };
const projectRoot = resolve(fileURLToPath(new URL(".", import.meta.url)), "..");
const standaloneFile = pathToFileURL(resolve(projectRoot, "dist/Lassolotl.html")).href;
const server = spawn(process.execPath, ["--import", "tsx", resolve(projectRoot, "serve.ts")], {
    env: { ...process.env, PORT: "0" },
    windowsHide: true,
    stdio: ["ignore", "pipe", "inherit"],
});

function waitForPreviewUrl(): Promise<string> {
    return new Promise((resolveUrl, reject) => {
        let output = "";
        const timeout = setTimeout(() => reject(new Error("Preview did not start.")), 8000);

        server.once("error", reject);
        server.stdout?.on("data", (chunk: Buffer | string) => {
            output += chunk;
            const match = output.match(/http:\/\/127\.0\.0\.1:\d+\//);
            if (match) {
                clearTimeout(timeout);
                resolveUrl(match[0]);
            }
        });
    });
}

async function drawLoop(page: PageLike, phone: boolean): Promise<void> {
    const { width, height } = page.viewportSize();
    const radius = Math.min(width, height) * 0.19;
    const pointAt = (step: number): [number, number] => [
        width / 2 + radius * Math.cos((Math.PI * step) / 12),
        height * 0.49 + radius * Math.sin((Math.PI * step) / 12),
    ];

    if (phone) {
        const touch = await page.context().newCDPSession(page);
        for (let step = 0; step <= 24; step++) {
            const [x, y] = pointAt(step);
            await touch.send("Input.dispatchTouchEvent", {
                type: step ? "touchMove" : "touchStart",
                touchPoints: [{ x, y, id: 1 }],
            });
        }
        await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await touch.detach();
    } else {
        await page.mouse.move(...pointAt(0));
        await page.mouse.down();
        for (let step = 1; step <= 24; step++) await page.mouse.move(...pointAt(step));
        await page.mouse.up();
    }
}

async function checkGame(browser: BrowserLike, url: string, phone: boolean): Promise<void> {
    const standalone = url === standaloneFile;
    const context = await browser.newContext({
        offline: standalone,
        hasTouch: phone,
        viewport: phone ? { width: 390, height: 844 } : { width: 1360, height: 768 },
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors: string[] = [];
    page.on("pageerror", (error) => {
        errors.push(error.message);
        console.error(error.message);
    });
    page.on("request", (request) => {
        if (/^https?:/.test(request.url()) && (standalone || !request.url().startsWith(url))) {
            errors.push("Unexpected external request");
        }
    });

    const click = (action: string): Promise<void> =>
        page.locator(`[data-do="${action}"]:visible`).first().click();

    try {
        await page.goto(url);
        await page.waitForSelector("#laPlay");
        await click("help");
        await click("back");
        await click("friends");
        await click("back");
        await click("play");
        await drawLoop(page, phone);
        await page.waitForFunction(
            () => Number(document.getElementById("laScore")?.textContent ?? 0) >= 45,
        );
        await click("pause");
        await click("resume");
        await page.keyboard.press("p");
        await click("home");
        await page.reload();
        await page.waitForSelector("#laPlay");
        assert(
            Number(await page.locator("#laRecord").innerText()) >= 45,
            "Score must survive reload",
        );
        await click("daily");
        await page.keyboard.press("Space");
        await page.waitForFunction(
            () => document.getElementById("laClock")?.textContent?.includes("11") ?? false,
        );
        await click("pause");
        await click("home");
        await click("free");
        await page.keyboard.press("Space");
        await page.waitForFunction(
            () => document.getElementById("laClock")?.textContent?.includes("Free") ?? false,
        );
        await click("pause");
        await click("retry");
        await page.waitForFunction(() => document.getElementById("laScore")?.textContent === "0");
        assert.deepEqual(errors, []);
        console.log(
            "Passed",
            standalone ? "offline file" : "editable sources",
            phone ? "touch" : "mouse",
        );
    } finally {
        await context.close();
    }
}

async function main(): Promise<void> {
    let browser: BrowserLike | undefined;
    try {
        const previewUrl = await waitForPreviewUrl();
        browser = await chromium.launch({
            headless: true,
            executablePath: process.env.CHROME_PATH || undefined,
        });
        for (const target of [previewUrl, standaloneFile]) {
            for (const phone of [false, true]) await checkGame(browser, target, phone);
        }
    } finally {
        server.kill();
        if (browser) await browser.close();
    }
}

main().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
});
