// My activity (E23): the classic pocket step counter, inside Fleecefall.
// Step totals stay on this device under the classic key (rsStride:<pilot>),
// so a total counted in RocketSheep Odyssey shows here and the other way
// round. Nothing goes into the cloud save or to friends. Only a foreground
// page reads motion, and no motion samples are kept. Milestones raise this
// pilot's skills, which Wild Flock battles use in Fleecefall.
import { stepCounter, milestones, bonuses } from "../../src/activity.js?v=bba53591caa6";
import { readSteps, stepsKey as keyFor } from "./steps.js?v=360c6fc33264";
import { sheepLooks } from "./models.js?v=90a554a841dc";
import { openPanel, esc } from "./ui.js?v=114611a80975";
import { t, N_ } from "./strings.js?v=3503204c4125";

const skillNames = { Speed: N_("Speed"), Tennis: N_("Tennis"), Life: N_("Life"), Boost: N_("Boost"), Accuracy: N_("Accuracy") };

function save(id, n) {
  try {
    if (n) localStorage.setItem(keyFor(id), String(n));
    else localStorage.removeItem(keyFor(id));
    return true;
  } catch {
    return false;
  }
}

let stopCurrent = () => {};

/** Open the activity panel for the current pilot. `motion` is for tests. */
export function activityPanel(ctx, { motion = window.DeviceMotionEvent } = {}) {
  stopCurrent();
  const id = ctx.save.pilot.sheep;
  const name = sheepLooks[id]?.name || id;
  let total = readSteps(id);
  const body = openPanel(
    t("My activity"),
    `<section class="activity">
      <p class="big"><b data-total>${total.toLocaleString()}</b> ${t("estimated steps for {name}", { name: esc(name) })}</p>
      <p class="note" data-next></p>
      <div class="events" data-goals>${milestones.map(([n, skill]) => `<span>${n.toLocaleString()}</span><span>${t("+1 {skill}", { skill: t(skillNames[skill]) })}</span><span data-goal="${n}"></span>`).join("")}</div>
      <div class="row"><button class="primary" type="button" data-walk>${t("Start step counter")}</button><button type="button" data-erase>${t("Reset steps")}</button></div>
      <p role="status" class="note" data-message></p>
      <p class="note">${t("With your permission, your phone estimates steps from motion while this panel is open. Keep it in your pocket and stay aware of your surroundings. Closing the panel or locking your phone stops counting.")}</p>
      <p class="note">${t("Only this pilot's total is kept, on this device. It is not in your cloud save and friends never see it. You can erase it and its bonuses at any time. No location and no health history.")}</p>
      <p class="note">${t("Skill bonuses count in Wild Flock battles here and in the classic game.")}</p>
    </section>`,
    { onClose: () => stop() },
  );
  const $ = (s) => body.querySelector(s);
  const start = $("[data-walk]");
  const reset = $("[data-erase]");
  const message = $("[data-message]");
  let counter = null;
  let timer = 0;
  let initial = 0;
  let reads = 0;
  let erase = false;
  const show = (n) => {
    $("[data-total]").textContent = n.toLocaleString();
    const next = milestones.find(([goal]) => goal > n);
    $("[data-next]").textContent = next ? t("{n} steps to +1 {skill}", { n: (next[0] - n).toLocaleString(), skill: t(skillNames[next[1]]) }) : t("All training bonuses earned.");
    body.querySelectorAll("[data-goal]").forEach((el) => (el.innerHTML = n >= Number(el.dataset.goal) ? `<span class="tag gold">${t("Earned")}</span>` : ""));
    reset.disabled = !!counter || !n;
  };
  const live = () => body.isConnected && !document.hidden;
  function sample(e) {
    if (!live()) return stop();
    const n = counter?.(e.accelerationIncludingGravity, performance.now());
    if (n === undefined) return;
    if (++reads === 1) {
      clearTimeout(timer);
      message.textContent = t("Counting. Three regular strides start the count.");
    }
    if (initial + n === total) return;
    total = initial + n;
    show(total);
    if (n % 20 === 0) save(id, total);
  }
  function stop() {
    clearTimeout(timer);
    window.removeEventListener("devicemotion", sample);
    if (counter && reads) message.textContent = t("{n} steps this session.", { n: total - initial }) + " " + (save(id, total) ? t("Saved on this device.") : t("Not saved: this browser blocks storage."));
    counter = null;
    start.textContent = t("Start step counter");
    start.disabled = false;
    show(total);
  }
  stopCurrent = stop;
  start.addEventListener("click", async () => {
    if (counter) return stop();
    if (!motion || !window.isSecureContext) {
      message.textContent = t("Open Fleecefall on a phone with motion sensors to count steps.");
      return;
    }
    start.disabled = true;
    message.textContent = t("Waiting for motion permission…");
    try {
      if (typeof motion.requestPermission === "function" && (await motion.requestPermission()) !== "granted") throw Error();
    } catch {
      start.disabled = false;
      message.textContent = t("Motion permission was declined. Nothing was counted.");
      return;
    }
    if (!live()) return;
    initial = total;
    reads = 0;
    counter = stepCounter();
    erase = false;
    reset.textContent = t("Reset steps");
    start.disabled = false;
    start.textContent = t("Stop and save");
    message.textContent = t("Checking the motion sensor…");
    window.addEventListener("devicemotion", sample);
    timer = setTimeout(() => {
      if (!reads) {
        stop();
        message.textContent = t("No motion readings. Check the permission or try a phone with motion sensors.");
      }
    }, 6000);
  });
  reset.addEventListener("click", () => {
    if (!erase) {
      erase = true;
      reset.textContent = t("Confirm reset");
      message.textContent = t("This erases this pilot's step total and its bonuses.");
      return;
    }
    if (!save(id, 0)) {
      message.textContent = t("Not saved: this browser blocks storage.");
      return;
    }
    total = 0;
    erase = false;
    reset.textContent = t("Reset steps");
    message.textContent = t("Step total erased.");
    show(0);
  });
  show(total);
  return { stop, bonuses: () => bonuses(total) };
}
