/** Pointer, keyboard, button, and page lifecycle input. */

function cancelDraw(): void {
    const id = drawId;
    drawId = null;
    trail = [];
    keys.clear();
    if (typeof id === "number" && canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id);
}
function back(): void {
    if (popup === "help" && state === "dive") {
        closeModal();
        pause();
    } else if (popup === "result") {
        closeModal();
        home();
    } else if (popup) closeModal();
    else if (state === "dive") pause();
}
function act(action: string, el?: HTMLElement | null): void {
    if (state === "loading") return;
    enableAudio();
    if (action !== "sound") bloop(255, 560, 0.093, 0.051);
    if (action === "play" || action === "daily" || action === "free") {
        start(action);
        return;
    }
    switch (action) {
        case "resume":
            closeModal();
            break;
        case "help":
            how();
            break;
        case "license":
            about();
            break;
        case "pause":
            pause();
            break;
        case "home":
            closeModal();
            home();
            break;
        case "retry":
            closeModal();
            start(game!.mode);
            break;
        case "friends":
            buddies();
            break;
        case "back":
            back();
            break;
        case "expand":
            if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
            else
                gameRoot.requestFullscreen().catch(() => {
                    $("Full").hidden = true;
                });
            break;
        case "sound":
            stats.muted = !stats.muted;
            enableAudio();
            muteUI();
            save();
            bloop();
            if (popup === "pause" && el) {
                el.innerHTML =
                    icon(stats.muted ? "mute" : "sound") + (stats.muted ? "Sound off" : "Sound on");
            }
            break;
        case "copy": {
            const actionElement = el!;
            const score =
                "Lassolotl " +
                (game!.daily ? "Daily dive " + runDay : "60s") +
                " • " +
                formatNumber(game!.score) +
                " points • " +
                game!.stars +
                " stars • " +
                game!.bursts +
                " bursts";
            const fallback = () => {
                if (popup !== "result" || !actionElement.isConnected) return;
                const input = document.createElement("input");
                input.value = score;
                input.setAttribute("readonly", "");
                input.setAttribute("aria-label", "Select and copy your score");
                input.style.cssText =
                    "width:57%;height:2.3em;border-radius:8px;color:#082562;background:white;font-size:16px;padding:5px";
                actionElement.replaceWith(input);
                input.select();
            };
            try {
                navigator.clipboard
                    .writeText(score)
                    .then(() => (actionElement.textContent = "Copied!"), fallback);
            } catch {
                fallback();
            }
            break;
        }
        default:
            if (action.startsWith("skin")) {
                let id = +action.slice(4);
                if (friends[id] && stats.stars >= friends[id][1]) {
                    stats.skin = id;
                    save();
                    splish(4);
                    buddies();
                    $("Dialog")
                        .querySelector<HTMLElement>('[data-do="' + action + '"]')
                        ?.focus({ preventScroll: true });
                }
            }
    }
}
gameRoot.addEventListener("click", (e: MouseEvent) => {
    const el = (e.target as Element).closest<HTMLButtonElement>("button[data-do]");
    if (el && !el.disabled && (!popup || $("Dialog").contains(el))) act(el.dataset.do!, el);
});
function point(e: Pick<PointerEvent, "clientX" | "clientY">): Point {
    const b = canvas.getBoundingClientRect();
    return {
        x: clamp(((e.clientX - b.left) * viewWidth) / b.width, -8, viewWidth + 8),
        y: clamp(((e.clientY - b.top) * viewHeight) / b.height, -8, viewHeight + 8),
    };
}
function addPoint(point: Point): void {
    if (!trail.length || dist(trail.at(-1)!, point) > 3.3) trail.push(point);
    if (trail.length > 840) trail = trail.filter((_, index) => index % 2 === 0);
}
function release(): void {
    const drawnPoints = trail;
    cancelDraw();
    if (state === "dive" && !popup && drawnPoints.length) game!.castLoop(drawnPoints);
}
canvas.addEventListener("pointerdown", (e: PointerEvent) => {
    if (popup || drawId !== null || e.button !== 0 || state === "loading") return;
    e.preventDefault();
    enableAudio();
    const p = point(e);
    keyboard = null;
    if (state === "home") {
        scatter(p, 14, ["#fff", "#ffdd5c", "#9df5ff"]);
        ring(p, 71, "#b3ffff");
        splish(3);
        homeBump = 1;
        return;
    }
    if (game!.ending || game!.over) return;
    const pointerId = e.pointerId;
    drawId = pointerId;
    canvas.setPointerCapture(pointerId);
    addPoint(p);
    bloop(210, 372, 0.084, 0.035);
});
canvas.addEventListener("pointermove", (e: PointerEvent) => {
    if (popup) return;
    const p = point(e);
    pointerX = clamp((p.x / viewWidth) * 2 - 1, -1, 1);
    pointerY = clamp((p.y / viewHeight) * 2 - 1, -1, 1);
    if (drawId !== e.pointerId) return;
    e.preventDefault();
    if (e.getCoalescedEvents) {
        for (const m of e.getCoalescedEvents()) addPoint(point(m));
    }
    addPoint(p);
});
canvas.addEventListener("pointerup", (e: PointerEvent) => {
    if (drawId === e.pointerId) {
        addPoint(point(e));
        release();
    }
});
for (const type of ["pointercancel", "lostpointercapture"] as const)
    canvas.addEventListener(type, (e: PointerEvent) => {
        if (drawId === e.pointerId) cancelDraw();
    });
