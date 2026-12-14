// Per-pilot step estimates stay outside cloud saves and multiplayer messages.
// Only a foreground session can collect readings. No motion samples persist.
const keyFor = (id) => "rsStride:" + id;
const saved = new Map();
export function stepsFor(id) {
  if (!saved.has(id)) {
    let n = 0;
    try {
      n = Number(localStorage.getItem(keyFor(id)));
    } catch {}
    saved.set(id, Number.isSafeInteger(n) && n >= 0 ? n : 0);
  }
  return saved.get(id);
}
export function activityBoost(id) {
  return bonuses(stepsFor(id));
}
export const milestones = [
  [250, "Speed"],
  [500, "Tennis"],
  [1000, "Life"],
  [2000, "Boost"],
  [3500, "Speed"],
  [5000, "Accuracy"],
];
export function bonuses(n) {
  const perks = {};
  for (const [goal, key] of milestones)
    if (n >= goal) perks[key] = (perks[key] || 0) + 1;
  return perks;
}
export function stepCounter() {
  let baseline = 0,
    last = -Infinity,
    low = true,
    steps = 0,
    streak = 0;
  return function (a, t) {
    if (!a || ![a.x, a.y, a.z].every(Number.isFinite)) return;
    const amp = Math.hypot(a.x, a.y, a.z);
    if (!baseline) baseline = amp;
    baseline += 0.08 * (amp - baseline);
    if (amp < baseline + 0.25) low = true;
    if (low && amp > baseline + 1.35 && amp < 28 && t - last > 310) {
      streak = t - last > 1480 ? 1 : streak + 1;
      steps += streak === 3 ? 3 : Number(streak > 3);
      low = false;
      last = t;
    }
    return steps;
  };
}
export function training(id, name, image) {
  return `<section class="motionLab">
 <div class="strideTop"><img src="img/${image}" alt=""><div><small>${name} · Pocket training</small><strong data-total>${stepsFor(id)}</strong> estimated steps</div></div>
 <div class="strideNext"></div><div class="strideGoals">${milestones.map(([n, skill]) => `<div><b>${n}</b>+1 ${skill}</div>`).join("")}</div>
 <div class="activityRun"><button class="primary" data-walk>Start step counter</button><button data-erase>Reset steps</button></div>
 <p role="status" class="stepMessage"></p>
 <p>With your permission, your phone estimates steps from motion while this screen is open. Keep it in your pocket and stay aware of your surroundings. Closing this screen or locking your phone stops the session.</p>
 <p>Only this pilot’s total is saved here. Anyone using this pilot in this browser shares the total. You can erase it and remove the skill bonuses at any time. No location tracking or health history.</p>
 <details><summary>Fitness and tennis apps</summary><p>Strava, Sweat, TiePlayer and Playtomic are not connected. Direct sync needs a supported connection and provider approval. You can train now with on-device motion and the tennis academy.</p></details>
 <div class="activityRun"><button data-panel="profile">Pilot skills</button><button data-panel="academy">Tennis academy</button></div></section>`;
}
let cancel = () => {};
export function mountTraining(article, id) {
  cancel();
  const root = article.querySelector(".motionLab"),
    modal = article.closest("dialog");
  const start = root.querySelector("[data-walk]"),
    reset = root.querySelector("[data-erase]"),
    message = root.querySelector(".stepMessage");
  const valid = () => root.isConnected && modal.open && !document.hidden;
  let counter,
    timer,
    initial = 0,
    reads = 0,
    erase = false,
    request = 0;
  function progress(n) {
    root.querySelector("[data-total]").textContent = n.toLocaleString();
    const next = milestones.find(([target]) => target > n);
    root.querySelector(".strideNext").textContent = next
      ? (next[0] - n).toLocaleString() + " steps to +1 " + next[1]
      : "All training bonuses earned";
    root
      .querySelectorAll(".strideGoals div")
      .forEach((el, i) => el.classList.toggle("earned", n >= milestones[i][0]));
    reset.disabled = !!counter || !n;
  }
  function persist(n) {
    try {
      if (n) localStorage.setItem(keyFor(id), String(n));
      else localStorage.removeItem(keyFor(id));
      return true;
    } catch {
      return false;
    }
  }
  function sample(e) {
    if (!valid()) {
      stop();
      return;
    }
    if (!counter) return;
    const n = counter(e.accelerationIncludingGravity, performance.now());
    if (n === undefined) return;
    if (++reads === 1) {
      clearTimeout(timer);
      message.textContent =
        "Counting · Look for three regular strides to start.";
    }
    if (stepsFor(id) === initial + n) return;
    saved.set(id, initial + n);
    progress(initial + n);
    if (n % 20 === 0) persist(initial + n);
  }
  function stop() {
    ++request;
    clearTimeout(timer);
    window.removeEventListener("devicemotion", sample);
    if (counter && reads) {
      const n = stepsFor(id);
      message.textContent =
        n -
        initial +
        " session steps · " +
        (persist(n)
          ? "Saved on this device"
          : "Temporary only. Storage unavailable.");
    }
    counter = null;
    start.disabled = false;
    start.textContent = "Start step counter";
    progress(stepsFor(id));
  }
  start.onclick = async () => {
    if (counter) return stop();
    const motion = window.DeviceMotionEvent;
    if (!motion || !window.isSecureContext) {
      message.textContent =
        "Open RocketSheep on a phone with motion sensors to start.";
      return;
    }
    const req = ++request;
    start.disabled = true;
    message.textContent = "Waiting for motion permission…";
    try {
      if (
        typeof motion.requestPermission === "function" &&
        (await motion.requestPermission()) !== "granted"
      )
        throw Error();
    } catch {
      if (req === request) {
        stop();
        message.textContent =
          "Motion permission was declined. No session started.";
      }
      return;
    }
    if (req !== request) return;
    if (!valid()) {
      stop();
      return;
    }
    initial = stepsFor(id);
    reads = 0;
    counter = stepCounter();
    erase = false;
    reset.textContent = "Reset steps";
    reset.disabled = true;
    start.disabled = false;
    start.textContent = "Stop & save";
    message.textContent = "Checking the motion sensor…";
    window.addEventListener("devicemotion", sample);
    timer = setTimeout(() => {
      if (!reads) {
        stop();
        message.textContent =
          "No motion readings. Check permissions or try a supported phone.";
      }
    }, 6000);
  };
  reset.onclick = () => {
    if (!erase) {
      erase = true;
      reset.textContent = "Confirm reset";
      message.textContent =
        "This will erase this pilot’s step total and bonuses.";
      return;
    }
    if (!persist(0)) {
      message.textContent = "Browser storage unavailable.";
      return;
    }
    saved.set(id, 0);
    progress(0);
    erase = false;
    reset.textContent = "Reset steps";
    message.textContent = "Step data removed.";
  };
  const observer = new MutationObserver(() => {
    if (!root.isConnected || !modal.open) dispose();
  });
  observer.observe(modal, {
    attributes: true,
    attributeFilter: ["open"],
    childList: true,
    subtree: true,
  });
  const hide = () => {
    if (document.hidden) stop();
  };
  function dispose() {
    stop();
    observer.disconnect();
    document.removeEventListener("visibilitychange", hide);
    window.removeEventListener("pagehide", stop);
  }
  document.addEventListener("visibilitychange", hide);
  window.addEventListener("pagehide", stop);
  cancel = dispose;
  progress(stepsFor(id));
}
