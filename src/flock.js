import { liveName, joinable, forming } from "./heats.js?v=6219b7901173";
import { communications } from "./chat.js?v=dc7a37bdf099";
import { tools, power } from "./wild.js?v=065088391fbe";
const activities = ["Sky Tennis", "Flock Duel", "Lyra co-op"];
const describe = [
  "First to 3",
  "Choose moves together · No captures",
  "Two pilots · Shared hearts and bosses",
];
import { cast, places, region } from "./rules.js?v=b2eb0fcd8fb8";
import { createRoom, alias, hex } from "./room.js?v=a663037fcb32";
import { greetings, visitors } from "./visitors.js?v=d913850cf946";
import { friendly, packet } from "./friendly.js?v=acbc6b50dde5";

const nearest = (p) =>
  p.zone === 4
    ? p.heat
      ? liveName(p.heat)
      : "Playing a game"
    : p.zone
      ? places[p.zone].name
      : p.pose === 2
        ? "In flight"
        : region(p.x, p.z);
const action = (title, code, id = "") =>
  '<button data-live="' +
  code +
  '" data-target="' +
  id +
  '">' +
  title +
  "</button>";
const who = (p) =>
  '<div class="guestCard"><img alt="" src="img/' +
  cast[p.p][2] +
  '"><div><strong>' +
  alias(p) +
  "</strong><span>" +
  cast[p.p][1] +
  " · " +
  nearest(p) +
  (Number.isInteger(p.help)
    ? "</span><span class=guestGear>VivaPath volunteer"
    : "") +
  (p.gear
    ? "</span><span class=guestGear>" +
      tools[0][p.gear[0]].name +
      " · " +
      tools[1][p.gear[1]].name
    : "") +
  "</span></div></div>";
