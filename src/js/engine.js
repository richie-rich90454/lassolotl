/* Lassolotl · simulation. Pure game rules, no DOM or audio dependency. */
"use strict";
const PI2 = Math.PI * 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function seedstream(seed) {
    return () => {
        seed |= 0;
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
function loopCircle(p, r, n = 42) {
    return Array.from({ length: n }, (_, i) => ({
        x: p.x + Math.cos((i * PI2) / n) * r,
        y: p.y + Math.sin((i * PI2) / n) * r,
    }));
}
function pointInLoop(p, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const a = pts[i],
            b = pts[j];
        if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x)
            inside = !inside;
    }
    return inside;
}
function pathMetric(pts) {
    let lengths = [0];
    for (let i = 0; i < pts.length; i++)
        lengths.push(lengths[i] + dist(pts[i], pts[(i + 1) % pts.length]));
    return { pts, lengths, len: lengths.at(-1) };
}
function along(track, u) {
    const { pts, len, lengths } = track;
    const d = (u - Math.floor(u)) * len;
    let a = 0,
        b = pts.length;
    while (b - a > 1) {
        let h = (a + b) >> 1;
        if (lengths[h] <= d) a = h;
        else b = h;
    }
    const p = pts[a],
        q = pts[b % pts.length],
        f = (d - lengths[a]) / Math.max(0.000001, lengths[b] - lengths[a]);
    return { x: mix(p.x, q.x, f), y: mix(p.y, q.y, f) };
}
class Dive {
    constructor(mode, seed, w, h, emit = () => {}, lesson = false) {
        this.mode = mode;
        this.rng = seedstream(seed);
        this.emit = emit;
        this.w = w;
        this.h = h;
        this.handles = [];
        this.time = 60;
        this.turns = 12;
        this.age = 0;
        this.running = false;
        this.over = false;
        this.ending = 0;
        this.lesson = lesson;
        this.casts = 0;
        this.score = 0;
        this.stars = 0;
        this.biggest = 0;
        this.auto = 0;
        this.bursts = 0;
        this.chain = 0;
        this.chainTime = 0;
        this.mult = 1;
        this.fever = 0;
        this.meter = 0;
        this.misses = 0;
        this.shoal = [];
        this.mines = [];
        this.swimmers = [];
        this.cooloff = 0;
        this.drawHold = 0;
        this.intro();
    }
    get daily() {
        return this.mode === "daily";
    }
    get free() {
        return this.mode === "free";
    }
    get power() {
        return this.mult * (this.fever > 0 ? 2 : 1);
    }
    get unit() {
        return Math.min(1, Math.max(0.72, Math.min(this.h, this.w) / 680));
    }
    get bounds() {
        const m = 52 * this.unit;
        return {
            l: m,
            r: this.w - m,
            t: Math.min(158, this.h * 0.21),
            b: this.h - Math.min(107, this.h * 0.14),
        };
    }
    get difficulty() {
        return this.daily ? (12 - this.turns) / 12 : this.free ? 0.28 : 1 - this.time / 60;
    }
    get goal() {
        return this.fever > 0 ? 22 : 13 + Math.round(this.difficulty * 3);
    }
    get limit() {
        return this.daily ? 3 : this.free ? 2 : Math.min(5, 2 + Math.floor(this.difficulty * 3.7));
    }
    range(a, b) {
        return mix(a, b, this.rng());
    }
    moveBoard(w, h) {
        let sx = w / this.w,
            sy = h / this.h;
        const scale = (p) => {
            p.x *= sx;
            p.y *= sy;
            return p;
        };
        this.w = w;
        this.h = h;
        for (const o of [...this.shoal, ...this.mines]) scale(o);
        for (const s of this.swimmers) {
            s.track = pathMetric(s.track.pts.map(scale));
            Object.assign(s, along(s.track, s.u));
        }
        if (this.lesson && !this.running) this.intro();
    }
    make(x, y, kind, delay = 0) {
        let a = this.rng() * PI2,
            sp = this.range(28, 60) * (kind === "mine" ? 0.68 : 1) * (1 + this.difficulty * 0.48);
        let obj = {
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            kind,
            phase: this.range(0, PI2),
            age: -delay,
        };
        (kind === "mine" ? this.mines : this.shoal).push(obj);
        return obj;
    }
    intro() {
        this.shoal = [];
        this.mines = [];
        const X = this.w / 2,
            Y = this.h * 0.49,
            r = this.unit * 61;
        for (let i = 0; i < 3; i++) {
            const a = (i / 3) * PI2 - 1.57;
            this.make(X + Math.cos(a) * r, Y + Math.sin(a) * r, "star");
        }
        if (!this.lesson) this.populate();
        for (const o of this.shoal) o.age = 0.8;
    }
    populate() {
        const w = this.w,
            h = this.h;
        if (!this.mines.length) {
            const portrait = w < h;
            for (const s of [-1, 1]) {
                let p = this.make(
                    w * (0.5 + s * (portrait ? 0.24 : 0.25)),
                    h * (0.5 + s * (portrait ? 0.24 : 0.14)),
                    "mine",
                );
                p.age = 0.6;
            }
        }
        while (this.shoal.length < this.goal) this.spawn("star", 0.25 * this.rng());
        while (this.mines.length < this.limit) this.spawn("mine");
    }
    spawn(kind, delay = 0.08, near) {
        let pick = null,
            top = -1e9;
        const { l, r, t, b } = this.bounds,
            u = this.unit;
        for (let n = 0; n < 36; n++) {
            const a = this.rng() * PI2,
                rad = this.range(70, 145) * u;
            let p =
                near && n < 15
                    ? {
                          x: clamp(near.x + rad * Math.sin(a), l, r),
                          y: clamp(near.y + rad * Math.cos(a), t, b),
                      }
                    : { x: this.range(l, r), y: this.range(t, b) };
            let space = 1e4;
            for (const v of this.shoal)
                space = Math.min(space, dist(p, v) - (kind === "mine" ? 112 : 73) * u);
            for (const v of this.mines)
                space = Math.min(space, dist(p, v) - (kind === "mine" ? 182 : 105) * u);
            if (space > top) {
                top = space;
                pick = p;
            }
            if (top >= 0) break;
        }
        return this.make(pick.x, pick.y, kind, delay);
    }
    select(pts) {
        const hit = (o) => pointInLoop(o, pts);
        return {
            stars: this.shoal.filter((o) => o.age >= 0.08 && hit(o)),
            bombs: this.fever > 0 ? [] : this.mines.filter((o) => o.age > 0.15 && hit(o)),
            pals: this.swimmers.filter(hit),
        };
    }
    swim(pts, n) {
        const track = pathMetric(pts);
        if (track.len < 8) return;
        if (this.swimmers.length === 3) {
            let old = this.swimmers.shift();
            this.emit("fade", old);
        }
        let s = {
            track,
            u: 0,
            x: pts[0].x,
            y: pts[0].y,
            age: 0,
            duration: 6.8,
            reach: (45 + Math.min(24, n * 5)) * this.unit,
            speed: clamp(track.len / 350, 1.45, 4),
            dir: 1,
            tilt: 0,
        };
        this.swimmers.push(s);
    }
    begin() {
        if (this.running) return;
        this.running = true;
        if (this.lesson) {
            this.lesson = false;
            this.populate();
        }
        this.emit("begin", {});
    }
    collect(stars, factor, label, at) {
        if (!stars.length) return;
        const points = Math.round(10 * stars.length * factor * this.power);
        this.stars += stars.length;
        this.score += points;
        if (!this.fever) this.meter = Math.min(26, this.meter + stars.length);
        this.shoal = this.shoal.filter((o) => !stars.includes(o));
        const loc = at || {
            x: stars.reduce((a, b) => a + b.x, 0) / stars.length,
            y: stars.reduce((a, b) => a + b.y, 0) / stars.length,
        };
        this.emit("catch", { stars, points, label, loc });
    }
    pop(p) {
        this.bursts++;
        const r = Math.min(this.w, this.h) * 0.3;
        const stars = this.shoal.filter((o) => o.age > 0.08 && dist(o, p) <= r);
        this.emit("burst", { x: p.x, y: p.y, r, n: stars.length });
        this.collect(stars, 3, "burst", p);
        this.swimmers = this.swimmers.filter((o) => o !== p);
    }
    cast(path) {
        if (this.over || this.ending || path.length === 0) return;
        this.drawHold = 0;
        const p = path[0],
            short = path.length < 3 || path.every((v) => dist(p, v) < 15);
        const pts = short ? loopCircle(p, 53 * this.unit) : path.map((v) => ({ x: v.x, y: v.y }));
        const { stars, bombs, pals } = this.select(pts);
        if (bombs.length) {
            this.begin();
            this.chain = this.chainTime = 0;
            this.mult = 1;
            this.misses++;
            this.emit("fail", { pts, target: bombs[0] });
            if (this.daily) this.spent();
            return "fail";
        }
        if (!stars.length && !pals.length) {
            this.emit("empty", { pts, target: pts.at(-1) });
            return "empty";
        }
        const first = !this.running;
        this.begin();
        this.casts++;
        this.biggest = Math.max(this.biggest, stars.length);
        this.chain++;
        this.chainTime = 4;
        this.mult = Math.min(5, 1 + Math.floor(this.chain / 2));
        this.emit("loop", { pts, n: stars.length });
        this.collect(stars, 1 + 0.25 * (stars.length - 1), "draw");
        for (const pal of pals) this.pop(pal);
        if (stars.length) this.swim(pts, stars.length);
        if (first && this.swimmers.length) {
            const s = this.swimmers[0];
            const a = along(s.track, 0.58);
            const { l, r, t, b } = this.bounds;
            if (
                a.x > l &&
                a.x < r &&
                a.y > t &&
                a.y < b &&
                this.shoal.every((v) => dist(v, a) > 62)
            ) {
                const o = this.make(a.x, a.y, "star", 0.27);
                o.vx *= 0.28;
                o.vy *= 0.28;
            }
        }
        if (this.daily) this.spent();
        this.checkFever();
        return "ok";
    }
    spent() {
        this.turns--;
        if (this.turns <= 0) this.ending = 1.45;
    }
    checkFever() {
        if (this.meter >= 26 && !this.fever && !this.ending) {
            this.meter = 0;
            this.fever = 5;
            this.emit("fever", {});
            for (let i = 0; i < 8 && this.shoal.length < 21; i++)
                this.spawn("star", this.rng() * 0.42);
        }
    }
    tick(dt, drawing) {
        if (!this.running || this.over) return;
        if (this.ending > 0) {
            this.ending -= dt;
            if (this.ending <= 0) {
                this.over = true;
                this.emit("end", {});
                return;
            }
        }
        if (!this.daily && !this.free) {
            this.time = Math.max(0, this.time - dt);
            if (this.time <= 0) {
                this.over = true;
                this.emit("end", {});
                return;
            }
        }
        this.age += dt;
        this.drawHold = drawing ? this.drawHold + dt : 0;
        const step = dt * (drawing && this.drawHold < 3 ? 0.2 : 1);
        if (!this.daily && this.chainTime > 0) {
            this.chainTime = Math.max(0, this.chainTime - dt);
            if (this.chainTime === 0) {
                this.chain = 0;
                this.mult = 1;
            }
        }
        if (this.fever > 0) {
            this.fever = Math.max(0, this.fever - dt);
            if (!this.fever) {
                for (const o of this.mines) o.age = -0.32;
                this.emit("calm", {});
            }
        }
        const { l, r, t, b } = this.bounds;
        for (const o of [...this.shoal, ...this.mines]) {
            o.age += step;
            if (o.age < 0) continue;
            const a = o.phase + o.age * 1.35;
            o.x += (o.vx + 9 * Math.cos(a)) * step;
            o.y += (o.vy + 11 * Math.sin(a)) * step;
            if (o.x < l || o.x > r) {
                o.vx = o.x < l ? Math.abs(o.vx) : -Math.abs(o.vx);
                o.x = clamp(o.x, l, r);
            }
            if (o.y < t || o.y > b) {
                o.vy = o.y < t ? Math.abs(o.vy) : -Math.abs(o.vy);
                o.y = clamp(o.y, t, b);
            }
        }
        // Keep stars and hazards legible as their paths cross.
        const all = this.fever ? this.shoal : this.shoal.concat(this.mines);
        for (let i = 1; i < all.length; i++)
            for (let j = 0; j < i; j++) {
                let a = all[i],
                    c = all[j],
                    gap = (a.kind === c.kind && a.kind === "star" ? 57 : 84) * this.unit;
                if (
                    a.age < 0 ||
                    c.age < 0 ||
                    Math.abs(a.x - c.x) > gap ||
                    Math.abs(a.y - c.y) > gap
                )
                    continue;
                let d = dist(a, c) || 0.01;
                if (d >= gap) continue;
                const nx = (a.x - c.x) / d,
                    ny = (a.y - c.y) / d,
                    k = (gap - d) * 0.42;
                a.x += nx * k;
                a.y += ny * k;
                c.x -= nx * k;
                c.y -= ny * k;
                const dot = (a.vx - c.vx) * nx + (a.vy - c.vy) * ny;
                if (dot < 0) {
                    a.vx -= dot * nx;
                    a.vy -= dot * ny;
                    c.vx += dot * nx;
                    c.vy += dot * ny;
                }
            }
        for (let i = this.swimmers.length - 1; i >= 0; i--) {
            const s = this.swimmers[i];
            s.age += step;
            if (s.age >= s.duration) {
                this.swimmers.splice(i, 1);
                this.emit("fade", s);
                continue;
            }
            s.u += step / s.speed;
            const pos = along(s.track, s.u),
                aim = along(s.track, s.u + Math.min(0.14, 40 / s.track.len));
            const dx = aim.x - pos.x,
                dy = aim.y - pos.y;
            if (Math.abs(dx) > 6) s.dir = dx > 0 ? -1 : 1;
            s.tilt = mix(s.tilt, clamp((-s.dir * dy) / 47, -0.54, 0.54), Math.min(1, step * 12));
            Object.assign(s, pos);
            const snack = this.shoal.filter((o) => o.age > 0.12 && dist(s, o) < s.reach);
            if (snack.length) {
                this.auto += snack.length;
                this.collect(snack, 2, "swim", s);
            }
        }
        this.checkFever();
        this.cooloff -= step;
        if (this.cooloff <= 0) {
            this.cooloff = 0.32;
            if (this.shoal.length < this.goal) {
                const p = this.spawn("star");
                if (this.shoal.length < this.goal) this.spawn("star", 0.16, p);
                if (this.shoal.length < this.goal - 1) this.spawn("star", 0.25, p);
            }
            if (this.mines.length < this.limit) this.spawn("mine", 0.18);
        }
    }
}
