// The quest compass and the 3D pickups share these world coordinates.
export const eggs = [
  [-26, -26],
  [4, -23],
  [26, -26],
  [-25, 28],
  [3, 27],
  [26, 27],
  [-50, -9],
  [54, 19],
];
export const crystalAt = ({ x, z }) => ({ x: x + 1.6, z: z + 0.87 });
export const starOffset = (type) =>
  type === "pool"
    ? 6.4
    : type === "computer"
      ? -8
      : type === "vivapath"
        ? 9.6
        : 0;
export function objective(key, room, side, targets, lands, worlds) {
  // Keep a reference to the moving guide rather than freezing its position.
  if (key === "friends" || (key === "rescue" && !room)) {
    return {
      point: targets.find((t) => t.panel === "talk"),
      label: "Guide",
      flag: key === "friends" ? "talk" + room : "hero",
    };
  }
  if (key === "rescue")
    return {
      point: targets.find((t) => t.panel === "collect"),
      label: "Star",
      flag: "star" + room,
    };
  if (key === "eggs") {
    const [x, z] = eggs[side - 2];
    return { point: { x, z }, label: "Egg", flag: "egg" + (side - 2) };
  }
  if (key === "sun")
    return {
      point: crystalAt(lands[side - 2]),
      label: "Crystal",
      flag: "relic" + (side - 2),
    };
  if (key === "hosts") {
    const id = worlds[side - 10]?.festival;
    return {
      point: targets.find((t) => t.panel === "mentor-" + id),
      flag: "host" + id,
      label: "Coach",
    };
  }
  if (key === "tour" || key === "outerport") {
    const w = worlds[side - 10];
    return {
      point: { x: w.x + starOffset(w.type), z: w.z - 4 },
      label: "Star",
      flag: "port" + (side - 10),
    };
  }
  return null;
}
