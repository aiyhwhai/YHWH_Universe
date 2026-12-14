// A modal dialog puts *all* its siblings under an inert backdrop. When the
// YouTube screen is visible, leave it in place (moving an iframe reloads it)
// and make just the rest of the game inert for the lifetime of the menu.
export function present(dialog) {
  if (dialog.open) return;
  const player = document.getElementById("broadcast");
  const extra = document.body.dataset.extra;
  if (
    !player ||
    player.hidden ||
    !player.querySelector(".auditorium") ||
    (extra && extra !== "concert")
  ) {
    dialog.showModal();
    return;
  }
  const previous = document.activeElement;
  const dimmer = document.createElement("div");
  dimmer.className = "menuShade";
  const stage = player.parentElement;
  const paused = [...stage.children].filter((el) => el !== player && !el.inert);
  for (const el of paused) el.inert = true;
  stage.append(dimmer);
  dialog.dataset.dock = "true";
  dialog.show();
  const dismiss = () => {
    if (dialog.dispatchEvent(new Event("cancel", { cancelable: true })))
      dialog.close();
  };
  const keyboard = (e) => {
    if (!dialog.open || e.key !== "Escape" || e.defaultPrevented) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    dismiss();
  };
  document.addEventListener("keydown", keyboard, true);
  dimmer.onclick = () => dialog.close();
  // Close events are queued. Release controls as soon as the open attribute
  // is removed, including when a travel command opens another panel.
  const observer = new MutationObserver(() => {
    if (dialog.open) return;
    observer.disconnect();
    dimmer.remove();
    document.removeEventListener("keydown", keyboard, true);
    delete dialog.dataset.dock;
    for (const el of paused) el.inert = false;
    if (document.activeElement === document.body && previous?.isConnected)
      previous.focus({ preventScroll: true });
  });
  observer.observe(dialog, { attributes: true, attributeFilter: ["open"] });
}
