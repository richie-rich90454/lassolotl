function sprite(img, x, y, w, angle = 0, dir = 1, h = (w * img.height) / img.width) {
    ctx.save();
    ctx.translate(x, y);
    if (angle) ctx.rotate(angle);
    if (dir < 0) ctx.scale(-1, 1);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
}
function shine(x, y, r, col = "#fff", a = 1, ang = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.globalAlpha *= clamp(a, 0, 1);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.11, -r * 0.1, r * 0.78, 0);
    ctx.quadraticCurveTo(r * 0.13, r * 0.1, 0, r);
    ctx.quadraticCurveTo(-r * 0.13, r * 0.1, -r * 0.78, 0);
    ctx.quadraticCurveTo(-r * 0.11, -r * 0.1, 0, -r);
    ctx.fill();
    ctx.restore();
}
function orb(x, y, r, fill, stroke, l = 1) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, PI2);
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
    }
    if (stroke) {
        ctx.lineWidth = l;
        ctx.strokeStyle = stroke;
        ctx.stroke();
    }
}
function bubble(x, y, r, a) {
    ctx.save();
    ctx.globalAlpha *= a;
    if (r < 3) {
        orb(x, y, r, "#aafaffbb");
        ctx.restore();
        return;
    }
    orb(x, y, r, "#75eaff10", "#aeffffaa", Math.max(1, r * 0.075));
    ctx.beginPath();
    ctx.arc(x, y, r * 0.8, -2.56, -1.5);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = r * 0.15;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, r * 0.82, 0.35, 1.6);
    ctx.strokeStyle = "#6feaff";
    ctx.lineWidth = r * 0.093;
    ctx.stroke();
    orb(x - 0.15 * r, y - 0.55 * r, 0.09 * r, "white");
    ctx.restore();
}
function path(pts, close = false) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    if (close) ctx.closePath();
}
function line(col, w) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.stroke();
}
function label(txt, x, y, size = 28, col = "#fff", outer = "#05285e") {
    ctx.save();
    ctx.font = "1000 " + size + 'px "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const l = ctx.measureText(txt).width / 2 + 5;
    x = clamp(x, l, W - l);
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(3, size * 0.21);
    ctx.strokeStyle = outer;
    ctx.strokeText(txt, x, y + size * 0.065);
    ctx.strokeText(txt, x, y);
    ctx.fillStyle = col;
    ctx.fillText(txt, x, y);
    ctx.restore();
}
function paintSea() {
    ctx.drawImage(water, 0, 0, W, H);
    let t = reduced ? 0 : clock;
    ctx.save();
    if (state === "dive") {
        ctx.fillStyle = game.fever > 0 ? "#3320707d" : "#0019474f";
        ctx.fillRect(0, 0, W, H);
    }
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < 6; i++) {
        const x = W * (0.28 + 0.084 * i) + Math.sin(t * 0.29 + i) * 0.012 * W,
            d = (i - 2.1) * 0.096 * W + W * 0.04 * Math.sin(t * 0.3 + i * 0.4);
        const g = ctx.createLinearGradient(0, 0, 0, H * 0.79);
        g.addColorStop(0, "#a7ffff1d");
        g.addColorStop(1, "#7affff00");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 0.036 * W, 0);
        ctx.lineTo(x + d + W * 0.13, H * 0.82);
        ctx.lineTo(x + d - W * 0.01, H * 0.82);
        ctx.fill();
    }
    ctx.restore();
    ctx.save();
    ctx.fillStyle = "#042f72";
    ctx.globalAlpha = state === "home" ? 0.24 : 0.15;
    for (const f of fish)
        for (let i = 0; i < 8; i++) {
            let x = (((f.x + f.v * t) % 1) * 1.35 - 0.16) * W + (i % 3) * 29 + Math.sin(i * 5) * 26;
            if (f.dir < 0) x = W - x;
            let y = (f.y + 0.018 * Math.sin(1.25 * t + i * 0.4)) * H + Math.cos(i * 11) * 25;
            let size = (5 + (i % 4) * 1.7) * f.size;
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(f.dir * size, size);
            ctx.rotate(Math.sin(t * 1.1 + i) * 0.1);
            ctx.beginPath();
            ctx.moveTo(1, 0);
            ctx.quadraticCurveTo(0.19, -0.72, -0.75, -0.06);
            ctx.lineTo(-1.25, -0.45);
            ctx.lineTo(-1.26, 0.42);
            ctx.lineTo(-0.73, 0.09);
            ctx.quadraticCurveTo(0.2, 0.65, 1, 0);
            ctx.fill();
            ctx.restore();
        }
    ctx.restore();
    for (let o of world) {
        const x = o.x * W + Math.sin(t * 1.6 + o.ph) * 8,
            y = (1 - ((o.y + t * o.v) % 1)) * (H + 45) - 20;
        const a = (0.42 + Math.sin(t + o.ph) * 0.18) * (state === "dive" ? 0.43 : 1);
        bubble(x, y, o.size, a);
    }
}
function homeStar(x, y, w, angle) {
    sprite(starGlow, x, y, w * 2.38);
    sprite(art.star, x, y, w, angle);
    shine(
        x - w * 0.36,
        y - w * 0.23,
        w * 0.15,
        "#ffffde",
        0.74 + Math.sin(clock * 3 + x) * 0.24,
        0.17,
    );
}
function paintHome() {
    const { x, y, logoWidth, a, b, pw, tall } = homeLayout;
    const t = reduced ? 0 : clock;
    const f = Math.sin(t * 1.68),
        s = Math.cos(t * 1.15);
    const dx = reduced ? 0 : mx * 6,
        dy = reduced ? 0 : my * 4;
    const xx = a + dx + 5 * s,
        yy = b + pw * 0.024 * f + dy;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.69;
    sprite(blueGlow, xx, yy, pw * 1.75);
    ctx.restore();
    function streak(start, end, alpha, thick, off = 0) {
        ctx.save();
        ctx.translate(xx, yy);
        ctx.rotate(-0.37);
        const u = pw * 0.584,
            v = pw * (0.297 + off);
        ctx.beginPath();
        ctx.ellipse(0, 0, u, v, 0, start, end);
        let g = ctx.createLinearGradient(-u, v, u, -v);
        g.addColorStop(0, "#fff1ab00");
        g.addColorStop(0.28, "#ffef91");
        g.addColorStop(0.53, "#fffddf");
        g.addColorStop(0.91, "#ffdb56cd");
        g.addColorStop(1, "#fff99705");
        ctx.globalAlpha = alpha;
        line("#ffbc3133", thick * 4);
        line(g, thick);
        ctx.restore();
    }
    streak(0.05, PI2 - 0.01, 0.58, 2.8);
    for (let i = 0; i < 14; i++) {
        const k = i * 3.07 + t * 0.23;
        const xx1 = xx + pw * (0.48 + 0.12 * Math.cos(i)) * Math.cos(k),
            yy1 = yy + pw * 0.4 * Math.sin(k);
        bubble(xx1, yy1, pw * (0.009 + 0.012 * (i % 3)), 0.68);
    }
    ctx.save();
    ctx.shadowColor = "#00266266";
    ctx.shadowBlur = 14 * unit * px;
    ctx.shadowOffsetY = pw * 0.036 * unit * px;
    if (stats.skin && "filter" in ctx) ctx.filter = "hue-rotate(" + friends[stats.skin][2] + "deg)";
    sprite(art.pip, xx, yy, pw * (1 + homeBump * 0.081), -0.092 + 0.037 * s);
    ctx.restore();
    streak(0.36, 2.26, 0.93, 3.7);
    streak(0.34, 2.31, 0.5, 1.5, 0.027);
    for (let i = 0; i < 29; i++) {
        let r = ((i * 0.391 + t * 0.183) % 2.08) + 0.16,
            ox = pw * 0.584 * Math.cos(r),
            oy = pw * (0.303 + 0.03 * Math.sin(i * 7)) * Math.sin(r);
        let angle = 0.37;
        let a = xx + ox * Math.cos(angle) + oy * Math.sin(angle),
            b = yy - ox * Math.sin(angle) + oy * Math.cos(angle);
        shine(
            a,
            b,
            (i % 5 === 1 ? 0.022 : 0.009) * pw,
            "#fff49a",
            0.3 + 0.65 * Math.cos(i + t * 2.3) ** 2,
            0.28,
        );
    }
    homeStar(xx - pw * 0.416, yy + pw * 0.282, pw * 0.165, -0.31 - 0.09 * f);
    homeStar(xx + pw * 0.411, yy + pw * 0.102, pw * 0.135, 0.24 + 0.08 * s);
    if (!tall) homeStar(xx - pw * 0.332, yy - pw * 0.353, pw * 0.12, 0.23 - 0.11 * f);
    ctx.save();
    ctx.shadowColor = "#02205877";
    ctx.shadowBlur = 13 * unit * px;
    ctx.shadowOffsetY = 8 * unit * px;
    sprite(art.type, x - dx * 0.23, y - dy * 0.3 + (reduced ? 0 : 3 * s), logoWidth, -0.044);
    ctx.restore();
    for (let i = 0; i < 4; i++) {
        let u = [-0.42, 0.27, -0.21, 0.42][i],
            v = [-0.099, -0.113, 0.065, 0.04][i];
        shine(
            x + logoWidth * u,
            y + logoWidth * v,
            logoWidth * 0.027,
            "#fff",
            Math.pow(0.5 + 0.5 * Math.sin(t * 2 + i * 1.7), 5),
            0.22,
        );
    }
}
function renderBody(o, selected, harm) {
    if (o.age < 0) return;
    const danger = o.kind === "mine",
        u = game.unit,
        age = Math.min(1, o.age / 0.32);
    const scale = age >= 1 ? 1 : 1 - (1 - age) ** 3 + Math.sin(age * Math.PI) * 0.19;
    if (scale < 0.005) return;
    const t = reduced ? 0 : clock * 1.84 + o.phase;
    let r =
        u * (danger ? 43 : 30) * scale * (1 + 0.036 * Math.sin(t * 1.3)) * (selected ? 1.13 : 1);
    ctx.save();
    ctx.translate(o.x, o.y);
    if (danger && game.fever > 0) {
        if (game.fever > 1.4) {
            ctx.restore();
            return;
        }
        ctx.globalAlpha = 0.3;
        orb(0, 0, r, "#fb9aff33", "#ffffff77", 2);
        r *= 0.74;
    }
    if (selected) {
        sprite(harm ? redGlow : blueGlow, 0, 0, r * 4.95);
        orb(0, 0, r * 1.13, harm ? "#ff58674d" : "#64fffd55", harm ? "#ff7e85" : "#f2ffff", 3.4);
    }
    if (!danger) {
        sprite(starGlow, 0, 0, r * 4.05);
        sprite(art.star, 0, 0, r * 2.07, 0.14 * Math.sin(t));
        shine(
            -r * 0.78,
            -r * 0.36,
            0.28 * r,
            "#fffce1",
            Math.pow(0.5 + 0.5 * Math.sin(t * 2.5), 3),
        );
    } else {
        sprite(redGlow, 0, 0, r * 2.76);
        sprite(art.puff, 0, 0, r * 2.15, 0.09 * Math.sin(t));
        if (harm) label("!", 0, -r * 1.43, 31, "#fff3b5", "#940943");
    }
    ctx.restore();
}
function renderPal(s, selected) {
    const v = game.unit,
        opacity = Math.min(1, (s.duration - s.age) * 1.6, s.age * 5 + 0.35),
        n = clock * 5 + s.track.len;
    let size = 105 * v * (reduced ? 1 : 1 + 0.034 * Math.sin(n));
    ctx.save();
    ctx.globalAlpha = opacity;
    if (selected) {
        orb(s.x, s.y, size * 0.59, "#ff8db63f", "#ffdeea", 3.5);
        size *= 1.08;
    }
    sprite(blueGlow, s.x, s.y, size * 1.67);
    sprite(petImages[stats.skin], s.x, s.y, size, s.tilt + 0.03 * Math.sin(n), s.dir);
    for (let j = 0; j < 3; j++) {
        const f = (n * 0.19 + j / 3) % 1;
        bubble(
            s.x + s.dir * size * (0.31 + f * 0.3),
            s.y - size * f * 0.53,
            size * (0.019 + f * 0.034),
            1 - f,
        );
    }
    ctx.restore();
}
function renderTrack(s) {
    ctx.save();
    ctx.globalAlpha = clamp(s.duration - s.age, 0, 1);
    path(s.track.pts, true);
    line("#10255c46", 5);
    line("#affaff99", 2.1);
    const tail = [s];
    for (let i = 1; i < 15; i++) tail.push(along(s.track, s.u - i * 0.012));
    path(tail);
    line("#77fff133", 13);
    line("#beffffba", 4.5);
    ctx.restore();
}
