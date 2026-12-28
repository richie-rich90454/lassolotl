function cancelDraw() {
    const id = drawId;
    drawId = null;
    trail = [];
    keys.clear();
    if (typeof id === "number" && canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id);
}
function back() {
    if (popup === "help" && state === "dive") {
        closeModal();
        pause();
    } else if (popup === "result") {
        closeModal();
        home();
    } else if (popup) closeModal();
    else if (state === "dive") pause();
}
function act(action, el) {
    if (state === "loading") return;
    enableAudio();
    if (action !== "sound") bloop(255, 560, 0.093, 0.051);
    if (["play", "daily", "free"].includes(action)) {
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
            start(game.mode);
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
                root.requestFullscreen().catch(() => {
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
            const score =
                "Lassolotl " +
                (game.daily ? "Daily dive " + runDay : "60s") +
                " • " +
                fmt(game.score) +
                " points • " +
                game.stars +
                " stars • " +
                game.bursts +
                " bursts";
            const fallback = () => {
                if (popup !== "result" || !el.isConnected) return;
                const input = document.createElement("input");
                input.value = score;
                input.setAttribute("readonly", "");
                input.setAttribute("aria-label", "Select and copy your score");
                input.style.cssText =
                    "width:57%;height:2.3em;border-radius:8px;color:#082562;background:white;font-size:16px;padding:5px";
                el.replaceWith(input);
                input.select();
            };
            try {
                navigator.clipboard
                    .writeText(score)
                    .then(() => (el.textContent = "Copied!"), fallback);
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
                        .querySelector('[data-do="' + action + '"]')
                        ?.focus({ preventScroll: true });
                }
            }
    }
}
root.addEventListener("click", (e) => {
    const el = e.target.closest("button[data-do]");
    if (el && !el.disabled && (!popup || $("Dialog").contains(el))) act(el.dataset.do, el);
});
function point(e) {
    const b = canvas.getBoundingClientRect();
    return {
        x: clamp(((e.clientX - b.left) * W) / b.width, -8, W + 8),
        y: clamp(((e.clientY - b.top) * H) / b.height, -8, H + 8),
    };
}
function addPoint(p) {
    if (!trail.length || dist(trail.at(-1), p) > 3.3) trail.push(p);
    if (trail.length > 840) trail = trail.filter((p, i) => i % 2 === 0);
}
function release() {
    const pts = trail;
    cancelDraw();
    if (state === "dive" && !popup && pts.length) game.cast(pts);
}
canvas.addEventListener("pointerdown", (e) => {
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
    if (game.ending || game.over) return;
    drawId = e.pointerId;
    canvas.setPointerCapture(drawId);
    addPoint(p);
    bloop(210, 372, 0.084, 0.035);
});
canvas.addEventListener("pointermove", (e) => {
    if (popup) return;
    const p = point(e);
    mx = clamp((p.x / W) * 2 - 1, -1, 1);
    my = clamp((p.y / H) * 2 - 1, -1, 1);
    if (drawId !== e.pointerId) return;
    e.preventDefault();
    if (e.getCoalescedEvents) {
        for (const m of e.getCoalescedEvents()) addPoint(point(m));
    }
    addPoint(p);
});
canvas.addEventListener("pointerup", (e) => {
    if (drawId === e.pointerId) {
        addPoint(point(e));
        release();
    }
});
for (const type of ["pointercancel", "lostpointercapture"])
    canvas.addEventListener(type, (e) => {
        if (drawId === e.pointerId) cancelDraw();
    });
canvas.addEventListener("contextmenu", (e) => e.preventDefault());
window.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || state === "loading" || e.target.tagName === "INPUT")
        return;
    if (popup && e.key === "Tab") {
        let items = Array.from($("Dialog").querySelectorAll("button:not(:disabled),input"));
        if (items.length) {
            const ix = items.indexOf(document.activeElement);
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
        if (!e.repeat) act("sound", $("Dialog").querySelector('[data-do="sound"]'));
        return;
    }
    if (popup) return;
    if (state === "home" && e.code === "Enter" && !e.repeat && !e.target.closest("button")) {
        act("play");
        return;
    }
    if (state !== "dive" || game.over || game.ending || typeof drawId === "number") return;
    if (e.code === "Space" && e.target.closest("button")) return;
    if (
        ![
            "ArrowUp",
            "ArrowDown",
            "ArrowLeft",
            "ArrowRight",
            "KeyA",
            "KeyW",
            "KeyS",
            "KeyD",
            "Space",
        ].includes(e.code)
    )
        return;
    e.preventDefault();
    enableAudio();
    if (!keyboard) keyboard = { x: W / 2, y: H * 0.49 };
    keys.add(e.code);
    if (e.code === "Space" && !e.repeat) {
        drawId = "key";
        addPoint({ ...keyboard });
    }
});
window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
    if (e.code === "Space" && drawId === "key") {
        if (trail.length === 1) trail = loopCircle(keyboard, game.unit * 127);
        release();
    }
});
function keyboardTick(dt) {
    if (!keyboard) return;
    const down = (k) =>
        keys.has("Arrow" + k) || keys.has("Key" + { Up: "W", Down: "S", Left: "A", Right: "D" }[k]);
    let x = Number(down("Right")) - Number(down("Left")),
        y = Number(down("Down")) - Number(down("Up"));
    const v = (dt * 455) / (Math.hypot(x, y) || 1);
    keyboard.x = clamp(keyboard.x + x * v, 0, W);
    keyboard.y = clamp(keyboard.y + y * v, 0, H);
    if (drawId === "key") addPoint({ ...keyboard });
}
function leave() {
    if (!popup && state === "dive" && game.running) pause();
    else cancelDraw();
}
window.addEventListener("blur", leave);
window.addEventListener("pagehide", bank);
document.addEventListener("visibilitychange", () => {
    if (document.hidden) leave();
    last = 0;
});
window.addEventListener("resize", resize);
if (window.ResizeObserver) new ResizeObserver(resize).observe(root);
