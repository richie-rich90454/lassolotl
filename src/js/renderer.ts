/** Low-level Canvas drawing helpers and scene-specific sprites. */

function sprite(
    image: GameImage,
    x: number,
    y: number,
    width: number,
    angle = 0,
    direction = 1,
    height = (width * image.height) / image.width,
): void {
    ctx.save();
    ctx.translate(x, y);
    if (angle) ctx.rotate(angle);
    if (direction < 0) ctx.scale(-1, 1);
    ctx.drawImage(image, -width / 2, -height / 2, width, height);
    ctx.restore();
}
function shine(x: number, y: number, radius: number, color = "#fff", alpha = 1, angle = 0): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha *= clamp(alpha, 0, 1);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -radius);
    ctx.quadraticCurveTo(radius * 0.11, -radius * 0.1, radius * 0.78, 0);
    ctx.quadraticCurveTo(radius * 0.13, radius * 0.1, 0, radius);
    ctx.quadraticCurveTo(-radius * 0.13, radius * 0.1, -radius * 0.78, 0);
    ctx.quadraticCurveTo(-radius * 0.11, -radius * 0.1, 0, -radius);
    ctx.fill();
    ctx.restore();
}
function orb(
    x: number,
    y: number,
    radius: number,
    fill?: string | null,
    stroke?: string | null,
    lineWidth = 1,
): void {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TWO_PI);
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
    }
    if (stroke) {
        ctx.lineWidth = lineWidth;
        ctx.strokeStyle = stroke;
        ctx.stroke();
    }
}
function bubble(x: number, y: number, radius: number, alpha: number): void {
    ctx.save();
    ctx.globalAlpha *= alpha;
    if (radius < 3) {
        orb(x, y, radius, "#aafaffbb");
        ctx.restore();
        return;
    }
    orb(x, y, radius, "#75eaff10", "#aeffffaa", Math.max(1, radius * 0.075));
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.8, -2.56, -1.5);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = radius * 0.15;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.82, 0.35, 1.6);
    ctx.strokeStyle = "#6feaff";
    ctx.lineWidth = radius * 0.093;
    ctx.stroke();
    orb(x - 0.15 * radius, y - 0.55 * radius, 0.09 * radius, "white");
    ctx.restore();
}
function path(points: Point[], close = false): void {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    if (close) ctx.closePath();
}
function line(color: string | CanvasGradient, width: number): void {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
}
function label(
    text: string,
    x: number,
    y: number,
    size = 28,
    color = "#fff",
    outline = "#05285e",
): void {
    ctx.save();
    ctx.font = "1000 " + size + 'px "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const halfTextWidth = ctx.measureText(text).width / 2 + 5;
    x = clamp(x, halfTextWidth, viewWidth - halfTextWidth);
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(3, size * 0.21);
    ctx.strokeStyle = outline;
    ctx.strokeText(text, x, y + size * 0.065);
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
}
function paintSea(): void {
    ctx.drawImage(water!, 0, 0, viewWidth, viewHeight);
    let t = prefersReducedMotion ? 0 : elapsedSeconds;
    ctx.save();
    if (state === "dive") {
        ctx.fillStyle = game!.fever > 0 ? "#3320707d" : "#0019474f";
        ctx.fillRect(0, 0, viewWidth, viewHeight);
    }
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < 6; i++) {
        const x = viewWidth * (0.28 + 0.084 * i) + Math.sin(t * 0.29 + i) * 0.012 * viewWidth,
            d = (i - 2.1) * 0.096 * viewWidth + viewWidth * 0.04 * Math.sin(t * 0.3 + i * 0.4);
        const g = ctx.createLinearGradient(0, 0, 0, viewHeight * 0.79);
        g.addColorStop(0, "#a7ffff1d");
        g.addColorStop(1, "#7affff00");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 0.036 * viewWidth, 0);
        ctx.lineTo(x + d + viewWidth * 0.13, viewHeight * 0.82);
        ctx.lineTo(x + d - viewWidth * 0.01, viewHeight * 0.82);
        ctx.fill();
    }
    ctx.restore();
    ctx.save();
    ctx.fillStyle = "#042f72";
    ctx.globalAlpha = state === "home" ? 0.24 : 0.15;
    for (const fishGroup of fish)
        for (let i = 0; i < 8; i++) {
            let x =
                (((fishGroup.x + fishGroup.speed * t) % 1) * 1.35 - 0.16) * viewWidth +
                (i % 3) * 29 +
                Math.sin(i * 5) * 26;
            if (fishGroup.direction < 0) x = viewWidth - x;
            let y =
                (fishGroup.y + 0.018 * Math.sin(1.25 * t + i * 0.4)) * viewHeight +
                Math.cos(i * 11) * 25;
            let size = (5 + (i % 4) * 1.7) * fishGroup.size;
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(fishGroup.direction * size, size);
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
    for (const backgroundBubble of backgroundBubbles) {
        const x = backgroundBubble.x * viewWidth + Math.sin(t * 1.6 + backgroundBubble.phase) * 8,
            y =
                (1 - ((backgroundBubble.y + t * backgroundBubble.speed) % 1)) * (viewHeight + 45) -
                20;
        const alpha =
            (0.42 + Math.sin(t + backgroundBubble.phase) * 0.18) * (state === "dive" ? 0.43 : 1);
        bubble(x, y, backgroundBubble.size, alpha);
    }
}
function homeStar(x: number, y: number, width: number, angle: number): void {
    sprite(starGlow, x, y, width * 2.38);
    sprite(art.star!, x, y, width, angle);
    shine(
        x - width * 0.36,
        y - width * 0.23,
        width * 0.15,
        "#ffffde",
        0.74 + Math.sin(elapsedSeconds * 3 + x) * 0.24,
        0.17,
    );
}
function paintHome(): void {
    const { logoX, logoY, logoWidth, petX, petY, petWidth, tall } = homeLayout;
    const t = prefersReducedMotion ? 0 : elapsedSeconds;
    const bob = Math.sin(t * 1.68),
        sway = Math.cos(t * 1.15);
    const pointerOffsetX = prefersReducedMotion ? 0 : pointerX * 6,
        pointerOffsetY = prefersReducedMotion ? 0 : pointerY * 4;
    const petCenterX = petX + pointerOffsetX + 5 * sway,
        petCenterY = petY + petWidth * 0.024 * bob + pointerOffsetY;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.69;
    sprite(blueGlow, petCenterX, petCenterY, petWidth * 1.75);
    ctx.restore();
    function streak(start: number, end: number, alpha: number, thick: number, off = 0): void {
        ctx.save();
        ctx.translate(petCenterX, petCenterY);
        ctx.rotate(-0.37);
        const horizontalRadius = petWidth * 0.584,
            verticalRadius = petWidth * (0.297 + off);
        ctx.beginPath();
        ctx.ellipse(0, 0, horizontalRadius, verticalRadius, 0, start, end);
        let g = ctx.createLinearGradient(
            -horizontalRadius,
            verticalRadius,
            horizontalRadius,
            -verticalRadius,
        );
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
    streak(0.05, TWO_PI - 0.01, 0.58, 2.8);
    for (let i = 0; i < 14; i++) {
        const k = i * 3.07 + t * 0.23;
        const bubbleX = petCenterX + petWidth * (0.48 + 0.12 * Math.cos(i)) * Math.cos(k),
            bubbleY = petCenterY + petWidth * 0.4 * Math.sin(k);
        bubble(bubbleX, bubbleY, petWidth * (0.009 + 0.012 * (i % 3)), 0.68);
    }
    ctx.save();
    ctx.shadowColor = "#00266266";
    ctx.shadowBlur = 14 * viewScale * pixelRatio;
    ctx.shadowOffsetY = petWidth * 0.036 * viewScale * pixelRatio;
    if (stats.skin && "filter" in ctx) ctx.filter = "hue-rotate(" + friends[stats.skin][2] + "deg)";
    sprite(
        art.pip!,
        petCenterX,
        petCenterY,
        petWidth * (1 + homeBump * 0.081),
        -0.092 + 0.037 * sway,
    );
    ctx.restore();
    streak(0.36, 2.26, 0.93, 3.7);
    streak(0.34, 2.31, 0.5, 1.5, 0.027);
    for (let i = 0; i < 29; i++) {
        const orbitAngle = ((i * 0.391 + t * 0.183) % 2.08) + 0.16,
            offsetX = petWidth * 0.584 * Math.cos(orbitAngle),
            offsetY = petWidth * (0.303 + 0.03 * Math.sin(i * 7)) * Math.sin(orbitAngle),
            rotation = 0.37;
        const sparkleX = petCenterX + offsetX * Math.cos(rotation) + offsetY * Math.sin(rotation),
            sparkleY = petCenterY - offsetX * Math.sin(rotation) + offsetY * Math.cos(rotation);
        shine(
            sparkleX,
            sparkleY,
            (i % 5 === 1 ? 0.022 : 0.009) * petWidth,
            "#fff49a",
            0.3 + 0.65 * Math.cos(i + t * 2.3) ** 2,
            0.28,
        );
    }
    homeStar(
        petCenterX - petWidth * 0.416,
        petCenterY + petWidth * 0.282,
        petWidth * 0.165,
        -0.31 - 0.09 * bob,
    );
    homeStar(
        petCenterX + petWidth * 0.411,
        petCenterY + petWidth * 0.102,
        petWidth * 0.135,
        0.24 + 0.08 * sway,
    );
    if (!tall)
        homeStar(
            petCenterX - petWidth * 0.332,
            petCenterY - petWidth * 0.353,
            petWidth * 0.12,
            0.23 - 0.11 * bob,
        );
    ctx.save();
    ctx.shadowColor = "#02205877";
    ctx.shadowBlur = 13 * viewScale * pixelRatio;
    ctx.shadowOffsetY = 8 * viewScale * pixelRatio;
    sprite(
        art.type!,
        logoX - pointerOffsetX * 0.23,
        logoY - pointerOffsetY * 0.3 + (prefersReducedMotion ? 0 : 3 * sway),
        logoWidth,
        -0.044,
    );
    ctx.restore();
    for (let i = 0; i < 4; i++) {
        let u = [-0.42, 0.27, -0.21, 0.42][i],
            v = [-0.099, -0.113, 0.065, 0.04][i];
        shine(
            logoX + logoWidth * u,
            logoY + logoWidth * v,
            logoWidth * 0.027,
            "#fff",
            Math.pow(0.5 + 0.5 * Math.sin(t * 2 + i * 1.7), 5),
            0.22,
        );
    }
}
function renderBody(entity: Entity, selected: boolean, harm: boolean): void {
    if (entity.age < 0) return;
    const danger = entity.kind === "mine",
        u = game!.unit,
        age = Math.min(1, entity.age / 0.32);
    // Ease newly spawned objects in without changing their simulation position.
    const scale = age >= 1 ? 1 : 1 - (1 - age) ** 3 + Math.sin(age * Math.PI) * 0.19;
    if (scale < 0.005) return;
    const t = prefersReducedMotion ? 0 : elapsedSeconds * 1.84 + entity.phase;
    let r =
        u * (danger ? 43 : 30) * scale * (1 + 0.036 * Math.sin(t * 1.3)) * (selected ? 1.13 : 1);
    ctx.save();
    ctx.translate(entity.x, entity.y);
    if (danger && game!.fever > 0) {
        if (game!.fever > 1.4) {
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
        sprite(art.star!, 0, 0, r * 2.07, 0.14 * Math.sin(t));
        shine(
            -r * 0.78,
            -r * 0.36,
            0.28 * r,
            "#fffce1",
            Math.pow(0.5 + 0.5 * Math.sin(t * 2.5), 3),
        );
    } else {
        sprite(redGlow, 0, 0, r * 2.76);
        sprite(art.puff!, 0, 0, r * 2.15, 0.09 * Math.sin(t));
        if (harm) label("!", 0, -r * 1.43, 31, "#fff3b5", "#940943");
    }
    ctx.restore();
}
function renderPal(swimmer: Swimmer, selected: boolean): void {
    const v = game!.unit,
        opacity = Math.min(1, (swimmer.duration - swimmer.age) * 1.6, swimmer.age * 5 + 0.35),
        n = elapsedSeconds * 5 + swimmer.track.length;
    let size = 105 * v * (prefersReducedMotion ? 1 : 1 + 0.034 * Math.sin(n));
    ctx.save();
    ctx.globalAlpha = opacity;
    if (selected) {
        orb(swimmer.x, swimmer.y, size * 0.59, "#ff8db63f", "#ffdeea", 3.5);
        size *= 1.08;
    }
    sprite(blueGlow, swimmer.x, swimmer.y, size * 1.67);
    sprite(
        petImages[stats.skin],
        swimmer.x,
        swimmer.y,
        size,
        swimmer.tilt + 0.03 * Math.sin(n),
        swimmer.direction,
    );
    for (let j = 0; j < 3; j++) {
        const f = (n * 0.19 + j / 3) % 1;
        bubble(
            swimmer.x + swimmer.direction * size * (0.31 + f * 0.3),
            swimmer.y - size * f * 0.53,
            size * (0.019 + f * 0.034),
            1 - f,
        );
    }
    ctx.restore();
}
function renderTrack(swimmer: Swimmer): void {
    ctx.save();
    ctx.globalAlpha = clamp(swimmer.duration - swimmer.age, 0, 1);
    path(swimmer.track.points, true);
    line("#10255c46", 5);
    line("#affaff99", 2.1);
    // Sample behind the swimmer along the closed path to draw a short fading wake.
    const tail: Point[] = [swimmer];
    for (let i = 1; i < 15; i++) tail.push(along(swimmer.track, swimmer.progress - i * 0.012));
    path(tail);
    line("#77fff133", 13);
    line("#beffffba", 4.5);
    ctx.restore();
}
