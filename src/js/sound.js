let ac = null;
function enableAudio() {
    if (stats.muted) return;
    try {
        ac ??= new (window.AudioContext || window.webkitAudioContext)();
        if (ac.state === "suspended") ac.resume().catch(() => {});
    } catch {}
}
// Short event sounds. Every bubble is triggered by a gesture or collision.
function bloop(f = 340, end = 770, d = 0.105, v = 0.055, delay = 0, type = "sine") {
    if (!ac || stats.muted) return;
    try {
        let o = ac.createOscillator(),
            a = ac.createGain(),
            t = ac.currentTime + delay;
        o.type = type;
        o.frequency.setValueAtTime(f, t);
        o.frequency.exponentialRampToValueAtTime(end, t + d);
        a.gain.setValueAtTime(0.0001, t);
        a.gain.exponentialRampToValueAtTime(v, t + 0.009);
        a.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(a);
        a.connect(ac.destination);
        o.start(t);
        o.stop(t + d + 0.02);
    } catch {}
}
function splish(n = 4) {
    for (let i = 0; i < n; i++)
        bloop(
            150 + Math.random() * 470,
            550 + Math.random() * 970,
            0.09 + Math.random() * 0.1,
            0.039,
            i * 0.026,
        );
}
