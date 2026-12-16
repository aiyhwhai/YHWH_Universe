import {
  T,
  ball,
  box,
  cyl,
  mesh,
  group,
  ring,
  batch,
  footprints,
  sheep,
  star,
} from "./models.js?v=d9f1f303d1fb";
import { house, feed } from "./club.js?v=e0b63333daeb";
import { poster, project } from "./marquee.js?v=6a5a9879813c";
import { rack } from "./billiards.js?v=aba7b153f181";
import { loadClub, piece } from "./atelier.js?v=04dc00b1f09e";
import { makeBoard, colorOf } from "./baize.js?v=18827000b8e9";
import { channel, boardTitle } from "./pool-table.js?v=c893a9358651";
import { starOffset } from "./objectives.js?v=a594a26a4d4e";

const mint = "!#61ffde",
  pink = "!#ff649c",
  gold = "#ffc96b",
  wine = "#4e183b",
  ivory = "!#ffe5a7",
  night = "#181136",
  jade = "#065867";
const flat = (p, c, x, y, z, r, w) =>
  (ring(p, c, x, y, z, r, w).rotation.x = Math.PI / 2);
// A brass orrery with a lacquered eight at its centre.
function beacon(stand, x, z) {
  const orb = group(stand, x, 6.35, z);
  ball(orb, "#141126", 0, 0, 0, 1.53);
  ball(orb, "#fff4d8", 0, 0, 1.36, 0.826, 0.826, 0.17);
  for (const i of [-1, 1])
    ring(orb, "#281338", 0, i * 0.24, 1.536, i === 1 ? 0.218 : 0.257, 0.08);
  ring(orb, ivory, 0, 0, 0, 1.92, 0.063);
  const arc = ring(orb, mint, 0, 0, 0, 2.38, 0.053);
  arc.rotation.set(1.11, 0, 0.7);
  star(orb, 1.65, 1.24, 0, 0.37, gold);
  return orb;
}
export function moonIsland(land, w) {
  const base = group(land, w.x, 0, w.z),
    hall = group(base);
  if (!piece(hall, "Cliff", 0, -0.32, 0, 4.7, "stone", "#cab9ff"))
    cyl(hall, wine, 0, -5, 0, 18, 9, 7);
  for (const [color, y, r] of [
    [mint, -0.6, 18.16],
    [night, -0.43, 18.24],
    [gold, -0.25, 17.92],
    [night, -0.134, 17.82],
    [jade, -0.086, 13.4],
    [night, -0.075, 10.96],
  ]) {
    cyl(hall, color, 0, y, 0, r, 0.134);
  }
  for (const r of [3.94, 4.25, 10.88, 11.23, 13.35, 17.34])
    flat(hall, r === 11.23 ? mint : gold, 0, 0.006, 0, r, 0.034);
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18;
    const t = group(hall, Math.sin(a) * 12.28, 0.032, Math.cos(a) * 12.28);
    t.rotation.y = a;
    box(t, gold, 0, 0, 0, 0.45, 0.03, 0.45).rotation.y = Math.PI / 4;
    ball(t, ivory, 0, 0, 0, 0.126, 0.055, 0.126);
    if (i % 3 === 0) {
      cyl(t, gold, 0, 0.55, 4.85, 0.108, 1.1);
      ball(t, mint, 0, 1.21, 4.85, 0.28);
    }
  }
  // Recessed live board and scalloped canopy
  for (const [c, z, width, height] of [
    [wine, -9.3, 18.6, 11.7],
    [gold, -9, 18.26, 11.36],
    [night, -8.8, 18, 11.1],
    [mint, -8.6, 17.76, 10.85],
    [night, -8.5, 17.54, 10.63],
  ])
    box(hall, c, 0, 6.42, z, width, height, 0.32);
  for (let i = -9; i <= 9; i++) {
    const y = 12.8 - 0.005 * i * i;
    cyl(hall, gold, i * 0.964, y - 0.52, -8.93, 0.36, 1 + 0.03 * Math.abs(i));
    ball(hall, i % 2 ? pink : ivory, i * 0.964, y, -8.93, 0.295);
  }
  for (const d of [-1, 1]) {
    const x = d * 10.48;
    cyl(hall, wine, x, 2.3, -7.3, 1.22, 4.6, 1.5);
    for (let k = 0; k < 6; k++)
      cyl(
        hall,
        k === 4 ? mint : gold,
        x,
        k * 0.77 + 0.5,
        -7.3,
        1.54 - k * 0.047,
        0.125,
      );
    for (let k = 0; k < 4; k++) {
      const h = 12 - k * 1.3;
      const col = group(hall, (9.3 + k * 0.64) * d, 0, -9.7);
      box(col, night, 0, h * 0.5, 0, 0.69, h, 0.88);
      box(col, k % 2 ? mint : pink, 0, h * 0.5, 0.468, 0.092, h, 0.08);
      star(col, 0, h + 0.3, 0, 0.65, gold);
    }
    for (const z of [-2, 3.8, 8.35]) {
      piece(hall, "Bloom", d * 10.32, 0, z, 1.38);
      piece(hall, "Lantern", d * 10.64, 0, z, 1.27);
    }
    piece(hall, "Willow", d * 13.8, 0, -2.14, 2.25);
    const couch = piece(hall, "Sofa", d * 7.75, 0, 0.81, 1.24);
    if (couch) couch.rotation.y = d === 1 ? Math.PI + 0.51 : -0.51;
    for (const z of [-2.4, 4.3]) {
      cyl(hall, gold, d * 8, 0.58, z, 0.1, 1.16, 0.43);
      cyl(hall, wine, d * 8, 1.12, z, 0.75, 0.152);
      flat(hall, mint, d * 8, 1.17, z, 0.73, 0.041);
      ball(hall, ivory, d * 8, 1.46, z, 0.29);
    }
  }
  batch(hall);
  footprints(base, [
    [0, 0.5, 4.62, 2.65],
    [-4.9, 0.61, 1.52, 1.2],
    ...[1, -1].flatMap((d) => [
      [d * 7.75, 0.81, 2.38, 3.7, d * 0.51],
      [d * 8, 4.3, 1.13, 1.06],
      [d * 8, -2.4, 1.13, 1.06],
      [d * 10.48, -7.3, 3, 3],
      [d * 13.8, -2.14, 3, 3],
    ]),
  ]);
  const table = group(base, 0, 0, 0.5),
    stub = group(table);
  box(stub, wine, 0, 0.9, 0, 5.6, 0.31, 2.92);
  box(stub, "#13a985", 0, 1.068, 0, 5, 0.05, 2.5);
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      cyl(stub, gold, 2.13 * s, 0.37, t * 0.9, 0.136, 0.74, 0.19);
  const globes = [-1, 1].map((s) => beacon(base, s * 10.48, -7.25));
  const prize = group(base, starOffset(w.type), 1.49, -4);
  star(prize, 0, 0, 0, 1.01, gold);
  ring(prize, ivory, 0, 0, 0, 1.59, 0.07);
  let loaded = false,
    screen,
    texture,
    draw,
    last = -1,
    balls,
    host;
  function prepare() {
    loaded = true;
    loadClub().then(() => {
      if (piece(table, "Baize")) stub.visible = false;
    });
    screen = document.createElement("canvas");
    if (house) draw = makeBoard(screen, true);
    else {
      screen.width = 1108;
      screen.height = 676;
      poster(screen);
      document.fonts.ready.then(() => {
        if (!feed()) {
          poster(screen);
          texture.needsUpdate = true;
        }
      });
    }
    texture = new T.CanvasTexture(screen);
    texture.colorSpace = T.SRGBColorSpace;
    texture.generateMipmaps = false;
    texture.minFilter = T.LinearFilter;
    mesh(
      base,
      new T.PlaneGeometry(17.2, 10.5),
      new T.MeshBasicMaterial({ map: texture, toneMapped: false }),
      0,
      6.42,
      -8.28,
    );
    balls = Array.from({ length: 16 }, (_, i) =>
      ball(table, colorOf(i), 0, 1.164, 0, 0.07),
    );
    if (!house)
      rack().balls.forEach(([x, z], i) =>
        balls[i].position.set((x - 500) * 0.005, 1.164, (z - 250) * 0.005),
      );
    host = sheep(base, "party");
    host.position.set(-4.9, 1.1, 0.6);
  }
  return {
    base,
    prize,
    tick(p, t) {
      const dist = Math.hypot(p.x - w.x, p.z - w.z);
      if (dist > 54) return;
      if (!loaded) prepare();
      host.animate(t, Math.sin(t * 1.32) > 0.25);
      host.rotation.y = Math.atan2(p.x - w.x + 4.9, Math.max(3, p.z - w.z));
      globes.forEach((g, i) => {
        g.position.y = 6.75 + 0.245 * Math.sin(i * 3 + t * 1.3);
        g.rotation.y = (i ? -0.34 : 0.34) + 0.18 * Math.cos(t);
      });
      if (dist > 29 && last !== -1) return;
      if (!house) {
        const clip = feed();
        if (clip) {
          const frame = Math.floor(clip.currentTime * 15);
          if (frame !== last) {
            project(screen, clip);
            texture.needsUpdate = true;
            last = frame;
          }
        } else if (last !== -1) {
          poster(screen);
          texture.needsUpdate = true;
          last = -1;
        }
        return;
      }
      const live = channel();
      if (last === live.version) return;
      last = live.version;
      draw(live.state, live.balls, null, boardTitle(live));
      texture.needsUpdate = true;
      live.balls.forEach((p, i) => {
        balls[i].visible = !!p;
        if (p)
          balls[i].position.set(
            (p[0] - 500) * 0.005,
            1.164,
            (p[1] - 250) * 0.005,
          );
      });
    },
  };
}