export function flock({
  changeNetwork,
  showPanel,
  pair,
  $,
  scene,
  camera,
  read,
  meet,
  joinHeat,
  heatRefresh,
  start,
  finish,
  toast,
  tone,
  celebrate,
}) {
  const button = $("#live"),
    dialog = $("dialog"),
    article = $("article");
  const supported = location.origin === "https://aiyhwhai.github.io";
  let online = supported,
    startedAt = 0,
    selected = "",
    gesture = null,
    link = null,
    deadline = 0,
    duel = null,
    session = null,
    enabled = false,
    received = "",
    lastG = 0,
    reminded = "",
    active = false,
    endAt = 0;
  let lastPair = "";
  const muted = new Set(),
    seen = new Set();
  try {
    online = supported && localStorage.odysseySolo !== "1";
  } catch {}
  const current = () =>
    gesture && Date.now() < gesture.until ? gesture.g : undefined;
  const peers = () => net.peers.filter((p) => !muted.has(p.id));
  const find = (id) => peers().find((p) => p.id === id);
  const invite = (p) =>
    p?.link?.phase === 1 && p.link.to === net.id && p.zone !== 4;
  const incoming = () => peers().find(invite);
  const activeLink = () => link && Date.now() < deadline;
  const net = createRoom(() => {
    const state = read();
    if (!state) return null;
    if (net.offer !== undefined) state.help = net.offer;
    if (duel && link) link.play = packet(duel);
    if (session && link) link.d = session.data;
    return { ...state, g: current(), link: activeLink() ? link : undefined };
  }, refresh);
  net.comms = communications({ net, peers, muted, open, showPanel, $ });
  const draw = visitors(scene, camera, open);
  function highFive(p, me) {
    const mine = current();
    if (
      !me ||
      !mine ||
      mine[0] !== 3 ||
      mine[2] !== p.id ||
      p.g?.[0] !== 3 ||
      p.g[2] !== net.id
    )
      return false;
    if (
      me.zone !== p.zone ||
      me.zone === 4 ||
      Math.hypot(me.x - p.x, me.y - p.y, me.z - p.z) > 6
    )
      return false;
    if (lastPair !== mine[1] + p.g[1]) {
      lastPair = mine[1] + p.g[1];
      celebrate();
      tone(1280);
      toast("High five with " + alias(p) + "!");
    }
    return true;
  }
  function refresh() {
    net.comms.refresh();
    heatRefresh?.();
    const now = Date.now(),
      me = read(),
      guests = peers();
    if (
      session &&
      (!find(link.to) || net.status !== "online" || now > deadline)
    ) {
      if (!endAt) endAt = now + 6500;
      if (now > endAt || now > deadline) leavePair();
    } else if (!duel) endAt = 0;
    if (link && now >= deadline && !duel && !session) {
      if (link.phase <= 2) toast("Invitation expired");
      link = null;
    }
    if (
      duel &&
      enabled &&
      (!find(link.to) || net.status !== "online" || now > deadline)
    ) {
      if (!endAt) endAt = now + 3500;
      if (now >= endAt || net.status === "offline" || now > deadline)
        end("Connection lost");
    } else if (!session) endAt = 0;
    for (const p of guests) {
      if (me && p.g && p.g[2] === net.id && !seen.has(p.g[1])) {
        seen.add(p.g[1]);
        if (seen.size > 60) seen.delete(seen.values().next().value);
        if (!highFive(p, me) && now - lastG > 1500 && !duel && me.zone !== 4) {
          lastG = now;
          toast(alias(p) + " · " + greetings[p.g[0]] + "!");
          tone(830);
        }
      }
      if (!link || link.to !== p.id) continue;
      const other =
        p.link?.key === link.key && p.link.to === net.id ? p.link : null;
      if (link.phase <= 2 && other?.phase === 4) {
        toast(alias(p) + " declined");
        link = null;
      } else if (
        (link.phase === 1 && other?.phase === 2) ||
        (link.phase === 2 && other?.phase === 3)
      ) {
        if (!me || me.zone === 4) {
          link = null;
          continue;
        }
        const guest = link.phase === 2;
        link.phase = 3;
        startedAt = now;
        deadline = now + (link.mode ? 40 : 12) * 60 * 1000;
        dialog.close();
        if (link.mode) {
          if (!p.gear || other.mode !== link.mode) {
            cancel();
            continue;
          }
          session = {
            peer: p,
            name: alias(p),
            mode: link.mode,
            guest,
            data: [],
            remote: other.d || [],
            wake: net.wake,
          };
          pair(session);
        } else {
          duel = friendly(p, guest);
          start(duel);
        }
        tone(1030);
        net.wake();
      }
      if (session && link) {
        if (other?.phase === 4 || (!other && now > startedAt + 3500)) {
          leavePair();
          continue;
        }
        if (
          (other?.phase === 3 || other?.phase === 5) &&
          Array.isArray(other.d) &&
          other.d.length
        )
          session.remote = other.d;
      }
      if (duel && link) {
        if (other?.play) duel.duel.remote = other.play;
        if (other?.phase === 4 || (!other && now > startedAt + 2500)) {
          end("Opponent left");
        }
      }
    }
    const pending = incoming();
    if (
      pending &&
      (!link || link.phase >= 4) &&
      pending.link.key !== reminded &&
      me?.zone !== 4
    ) {
      reminded = pending.link.key;
      toast(
        alias(pending) +
          " invited you to " +
          activities[pending.link.mode || 0] +
          " · Open Live",
      );
      tone(1180);
    }
    button.dataset.status = net.status;
    button.dataset.count = guests.length;
    button.classList.toggle("invite", !!pending && (!link || link.phase >= 4));
    const label = !online
      ? "Solo"
      : net.status === "connecting"
        ? "Joining"
        : net.status !== "online"
          ? "Retrying"
          : pending && (!link || link.phase >= 4)
            ? "Invite"
            : "Live " + (guests.length + 1);
    $("#liveTitle").textContent = label;
    button.setAttribute("aria-label", "Live Flock · " + label);
    if (dialog.open && $("#livePanel")) render();
  }
  function open(id = "") {
    selected = id;
    showPanel("live", "Live Flock", '<div id="livePanel"></div>');
    received = "";
    render();
    dialog.scrollTop = 0;
  }
  function render() {
    const p = find(selected),
      guests = peers();
    const status = !online
      ? "Solo mode"
      : !enabled
        ? "Live play is on"
        : net.status === "online"
          ? "Room " + net.number + " · " + (guests.length + 1) + "/12"
          : net.status === "connecting"
            ? "Finding your flock…"
            : "Reconnecting · Keep playing";
    let html = '<div class="liveStatus">' + status + "</div>";
    if (net.id) html += "<p>You fly as <strong>" + alias(net) + "</strong></p>";
    if (net.status === "online")
      html += action(
        "Room chat & voice" +
          (net.comms.unread ? " · " + net.comms.unread + " new" : "") +
          "   (T)",
        "chat",
      );
    if (activeLink() && link.phase <= 2) {
      const rival = find(link.to);
      html +=
        "<p>Waiting for " +
        (rival ? alias(rival) : "a reply") +
        " · " +
        activities[link.mode || 0] +
        "</p>" +
        action("Cancel invitation", "cancel");
    } else if (p) {
      html += who(p);
      if (invite(p))
        html +=
          "<p><strong>" +
          activities[p.link.mode || 0] +
          "</strong> · " +
          describe[p.link.mode || 0] +
          '</p><div class="liveActions">' +
          action("Accept", "accept", p.id) +
          action("Decline", "decline", p.id) +
          "</div>";
      if (joinable(p))
        html += action("Join · " + liveName(p.heat), "heat", p.id);
      if (p.zone !== 4) {
        html +=
          '<div class="liveActions">' +
          greetings.map((g, i) => action(g, "g" + i, p.id)).join("") +
          "</div>" +
          action("Meet " + alias(p), "meet", p.id);
        if (!invite(p)) {
          if (p.gear)
            html +=
              '<p class="pairPick">Your pilot · ' +
              cast[read().p][1] +
              " · " +
              power(read().p).move +
              "</p>" +
              action("Flock Duel · Battle " + cast[p.p][1], "duel", p.id) +
              action("Explore Lyra together", "coop", p.id);
          html += action("Challenge to tennis", "ask", p.id);
        }
      }
      html +=
        action("Hide this guest", "mute", p.id) + action("All players", "all");
    } else if (online) {
      if (selected) html += "<p>That pilot left the room.</p>";
      if (!enabled)
        html +=
          "<p>You will join a public room when you enter the kingdom.</p>";
      else if (!guests.length)
        html +=
          "<p>Invite a friend with the game link. Pilots appear here when they join your room.</p>";
      for (const g of guests.filter(joinable))
        html += action(
          "Join " + alias(g) + " · " + liveName(g.heat),
          "heat",
          g.id,
        );
      for (const g of guests.sort(
        (a, b) => Number(invite(b)) - Number(invite(a)),
      )) {
        html += action(
          who(g) +
            (invite(g) ? "<b>" + activities[g.link.mode || 0] + "?</b>" : ""),
          "guest",
          g.id,
        );
      }
      html += action("Copy game link", "share") + action("Play solo", "solo");
      if (muted.size) html += action("Show hidden guests", "unmute");
    } else
      html += supported
        ? action("Join Live Flock", "online")
        : '<p>Live Flock is available on the <a href="https://aiyhwhai.github.io/HWYH/?play">public game</a>.</p>';
    html +=
      '<p class="liveInfo">Live play shares a temporary nickname, your pilot, equipped items, location, game scores and actions with your room. Tap a name above a sheep to interact. High five each other up close for a shower of stars. Friendly matches are unranked.</p>';
    if (html !== received) {
      const focus = document.activeElement,
        was = focus?.dataset;
      $("#livePanel").innerHTML = html;
      received = html;
      if (was?.live)
        Array.from(article.querySelectorAll("[data-live]"))
          .find(
            (el) =>
              el.dataset.live === was.live && el.dataset.target === was.target,
          )
          ?.focus({ preventScroll: true });
    }
  }
  function inviteTo(p, phase, mode = 0) {
    link = { to: p.id, key: phase === 1 ? hex(8) : p.link.key, phase };
    const type = phase === 1 ? mode : p.link.mode;
    if (type) link.mode = type;
    deadline = Date.now() + (phase === 4 ? 6000 : 75000);
    refresh();
    net.wake();
  }
  button.onclick = () => open(incoming()?.id);
  article.addEventListener("click", async (e) => {
    const el = e.target.closest("[data-live]");
    if (!el) return;
    const cmd = el.dataset.live,
      p = find(el.dataset.target);
    if (cmd === "solo" || cmd === "online") {
      online = supported && cmd === "online";
      try {
        localStorage.odysseySolo = online ? "0" : "1";
      } catch {}
      toggle(enabled);
      changeNetwork();
      refresh();
      return;
    }
    if (cmd === "chat") return net.comms.show();
    if (cmd === "cancel") {
      cancel();
      return open();
    }
    if (cmd === "all") return open();
    if (cmd === "share") {
      const url = "https://aiyhwhai.github.io/HWYH/?play";
      try {
        await navigator.clipboard.writeText(url);
        el.textContent = "Link copied";
      } catch {
        el.textContent = url;
        el.style.userSelect = "text";
      }
      return;
    }
    if (cmd === "unmute") {
      muted.clear();
      return refresh();
    }
    if (!p) return open();
    if (cmd === "mute") {
      muted.add(p.id);
      net.comms.forget(p.id);
      selected = "";
      return refresh();
    }
    if (cmd === "guest") return open(p.id);
    if ((cmd === "coop" || cmd === "duel") && p.zone !== 4 && p.gear)
      return inviteTo(p, 1, cmd === "duel" ? 1 : 2);
    if (cmd === "ask" && p.zone !== 4) return inviteTo(p, 1);
    if (cmd === "accept" && invite(p)) return inviteTo(p, 2);
    if (cmd === "decline" && invite(p)) {
      inviteTo(p, 4);
      dialog.close();
      return;
    }
    if (cmd === "heat" && joinable(p) && read()?.zone !== 4) {
      if (!forming(p.heat)) dialog.close();
      return joinHeat(p);
    }
    dialog.close();
    if (cmd === "meet" && p.zone !== 4) return meet(p, alias(p));
    if (/^g[0-3]$/.test(cmd)) {
      const n = Number(cmd[1]);
      gesture = { g: [n, hex(6), p.id], until: Date.now() + 3600 };
      if (!highFive(p, read())) {
        toast(greetings[n] + " · " + alias(p));
        tone(870);
      }
      net.wake();
    }
  });
  function leavePair() {
    const previous = session;
    cancel();
    previous?.left?.();
  }
  function cancel(finished = false) {
    // Let a slower peer collect the final turn or the guardian reward.
    if (finished && link && session) {
      link.d = session.data;
      link.phase = 5;
      deadline = Date.now() + 9500;
      session = null;
      endAt = 0;
      net.wake();
      return;
    }
    session = null;
    endAt = 0;
    if (link && link.phase !== 5) delete link.d;
    if (link && link.phase !== 5 && link.phase !== 4) {
      link.phase = 4;
      deadline = Date.now() + 7500;
      net.wake();
    }
    duel = null;
  }
  function end(reason) {
    if (!duel) return;
    const s = duel;
    link.phase = reason ? 4 : 5;
    link.play = packet(s);
    deadline = Date.now() + 10500;
    duel = null;
    net.wake();
    finish(s, reason);
  }
  function toggle(on) {
    enabled = on;
    if (on && online && !document.hidden) {
      if (!active) {
        active = true;
        net.start();
      }
    } else if (active) {
      active = false;
      gesture = null;
      if (duel) end("Match ended");
      link = null;
      net.stop();
    }
  }
  document.addEventListener("visibilitychange", () => {
    if (!duel && !session) toggle(enabled);
  });
  window.addEventListener("pagehide", () => net.stop());
  window.addEventListener("pageshow", () => {
    active = false;
    if (session) leavePair();
    toggle(enabled);
  });
  window.addEventListener("keydown", (event) => {
    if (
      enabled &&
      (!net.viewing || net.viewing.portable) &&
      !document.body.dataset.extra &&
      !dialog.open &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey &&
      read()?.zone !== 4 &&
      event.key.toLowerCase() === "l"
    )
      button.click();
  });
  refresh();
  return {
    toggle,
    end,
    cancel,
    wake: net.wake,
    network: net,
    peers,
    draw(dt, t, still, player, reserved) {
      const me = read();
      if (me?.zone !== 4 && me && current() && me.pose !== 2) {
        player.animate(t, true);
        if (current()[0] === 1 && !still) {
          player.rotation.z = 0.29 * Math.sin(t * 8);
          player.position.y += 0.23 * Math.abs(Math.sin(t * 7));
        }
      }
      draw(me && me.zone !== 4 ? peers() : [], me, dt, t, still, reserved);
    },
  };
}
