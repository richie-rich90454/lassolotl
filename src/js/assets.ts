/** Asset loading, local progress, and small markup helpers for the interface. */

const gameRoot = document.getElementById("lassolotl")!,
    $ = (idSuffix: string) => gameRoot.querySelector<HTMLElement>("#la" + idSuffix)!,
    canvas = $("game") as HTMLCanvasElement,
    ctx = canvas.getContext("2d")!;
const prefersReducedMotion =
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
const src = __lassolotlAssets,
    art: Partial<Record<AssetName, HTMLImageElement>> = {},
    petImages: HTMLCanvasElement[] = [];
const favicon = document.createElement("link");
favicon.rel = "icon";
favicon.type = "image/webp";
favicon.href = src.star;
document.head.append(favicon);
const friends: Friend[] = [
    ["Pip", 0, 0],
    ["Mango", 45, 52],
    ["Mint", 130, 171],
    ["Splash", 280, 232],
    ["Lilac", 520, 293],
    ["Sunny", 900, 78],
];
const formatNumber = (value: number) => Math.round(value).toLocaleString("en-US");
function getLocalDayKey(): number {
    const d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}
const defaults = { high: 0, day: 0, daily: 0, stars: 0, skin: 0, muted: false, learned: false };
let stats: PlayerStats = { ...defaults };
try {
    Object.assign(
        stats,
        JSON.parse(localStorage.getItem("lassolotl-1") || "{}") as Partial<PlayerStats>,
    );
} catch {}
const numericStatKeys: (keyof Pick<PlayerStats, "high" | "day" | "daily" | "stars" | "skin">)[] = [
    "high",
    "day",
    "daily",
    "stars",
    "skin",
];
for (const key of numericStatKeys)
    if (!Number.isSafeInteger(stats[key]) || stats[key] < 0) stats[key] = 0;
