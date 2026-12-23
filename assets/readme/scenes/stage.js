// Deterministic timeline for the README scenes.
// A scene is { duration, render(t) }: render() sets every style from t alone, so the
// same page plays live in a browser (requestAnimationFrame) and is stepped frame by
// frame by render.mjs (window.seek) when it is recorded to a GIF.
(function () {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const S = {
    clamp,
    lerp: (a, b, p) => a + (b - a) * p,
    // progress of a window that starts at `start` and lasts `dur` seconds
    p: (t, start, dur) => clamp((t - start) / dur),
    inOut: (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    out: (p) => 1 - Math.pow(1 - p, 3),
    // 0 → 1 → 0 pulse inside a window
    pulse: (t, start, dur) => Math.sin(Math.PI * clamp((t - start) / dur)),
    typed: (text, p) => text.slice(0, Math.round(text.length * clamp(p))),
    $: (sel) => document.querySelector(sel),
    $$: (sel) => [...document.querySelectorAll(sel)],
    show(el, p, dy = 8) { el.style.opacity = p; el.style.transform = `translateY(${(1 - p) * dy}px)`; },
    run(scene) {
      window.scene = scene;
      window.seek = (t) => scene.render(t % scene.duration);
      const ready = document.fonts ? document.fonts.ready : Promise.resolve();
      ready.then(() => {
        window.sceneReady = true;
        if (new URLSearchParams(location.search).has('capture')) return window.seek(0);
        const t0 = performance.now();
        const tick = (now) => { window.seek((now - t0) / 1000); requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
      });
    },
  };
  S.LOGO = '<svg viewBox="0 0 48 48"><defs><linearGradient id="tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e88e5"/><stop offset="1" stop-color="#005cb2"/></linearGradient></defs><rect width="48" height="48" rx="11" fill="url(#tile)"/><g fill="none" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(24 24) scale(.66) translate(-24 -26)"><path d="M35 14 H20 A6 6 0 0 0 20 26 H28" stroke="#fff"/><path d="M28 26 A6 6 0 0 1 28 38 H13" stroke="#64d8cb"/></g></svg>';
  window.Stage = S;
})();
