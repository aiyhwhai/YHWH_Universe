// Align a visible DOM screen with its physical model without copying pixels
// from other sites. Binding the perspective to the viewport works in portrait too.
export function monitor(screen, world, leave, cleanup) {
  let rect;
  const size = () => {
    rect = screen.getBoundingClientRect();
  };
  const observer = new ResizeObserver(size);
  observer.observe(screen);
  window.addEventListener("resize", size);
  size();
  return {
    leave,
    frame(camera) {
      const w = window.innerWidth,
        h = window.innerHeight;
      const width = Math.max(200, rect.width),
        distance = 21;
      camera.fov =
        (360 / Math.PI) * Math.atan((14.4 * h) / width / (2 * distance));
      camera.setViewOffset(
        w,
        h,
        (w - rect.width) / 2 - rect.x,
        (h - rect.height) / 2 - rect.y,
        w,
        h,
      );
      camera.position.set(world.x, 5.45, world.z - 7.97 + distance);
      camera.lookAt(world.x, 5.45, world.z - 7.97);
      camera.updateMatrixWorld();
    },
    dispose() {
      observer.disconnect();
      window.removeEventListener("resize", size);
      cleanup();
    },
  };
}
