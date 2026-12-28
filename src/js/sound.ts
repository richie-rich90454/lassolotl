/** Small synthesized sound effects, started only after a user gesture. */

interface Window {
    webkitAudioContext?: typeof AudioContext;
}

let ac: AudioContext | null = null;
function enableAudio(): void {
    if (stats.muted) return;
    try {
        const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextConstructor) return;
        ac ??= new AudioContextConstructor();
        if (ac.state === "suspended") ac.resume().catch(() => {});
    } catch {}
}
// Short event sounds. Every bubble is triggered by a gesture or collision.
function bloop(
    startFrequency = 340,
    endFrequency = 770,
    duration = 0.105,
    volume = 0.055,
    delay = 0,
    type: OscillatorType = "sine",
): void {
    if (!ac || stats.muted) return;
    try {
        let o = ac.createOscillator(),
            a = ac.createGain(),
            t = ac.currentTime + delay;
        o.type = type;
        o.frequency.setValueAtTime(startFrequency, t);
        o.frequency.exponentialRampToValueAtTime(endFrequency, t + duration);
        a.gain.setValueAtTime(0.0001, t);
        a.gain.exponentialRampToValueAtTime(volume, t + 0.009);
        a.gain.exponentialRampToValueAtTime(0.0001, t + duration);
        o.connect(a);
        a.connect(ac.destination);
        o.start(t);
        o.stop(t + duration + 0.02);
    } catch {}
}
function splish(count = 4): void {
    for (let i = 0; i < count; i++)
        bloop(
            150 + Math.random() * 470,
            550 + Math.random() * 970,
            0.09 + Math.random() * 0.1,
            0.039,
            i * 0.026,
        );
}
