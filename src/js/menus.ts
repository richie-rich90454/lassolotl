/** Scene transitions, score banking, and modal content. */

function scene(which: Exclude<GameState, "loading">): void {
    state = which;
    sceneTime = 0;
    popup = "";
    $("Modal").hidden = true;
    $("Tools").hidden = false;
    $("Home").hidden = which !== "home";
    $("Hud").hidden = which !== "dive";
    $("Help").hidden = which !== "home";
    $("Pause").hidden = which === "home";
    $("Tools").classList.toggle("laPlaying", which === "dive");
    $("Full").hidden =
        which !== "home" || !document.fullscreenEnabled || !gameRoot.requestFullscreen;
    muteUI();
    updateRecord();
    canvas.style.cursor = which === "home" ? "default" : "crosshair";
    const activeElement = document.activeElement as HTMLElement | null;
    if (activeElement?.closest("#lassolotl")) activeElement.blur();
}
function bank(): void {
    if (!game) return;
    stats.stars += game.stars - banked;
    banked = game.stars;
    if (game.mode === "play") stats.high = Math.max(stats.high, game.score);
    if (game.daily) {
        if (stats.day !== runDay) {
            stats.day = runDay;
            stats.daily = 0;
        }
        stats.daily = Math.max(stats.daily, game.score);
    }
    save();
}
function clearEffects(): void {
    ghostReset();
    flyingStars = [];
    texts = [];
    sparks = [];
    waves = [];
    flash = 0;
    shake = 0;
    keyboard = null;
}
function ghostReset(): void {
    ghosts = [];
    tip = "";
    tipTime = 0;
    cancelDraw();
}
function start(mode: GameMode): void {
    if (game) bank();
    clearEffects();
    scene("dive");
    runDay = getLocalDayKey();
    banked = 0;
    starsAtStart = stats.stars;
    highAtStart = mode === "daily" ? (runDay === stats.day ? stats.daily : 0) : stats.high;
    game = new Dive(
        mode,
        mode === "daily" ? runDay : (Math.random() * 2 ** 32) >>> 0,
        viewWidth,
        viewHeight,
        handleGameEvent,
        mode !== "daily" && !stats.learned,
    );
    frameAcc = 0;
    hud();
    splish(4);
}
function home(): void {
    if (game) bank();
    game = null;
    clearEffects();
    scene("home");
}
function btn(action: string, label: string, kind = "laBlue", sign = ""): string {
    return (
        '<button data-do="' +
        action +
        '" class="' +
        kind +
        '">' +
        (sign ? icon(sign as keyof typeof symbols) : "") +
        label +
        "</button>"
    );
}
function row(...items: string[]): string {
    return '<div class="laRow">' + items.join("") + "</div>";
}
function pic(key: AssetName | number): string {
    return '<span data-pic="' + key + '"></span>';
}
let previous: PopupState = "";
function dialog(name: Exclude<PopupState, "">, title: string, inner: string): void {
    previous = popup;
    popup = name;
    cancelDraw();
    keyboard = null;
    $("Modal").hidden = false;
    $("Dialog").innerHTML = '<h2 id="laTitle">' + title + "</h2>" + inner;
    $("Dialog")
        .querySelectorAll<HTMLElement>("[data-pic]")
        .forEach((element) => {
            const key = element.dataset.pic!;
            element.replaceWith(createStamp(isNaN(+key) ? (key as AssetName) : +key, 145));
        });
    for (let item of [$("Tools"), $("Home"), $("Hud")]) item.inert = true;
    $("Dialog").scrollTop = 0;
    $("Dialog").querySelector<HTMLElement>("button:not(:disabled)")?.focus({ preventScroll: true });
}
function closeModal(): void {
    for (let item of [$("Tools"), $("Home"), $("Hud")]) item.inert = false;
    $("Modal").hidden = true;
    $("Dialog").innerHTML = "";
    popup = "";
    last = 0;
}
function pause(): void {
    if (state !== "dive" || popup || game!.over) return;
    bank();
    dialog(
        "pause",
        "Paused",
        "<p>" +
            (game!.free
                ? "Free swim"
                : game!.daily
                  ? "Daily dive · " + game!.turns + " loops left"
                  : "60-second dive") +
            " · " +
            formatNumber(game!.score) +
            " points</p>" +
            btn("resume", "Resume", "laPlay", "play") +
            row(btn("retry", "Restart"), btn("home", "Home")) +
            row(
                btn("help", "How to play", "laBlue", "help"),
                btn(
                    "sound",
                    stats.muted ? "Sound off" : "Sound on",
                    "laBlue",
                    stats.muted ? "mute" : "sound",
                ),
            ),
    );
}
function how(): void {
    dialog(
        "help",
        "How to play",
        row(
            pic("star"),
            "<p><strong>Draw around stars.</strong> Lift to close the loop. Bigger catches score more.</p>",
        ) +
            row(
                pic(stats.skin),
                "<p><strong>Watch your axolotl.</strong> It follows your line for double points. Circle it again to burst nearby stars for triple!</p>",
            ) +
            row(
                pic("puff"),
                "<p><strong>Leave puffers outside.</strong> They spoil the catch. Collect 26 stars for five seconds of double points with no puffers.</p>",
            ) +
            '<p class="laKey">Play for 60 seconds, try 12 loops in Daily dive, or relax in Free swim. Use a finger or mouse, or hold Space and steer with the arrow keys.</p>' +
            row(btn("license", "About and license"), btn("back", "Got it", "laPlay")),
    );
}
function about(): void {
    const license = __lassolotlLicense.replace(
        /[&<>]/g,
        (character: string) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[character]!,
    );
    dialog(
        "license",
        "About Lassolotl",
        "<p>Copyright © 2026 richie-rich90454. Licensed under the GNU Affero General Public License v3.0 only. The game is provided without warranty.</p>" +
            '<details class="laLicense"><summary>Read the full license</summary><pre>' +
            license +
            "</pre></details>" +
            btn("back", "Done", "laPlay"),
    );
}
function buddies(): void {
    let cards = friends
        .map(([n, need], i) => {
            const locked = stats.stars < need;
            return (
                '<button class="laPet" data-do="skin' +
                i +
                '" aria-label="' +
                n +
                (locked ? ", unlock at " + need + " stars" : "") +
                '" aria-pressed="' +
                (i === stats.skin) +
                '" ' +
                (locked ? "disabled" : "") +
                ">" +
                pic(i) +
                (locked ? need + " ★" : n) +
                "</button>"
            );
        })
        .join("");
    dialog(
        "friends",
        "Buddies",
        "<p>" +
            formatNumber(stats.stars) +
            ' stars collected</p><div class="laFriends">' +
            cards +
            '</div><p class="laKey">Stars from every mode unlock new colors. Pick a buddy to take on your next dive.</p>' +
            btn("back", "Done", "laPlay"),
    );
}
function finish(): void {
    cancelDraw();
    bank();
    splish(10);
    const g = game!,
        record = g.score > highAtStart,
        news = friends.filter((p) => p[1] > starsAtStart && p[1] <= stats.stars);
    const next = friends.find((p) => p[1] > stats.stars);
    const title = record
        ? g.daily
            ? "Daily best!"
            : "New best!"
        : g.daily
          ? "Daily dive"
          : "Time’s up!";
    dialog(
        "result",
        title,
        '<div class="laResult">' +
            formatNumber(g.score) +
            "</div><p>" +
            formatNumber(g.stars) +
            " stars · " +
            g.swimCatches +
            " swim catches · " +
            g.bursts +
            " bursts</p>" +
            "<h3>" +
            (!record ? "Best " + formatNumber(Math.max(highAtStart, g.score)) + " · " : "") +
            "Biggest loop · " +
            g.biggest +
            " stars</h3>" +
            (news.length
                ? row(
                      pic(friends.indexOf(news.at(-1)!)),
                      "<p><strong>" +
                          news.map((p) => p[0]).join(" &amp; ") +
                          " unlocked!</strong> Choose a new buddy at home.</p>",
                  )
                : next
                  ? "<p>" +
                    formatNumber(next[1] - stats.stars) +
                    " more stars to unlock " +
                    next[0] +
                    ".</p>"
                  : "<p>Every buddy is yours!</p>") +
            btn("retry", "Play again", "laPlay", "play") +
            row(btn("home", "Home"), btn("copy", "Copy score")),
    );
}