if (!friends[stats.skin] || stats.stars < friends[stats.skin][1]) stats.skin = 0;
function save(): void {
    try {
        localStorage.setItem("lassolotl-1", JSON.stringify(stats));
    } catch {}
}
function createCanvas(width: number, height: number): HTMLCanvasElement {
    let c = document.createElement("canvas");
    c.width = width;
    c.height = height;
    return c;
}
async function loadArt(): Promise<void> {
    await Promise.all(
        Object.entries(src).map(
            ([key, a]) =>
                new Promise<void>((ok, fail) => {
                    const img = new Image();
                    img.onload = () => {
                        try {
                            art[key as AssetName] = img;
                            ok();
                        } catch (e) {
                            fail(e);
                        }
                    };
                    img.onerror = () => fail(new Error(`Could not load ${key}.`));
                    img.src = a;
                }),
        ),
    );
    for (let j = 0; j < friends.length; j++) {
        const c = createCanvas(180, 144),
            g = c.getContext("2d", { willReadFrequently: true })!;
        g.imageSmoothingQuality = "high";
        g.drawImage(art.pip!, 0, 0, c.width, c.height);
        if (j) {
            const hueAngle = (friends[j][2] / 360) * Math.PI * 2,
                cosine = Math.cos(hueAngle),
                sine = Math.sin(hueAngle);
            const imageData = g.getImageData(0, 0, c.width, c.height),
                pixels = imageData.data;

            // Rotate chroma while leaving dark outlines and transparent pixels untouched.
            for (let pixel = 0; pixel < pixels.length; pixel += 4) {
                const red = pixels[pixel],
                    green = pixels[pixel + 1],
                    blue = pixels[pixel + 2],
                    brightness = (red + green + blue) / 3;
                if (red + green + blue < 139 || pixels[pixel + 3] < 4) continue;
                const neutralChannel = (1 - cosine) * brightness;
                pixels[pixel] = cosine * red + neutralChannel + sine * (blue - green) * 0.57735;
                pixels[pixel + 1] = cosine * green + neutralChannel + sine * (red - blue) * 0.57735;
                pixels[pixel + 2] = cosine * blue + neutralChannel + sine * (green - red) * 0.57735;
            }
            g.putImageData(imageData, 0, 0);
        }
        petImages.push(c);
    }
    const scoreBadge = createStamp("star", 90);
    scoreBadge.style.cssText =
        "position:absolute;left:-4%;top:-7%;height:115%;width:auto;transform:rotate(-12deg)";
    $("Score").parentElement!.prepend(scoreBadge);
}
function createStamp(key: AssetName | number, width = 106): HTMLCanvasElement {
    const image = typeof key === "number" ? petImages[key] : art[key]!,
        c = createCanvas(width, Math.round((width * image.height) / image.width));
    const g = c.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    g.drawImage(image, 0, 0, c.width, c.height);
    return c;
}
const symbols = {
    trophy: '<path fill="#f6a615" stroke="#ffdf58" stroke-width="2" d="M6 6H2Q2 13 8 13M18 6H22Q22 13 16 13"/><path fill="#ffb127" d="M10 12h4v6l4 1v3H6v-3l4-1z"/><path fill="#ffdf4d" d="M5 3h14l-1 6q-1 6-6 7Q7 15 6 9z"/><path d="M5 4h14M8 20h8" stroke="#fff9ad" stroke-width="2" stroke-linecap="round"/><path fill="#f9931d" d="m12 5 1.2 2.7 2.9.2-2.3 2 .6 2.6-2.4-1.4-2.4 1.4.6-2.6-2.3-2 2.9-.2z"/>',
    play: '<path d="M5 4Q5 1 8 2.6L21 10q3 2 0 4L8 21.4Q5 23 5 20z"/>',
    pause: '<rect x="5" y="3" rx="1.5" width="5" height="18"/><rect x="14" y="3" rx="1.5" width="5" height="18"/>',
    sound: '<path d="M1.5 8h4L12 3v18l-6.5-5h-4z"/><path d="M15.5 8q3.5 4 0 8M18.4 4.7q7 7.3 0 14.6" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.4"/>',
    mute: '<path d="M1.5 8h4L12 3v18l-6.5-5h-4z"/><path d="m16 9 6 6m0-6-6 6" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.5"/>',
    help: '<path d="M6.6 8C6 1 19 1.1 17 8q-.5 2-3 3.5-2.5 1.4-2 3.2" stroke="currentColor" fill="none" stroke-width="3.7" stroke-linecap="round"/><circle cx="12" cy="20" r="2.1"/>',
    expand: '<path d="M4 9V4h5M15 4h5v5m0 6v5h-5m-6 0H4v-5" stroke="currentColor" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
    free: '<path d="M12 12C3 0-2 17 6.5 17c4.1 0 7-10 11-10 7 0 5 20-5.5 5Z" stroke="currentColor" fill="none" stroke-width="3.3"/>',
    calendar:
        '<rect x="2" y="4" width="20" height="18" rx="4" fill="#fffad9"/><path fill="#ff5c72" d="M2 9V7q0-3 4-3h12q4 0 4 3v2z"/><path d="M7 2v4m10-4v4" stroke="#ffe27a" stroke-width="2.6" stroke-linecap="round"/><path fill="#ff9f18" d="m12 10 1.6 3.1 3.5.5-2.6 2.5.6 3.4-3.1-1.7-3.1 1.7.6-3.4-2.6-2.5 3.5-.5z"/>',
    palette:
        '<path d="M12 2a10 10 0 1 0 0 20q3.5-.1 2.3-3c-1-2.4.2-3.2 3.6-3.2C25 15.8 23 2 12 2" fill="#fff2cc"/><circle cx="7" cy="9" r="2.2" fill="#ff536f"/><circle cx="12" cy="6.4" r="2" fill="#ffb000"/><circle cx="17.2" cy="9" r="2" fill="#62d229"/><circle cx="6.3" cy="14.8" r="2.2" fill="#0dc8fc"/>',
    clock: '<circle cx="12" cy="13.5" r="8.4" stroke="currentColor" stroke-width="2.7" fill="none"/><path d="M10 2h4m-2 7v5l3 1.5" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" fill="none"/>',
};
function svg(key: keyof typeof symbols): string {
    return (
        '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">' + symbols[key] + "</svg>"
    );
}
function icon(key: keyof typeof symbols): string {
    return "<i>" + svg(key) + "</i>";
}
gameRoot.querySelectorAll<HTMLElement>("[data-icon]").forEach((element) => {
    const key = element.dataset.icon as keyof typeof symbols;
    element.innerHTML = svg(key);
});
function muteUI() {
    $("Audio").innerHTML = icon(stats.muted ? "mute" : "sound");
    $("Audio").setAttribute("aria-label", stats.muted ? "Sound on" : "Mute sound");
}
