/** Shared frame state, reef scenery, and responsive canvas sizing. */

let viewWidth = 1080,
    viewHeight = 690,
    viewScale = 1,
    pixelRatio = 1,
    elapsedSeconds = 0,
    frameDelta = 0;
let state: GameState = "loading",
    popup: PopupState = "",
    game: Dive | null = null,
    sceneTime = 0,
    last = 0,
    frameAcc = 0,
    trail: Point[] = [],
    drawId: number | "key" | null = null,
    keyboard: Point | null = null,
    keys: Set<string> = new Set(),
    repeatDelay = 0;
let homeLayout: HomeLayout = {
        logoX: 0,
        logoY: 0,
        logoWidth: 0,
        petX: 0,
        petY: 0,
        petWidth: 0,
        tall: false,
    },
    pointerX = 0,
    pointerY = 0,
    hasPointer = false,
    tip = "",
    tipTime = 0,
    tutorialAt = 0,
    flash = 0,
    shake = 0,
    banked = 0,
    runDay = 0,
    highAtStart = 0,
    starsAtStart = 0;
let backgroundBubbles: WorldBubble[] = [],
    sparks: Spark[] = [],
    texts: FloatingText[] = [],
    waves: Wave[] = [],
    ghosts: Ghost[] = [],
    flyingStars: FlyingStar[] = [],
    fish: Fish[] = [],
    introMotion = 0,
    starGlow: HTMLCanvasElement,
    blueGlow: HTMLCanvasElement,
    redGlow: HTMLCanvasElement,
    water: HTMLCanvasElement | null = null,
    homeBump = 0;
const sceneRandom = createSeededRandom(4252);
for (let i = 0; i < 74; i++)
    backgroundBubbles.push({
        x: sceneRandom(),
        y: sceneRandom(),
        size: 1 + sceneRandom() ** 3 * 10,
        speed: 0.016 + 0.047 * sceneRandom(),
        phase: sceneRandom() * TWO_PI,
    });
for (let i = 0; i < 3; i++)
    fish.push({
        x: sceneRandom(),
        y: 0.22 + sceneRandom() * 0.49,
        size: sceneRandom() * 1.3 + 0.55,
        speed: 0.013 + sceneRandom() * 0.017,
        direction: i % 2 ? -1 : 1,
    });
function glow(rgb: string): HTMLCanvasElement {
    const glowCanvas = createCanvas(136, 136),
        context = glowCanvas.getContext("2d")!,
        gradient = context.createRadialGradient(68, 68, 4, 68, 68, 68);
    for (const [stop, alpha] of [
        [0, 0.9],
        [0.32, 0.47],
        [0.66, 0.12],
        [1, 0],
    ])
        gradient.addColorStop(stop, "rgba(" + rgb + "," + alpha + ")");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 136, 136);
    return glowCanvas;
}
starGlow = glow("255,200,33");
blueGlow = glow("65,247,255");
redGlow = glow("255,75,102");
function resize(): void {
    const w = Math.max(1, gameRoot.clientWidth),
        h = Math.max(1, gameRoot.clientHeight);
    if (w < 10 || h < 10) return;
    // Work in a capped logical coordinate space so layout stays stable on large screens.
    viewScale = Math.min(w, h) / 700;
    viewScale = Math.max(viewScale, Math.max(w, h) / 1700);
    viewWidth = w / viewScale;
    viewHeight = h / viewScale;
    // Keep the backing store sharp without allowing oversized high-DPI canvases.
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3900000 / (w * h)));
    canvas.width = Math.round(w * pixelRatio);
    canvas.height = Math.round(h * pixelRatio);
    ctx.setTransform(canvas.width / viewWidth, 0, 0, canvas.height / viewHeight, 0, 0);
    if (game) {
        game.moveBoard(viewWidth, viewHeight);
        keyboard = null;
        cancelDraw();
    }
    // Separate portrait and near-square layouts keep the logo and buddy clear of controls.
    const tall = viewWidth < viewHeight,
        ratio = viewWidth / viewHeight;
    let logoX = tall ? viewWidth * 0.5 : viewWidth * 0.313,
        logoY = tall ? viewHeight * 0.236 : viewHeight * 0.338;
    let logoWidth = tall
        ? Math.min(viewWidth * 0.864, viewHeight * 0.474)
        : Math.min(viewWidth * 0.512, viewHeight * 0.94);
    let petX = tall ? viewWidth * 0.526 : viewWidth * 0.749,
        petY = tall ? viewHeight * 0.476 : viewHeight * 0.498;
    let petWidth = tall
        ? Math.min(viewWidth * 0.655, viewHeight * 0.37)
        : Math.min(viewWidth * 0.433, viewHeight * 0.83);
    let menuY = tall ? 0.753 : 0.651;
    if (tall && ratio > 0.77) {
        logoY = viewHeight * 0.226;
        logoWidth = viewHeight * 0.43;
        petWidth = viewHeight * 0.345;
        petY = viewHeight * 0.45;
        menuY = 0.724;
    }
    if (!tall && ratio < 1.23) {
        logoWidth = viewWidth * 0.54;
        logoX = viewWidth * 0.327;
        petWidth = viewWidth * 0.426;
        petX = viewWidth * 0.765;
    }
    homeLayout = { logoX, logoY, logoWidth, petX, petY, petWidth, tall };
    gameRoot.style.setProperty("--mx", (logoX / viewWidth) * 100 + "%");
    gameRoot.style.setProperty("--my", menuY * 100 + "%");
    if (!art.lagoon) return;
    water = createCanvas(canvas.width, canvas.height);
    const bg = water.getContext("2d")!;
    bg.imageSmoothingQuality = "high";
    const src = art.lagoon,
        fr = src.width / src.height;
    const bw = Math.max(w, Math.min(h * fr, w * 1.48)),
        bh = Math.max(h, Math.min(w / fr, h * 1.23));
    bg.drawImage(
        src,
        ((w - bw) * pixelRatio) / 2,
        ((h - bh) * pixelRatio) / 2,
        bw * pixelRatio,
        bh * pixelRatio,
    );
    const v = bg.createRadialGradient(
        water.width / 2,
        water.height * 0.36,
        water.height * 0.16,
        water.width / 2,
        water.height * 0.39,
        Math.hypot(water.width, water.height) * 0.57,
    );
    v.addColorStop(0, "#001c5a00");
    v.addColorStop(0.65, "#0014420b");
    v.addColorStop(1, "#00184166");
    bg.fillStyle = v;
    bg.fillRect(0, 0, water.width, water.height);
}
function updateRecord(): void {
    $("Record").textContent = formatNumber(stats.high);
}