canvas.addEventListener("contextmenu", (e: MouseEvent) => e.preventDefault());
window.addEventListener("keydown", (e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    if (e.altKey || e.ctrlKey || e.metaKey || state === "loading" || target.tagName === "INPUT")
        return;
    if (popup && e.key === "Tab") {
        const items = Array.from(
            $("Dialog").querySelectorAll<HTMLElement>("button:not(:disabled),input"),
        );
        if (items.length) {
            const ix = items.indexOf(document.activeElement as HTMLElement);
            items[(ix + items.length + (e.shiftKey ? -1 : 1)) % items.length].focus();
            e.preventDefault();
        }
        return;
    }
    if (e.code === "Escape" || e.code === "KeyP") {
        if (!e.repeat) back();
        return;
    }
    if (e.code === "KeyM") {
        if (!e.repeat) act("sound", $("Dialog").querySelector<HTMLElement>('[data-do="sound"]'));
        return;
    }
    if (popup) return;
    if (state === "home" && e.code === "Enter" && !e.repeat && !target.closest("button")) {
        act("play");
        return;
    }
    if (state !== "dive" || game!.over || game!.ending || typeof drawId === "number") return;
    if (e.code === "Space" && target.closest("button")) return;
    const supportedCodes: string[] = [
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "KeyA",
        "KeyW",
        "KeyS",
        "KeyD",
        "Space",
    ];
    if (!supportedCodes.includes(e.code)) return;
    e.preventDefault();
    enableAudio();
    if (!keyboard) keyboard = { x: viewWidth / 2, y: viewHeight * 0.49 };
    keys.add(e.code);
    if (e.code === "Space" && !e.repeat) {
        drawId = "key";
        addPoint({ ...keyboard });
    }
});
window.addEventListener("keyup", (e: KeyboardEvent) => {
    keys.delete(e.code);
    if (e.code === "Space" && drawId === "key") {
        if (trail.length === 1) trail = loopCircle(keyboard!, game!.unit * 127);
        release();
    }
});
function keyboardTick(frameDelta: number): void {
    if (!keyboard) return;
    const letterByDirection: Record<"Up" | "Down" | "Left" | "Right", string> = {
        Up: "W",
        Down: "S",
        Left: "A",
        Right: "D",
    };
    const down = (direction: keyof typeof letterByDirection): boolean =>
        keys.has("Arrow" + direction) || keys.has("Key" + letterByDirection[direction]);
    let x = Number(down("Right")) - Number(down("Left")),
        y = Number(down("Down")) - Number(down("Up"));
    const v = (frameDelta * 455) / (Math.hypot(x, y) || 1);
    keyboard.x = clamp(keyboard.x + x * v, 0, viewWidth);
    keyboard.y = clamp(keyboard.y + y * v, 0, viewHeight);
    if (drawId === "key") addPoint({ ...keyboard });
}
function leave(): void {
    if (!popup && state === "dive" && game!.running) pause();
    else cancelDraw();
}
window.addEventListener("blur", leave);
window.addEventListener("pagehide", bank);
document.addEventListener("visibilitychange", () => {
    if (document.hidden) leave();
    last = 0;
});
window.addEventListener("resize", resize);
if (window.ResizeObserver) new ResizeObserver(resize).observe(gameRoot);
