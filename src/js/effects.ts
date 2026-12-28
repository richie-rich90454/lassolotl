/** Event reactions and short-lived visual effects. */

function scatter(
    point: Point,
    count: number,
    palette: string[] = ["#fffdda", "#ffe562", "#ffae2d", "#fff"],
): void {
    if (prefersReducedMotion) return;
    for (let i = 0; i < count && sparks.length < 230; i++) {
        const angle = sceneRandom() * TWO_PI,
            speed = sceneRandom() * 198 + 26;
        sparks.push({
            x: point.x,
            y: point.y,
            vx: Math.sin(angle) * speed,
            vy: Math.cos(angle) * speed,
            radius: sceneRandom() * 11 + 3,
            duration: sceneRandom() * 0.46 + 0.34,
            age: 0,
            color: palette[i % palette.length],
            // Preserve the original four-way cycle: one bubble spark, then three shines.
            kind: i % 4 === 1 ? "bubble" : "shine",
        });
    }
}
function ring(point: Point, radius: number, color: string, duration = 0.52): void {
    waves.push({ x: point.x, y: point.y, radius, color, duration, age: 0 });
}
function floatText(point: Point, text: string, color: string, size = 29, offset = 0): void {
    texts.push({ x: point.x, y: point.y - 36 - offset, text, color, size, age: 0 });
    if (texts.length > 12) texts.shift();
}
function hint(message: string, duration = 2.8): void {
    tip = message;
    tipTime = duration;
}
function handleGameEvent<Name extends GameEventName>(
    name: Name,
    payload: GameEventPayloads[Name],
): void {
    const g = game!;
    // The generic payload map stays precise at call sites; match each variant here.
    switch (name) {
        case "begin":
            tutorialAt = 0;
            if (!stats.learned) {
                stats.learned = true;
                save();
            }
            break;
        case "loop":
            {
                const loop = payload as GameEventPayloads["loop"];
                ghosts.push({ pathPoints: loop.pathPoints, age: 0, isInvalid: false });
                splish(2 + Math.min(loop.starCount, 5));
            }

            if (g.casts === 1) hint("Circle your swimmer for a starburst!", 4.65);
            else if (g.casts === 3 && !g.bursts) hint("Leave spiky puffers outside the loop.", 3.3);
            else if (g.casts > 3) hint("", 0);
            break;
        case "catch": {
            const caught = payload as GameEventPayloads["catch"];
            for (const star of caught.stars) {
                scatter(star, 9);
                ring(star, 53, "#ffe889", 0.39);
                if (!prefersReducedMotion)
                    flyingStars.push({ x: star.x, y: star.y, age: -sceneRandom() * 0.09 });
            }
            const isSwimCatch = caught.source === "swim",
                isBurstCatch = caught.source === "burst";
            const msg =
                (isSwimCatch ? "Swim " : isBurstCatch ? "Burst " : "") +
                "+" +
                formatNumber(caught.score);
            floatText(
                caught.location,
                msg,
                isSwimCatch ? "#a1ffff" : isBurstCatch ? "#ffc5e2" : "#fff581",
                isSwimCatch ? 25 : 32,
                isBurstCatch ? 36 : 0,
            );
            if (!isSwimCatch && !isBurstCatch && caught.stars.length >= 4)
                floatText(caught.location, caught.stars.length + " stars!", "#fff", 28, 43);
            if (isSwimCatch) bloop(490, 1420, 0.14, 0.037);
            break;
        }
        case "burst": {
            const burst = payload as GameEventPayloads["burst"];
            ring(burst, burst.radius, "#ffb7ea", 0.63);
            ring(burst, burst.radius * 0.92, "#fffad2", 0.55);
            scatter(burst, 26, ["#ff91c9", "#ffdded", "#fff", "#8ff9ff"]);
            if (!burst.starCount) floatText(burst, "Pop!", "#f9bbff", 31);
            bloop(185, 43, 0.23, 0.12);
            splish(7);
            if (!prefersReducedMotion) shake = 3;
            if (g.bursts === 1) hint("Starburst! Nearby stars pay triple.", 2.6);
            break;
        }
        case "fade":
            scatter(payload as GameEventPayloads["fade"], 7, ["#91fff7", "#fff"]);
            break;
        case "fail": {
            const failure = payload as GameEventPayloads["fail"];
            ghosts.push({ pathPoints: failure.pathPoints, age: 0, isInvalid: true });
            ring(failure.target, 127, "#ff6376");
            flash = 0.23;
            if (!prefersReducedMotion) shake = 8;
            bloop(190, 45, 0.28, 0.094, 0, "triangle");
            hint(g.daily ? "Puffer! One loop spent." : "Puffer! Keep spikes outside.", 2.1);
            break;
        }
        case "empty": {
            const emptyLoop = payload as GameEventPayloads["empty"];
            ghosts.push({ pathPoints: emptyLoop.pathPoints, age: 0, isInvalid: false });
            bloop(220, 125, 0.1, 0.035);
            hint("Draw a loop around a star.", 1.7);
            break;
        }
        case "fever":
            flash = 0.39;
            splish(11);
            hint("Star rush! Double points, no puffers!", 3);
            scatter({ x: viewWidth / 2, y: viewHeight * 0.3 }, 34);
            break;
        case "calm":
            hint("Puffers are back!", 1.65);
            break;
        case "end":
            finish();
            break;
    }
}
function paintFx(t: number): void {
    for (const ghost of ghosts) {
        ghost.age += t;
        ctx.save();
        ctx.globalAlpha = clamp(1 - ghost.age / 0.39, 0, 1);
        path(ghost.pathPoints, true);
        ctx.fillStyle = ghost.isInvalid ? "#ff364c50" : "#8cfff332";
        ctx.fill("evenodd");
        line(ghost.isInvalid ? "#ff91a2" : "#fff7aa", 5);
        ctx.restore();
    }
    ghosts = ghosts.filter((ghost) => ghost.age < 0.39);
    for (const wave of waves) {
        const progress = clamp((wave.age += t) / wave.duration, 0, 1),
            radius = wave.radius * (1 - (1 - progress) ** 3);
        ctx.save();
        ctx.globalAlpha = (1 - progress) * 0.85;
        orb(wave.x, wave.y, radius, null, wave.color, 2 + 7 * (1 - progress));
        ctx.restore();
    }
    waves = waves.filter((wave) => wave.age < wave.duration);
    for (const spark of sparks) {
        const progress = (spark.age += t) / spark.duration;
        spark.vy += 95 * t;
        spark.x += spark.vx * t;
        spark.y += spark.vy * t;
        if (spark.kind === "bubble")
            bubble(spark.x, spark.y, spark.radius * 0.54, Math.max(0, 1 - progress));
        else
            shine(
                spark.x,
                spark.y,
                spark.radius * (1 - progress * 0.66),
                spark.color,
                1 - progress * 0.92,
                progress * 1.8,
            );
    }
    sparks = sparks.filter((spark) => spark.age < spark.duration);
    for (const flyingStar of flyingStars) {
        const progress = clamp((flyingStar.age += t) / 0.52, 0, 1),
            easedProgress = progress * progress;
        const x = mix(flyingStar.x, 51, easedProgress),
            y = mix(flyingStar.y, 51, easedProgress) - Math.sin(progress * Math.PI) * 84;
        sprite(art.star!, x, y, 31 * (1 - easedProgress), progress * TWO_PI);
    }
    flyingStars = flyingStars.filter((flyingStar) => flyingStar.age < 0.52);
    for (const floatingText of texts) {
        const progress = clamp((floatingText.age += t) / 0.97, 0, 1);
        ctx.save();
        ctx.globalAlpha = Math.min((1 - progress) * 3.1, 1);
        label(
            floatingText.text,
            floatingText.x,
            Math.max(98, floatingText.y - progress * 68),
            floatingText.size * (1 + Math.sin(Math.min(progress * 4, 1) * Math.PI) * 0.14),
            floatingText.color,
        );
        ctx.restore();
    }
    texts = texts.filter((floatingText) => floatingText.age < 0.97);
    if (flash > 0) {
        ctx.fillStyle = game?.fever ? "#ffe99a" : "#ff5a72";
        ctx.globalAlpha = flash * 0.36;
        ctx.fillRect(0, 0, viewWidth, viewHeight);
        ctx.globalAlpha = 1;
        flash = Math.max(0, flash - t);
    }
}
