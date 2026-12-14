export const firstTrack = "kj2qdrFnrYg";
export const list = "RDkj2qdrFnrYg";
export const playlist =
  "https://youtube.com/playlist?list=RDkj2qdrFnrYg&playnext=1&si=1wDD7Xj_53eOtsyZ";
const isVideo = (id) =>
  typeof id === "string" && /^[a-zA-Z0-9_-]{11}$/.test(id);

// Only YouTube IDs cross the network. Discard link parameters, titles and text.
export function videoId(raw) {
  if (typeof raw !== "string") return;
  const value = raw.trim();
  if (isVideo(value)) return value;
  try {
    const url = new URL(value.includes("://") ? value : "https://" + value);
    if (
      !["https:", "http:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.port
    )
      return;
    const host = url.hostname.replace(/^www\./, ""),
      [path, id] = url.pathname.slice(1).split("/");
    if (host === "youtu.be") return isVideo(path) ? path : undefined;
    if (!["youtube.com", "m.youtube.com", "music.youtube.com"].includes(host))
      return;
    const v =
      path === "watch"
        ? url.searchParams.get("v")
        : ["shorts", "live", "embed"].includes(path)
          ? id
          : null;
    if (isVideo(v)) return v;
  } catch {}
}
export const initial = () => ({
  version: 0,
  video: firstTrack,
  position: 0,
  mix: true,
  open: true,
  lead: false,
  wait: 0,
});
// A user may continue on the official watch page. Never forward a supplied
// URL or the gameplay session. Prefer the actual track playing in a Mix.
export function watchLink(state, active) {
  const id = isVideo(active?.video)
    ? active.video
    : isVideo(state?.video)
      ? state.video
      : firstTrack;
  const query = new URLSearchParams({ v: id });
  if (state?.mix) query.set("list", list);
  const seconds = active?.position ?? state?.position;
  if (Number.isFinite(seconds) && seconds >= 1 && seconds <= 172800)
    query.set("t", Math.floor(seconds) + "s");
  return "https://www.youtube.com/watch?" + query;
}
export function playerLink(s, origin) {
  const params = new URLSearchParams({
    autoplay: "1",
    controls: "1",
    enablejsapi: "1",
    playsinline: "1",
    origin,
  });
  if (s.mix && s.video === firstTrack && (s.open || s.lead)) {
    params.set("list", list);
    params.set("listType", "playlist");
    params.set("start_radio", "1");
  }
  if (s.position >= 1) params.set("start", String(Math.floor(s.position)));
  return "https://www.youtube.com/embed/" + s.video + "?" + params;
}
export function channel({ now, load, notify, read, wake }) {
  let current = null,
    pending,
    received = 0,
    lastSync = -10000,
    lastTick = -10000,
    requested = 0;
  const position = () =>
    current ? current.position + (now() - received) / 1000 : 0;
  function receive(state) {
    if (
      !isVideo(state?.video) ||
      !Number.isSafeInteger(state.version) ||
      state.version < 0 ||
      !(state.position >= 0 && state.position <= 172900) ||
      !Number.isFinite(state.position) ||
      (current && state.version < current.version)
    )
      return;
    const change = state.version !== current?.version;
    const at = now(),
      localChange = !!pending;
    if (pending && (change || at - requested > 6500)) {
      if (state.video !== pending.video || !change)
        notify("Another request took priority. Try again.");
      pending = null;
    }
    received = at;
    current = state;
    if (change) {
      const onAir = read();
      if (
        localChange ||
        !onAir ||
        onAir.video !== state.video ||
        !state.lead ||
        !onAir.playing
      )
        load(state);
      lastSync = at;
    } else if (!state.lead && !state.open && at - lastSync > 4800) {
      const p = read();
      if (p?.playing) {
        if (p.video !== state.video) load(state);
        else if (Math.abs(p.position - state.position) > 2.5)
          p.seek?.(state.position);
        lastSync = at;
      }
    }
  }
  function tune(video, mix = false) {
    if (!isVideo(video) || !current || pending) return false;
    const wait = current.wait - (now() - received);
    if (wait > 0) {
      notify("Please wait " + Math.ceil(wait / 1000) + "s before switching.");
      return false;
    }
    requested = now();
    pending = {
      version: current.version,
      action: "tune",
      video,
      mix,
      position: 0,
    };
    wake();
    return true;
  }
  function packet() {
    if (pending) return pending;
    if (current && (current.open || current.lead) && now() - lastTick > 1700) {
      const p = read();
      if (
        p?.playing &&
        isVideo(p.video) &&
        Number.isFinite(p.position) &&
        p.position >= 0 &&
        p.position <= 172800 &&
        (p.video === current.video || (current.mix && current.lead))
      ) {
        lastTick = now();
        return {
          version: current.version,
          video: p.video,
          mix: current.mix,
          action: "tick",
          position: p.position,
        };
      }
    }
    return {};
  }
  return {
    receive,
    tune,
    packet,
    position,
    get current() {
      return current;
    },
    get waiting() {
      return !!pending;
    },
  };
}
