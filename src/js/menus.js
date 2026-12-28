function scene(which) {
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
    $("Full").hidden = which !== "home" || !document.fullscreenEnabled || !root.requestFullscreen;
    muteUI();
    updateRecord();
    canvas.style.cursor = which === "home" ? "default" : "crosshair";
    if (document.activeElement?.closest?.("#lassolotl")) document.activeElement.blur();
}
function bank() {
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
function clearEffects() {
    ghostReset();
    fly = [];
    texts = [];
    sparks = [];
    waves = [];
    flash = 0;
    shake = 0;
    keyboard = null;
}
function ghostReset() {
    ghosts = [];
    tip = "";
    tipTime = 0;
    cancelDraw();
}
function start(mode) {
    if (game) bank();
    clearEffects();
    scene("dive");
    runDay = dateKey();
    banked = 0;
    starsAtStart = stats.stars;
    highAtStart = mode === "daily" ? (runDay === stats.day ? stats.daily : 0) : stats.high;
    game = new Dive(
        mode,
        mode === "daily" ? runDay : (Math.random() * 2 ** 32) >>> 0,
        W,
        H,
        event,
        mode !== "daily" && !stats.learned,
    );
    frameAcc = 0;
    hud();
    splish(4);
}
function home() {
    if (game) bank();
    game = null;
    clearEffects();
    scene("home");
}
function btn(action, label, kind = "laBlue", sign = "") {
    return (
        '<button data-do="' +
        action +
        '" class="' +
        kind +
        '">' +
        (sign ? icon(sign) : "") +
        label +
        "</button>"
    );
}
function row(...items) {
    return '<div class="laRow">' + items.join("") + "</div>";
}
function pic(k) {
    return '<span data-pic="' + k + '"></span>';
}
let previous = "";
function dialog(name, title, inner) {
    previous = popup;
    popup = name;
    cancelDraw();
    keyboard = null;
    $("Modal").hidden = false;
    $("Dialog").innerHTML = '<h2 id="laTitle">' + title + "</h2>" + inner;
    $("Dialog")
        .querySelectorAll("[data-pic]")
        .forEach((e) => {
            let k = e.dataset.pic;
            e.replaceWith(stamp(isNaN(+k) ? k : +k, 145));
        });
    for (let item of [$("Tools"), $("Home"), $("Hud")]) item.inert = true;
    $("Dialog").scrollTop = 0;
    $("Dialog").querySelector("button:not(:disabled)")?.focus({ preventScroll: true });
}
function closeModal() {
    for (let item of [$("Tools"), $("Home"), $("Hud")]) item.inert = false;
    $("Modal").hidden = true;
    $("Dialog").innerHTML = "";
    popup = "";
    last = 0;
}
function pause() {
    if (state !== "dive" || popup || game.over) return;
    bank();
    dialog(
        "pause",
        "Paused",
        "<p>" +
            (game.free
                ? "Free swim"
                : game.daily
                  ? "Daily dive · " + game.turns + " loops left"
                  : "60-second dive") +
            " · " +
            fmt(game.score) +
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
function how() {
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
function about() {
    const license = __lassolotlLicense.replace(
        /[&<>]/g,
        (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c],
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
function buddies() {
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
            fmt(stats.stars) +
            ' stars collected</p><div class="laFriends">' +
            cards +
            '</div><p class="laKey">Stars from every mode unlock new colors. Pick a buddy to take on your next dive.</p>' +
            btn("back", "Done", "laPlay"),
    );
}
function finish() {
    cancelDraw();
    bank();
    splish(10);
    const g = game,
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
            fmt(g.score) +
            "</div><p>" +
            fmt(g.stars) +
            " stars · " +
            g.auto +
            " swim catches · " +
            g.bursts +
            " bursts</p>" +
            "<h3>" +
            (!record ? "Best " + fmt(Math.max(highAtStart, g.score)) + " · " : "") +
            "Biggest loop · " +
            g.biggest +
            " stars</h3>" +
            (news.length
                ? row(
                      pic(friends.indexOf(news.at(-1))),
                      "<p><strong>" +
                          news.map((p) => p[0]).join(" &amp; ") +
                          " unlocked!</strong> Choose a new buddy at home.</p>",
                  )
                : next
                  ? "<p>" +
                    fmt(next[1] - stats.stars) +
                    " more stars to unlock " +
                    next[0] +
                    ".</p>"
                  : "<p>Every buddy is yours!</p>") +
            btn("retry", "Play again", "laPlay", "play") +
            row(btn("home", "Home"), btn("copy", "Copy score")),
    );
}
