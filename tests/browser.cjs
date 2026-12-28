// Optional end-to-end checks. Install Playwright and Chromium as described in README.md.
const { chromium } = require("playwright");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");

const root = resolve(__dirname, "..");
const file = pathToFileURL(resolve(root, "dist/Lassolotl.html")).href;
const server = spawn(process.execPath, [resolve(root, "serve.mjs")], {
    env: { ...process.env, PORT: "0" },
    windowsHide: true,
    stdio: ["ignore", "pipe", "inherit"],
});

function preview() {
    return new Promise((done, fail) => {
        let text = "";
        const timeout = setTimeout(() => fail(new Error("Preview did not start.")), 8000);
        server.once("error", fail);
        server.stdout.on("data", (chunk) => {
            text += chunk;
            const url = text.match(/http:\/\/127\.0\.0\.1:\d+\//);
            if (url) {
                clearTimeout(timeout);
                done(url[0]);
            }
        });
    });
}

async function draw(page, phone) {
    const { width, height } = page.viewportSize();
    const radius = Math.min(width, height) * 0.19;
    const point = (n) => [
        width / 2 + radius * Math.cos((Math.PI * n) / 12),
        height * 0.49 + radius * Math.sin((Math.PI * n) / 12),
    ];
    if (phone) {
        const touch = await page.context().newCDPSession(page);
        for (let n = 0; n <= 24; n++) {
            const [x, y] = point(n);
            await touch.send("Input.dispatchTouchEvent", {
                type: n ? "touchMove" : "touchStart",
                touchPoints: [{ x, y, id: 1 }],
            });
        }
        await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await touch.detach();
    } else {
        await page.mouse.move(...point(0));
        await page.mouse.down();
        for (let n = 1; n <= 24; n++) await page.mouse.move(...point(n));
        await page.mouse.up();
    }
}

async function check(browser, url, phone) {
    const standalone = url === file;
    const ctx = await browser.newContext({
        offline: standalone,
        hasTouch: phone,
        viewport: phone ? { width: 390, height: 844 } : { width: 1360, height: 768 },
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on("pageerror", (error) => {
        errors.push(error.message);
        console.error(error.message);
    });
    page.on("request", (req) => {
        if (/^https?:/.test(req.url()) && (standalone || !req.url().startsWith(url))) {
            errors.push("Unexpected external request");
        }
    });
    const click = (action) =>
        page
            .locator('[data-do="' + action + '"]:visible')
            .first()
            .click();
    try {
        await page.goto(url);
        await page.waitForSelector("#laPlay");
        await click("help");
        await click("back");
        await click("friends");
        await click("back");
        await click("play");
        await draw(page, phone);
        await page.waitForFunction(
            () => parseInt(document.getElementById("laScore").textContent, 10) >= 45,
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
        await page.waitForFunction(() =>
            document.getElementById("laClock").textContent.includes("11"),
        );
        await click("pause");
        await click("home");
        await click("free");
        await page.keyboard.press("Space");
        await page.waitForFunction(() =>
            document.getElementById("laClock").textContent.includes("Free"),
        );
        await click("pause");
        await click("retry");
        await page.waitForFunction(() => document.getElementById("laScore").textContent === "0");
        assert.deepEqual(errors, []);
        console.log(
            "Passed",
            standalone ? "offline file" : "editable sources",
            phone ? "touch" : "mouse",
        );
    } finally {
        await ctx.close();
    }
}

(async () => {
    let browser;
    try {
        const url = await preview();
        browser = await chromium.launch({
            headless: true,
            executablePath: process.env.CHROME_PATH || undefined,
        });
        for (const target of [url, file]) {
            for (const phone of [false, true]) await check(browser, target, phone);
        }
    } finally {
        server.kill();
        if (browser) await browser.close();
    }
})().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
