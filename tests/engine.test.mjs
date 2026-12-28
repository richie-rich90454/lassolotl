import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compileFunction } from "node:vm";

// Exercise the exact source the browser loads, with no browser globals.
const rules = readFileSync(new URL("../src/js/engine.js", import.meta.url), "utf8");
const loadRules = compileFunction(
    rules + "\nreturn { Dive, loopCircle, pointInLoop, pathMetric, along };",
);
const { Dive, loopCircle, pointInLoop, pathMetric, along } = loadRules();
const advance = (game, n) => {
    for (let i = 0; i < n; i++) game.tick(1 / 60, false);
};
const opening = (g) => loopCircle({ x: g.w / 2, y: g.h * 0.49 }, g.unit * 130);

test("A concave loop excludes the notch, in either drawing direction", () => {
    const p = [
        [0, 0],
        [10, 0],
        [10, 5],
        [5, 5],
        [5, 10],
        [0, 10],
    ].map(([x, y]) => ({ x, y }));
    assert(pointInLoop({ x: 3, y: 7 }, p));
    assert(!pointInLoop({ x: 8, y: 7 }, p));
    assert(pointInLoop({ x: 3, y: 7 }, p.reverse()));
});

test("Swimmers advance by distance and wrap around the closing edge", () => {
    const path = pathMetric([
        { x: 0, y: 0 },
        { x: 3, y: 0 },
        { x: 3, y: 4 },
    ]);
    assert.equal(path.len, 12);
    assert.equal(along(path, 0.25).x, 3);
    assert.equal(along(path, 1.5).y, 3);
    assert.equal(along(path, 1).y, 0);
});

test("A first loop scores 45, then a swimmer doubles and a burst triples", () => {
    const g = new Dive("play", 33, 1200, 700, undefined, true);
    advance(g, 120);
    assert.equal(g.time, 60);
    assert.equal(g.cast(opening(g)), "ok");
    assert.equal(g.score, 45);
    const s = g.swimmers[0];
    g.mines = [];
    g.shoal = [];
    g.make(s.x, s.y, "star").age = 1;
    advance(g, 1);
    assert.equal(g.score, 65);
    assert.equal(g.auto, 1);
    g.shoal = [];
    g.make(s.x + 90, s.y, "star").age = 1;
    g.cast(loopCircle(s, 30));
    assert.equal(g.bursts, 1);
    assert.equal(g.mult, 2);
    assert.equal(g.score, 65 + 10 * 3 * 2);
    assert.equal(g.swimmers.length, 0);
});

test("Daily layout is repeatable and only 12 catches or puffer hits spend the budget", () => {
    const g = new Dive("daily", 20261228, 1200, 700);
    assert.deepEqual(g.shoal, new Dive("daily", 20261228, 1200, 700).shoal);
    assert.equal(g.cast(loopCircle({ x: 10, y: 10 }, 16)), "empty");
    assert.equal(g.turns, 12);
    const danger = loopCircle(g.mines[0], 30);
    for (let i = 0; i < 12; i++) assert.equal(g.cast(danger), "fail");
    assert.equal(g.turns, 0);
    assert.equal(g.cast(danger), undefined);
    advance(g, 100);
    assert.equal(g.over, true);
});

test("Star rush temporarily disables puffers and doubles the multiplier", () => {
    const g = new Dive("play", 1, 1200, 700);
    const loop = loopCircle(g.mines[0], 30);
    assert.equal(g.select(loop).bombs.length, 1);
    g.begin();
    g.meter = 26;
    g.checkFever();
    assert.equal(g.fever, 5);
    assert.equal(g.select(loop).bombs.length, 0);
    assert.equal(g.power, 2);
    advance(g, 360);
    assert.equal(g.fever, 0);
    assert.equal(g.power, 1);
    assert.equal(g.select(loopCircle(g.mines[0], 25)).bombs.length, 1);
});

test("Resizing during a swim keeps the path and position finite", () => {
    const g = new Dive("free", 80, 1200, 700, undefined, true);
    g.cast(opening(g));
    advance(g, 30);
    g.moveBoard(700, 1200);
    advance(g, 1);
    const s = g.swimmers[0];
    assert(s.x > 0 && s.x < 700 && s.y > 0 && s.y < 1200 && s.track.len > 0);
});

test("75 simulated rounds cover 5 aspect ratios and all 3 modes", () => {
    let attempts = 0;
    for (const [w, h] of [
        [1240, 700],
        [700, 1250],
        [700, 700],
        [1700, 510],
        [580, 1700],
    ]) {
        for (const mode of ["play", "daily", "free"]) {
            for (let seed = 0; seed < 5; seed++) {
                let ends = 0;
                const g = new Dive(mode, 20260500 + seed, w, h, (name) => {
                    if (name === "end") ends++;
                });
                for (let frame = 0; frame < 60 * 64 && !g.over; frame++) {
                    if (frame % 78 === 0 && g.shoal.length) {
                        const star = g.shoal.find((o) => o.age > 0.1);
                        if (star) g.cast(loopCircle(star, g.unit * 130));
                        attempts++;
                    }
                    g.tick(1 / 60, frame % 78 > 60);
                    assert(Number.isFinite(g.score) && g.score >= 0);
                    assert(g.swimmers.length <= 3 && g.shoal.length <= 24);
                    assert(g.shoal.every((o) => o.x >= 0 && o.x <= w && o.y >= 0 && o.y <= h));
                }
                assert.equal(g.over, mode !== "free");
                assert.equal(ends, mode === "free" ? 0 : 1);
                if (g.daily) assert.equal(g.casts + g.misses, 12);
            }
        }
    }
    assert.equal(attempts, 2750);
});
