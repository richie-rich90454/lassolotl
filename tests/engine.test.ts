/** Deterministic regression tests for the browser’s game rules. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compileFunction } from "node:vm";
import { transformWithOxc } from "vite";

// Strip types just as the browser build does, then exercise the same source without DOM globals.
const source = readFileSync(new URL("../src/js/engine.ts", import.meta.url), "utf8");
const { code: rules } = await transformWithOxc(source, "engine.ts", {
    lang: "ts",
    target: "es2022",
});
const loadRules = compileFunction(
    rules + "\nreturn { Dive, loopCircle, pointInLoop, pathMetric, along };",
);
const {
    Dive: Simulation,
    loopCircle,
    pointInLoop,
    pathMetric,
    along,
} = loadRules() as {
    Dive: new (
        mode: GameMode,
        seed: number,
        width: number,
        height: number,
        emit?: GameEventCallback,
        lesson?: boolean,
    ) => Dive;
    loopCircle: (center: Point, radius: number, pointCount?: number) => Point[];
    pointInLoop: (point: Point, vertices: Point[]) => boolean;
    pathMetric: (points: Point[]) => Track;
    along: (track: Track, progress: number) => Point;
};
const advance = (game: Dive, frameCount: number): void => {
    for (let frameIndex = 0; frameIndex < frameCount; frameIndex++) game.tick(1 / 60, false);
};
const opening = (game: Dive): Point[] =>
    loopCircle({ x: game.width / 2, y: game.height * 0.49 }, game.unit * 130);

test("A concave loop excludes the notch, in either drawing direction", () => {
    const loopPoints: Point[] = [
        [0, 0],
        [10, 0],
        [10, 5],
        [5, 5],
        [5, 10],
        [0, 10],
    ].map(([x, y]) => ({ x, y }));
    assert(pointInLoop({ x: 3, y: 7 }, loopPoints));
    assert(!pointInLoop({ x: 8, y: 7 }, loopPoints));
    assert(pointInLoop({ x: 3, y: 7 }, loopPoints.slice().reverse()));
});

test("Swimmers advance by distance and wrap around the closing edge", () => {
    const swimmerPath = pathMetric([
        { x: 0, y: 0 },
        { x: 3, y: 0 },
        { x: 3, y: 4 },
    ]);
    assert.equal(swimmerPath.length, 12);
    assert.equal(along(swimmerPath, 0.25).x, 3);
    assert.equal(along(swimmerPath, 1.5).y, 3);
    assert.equal(along(swimmerPath, 1).y, 0);
});

test("A first loop scores 45, then a swimmer doubles and a burst triples", () => {
    const game = new Simulation("play", 33, 1200, 700, undefined, true);
    advance(game, 120);
    assert.equal(game.time, 60);
    assert.equal(game.castLoop(opening(game)), "ok");
    assert.equal(game.score, 45);
    const swimmer = game.swimmers[0]!;
    game.mines = [];
    game.shoal = [];
    game.createEntity(swimmer.x, swimmer.y, "star").age = 1;
    advance(game, 1);
    assert.equal(game.score, 65);
    assert.equal(game.swimCatches, 1);
    game.shoal = [];
    game.createEntity(swimmer.x + 90, swimmer.y, "star").age = 1;
    game.castLoop(loopCircle(swimmer, 30));
    assert.equal(game.bursts, 1);
    assert.equal(game.multiplier, 2);
    assert.equal(game.score, 65 + 10 * 3 * 2);
    assert.equal(game.swimmers.length, 0);
});

test("Daily layout is repeatable and only 12 catches or puffer hits spend the budget", () => {
    const game = new Simulation("daily", 20261228, 1200, 700);
    assert.deepEqual(game.shoal, new Simulation("daily", 20261228, 1200, 700).shoal);
    assert.equal(game.castLoop(loopCircle({ x: 10, y: 10 }, 16)), "empty");
    assert.equal(game.turns, 12);
    const dangerLoop = loopCircle(game.mines[0], 30);
    for (let turn = 0; turn < 12; turn++) assert.equal(game.castLoop(dangerLoop), "fail");
    assert.equal(game.turns, 0);
    assert.equal(game.castLoop(dangerLoop), undefined);
    advance(game, 100);
    assert.equal(game.over, true);
});

test("Star rush temporarily disables puffers and doubles the multiplier", () => {
    const game = new Simulation("play", 1, 1200, 700);
    const mineLoop = loopCircle(game.mines[0], 30);
    assert.equal(game.selectTargets(mineLoop).mines.length, 1);
    game.startRound();
    game.meter = 26;
    game.updateStarRush();
    assert.equal(game.fever, 5);
    assert.equal(game.selectTargets(mineLoop).mines.length, 0);
    assert.equal(game.power, 2);
    advance(game, 360);
    assert.equal(game.fever, 0);
    assert.equal(game.power, 1);
    assert.equal(game.selectTargets(loopCircle(game.mines[0], 25)).mines.length, 1);
});

test("Resizing during a swim keeps the path and position finite", () => {
    const game = new Simulation("free", 80, 1200, 700, undefined, true);
    game.castLoop(opening(game));
    advance(game, 30);
    game.moveBoard(700, 1200);
    advance(game, 1);
    const swimmer = game.swimmers[0]!;
    assert(
        swimmer.x > 0 &&
            swimmer.x < 700 &&
            swimmer.y > 0 &&
            swimmer.y < 1200 &&
            swimmer.track.length > 0,
    );
});

test("75 simulated rounds cover 5 aspect ratios and all 3 modes", () => {
    let loopAttempts = 0;
    for (const [width, height] of [
        [1240, 700],
        [700, 1250],
        [700, 700],
        [1700, 510],
        [580, 1700],
    ]) {
        for (const mode of ["play", "daily", "free"] as const) {
            for (let seed = 0; seed < 5; seed++) {
                let endEvents = 0;
                const game = new Simulation(
                    mode,
                    20260500 + seed,
                    width,
                    height,
                    (name: GameEventName) => {
                        if (name === "end") endEvents++;
                    },
                );
                for (let frameIndex = 0; frameIndex < 60 * 64 && !game.over; frameIndex++) {
                    if (frameIndex % 78 === 0 && game.shoal.length) {
                        const star = game.shoal.find((candidate) => candidate.age > 0.1);
                        if (star) game.castLoop(loopCircle(star, game.unit * 130));
                        loopAttempts++;
                    }
                    game.tick(1 / 60, frameIndex % 78 > 60);
                    assert(Number.isFinite(game.score) && game.score >= 0);
                    assert(game.swimmers.length <= 3 && game.shoal.length <= 24);
                    assert(
                        game.shoal.every(
                            (star) =>
                                star.x >= 0 && star.x <= width && star.y >= 0 && star.y <= height,
                        ),
                    );
                }
                assert.equal(game.over, mode !== "free");
                assert.equal(endEvents, mode === "free" ? 0 : 1);
                if (game.daily) assert.equal(game.casts + game.misses, 12);
            }
        }
    }
    assert.equal(loopAttempts, 2750);
});
