/** Canvas rendering for the live loop, game scene, and HUD. */

function paintLine(selection: GameSelection): void {
    const p = trail[0]!,
        q = trail.at(-1)!,
        bad = selection.mines.length > 0;
    ctx.save();
    path(trail, true);
    ctx.fillStyle = bad ? "#ff567a36" : "#7bffe939";
    ctx.fill("evenodd");
    ctx.setLineDash([7, 10]);
    ctx.lineDashOffset = -elapsedSeconds * 27;
    ctx.beginPath();
    ctx.moveTo(q.x, q.y);
    ctx.lineTo(p.x, p.y);
    line(bad ? "#ff9ab3" : "#fff3aba6", 3);
    ctx.setLineDash([]);
    path(trail);
    line(bad ? "#f9216540" : "#ffcf2b44", 19);
    line(bad ? "#e8355f" : "#f49521", 8);
    line(bad ? "#ff8896" : "#ffef72", 5);
    line("#ffffe3", 2);
    orb(p.x, p.y, 10, "#ffb91c", "#fffde0", 3);
    sprite(bad ? redGlow : starGlow, q.x, q.y, 79);
    orb(q.x, q.y, 8, "#ffffff");
    shine(q.x, q.y, 22);
    const info = bad
        ? "Puffer!"
        : selection.swimmers.length
          ? "Starburst!"
          : selection.stars.length
            ? "×" + selection.stars.length
            : "";
    if (info)
        label(
            info,
            q.x,
            clamp(q.y - 55, 58, viewHeight - 33),
            26,
            bad ? "#ffbeda" : "#fffdb2",
            bad ? "#770433" : "#042a59",
        );
    ctx.restore();
}
function paintGuide(): void {
    const a = game!.unit * 131,
        x = viewWidth / 2,
        y = viewHeight * 0.49,
        t = (elapsedSeconds * 0.44) % 1,
        q = prefersReducedMotion ? 5.75 : Math.min(t * 1.28, 1) * TWO_PI;
    ctx.save();
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.arc(x, y, a, 0, TWO_PI);
    line("#d3fbffab", 3);
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x, y, a, -1.08, q - 1.08);
    line("#f2aa2780", 8);
    line("#fff29e", 4);
    const px = x + a * Math.cos(q - 1.08),
        py = y + a * Math.sin(q - 1.08);
    orb(px, py, 13, "#fbe66160", "#fff", 3);
    orb(px, py, 6, "#fff");
    ctx.restore();
}
function renderGame(): void {
    const g = game!;
    const selection: GameSelection =
        trail.length > 2 ? g.selectTargets(trail) : { stars: [], swimmers: [], mines: [] };
    ctx.save();
    if (shake > 0) {
        ctx.translate(Math.sin(elapsedSeconds * 90) * shake, Math.cos(elapsedSeconds * 65) * shake);
        shake = Math.max(0, shake - frameDelta * 32);
    }
    if (g.fever > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        for (let j = 0; j < 9; j++) {
            const x = (0.5 + 0.55 * Math.cos(j * 2.4 + elapsedSeconds * 0.4)) * viewWidth,
                y = (0.5 + 0.55 * Math.sin(j * 2.4 + elapsedSeconds * 0.4)) * viewHeight;
            ctx.globalAlpha = 0.51;
            sprite(j % 2 ? starGlow : blueGlow, x, y, 490);
        }
        ctx.restore();
    }
    for (const swimmer of g.swimmers) renderTrack(swimmer);
    for (const star of g.shoal) renderBody(star, selection.stars.includes(star), false);
    for (const mine of g.mines)
        renderBody(mine, selection.mines.includes(mine), selection.mines.includes(mine));
    for (const swimmer of g.swimmers) renderPal(swimmer, selection.swimmers.includes(swimmer));
    if (!g.running && !trail.length && g.lesson) paintGuide();
    if (trail.length) paintLine(selection);
    if (keyboard) orb(keyboard.x, keyboard.y, 17, "#fffffd3f", "#fff", 3);
    paintFx(popup ? 0 : frameDelta);
    ctx.restore();
}
function hud(): void {
    const g = game!;
    const remaining = g.daily ? g.turns + " left" : g.free ? "Free swim" : Math.ceil(g.time) + "s";
    if ($("Clock").dataset.reading !== remaining) {
        $("Clock").innerHTML = icon(g.daily ? "calendar" : g.free ? "free" : "clock") + remaining;
        $("Clock").dataset.reading = remaining;
        $("Clock").classList.toggle("urgent", g.daily ? g.turns < 4 : !g.free && g.time <= 10);
    }
    const sc = formatNumber(g.score);
    if ($("Score").textContent !== sc) $("Score").textContent = sc;
    const multiplierText = g.power > 1 ? "×" + g.power : "";
    if ($("Combo").textContent !== multiplierText) $("Combo").textContent = multiplierText;
    const bar = $("Gauge").firstElementChild as HTMLElement;
    bar.style.width = (g.fever ? g.fever / 5 : g.meter / 26) * 100 + "%";
    bar.style.background = g.fever ? "linear-gradient(#b9fffd,#01ebde)" : "";
    let msg = tipTime > 0 ? tip : "";
    if (!g.running)
        msg = trail.length
            ? "Lift to close your loop!"
            : tipTime > 0
              ? tip
              : g.daily
                ? "12 loops today. Circle stars and avoid puffers."
                : g.free
                  ? "No clock. Circle stars and let go."
                  : "Draw around the stars, then let go!";
    if (g.running && !msg && !g.daily && g.chain >= 2 && g.chainTime > 0)
        msg = g.fever
            ? "Star rush!"
            : "Chain ×" + g.multiplier + "  ·  " + Math.ceil(g.chainTime) + "s";
    if (g.ending > 0) msg = "Last swim!";
    if ($("Hint").textContent !== msg) $("Hint").textContent = msg;
}
