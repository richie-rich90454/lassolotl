/** Main animation loop; simulation steps stay fixed while drawing follows display frames. */

function frame(ms: number): void {
    frameDelta = last ? clamp((ms - last) * 0.001, 0, 0.12) : 0;
    last = ms;
    if (!popup) {
        elapsedSeconds += frameDelta;
        tipTime -= frameDelta;
        sceneTime += frameDelta;
        homeBump = Math.max(0, homeBump - 3.2 * frameDelta);
        if (state === "dive") {
            keyboardTick(frameDelta);
            frameAcc += frameDelta;
            while (frameAcc >= 1 / 60) {
                game!.tick(1 / 60, trail.length > 0);
                frameAcc -= 1 / 60;
            }
        }
    }
    if (water) {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        paintSea();
        if (state === "home") {
            paintHome();
            paintFx(popup ? 0 : frameDelta);
        } else if (state === "dive") {
            renderGame();
            hud();
        }
    }
    requestAnimationFrame(frame);
}
loadArt()
    .then(() => {
        resize();
        $("Loading").hidden = true;
        home();
        requestAnimationFrame(frame);
    })
    .catch(() => {
        $("Loading").textContent = "The reef could not load. Reopen the game to try again.";
    });
