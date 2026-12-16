// Opt-in local diagnostics (K6). Off by default; Settings turns it on. While on,
// it keeps a short report on this device only: load timing, frame times, the
// graphics mode and the last few script errors. Nothing is sent anywhere. The
// player can read, copy, download or clear the report.
//
// It never records wallet addresses, sign-in tokens, chat, names or the save.
// Error text is cut short and scrubbed of long hex or base58 runs and of URL
// query strings, which is where such data could otherwise slip in.
const KEY = "fleecefallDiagnostics";
const MAX_ERRORS = 20;

/** Remove anything that could identify a player or a wallet from a line of text. */
export function scrub(text) {
  return String(text ?? "")
    .replace(/\?[^\s)"']*/g, "?…")
    .replace(/\b[0-9a-f]{24,}\b/gi, "[hex]")
    .replace(/\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/g, "[address]")
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]")
    .slice(0, 240);
}

/** Median, 95th percentile and worst of a list of frame times (ms). */
export function frameSummary(times) {
  const v = times.filter((x) => Number.isFinite(x) && x > 0 && x < 5000).sort((a, b) => a - b);
  if (!v.length) return null;
  const at = (q) => v[Math.min(v.length - 1, Math.floor(q * v.length))];
  const r = (x) => Math.round(x * 10) / 10;
  return { frames: v.length, median: r(at(0.5)), p95: r(at(0.95)), worst: r(v[v.length - 1]), fps: Math.round(1000 / at(0.5)), over33: v.filter((x) => x > 33.4).length };
}

export function createDiagnostics({ storage = localStorage, engine, info = () => ({}) }) {
  let on = false;
  const errors = [];
  try {
    const old = JSON.parse(storage.getItem(KEY));
    if (Array.isArray(old?.errors)) errors.push(...old.errors.slice(-MAX_ERRORS));
  } catch {}
  function onError(e) {
    if (!on) return;
    const err = e.error || e.reason || e;
    const where = e.filename ? scrub(e.filename.split("/").pop()) + ":" + (e.lineno || 0) : "";
    errors.push({ at: new Date().toISOString().slice(0, 19), type: e.type || "error", message: scrub(err?.message || err), where });
    while (errors.length > MAX_ERRORS) errors.shift();
    save();
  }
  addEventListener("error", onError);
  addEventListener("unhandledrejection", onError);

  function timing() {
    const nav = performance.getEntriesByType?.("navigation")[0];
    const mark = (n) => Math.round(performance.getEntriesByName?.(n)[0]?.startTime ?? NaN);
    const res = performance.getEntriesByType?.("resource") || [];
    const bytes = res.reduce((s, r) => s + (r.transferSize || 0), 0);
    return {
      firstFrameMs: mark("ff-first-frame"),
      playableMs: mark("ff-playable"),
      domReadyMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
      loadMs: nav ? Math.round(nav.loadEventEnd) : null,
      files: res.length,
      transferKB: Math.round(bytes / 1024),
    };
  }
  function report() {
    const conn = navigator.connection;
    return {
      version: 1,
      made: new Date().toISOString().slice(0, 19),
      page: location.pathname,
      ...info(),
      screen: `${innerWidth}×${innerHeight} @${Math.round((devicePixelRatio || 1) * 100) / 100}`,
      renderer: rendererName(),
      network: conn ? { type: conn.effectiveType || "", downlinkMbps: conn.downlink ?? null, rttMs: conn.rtt ?? null } : null,
      online: navigator.onLine,
      timing: timing(),
      frames: frameSummary(engine.stats.times()),
      longFrames: engine.stats.long,
      memoryMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
      errors: errors.slice(),
    };
  }
  function rendererName() {
    try {
      const gl = engine.renderer.getContext();
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      return scrub(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).slice(0, 80);
    } catch {
      return "";
    }
  }
  function save() {
    if (!on) return;
    try {
      storage.setItem(KEY, JSON.stringify({ errors }));
    } catch {}
  }
  return {
    get on() {
      return on;
    },
    set(v) {
      on = !!v;
      if (!on) this.clear();
    },
    report,
    text: () => JSON.stringify(report(), null, 2),
    clear() {
      errors.length = 0;
      try {
        storage.removeItem(KEY);
      } catch {}
    },
  };
}
