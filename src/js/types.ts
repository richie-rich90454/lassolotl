/**
 * Shared types for the game scripts.
 *
 * The runtime is assembled as one classic script so its small modules can share
 * state without a module loader in the standalone HTML file. These declarations
 * keep that runtime boundary while giving every source file strict types.
 */

type Point = { x: number; y: number };

type GameMode = "play" | "daily" | "free";
type GameState = "loading" | "home" | "dive";
type PopupState = "" | "help" | "license" | "pause" | "friends" | "result";
type EntityKind = "star" | "mine";
type CatchSource = "draw" | "swim" | "burst";
type EmptyPayload = Record<string, never>;

interface Track {
    points: Point[];
    lengths: number[];
    length: number;
}

interface Bounds {
    left: number;
    right: number;
    top: number;
    bottom: number;
}

interface Entity extends Point {
    vx: number;
    vy: number;
    kind: EntityKind;
    phase: number;
    age: number;
}

interface Swimmer extends Point {
    track: Track;
    progress: number;
    age: number;
    duration: number;
    reach: number;
    speed: number;
    direction: number;
    tilt: number;
}

interface GameSelection {
    stars: Entity[];
    mines: Entity[];
    swimmers: Swimmer[];
}

interface GameEventPayloads {
    begin: EmptyPayload;
    loop: { pathPoints: Point[]; starCount: number };
    catch: { stars: Entity[]; score: number; source: CatchSource; location: Point };
    burst: Point & { radius: number; starCount: number };
    fade: Swimmer;
    fail: { pathPoints: Point[]; target: Entity };
    empty: { pathPoints: Point[]; target: Point };
    fever: EmptyPayload;
    calm: EmptyPayload;
    end: EmptyPayload;
}

type GameEventName = keyof GameEventPayloads;
type GameEventCallback = <Name extends GameEventName>(
    name: Name,
    payload: GameEventPayloads[Name],
) => void;

type AssetName = "lagoon" | "pip" | "puff" | "star" | "type";
type GameImage = HTMLImageElement | HTMLCanvasElement;
type RuntimeAssets = Record<AssetName, string>;
type Friend = readonly [name: string, starsRequired: number, hue: number];

// Keep these names aligned with the existing localStorage save format.
interface PlayerStats {
    high: number;
    day: number;
    daily: number;
    stars: number;
    skin: number;
    muted: boolean;
    learned: boolean;
}

interface WorldBubble {
    x: number;
    y: number;
    size: number;
    speed: number;
    phase: number;
}

interface Fish {
    x: number;
    y: number;
    size: number;
    speed: number;
    direction: number;
}

interface Spark extends Point {
    vx: number;
    vy: number;
    radius: number;
    duration: number;
    age: number;
    color: string;
    kind: "bubble" | "shine";
}

interface FloatingText extends Point {
    text: string;
    color: string;
    size: number;
    age: number;
}

interface Wave extends Point {
    radius: number;
    color: string;
    duration: number;
    age: number;
}

interface Ghost {
    pathPoints: Point[];
    age: number;
    isInvalid: boolean;
}

interface FlyingStar extends Point {
    age: number;
}

interface HomeLayout {
    logoX: number;
    logoY: number;
    logoWidth: number;
    petX: number;
    petY: number;
    petWidth: number;
    tall: boolean;
}

declare const __lassolotlAssets: RuntimeAssets;
declare const __lassolotlLicense: string;
