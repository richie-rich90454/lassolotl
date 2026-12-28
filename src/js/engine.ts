/**
 * Lassolotl simulation rules.
 *
 * This file deliberately has no DOM or audio dependency so the same rules can
 * run in the browser and in the Node simulation checks.
 */
"use strict";
const TWO_PI = Math.PI * 2;
const clamp = (value: number, min: number, max: number): number =>
    Math.max(min, Math.min(max, value));
const mix = (start: number, end: number, amount: number): number => start + (end - start) * amount;
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

// A seeded stream makes a daily board identical for everyone on the same date.
function createSeededRandom(seed: number): () => number {
    return () => {
        seed |= 0;
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
function loopCircle(center: Point, radius: number, pointCount = 42): Point[] {
    return Array.from({ length: pointCount }, (_, index) => ({
        x: center.x + Math.cos((index * TWO_PI) / pointCount) * radius,
        y: center.y + Math.sin((index * TWO_PI) / pointCount) * radius,
    }));
}

// Ray casting works for both convex and concave player-drawn paths.
function pointInLoop(point: Point, vertices: Point[]): boolean {
    let inside = false;
    for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
        const current = vertices[i],
            previous = vertices[j];
        if (
            current.y > point.y !== previous.y > point.y &&
            point.x <
                ((previous.x - current.x) * (point.y - current.y)) / (previous.y - current.y) +
                    current.x
        )
            inside = !inside;
    }
    return inside;
}

function pathMetric(points: Point[]): Track {
    const lengths: number[] = [0];
    for (let i = 0; i < points.length; i++)
        lengths.push(lengths[i] + dist(points[i], points[(i + 1) % points.length]));
    return { points, lengths, length: lengths.at(-1)! };
}

function along(track: Track, progress: number): Point {
    const { points, length, lengths } = track;
    const distanceAlongPath = (progress - Math.floor(progress)) * length;
    let lower = 0,
        upper = points.length;

    // Binary search keeps point lookup fast even for long hand-drawn loops.
    while (upper - lower > 1) {
        const middle = (lower + upper) >> 1;
        if (lengths[middle] <= distanceAlongPath) lower = middle;
        else upper = middle;
    }
    const start = points[lower],
        end = points[upper % points.length],
        segmentLength = Math.max(0.000001, lengths[upper] - lengths[lower]),
        amount = (distanceAlongPath - lengths[lower]) / segmentLength;
    return { x: mix(start.x, end.x, amount), y: mix(start.y, end.y, amount) };
}

class Dive {
    declare mode: GameMode;
    declare rng: () => number;
    declare emit: GameEventCallback;
    declare width: number;
    declare height: number;
    declare time: number;
    declare turns: number;
    declare age: number;
    declare running: boolean;
    declare over: boolean;
    declare ending: number;
    declare lesson: boolean;
    declare casts: number;
    declare score: number;
    declare stars: number;
    declare biggest: number;
    declare swimCatches: number;
    declare bursts: number;
    declare chain: number;
    declare chainTime: number;
    declare multiplier: number;
    declare fever: number;
    declare meter: number;
    declare misses: number;
    declare shoal: Entity[];
    declare mines: Entity[];
    declare swimmers: Swimmer[];
    declare spawnCooldown: number;
    declare drawHold: number;

    constructor(
        mode: GameMode,
        seed: number,
        width: number,
        height: number,
        emit: GameEventCallback = () => {},
        lesson = false,
    ) {
        this.mode = mode;
        this.rng = createSeededRandom(seed);
        this.emit = emit;
        this.width = width;
        this.height = height;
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
        this.swimCatches = 0;
        this.bursts = 0;
        this.chain = 0;
        this.chainTime = 0;
        this.multiplier = 1;
        this.fever = 0;
        this.meter = 0;
        this.misses = 0;
        this.shoal = [] as Entity[];
        this.mines = [] as Entity[];
        this.swimmers = [] as Swimmer[];
        this.spawnCooldown = 0;
        this.drawHold = 0;
        this.intro();
    }
    get daily(): boolean {
        return this.mode === "daily";
    }
    get free(): boolean {
        return this.mode === "free";
    }
    get power(): number {
        return this.multiplier * (this.fever > 0 ? 2 : 1);
    }
    get unit(): number {
        return Math.min(1, Math.max(0.72, Math.min(this.height, this.width) / 680));
    }
    get bounds(): Bounds {
        const m = 52 * this.unit;
        return {
            left: m,
            right: this.width - m,
            top: Math.min(158, this.height * 0.21),
            bottom: this.height - Math.min(107, this.height * 0.14),
        };
    }
    get difficulty(): number {
        return this.daily ? (12 - this.turns) / 12 : this.free ? 0.28 : 1 - this.time / 60;
    }
    get goal(): number {
        return this.fever > 0 ? 22 : 13 + Math.round(this.difficulty * 3);
    }
    get limit(): number {
        return this.daily ? 3 : this.free ? 2 : Math.min(5, 2 + Math.floor(this.difficulty * 3.7));
    }
    range(min: number, max: number): number {
        return mix(min, max, this.rng());
    }
    // Keep every entity and path point at the same relative position after resize.
    moveBoard(width: number, height: number): void {
        const scaleX = width / this.width,
            scaleY = height / this.height;
        const scalePoint = (point: Point): Point => {
            point.x *= scaleX;
            point.y *= scaleY;
            return point;
        };
        this.width = width;
        this.height = height;
        for (const entity of [...this.shoal, ...this.mines]) scalePoint(entity);
        for (const swimmer of this.swimmers) {
            swimmer.track = pathMetric(swimmer.track.points.map(scalePoint));
            Object.assign(swimmer, along(swimmer.track, swimmer.progress));
        }
        if (this.lesson && !this.running) this.intro();
    }
    createEntity(x: number, y: number, kind: EntityKind, delay = 0): Entity {
        const angle = this.rng() * TWO_PI,
            speed =
                this.range(28, 60) * (kind === "mine" ? 0.68 : 1) * (1 + this.difficulty * 0.48);
        const entity: Entity = {
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            kind,
            phase: this.range(0, TWO_PI),
            age: -delay,
        };
        (kind === "mine" ? this.mines : this.shoal).push(entity);
        return entity;
    }
    intro() {
        this.shoal = [];
        this.mines = [];
        const centerX = this.width / 2,
            centerY = this.height * 0.49,
            radius = this.unit * 61;
        for (let i = 0; i < 3; i++) {
            const angle = (i / 3) * TWO_PI - 1.57;
            this.createEntity(
                centerX + Math.cos(angle) * radius,
                centerY + Math.sin(angle) * radius,
                "star",
            );
        }
        if (!this.lesson) this.populate();
        for (const star of this.shoal) star.age = 0.8;
    }
    populate() {
        const width = this.width,
            height = this.height;
        if (!this.mines.length) {
            const portrait = width < height;
            for (const side of [-1, 1]) {
                const mine = this.createEntity(
                    width * (0.5 + side * (portrait ? 0.24 : 0.25)),
                    height * (0.5 + side * (portrait ? 0.24 : 0.14)),
                    "mine",
                );
                mine.age = 0.6;
            }
        }
        while (this.shoal.length < this.goal) this.spawnEntity("star", 0.25 * this.rng());
        while (this.mines.length < this.limit) this.spawnEntity("mine");
    }
    spawnEntity(kind: EntityKind, delay = 0.08, near?: Point): Entity {
        let bestPoint: Point | null = null,
            bestClearance = -1e9;
        const { left, right, top, bottom } = this.bounds,
            scale = this.unit;
        // Prefer the first candidate with enough clearance; otherwise keep the best one.
        for (let n = 0; n < 36; n++) {
            const angle = this.rng() * TWO_PI,
                radius = this.range(70, 145) * scale;
            const candidate =
                near && n < 15
                    ? {
                          x: clamp(near.x + radius * Math.sin(angle), left, right),
                          y: clamp(near.y + radius * Math.cos(angle), top, bottom),
                      }
                    : { x: this.range(left, right), y: this.range(top, bottom) };
            let clearance = 1e4;
            for (const star of this.shoal)
                clearance = Math.min(
                    clearance,
                    dist(candidate, star) - (kind === "mine" ? 112 : 73) * scale,
                );
            for (const mine of this.mines)
                clearance = Math.min(
                    clearance,
                    dist(candidate, mine) - (kind === "mine" ? 182 : 105) * scale,
                );
            if (clearance > bestClearance) {
                bestClearance = clearance;
                bestPoint = candidate;
            }
            if (bestClearance >= 0) break;
        }
        return this.createEntity(bestPoint!.x, bestPoint!.y, kind, delay);
    }
    selectTargets(loopPoints: Point[]): GameSelection {
        const isInsideLoop = (point: Point) => pointInLoop(point, loopPoints);
        return {
            stars: this.shoal.filter((star) => star.age >= 0.08 && isInsideLoop(star)),
            mines:
                this.fever > 0
                    ? []
                    : this.mines.filter((mine) => mine.age > 0.15 && isInsideLoop(mine)),
            swimmers: this.swimmers.filter(isInsideLoop),
        };
    }
    createSwimmer(loopPoints: Point[], starCount: number): void {
        const track = pathMetric(loopPoints);
        if (track.length < 8) return;
        if (this.swimmers.length === 3) {
            const old = this.swimmers.shift()!;
            this.emit("fade", old);
        }
        const swimmer: Swimmer = {
            track,
            progress: 0,
            x: loopPoints[0].x,
            y: loopPoints[0].y,
            age: 0,
            duration: 6.8,
            reach: (45 + Math.min(24, starCount * 5)) * this.unit,
            speed: clamp(track.length / 350, 1.45, 4),
            direction: 1,
            tilt: 0,
        };
        this.swimmers.push(swimmer);
    }
    startRound(): void {
        if (this.running) return;
        this.running = true;
        if (this.lesson) {
            this.lesson = false;
            this.populate();
        }
        this.emit("begin", {});
    }
    collectStars(
        stars: Entity[],
        pointMultiplier: number,
        source: CatchSource,
        locationOverride?: Point,
    ): void {
        if (!stars.length) return;
        const points = Math.round(10 * stars.length * pointMultiplier * this.power);
        this.stars += stars.length;
        this.score += points;
        if (!this.fever) this.meter = Math.min(26, this.meter + stars.length);
        this.shoal = this.shoal.filter((star) => !stars.includes(star));
        const location = locationOverride || {
            x: stars.reduce((total, star) => total + star.x, 0) / stars.length,
            y: stars.reduce((total, star) => total + star.y, 0) / stars.length,
        };
        this.emit("catch", { stars, score: points, source, location });
    }
    burstSwimmer(swimmer: Swimmer): void {
        this.bursts++;
        const radius = Math.min(this.width, this.height) * 0.3;
        const stars = this.shoal.filter((star) => star.age > 0.08 && dist(star, swimmer) <= radius);
        this.emit("burst", {
            x: swimmer.x,
            y: swimmer.y,
            radius,
            starCount: stars.length,
        });
        this.collectStars(stars, 3, "burst", swimmer);
        this.swimmers = this.swimmers.filter((candidate) => candidate !== swimmer);
    }
    castLoop(drawnPath: Point[]): "fail" | "empty" | "ok" | undefined {
        if (this.over || this.ending || drawnPath.length === 0) return;
        this.drawHold = 0;
        const startPoint = drawnPath[0]!,
            isTap =
                drawnPath.length < 3 || drawnPath.every((point) => dist(startPoint, point) < 15);
        const loopPoints = isTap
            ? loopCircle(startPoint, 53 * this.unit)
            : drawnPath.map((point) => ({ x: point.x, y: point.y }));
        const { stars, mines, swimmers } = this.selectTargets(loopPoints);
        if (mines.length) {
            this.startRound();
            this.chain = this.chainTime = 0;
            this.multiplier = 1;
            this.misses++;
            this.emit("fail", { pathPoints: loopPoints, target: mines[0] });
            if (this.daily) this.spendDailyTurn();
            return "fail";
        }
        if (!stars.length && !swimmers.length) {
            this.emit("empty", { pathPoints: loopPoints, target: loopPoints.at(-1)! });
            return "empty";
        }
        const isFirstScoringCast = !this.running;
        this.startRound();
        this.casts++;
        this.biggest = Math.max(this.biggest, stars.length);
        this.chain++;
        this.chainTime = 4;
        this.multiplier = Math.min(5, 1 + Math.floor(this.chain / 2));
        this.emit("loop", { pathPoints: loopPoints, starCount: stars.length });
        this.collectStars(stars, 1 + 0.25 * (stars.length - 1), "draw");
        for (const swimmer of swimmers) this.burstSwimmer(swimmer);
        if (stars.length) this.createSwimmer(loopPoints, stars.length);
        if (isFirstScoringCast && this.swimmers.length) {
            const swimmer = this.swimmers[0];
            const bonusPoint = along(swimmer.track, 0.58);
            const { left, right, top, bottom } = this.bounds;
            if (
                bonusPoint.x > left &&
                bonusPoint.x < right &&
                bonusPoint.y > top &&
                bonusPoint.y < bottom &&
                this.shoal.every((star) => dist(star, bonusPoint) > 62)
            ) {
                const bonusStar = this.createEntity(bonusPoint.x, bonusPoint.y, "star", 0.27);
                bonusStar.vx *= 0.28;
                bonusStar.vy *= 0.28;
            }
        }
        if (this.daily) this.spendDailyTurn();
        this.updateStarRush();
        return "ok";
    }
    spendDailyTurn(): void {
        this.turns--;
        if (this.turns <= 0) this.ending = 1.45;
    }
    updateStarRush(): void {
        if (this.meter >= 26 && !this.fever && !this.ending) {
            this.meter = 0;
            this.fever = 5;
            this.emit("fever", {});
            for (let i = 0; i < 8 && this.shoal.length < 21; i++)
                this.spawnEntity("star", this.rng() * 0.42);
        }
    }
    tick(frameDelta: number, drawing: boolean): void {
        if (!this.running || this.over) return;
        if (this.ending > 0) {
            this.ending -= frameDelta;
            if (this.ending <= 0) {
                this.over = true;
                this.emit("end", {});
                return;
            }
        }
        if (!this.daily && !this.free) {
            this.time = Math.max(0, this.time - frameDelta);
            if (this.time <= 0) {
                this.over = true;
                this.emit("end", {});
                return;
            }
        }
        this.age += frameDelta;
        this.drawHold = drawing ? this.drawHold + frameDelta : 0;
        // Holding a long loop slows the world, but the real round clock keeps moving.
        const step = frameDelta * (drawing && this.drawHold < 3 ? 0.2 : 1);
        if (!this.daily && this.chainTime > 0) {
            this.chainTime = Math.max(0, this.chainTime - frameDelta);
            if (this.chainTime === 0) {
                this.chain = 0;
                this.multiplier = 1;
            }
        }
        if (this.fever > 0) {
            this.fever = Math.max(0, this.fever - frameDelta);
            if (!this.fever) {
                for (const mine of this.mines) mine.age = -0.32;
                this.emit("calm", {});
            }
        }
        const { left, right, top, bottom } = this.bounds;
        for (const entity of [...this.shoal, ...this.mines]) {
            entity.age += step;
            if (entity.age < 0) continue;
            const driftAngle = entity.phase + entity.age * 1.35;
            entity.x += (entity.vx + 9 * Math.cos(driftAngle)) * step;
            entity.y += (entity.vy + 11 * Math.sin(driftAngle)) * step;
            if (entity.x < left || entity.x > right) {
                entity.vx = entity.x < left ? Math.abs(entity.vx) : -Math.abs(entity.vx);
                entity.x = clamp(entity.x, left, right);
            }
            if (entity.y < top || entity.y > bottom) {
                entity.vy = entity.y < top ? Math.abs(entity.vy) : -Math.abs(entity.vy);
                entity.y = clamp(entity.y, top, bottom);
            }
        }
        // Push nearby entities apart and remove only velocity toward each other.
        const all = this.fever ? this.shoal : this.shoal.concat(this.mines);
        for (let i = 1; i < all.length; i++)
            for (let j = 0; j < i; j++) {
                const firstEntity = all[i],
                    secondEntity = all[j],
                    gap =
                        (firstEntity.kind === secondEntity.kind && firstEntity.kind === "star"
                            ? 57
                            : 84) * this.unit;
                if (
                    firstEntity.age < 0 ||
                    secondEntity.age < 0 ||
                    Math.abs(firstEntity.x - secondEntity.x) > gap ||
                    Math.abs(firstEntity.y - secondEntity.y) > gap
                )
                    continue;
                const distance = dist(firstEntity, secondEntity) || 0.01;
                if (distance >= gap) continue;
                const normalX = (firstEntity.x - secondEntity.x) / distance,
                    normalY = (firstEntity.y - secondEntity.y) / distance,
                    separation = (gap - distance) * 0.42;
                firstEntity.x += normalX * separation;
                firstEntity.y += normalY * separation;
                secondEntity.x -= normalX * separation;
                secondEntity.y -= normalY * separation;
                const closingVelocity =
                    (firstEntity.vx - secondEntity.vx) * normalX +
                    (firstEntity.vy - secondEntity.vy) * normalY;
                if (closingVelocity < 0) {
                    firstEntity.vx -= closingVelocity * normalX;
                    firstEntity.vy -= closingVelocity * normalY;
                    secondEntity.vx += closingVelocity * normalX;
                    secondEntity.vy += closingVelocity * normalY;
                }
            }
        for (let i = this.swimmers.length - 1; i >= 0; i--) {
            const swimmer = this.swimmers[i];
            swimmer.age += step;
            if (swimmer.age >= swimmer.duration) {
                this.swimmers.splice(i, 1);
                this.emit("fade", swimmer);
                continue;
            }
            swimmer.progress += step / swimmer.speed;
            const position = along(swimmer.track, swimmer.progress),
                aim = along(
                    swimmer.track,
                    swimmer.progress + Math.min(0.14, 40 / swimmer.track.length),
                );
            const dx = aim.x - position.x,
                dy = aim.y - position.y;
            if (Math.abs(dx) > 6) swimmer.direction = dx > 0 ? -1 : 1;
            swimmer.tilt = mix(
                swimmer.tilt,
                clamp((-swimmer.direction * dy) / 47, -0.54, 0.54),
                Math.min(1, step * 12),
            );
            Object.assign(swimmer, position);
            const snack = this.shoal.filter(
                (star) => star.age > 0.12 && dist(swimmer, star) < swimmer.reach,
            );
            if (snack.length) {
                this.swimCatches += snack.length;
                this.collectStars(snack, 2, "swim", swimmer);
            }
        }
        this.updateStarRush();
        this.spawnCooldown -= step;
        if (this.spawnCooldown <= 0) {
            this.spawnCooldown = 0.32;
            if (this.shoal.length < this.goal) {
                const p = this.spawnEntity("star");
                if (this.shoal.length < this.goal) this.spawnEntity("star", 0.16, p);
                if (this.shoal.length < this.goal - 1) this.spawnEntity("star", 0.25, p);
            }
            if (this.mines.length < this.limit) this.spawnEntity("mine", 0.18);
        }
    }
}
