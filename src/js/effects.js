function scatter(p, n, palette = ["#fffdda", "#ffe562", "#ffae2d", "#fff"]) {
    if (reduced) return;
    for (let i = 0; i < n && sparks.length < 230; i++) {
        const a = rr() * PI2,
            v = rr() * 198 + 26;
        sparks.push({
            x: p.x,
            y: p.y,
            vx: Math.sin(a) * v,
            vy: Math.cos(a) * v,
            r: rr() * 11 + 3,
            life: rr() * 0.46 + 0.34,
            age: 0,
            color: palette[i % palette.length],
            type: i % 4,
        });
    }
}
function ring(p, r, col, d = 0.52) {
    waves.push({ x: p.x, y: p.y, r, col, d, age: 0 });
}
function floatText(p, s, c, size = 29, offset = 0) {
    texts.push({ x: p.x, y: p.y - 36 - offset, s, col: c, size, age: 0 });
    if (texts.length > 12) texts.shift();
}
function hint(s, d = 2.8) {
    tip = s;
    tipTime = d;
}
function event(name, o) {
    const g = game;
    switch (name) {
        case "begin":
            tutorialAt = 0;
            if (!stats.learned) {
                stats.learned = true;
                save();
            }
            break;
        case "loop":
            ghosts.push({ pts: o.pts, age: 0, bad: false });
            splish(2 + Math.min(o.n, 5));

            if (g.casts === 1) hint("Circle your swimmer for a starburst!", 4.65);
            else if (g.casts === 3 && !g.bursts) hint("Leave spiky puffers outside the loop.", 3.3);
            else if (g.casts > 3) hint("", 0);
            break;
        case "catch": {
            for (const star of o.stars) {
                scatter(star, 9);
                ring(star, 53, "#ffe889", 0.39);
                if (!reduced) fly.push({ x: star.x, y: star.y, age: -rr() * 0.09 });
            }
            const auto = o.label === "swim",
                burst = o.label === "burst";
            const msg = (auto ? "Swim " : burst ? "Burst " : "") + "+" + fmt(o.points);
            floatText(
                o.loc,
                msg,
                auto ? "#a1ffff" : burst ? "#ffc5e2" : "#fff581",
                auto ? 25 : 32,
                burst ? 36 : 0,
            );
            if (!auto && !burst && o.stars.length >= 4)
                floatText(o.loc, o.stars.length + " stars!", "#fff", 28, 43);
            if (auto) bloop(490, 1420, 0.14, 0.037);
            break;
        }
        case "burst":
            ring(o, o.r, "#ffb7ea", 0.63);
            ring(o, o.r * 0.92, "#fffad2", 0.55);
            scatter(o, 26, ["#ff91c9", "#ffdded", "#fff", "#8ff9ff"]);
            if (!o.n) floatText(o, "Pop!", "#f9bbff", 31);
            bloop(185, 43, 0.23, 0.12);
            splish(7);
            if (!reduced) shake = 3;
            if (g.bursts === 1) hint("Starburst! Nearby stars pay triple.", 2.6);
            break;
        case "fade":
            scatter(o, 7, ["#91fff7", "#fff"]);
            break;
        case "fail":
            ghosts.push({ pts: o.pts, age: 0, bad: true });
            ring(o.target, 127, "#ff6376");
            flash = 0.23;
            if (!reduced) shake = 8;
            bloop(190, 45, 0.28, 0.094, 0, "triangle");
            hint(g.daily ? "Puffer! One loop spent." : "Puffer! Keep spikes outside.", 2.1);
            break;
        case "empty":
            ghosts.push({ pts: o.pts, age: 0, bad: false });
            bloop(220, 125, 0.1, 0.035);
            hint("Draw a loop around a star.", 1.7);
            break;
        case "fever":
            flash = 0.39;
            splish(11);
            hint("Star rush! Double points, no puffers!", 3);
            scatter({ x: W / 2, y: H * 0.3 }, 34);
            break;
        case "calm":
            hint("Puffers are back!", 1.65);
            break;
        case "end":
            finish();
            break;
    }
}
function paintFx(t) {
    for (const g of ghosts) {
        g.age += t;
        ctx.save();
        ctx.globalAlpha = clamp(1 - g.age / 0.39, 0, 1);
        path(g.pts, true);
        ctx.fillStyle = g.bad ? "#ff364c50" : "#8cfff332";
        ctx.fill("evenodd");
        line(g.bad ? "#ff91a2" : "#fff7aa", 5);
        ctx.restore();
    }
    ghosts = ghosts.filter((g) => g.age < 0.39);
    for (const w of waves) {
        const k = clamp((w.age += t) / w.d, 0, 1),
            r = w.r * (1 - (1 - k) ** 3);
        ctx.save();
        ctx.globalAlpha = (1 - k) * 0.85;
        orb(w.x, w.y, r, null, w.col, 2 + 7 * (1 - k));
        ctx.restore();
    }
    waves = waves.filter((w) => w.age < w.d);
    for (const s of sparks) {
        const k = (s.age += t) / s.life;
        s.vy += 95 * t;
        s.x += s.vx * t;
        s.y += s.vy * t;
        if (s.type === 1) bubble(s.x, s.y, s.r * 0.54, Math.max(0, 1 - k));
        else shine(s.x, s.y, s.r * (1 - k * 0.66), s.color, 1 - k * 0.92, k * 1.8);
    }
    sparks = sparks.filter((s) => s.age < s.life);
    for (const f of fly) {
        let k = clamp((f.age += t) / 0.52, 0, 1),
            j = k * k;
        const x = mix(f.x, 51, j),
            y = mix(f.y, 51, j) - Math.sin(k * Math.PI) * 84;
        sprite(art.star, x, y, 31 * (1 - j), k * PI2);
    }
    fly = fly.filter((f) => f.age < 0.52);
    for (let l of texts) {
        let k = clamp((l.age += t) / 0.97, 0, 1);
        ctx.save();
        ctx.globalAlpha = Math.min((1 - k) * 3.1, 1);
        label(
            l.s,
            l.x,
            Math.max(98, l.y - k * 68),
            l.size * (1 + Math.sin(Math.min(k * 4, 1) * Math.PI) * 0.14),
            l.col,
        );
        ctx.restore();
    }
    texts = texts.filter((l) => l.age < 0.97);
    if (flash > 0) {
        ctx.fillStyle = game?.fever ? "#ffe99a" : "#ff5a72";
        ctx.globalAlpha = flash * 0.36;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
        flash = Math.max(0, flash - t);
    }
}
