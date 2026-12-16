import { piece, available } from "./atelier.js?v=04dc00b1f09e";
import { waterfall, islandAir, currents } from "./atmosphere.js?v=e96ff4b3ce39";
import { frontier } from "./frontier.js?v=94e6cd8350df";
import {
  roomTrim,
  cushions,
  garden,
  outerLands,
  portalWindow,
} from "./kingdom.js?v=e5d6df45359c";
import {
  T,
  group,
  ball,
  box,
  cyl,
  mesh,
  ring,
  line,
  star,
  sheep,
  batch,
  white,
  gold,
  red,
} from "./models.js?v=d9f1f303d1fb";
import { places, gates } from "./rules.js?v=b2eb0fcd8fb8";
const pink = "#ff54a8",
  blue = "#6642db",
  aqua = "#42efe4";
let spiral;
function candy(g, x, y, z, k) {
  let p = group(g, x, y, z);
  p.scale.setScalar(k);
  p.rotation.z = Math.sin(x) * 0.25;
  if (piece(p, "Twist")) return;
  cyl(p, white, 0, 0.85, 0, 0.055, 1.7);
  ball(p, pink, 0, 1.8, 0, 0.54, 0.54, 0.14);
  let a = [];
  for (let i = 0; i < 80; i++)
    a.push([
      Math.sin(i * 0.22) * i * 0.006,
      1.8 + Math.cos(i * 0.22) * i * 0.006,
      0.14 - i * 0.0005,
    ]);
  mesh(
    p,
    (spiral ??= new T.TubeGeometry(
      new T.CatmullRomCurve3(a.map((v) => new T.Vector3(...v))),
      72,
      0.048,
      7,
    )),
    white,
  );
}
function castle(g) {
  if (piece(g, "Palace")) return;
  for (let [x, z, k] of [
    [-2, 0, 0.74],
    [2, 0, 0.74],
    [0, -1, 1.35],
    [-1, -0.35, 1],
    [1, -0.35, 1],
  ]) {
    let p = group(g, x, 0, z);
    p.scale.setScalar(k);
    cyl(p, "#fff0d6", 0, 1.46, 0, 0.595, 3, 0.74);
    for (let y of [0.35, 2.7, 3]) cyl(p, gold, 0, y, 0, 0.725, 0.15);
    cyl(p, x === 0 || Math.abs(x) === 2 ? pink : blue, 0, 4, 0, 0.025, 2, 0.94);
    ball(p, gold, 0, 5, 0, 0.14);
    cyl(p, gold, 0, 5.26, 0, 0.028, 0.52);
    box(p, red, 0.24, 5.4, 0, 0.48, 0.27, 0.04);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const window = group(p, 0.656 * Math.sin(a), 1.85, 0.656 * Math.cos(a));
      window.rotation.y = a;
      ball(window, blue, 0, 0, 0, 0.165, 0.374, 0.052);
      ball(window, "!#fff08a", 0, 0, 0.036, 0.107, 0.301, 0.028);
      box(
        p,
        white,
        0.62 * Math.sin(a),
        3.12,
        0.62 * Math.cos(a),
        0.18,
        0.34,
        0.19,
      );
    }
    for (let i = 0; i < 3; i++)
      cyl(p, gold, 0, 3.38 + i * 0.48, 0, 0.779 - i * 0.221, 0.065);
  }
  box(g, "#ffc6eb", 0, 1, 0.48, 3, 2, 1.05);
  ball(g, blue, 0, 0.47, 1.02, 0.58, 1.08, 0.06);
  star(g, 0, 1.89, 1.14, 0.36);
}
function island(parent, x, y, z, k, fort = true) {
  let g = group(parent, x, y, z);
  g.scale.setScalar(k);
  if (!piece(g, "Cliff", 0, 0.155, 0, 1, "stone")) {
    cyl(g, "#8e48ca", 0, -2, 0, 3.8, 4, 0.65);
    for (let i = 0; i < 16; i++) {
      let a = i * 0.393,
        u = Math.cos(a) * 3.12,
        v = Math.sin(a) * 3.12;
      ball(g, i % 2 ? pink : "#ee8dff", u, -0.52, v, 1, 0.76, 1);
      ball(g, "#72ffce", u, -0.065, v, 0.94, 0.403, 0.98);
    }
  } else {
    for (const s of [-1, 1]) {
      piece(g, "Waylight", s * 1.45, 0.031, 1.58, 0.45);
      piece(g, "Willow", s * 2.52, 0.118, -1.27, 0.78);
      piece(g, "Bloom", s * 1.72, 0.133, 2.184, 0.78);
    }
  }
  cyl(g, "#65d8ac", 0, 0, 0, 3.72, 0.39);
  waterfall(g);
  for (let i = 0; i < 27; i++) {
    let a = i * 2.4;
    ball(
      g,
      [pink, "#dd6bff", "#35f7dd"][i % 3],
      3.18 * Math.sin(a),
      0.23,
      3.18 * Math.cos(a),
      0.31 + 0.179 * Math.cos(i),
    );
  }
  if (fort) castle(g);
  candy(g, -2.62, 0.24, 1, 1.27);
  candy(g, 2.59, 0.22, 1.2, 0.9);
  batch(g);
  return g;
}
function rainbow(p, x, y, z, r) {
  let g = group(p, x, y, z);
  [red, "#ff912d", "#ffe44c", "#44ffcb", "#40bfff", "#b07bff"].forEach((c, i) =>
    mesh(
      g,
      new T.TorusGeometry(r - i * r * 0.042, r * 0.026, 10, 48, Math.PI),
      c,
    ),
  );
  return g;
}
export function scenery(parent) {
  let g = group(parent);
  const left = island(g, 0, 0, 0, 1),
    right = island(g, 0, 0, 0, 1, true),
    bridge = rainbow(g, 0, 0, 0, 3);
  const sparks = [
    [0.55, 0.31, 0.15],
    [0.89, 0.23, 0.23],
    [0.92, 0.56, 0.14],
    [0.52, 0.68, 0.2],
    [0.071, 0.55, 0.12],
    [0.812, 0.77, 0.13],
  ].map(([x, y, r], i) => {
    let o = star(g, 0, 0, 0, r, i === 4 ? "#5effed" : gold);
    o.rotation.z = i + 0.3;
    return { o, x, y };
  });
  return {
    g,
    layout(w, h, mobile) {
      let k = Math.min(w / 14, h / 8);
      left.scale.setScalar(0.326 * k);
      left.position.set(-w * 0.428, -h * 0.371, -0.16);
      right.scale.setScalar(0.245 * k);
      right.position.set(w * 0.461, -h * 0.402, -0.37);
      bridge.position.set(-w * 0.19, -h * 0.68, -0.6);
      bridge.scale.set(w * 0.118, h * 0.107, 1);
      bridge.rotation.z = -0.22;
      sparks.forEach(({ o, x, y }, i) => {
        if (mobile && i === 0) x = 0.083;
        o.position.set((x - 0.5) * w, (0.5 - y) * h, 0);
        o.scale.setScalar((mobile ? 0.09 : 0.16) * (1 + 0.3 * Math.cos(i)));
      });
    },
    tick(t) {
      currents(t);
      sparks.forEach(({ o }, i) => (o.rotation.y = Math.sin(i + t) * 0.62));
    },
  };
}
function shadow(p, x, z, r) {
  ball(
    p,
    new T.MeshBasicMaterial({
      color: "#301268",
      transparent: true,
      opacity: 0.23,
    }),
    x,
    0.018,
    z,
    r,
    0.021,
    r * 0.77,
  );
}
let gateTime = 0;
function portal(p, x, z, color, id = 0) {
  let g = group(p, x, 1.72, z);
  if (piece(g, "Halo")) {
    piece(g, ["Club", "Movies", "Atom", "Club"][id], 0, 0, 0.24, 1.14);
    for (const s of [-1, 1]) piece(g, "Bloom", 2.032 * s, -1.704, 0.314, 0.787);
    const field = mesh(
      g,
      new T.CircleGeometry(1.571, 64),
      new T.ShaderMaterial({
        uniforms: { tint: { value: new T.Color(color) }, clock: { value: 0 } },
        side: T.DoubleSide,
        vertexShader: `varying vec2 p;
        void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 p;
        uniform vec3 tint;
        uniform float clock;
        void main(){
          float r=length(p);
          float theta=atan(p.y,p.x+.00001)+r*5.-clock*.79;
          float spin=.54+.28*cos(theta*3.)+.18*sin(5.*theta+clock);
          float edge=smoothstep(.15,1.,r);
          vec3 color=mix(vec3(.021,.009,.12),tint,edge*(.40+.56*spin));
          color+=vec3(.18,.37,.45)*pow(max(0.,spin),4.)*edge;
          color+=vec3(.53,.71,1.)*pow(r,12.);
          float glint=pow(.5+.5*cos(31.*theta+r*169.),23.)*pow(.5+.5*cos(32.*r-clock),9.);
          gl_FragColor=vec4(color+glint*edge,1.);
          #include <colorspace_fragment>
        }`,
      }),
      0,
      0,
      0.003,
    );
    field.onBeforeRender = () => {
      field.material.uniforms.clock.value = gateTime;
    };
    shadow(p, x, z, 2.12);
    return g;
  }
  ring(g, blue, 0, 0, 0, 1.69, 0.265);
  ring(g, "!" + color, 0, 0, 0.19, 1.58, 0.114);
  ring(g, gold, 0, 0, 0.247, 1.78, 0.04);
  ball(
    g,
    new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.48 }),
    0,
    0,
    0,
    1.56,
    1.56,
    0.11,
  );
  for (let s of [-1, 1]) {
    cyl(g, gold, s * 1.52, -1.47, 0, 0.336, 0.53, 0.58);
    star(g, s * 1.61, 0, 0.34, 0.18);
  }
  star(g, 0, 1.75, 0.31, 0.376);
  portalWindow(g, id);
  shadow(p, x, z, 2);
  batch(g);
  return g;
}
function roomSet(g, id, obstacles) {
  roomTrim(g, id);
  let c = places[id].color;
  cyl(g, ["", "#401750", "#181959", "#8e467d"][id], 0, -0.17, 0, 10, 0.32);
  for (let i = -6; i <= 6; i++) {
    box(g, id === 2 ? "#546fb3" : "#7f3685", i, 0, 0, 0.018, 0.012, 14);
    box(g, id === 2 ? "#546fb3" : "#7f3685", 0, 0, i, 14, 0.012, 0.018);
  }
  for (let i = 0; i < 4; i++) {
    let side = group(g);
    side.rotation.y = (i * Math.PI) / 2;
    for (const x of [-5.073, -1.735, 1.735, 5.073]) {
      if (!i) continue;
      piece(
        side,
        "Window",
        x,
        0,
        -6.76,
        1,
        "glaze",
        id === 1 ? "#ffbbcb" : id === 2 ? "#b8ffff" : "#fff7fd",
      );
    }
    box(side, blue, 0, 0.52, -7, 14, 1, 0.4);
    box(side, "!" + c, 0, 1.07, -7, 14, 0.1, 0.5);
    box(side, blue, 0, 6.6, -7, 14, 1.4, 0.4);
    for (let x of [-6.9, -3.6, 3.6]) cyl(side, "#5432a8", x, 3, -7, 0.21, 6);
    for (let x of [-5, 5]) star(side, x, 4.7, -6.8, 0.4);
  }
  cyl(g, blue, 0, 7.4, 0, 10, 0.22);
  cyl(g, c, 0, 0.012, 0, 3.45, 0.02);
  ring(g, gold, 0, 0.04, 0, 3.29, 0.063).rotation.x = Math.PI / 2;
  if (id === 1) {
    box(g, "#301049", 0, 3.33, -6.63, 7.3, 4.26, 0.32);
    let tex = new T.TextureLoader().load("img/kingdom.jpg");
    tex.colorSpace = T.SRGBColorSpace;
    tex.repeat.y = 0.55;
    tex.offset.y = 0.36;
    mesh(
      g,
      new T.PlaneGeometry(6.91, 3.9),
      new T.MeshBasicMaterial({ map: tex }),
      0,
      3.33,
      -6.45,
    );
    for (let x of [-3.6, -1.96, 1.96, 3.6])
      for (let z of [0, 2.1]) {
        cushions(g, x, z);
        obstacles.push([x, z, 0.83]);
      }
    for (let s of [-1, 1])
      for (let i = 0; i < 6; i++)
        cyl(
          g,
          i % 2 ? red : "#b62061",
          s * (3.92 + 0.48 * i),
          3.35,
          -6.34,
          0.35,
          6.64,
        );
  } else if (id === 2) {
    for (let x of [-5, 0, 5]) {
      let z = x ? -1 : -5;
      obstacles.push([x, z, 1.15]);
      if (!piece(g, "Incubator", x, 0, z))
        for (let y of [0.48, 4.52]) {
          cyl(g, blue, x, y, z, 1.13, 0.91);
          cyl(g, "!" + aqua, x, y + 0.31, z, 1.18, 0.107);
        }
      cyl(
        g,
        new T.MeshStandardMaterial({
          color: aqua,
          transparent: true,
          opacity: 0.26,
        }),
        x,
        2.5,
        z,
        1,
        3.4,
      );
      for (let i = 0; i < 9; i++)
        ball(
          g,
          "!#adfff2",
          x + 0.6 * Math.sin(i * 3),
          1.25 + i * 0.3,
          z + 0.42 * Math.cos(i),
          0.07 + i * 0.016,
        );
      mesh(g, new T.OctahedronGeometry(0.69), x ? gold : pink, x, 2.6, z);
    }
  } else {
    for (let s of [-1, 1]) {
      const sofa = piece(g, "Sofa", s * 5, 0, 0);
      if (sofa) sofa.rotation.y = s > 0 ? Math.PI : 0;
      else {
        box(g, pink, s * 5, 0.67, 0, 1.74, 1.31, 4);
        box(g, "#ff91c4", s * 5.61, 1.42, 0, 0.58, 1.5, 4);
      }
      for (let i = -1; i <= 1; i++) {
        if (!sofa) ball(g, i ? gold : aqua, s * 5, 1.51, i * 1.18, 0.52);
        obstacles.push([s * 5, i * 1.33, 1.1]);
      }
    }
    for (let i = -1; i <= 1; i++) {
      let tex = new T.TextureLoader().load(
        "img/" + places[i + 1].picture + ".webp",
      );
      tex.colorSpace = T.SRGBColorSpace;
      mesh(
        g,
        new T.PlaneGeometry(2.04, 2.04),
        new T.MeshBasicMaterial({ map: tex }),
        i * 2.35,
        3.45,
        -6.55,
      );
    }
  }
}
export function build(parent, id) {
  let exit,
    guests,
    expand,
    g = group(parent),
    obstacles = [],
    targets = [],
    p = places[id];
  if (!id) {
    piece(g, "Cliff", 0, -0.116, 0, 3.21, "stone");
    cyl(g, "#7339ab", 0, -0.39, 0, 12.21, 0.77);
    garden(g);
    for (let i = 0; i < 24; i++) {
      let a = (i * Math.PI) / 12,
        x = Math.sin(a) * 11.88,
        z = Math.cos(a) * 11.88;
      if (Math.abs(z - 2) < 2.57 || Math.abs(x) < 2.1) continue;
      if (available("Willow")) {
        if (i % 3 === 1) {
          candy(g, x, 0, z, 1.23);
          obstacles.push([x, z, 0.21]);
        } else if (z < -3 || Math.abs(x) > 8.95) {
          const tree = piece(
            g,
            "Willow",
            x,
            0,
            z,
            0.764 + 0.36 * (0.5 + 0.5 * Math.cos(i * 13)),
          );
          tree.rotation.y = i * 1.68;
          obstacles.push([x, z, 0.295]);
        }
        piece(g, "Bloom", x * 0.96, 0, z * 0.96, 1.22);
        continue;
      }
      ball(g, i % 2 ? pink : "#fc94f2", x, -0.55, z, 1.72, 0.84, 1.72);
      if (i % 3 === 1) {
        candy(g, x, 0, z, 1.36);
        obstacles.push([x, z, 0.22]);
      }
      for (let j = 0; j < 4; j++)
        ball(
          g,
          [white, pink, gold, blue][j],
          x * 0.84 + j * 0.18,
          0.12,
          z * 0.86 + 0.27 * Math.cos(i + j),
          0.151,
          0.25,
          0.16,
        );
    }
    island(g, 0, 2.232, -52, 2.08);
    if (available("Lantern")) {
      for (const s of [-1, 1]) {
        for (const [u, z] of [
          [3.46, -5.58],
          [9.798, -2.163],
          [4.3, 6.6],
        ]) {
          const x = s * u;
          piece(
            g,
            z > 0 ? "Waylight" : "Lantern",
            x,
            0,
            z,
            z > 0 ? 0.76 : 1.074,
          );
          obstacles.push([x, z, 0.2]);
          shadow(g, x, z, 0.445);
        }
        island(g, s * 17.82, 1.57, -29.4, 1.1, false);
      }
    }
    island(g, -15, 0.47, 42, 1.73);
    island(g, 15, 0.17, 42, 1.42, false);
    rainbow(g, 0, -0.8, 44, 12);
    for (let s of [-1, 1]) {
      const arch = group(g, 34 * s, -0.73, 2);
      arch.rotation.y = Math.PI / 2;
      rainbow(arch, 0, 0, 0, 11);
    }
    island(g, -35, -1, -39, 1.32, false);
    island(g, 35, -1, -39, 1.3);
    for (const s of [-1, 1]) {
      const arc = rainbow(g, s * 18.6, -1.35, -31.44, 12.25);
      arc.scale.y = 0.847;
      arc.rotation.y = -s * 0.337;
    }
    gates.forEach(([x, z], i) => {
      portal(g, x, z, places[i + 1].color, i + 1);
      targets.push({ x, z, name: places[i + 1].name, dest: i + 1, y: 3.98 });
    });
  } else {
    roomSet(g, id, obstacles);
    exit = portal(g, 0, 5.68, p.color);
    targets.push(
      { x: 0, z: 5.68, name: "Exit", dest: 0, y: 3.98 },
      {
        x: 0,
        z: -4.6,
        name: ["", "Watch episodes", "Rocket trails", "Photo album"][id],
        panel: ["", "cinema", "lab", "album"][id],
        y: 2.26,
      },
    );
  }
  const x = id ? 3 : -2.57,
    z = id ? -2 : 0;
  const block = [x, z, 0.64],
    guide = { x, z, name: p.who, panel: "talk", y: 3.21 };
  obstacles.push(block);
  targets.push(guide);
  const shade = group(g, x, 0, z);
  shadow(shade, 0, 0, 0.88);
  batch(g);
  const air = id ? null : islandAir(g);
  if (!id) guests = outerLands(g, obstacles, targets, candy, castle);
  if (!id) expand = frontier(g, obstacles, targets, castle, candy);
  let npc = sheep(g, p.style, true);
  let stride = 0,
    phase = 0;
  npc.scale.setScalar(id ? 0.905 : 0.794);
  npc.position.set(x, id ? 0.773 : 0.689, z);
  let prize;
  if (id) {
    prize = star(g, -3, -0.1, -3, 0.56);
    targets.push({ x: -3, z: -3, name: "Collect", panel: "collect", y: 2.25 });
  }
  return {
    g,
    exit,
    obstacles,
    targets,
    expand,
    tick(t, player, collected, dt) {
      gateTime = t;
      currents(t);
      air?.(t, player);
      guests?.(t, player);
      const near = Math.hypot(player.x - guide.x, player.z - guide.z) < 3.35;
      const moving = !near && (phase + id) % 8 < 5;
      phase += dt;
      const lastX = guide.x,
        lastZ = guide.z;
      if (moving) {
        stride += dt;
        guide.x = block[0] = x + Math.sin(stride * 1.02) * (id ? 0.53 : 0.91);
        guide.z = block[1] = z + Math.sin(stride * 1.63) * (id ? 0.4 : 0.74);
      }
      const facing = near
        ? Math.atan2(player.x - guide.x, player.z - guide.z)
        : moving
          ? Math.atan2(guide.x - lastX, guide.z - lastZ)
          : 0.49 * Math.sin(t);
      npc.rotation.y +=
        Math.atan2(
          Math.sin(facing - npc.rotation.y),
          Math.cos(facing - npc.rotation.y),
        ) *
        (1 - Math.exp(-dt * 7));
      npc.position.x = shade.position.x = guide.x;
      npc.position.z = shade.position.z = guide.z;
      npc.position.y =
        (id ? 0.773 : 0.689) +
        (moving
          ? 0.099 * Math.abs(Math.sin(stride * 7))
          : 0.045 * Math.sin(t * 3));
      npc.animate(t, near || !moving, moving ? stride * 7 : null);
      npc.rotation.z = moving
        ? 0.075 * Math.sin(stride * 7)
        : 0.04 * Math.sin(t * 2);
      const greeting = near
        ? ["Race me!", "Movie time?", "Try a boost!", "Party time!"][id]
        : p.who;
      if (guide.el.textContent !== greeting) guide.el.textContent = greeting;
      if (prize) {
        prize.visible = !collected;
        prize.rotation.y = t * 1.8;
        prize.position.y = 1.21 + 0.19 * Math.sin(t * 3);
      }
    },
  };
}
