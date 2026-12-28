function frame(ms) {
    dt = last ? clamp((ms - last) * 0.001, 0, 0.12) : 0;
    last = ms;
    now = ms * 0.001;
    if (!popup) {
        clock += dt;
        tipTime -= dt;
        sceneTime += dt;
        homeBump = Math.max(0, homeBump - 3.2 * dt);
        if (state === "dive") {
            keyboardTick(dt);
            frameAcc += dt;
            while (frameAcc >= 1 / 60) {
                game.tick(1 / 60, trail.length > 0);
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
            paintFx(popup ? 0 : dt);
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
