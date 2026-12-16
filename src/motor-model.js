import {
  T,
  group,
  mesh,
  box,
  cyl,
  ball,
  batch,
  ring,
} from "./models.js?v=d9f1f303d1fb";
import { piece } from "./atelier.js?v=04dc00b1f09e";
import { fleet } from "./paddock.js?v=5be989b87c42";
export function tex(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (g) draw(g, w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const owned = new WeakSet();
export function own(obj) {
  owned.add(obj);
  return obj;
}
export function dispose(root) {
  root?.removeFromParent();
  root?.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    if (owned.has(o.geometry)) o.geometry.dispose();
    if (owned.has(o.material)) {
      o.material.map?.dispose();
      o.material.dispose();
    }
  });
}
export function panel3(parent, w, h, x, y, z, map, alpha = false) {
  return mesh(
    parent,
    own(new T.PlaneGeometry(w, h)),
    own(
      new T.MeshBasicMaterial({ map, transparent: alpha, depthWrite: !alpha }),
    ),
    x,
    y,
    z,
  );
}
export function stamp(g, w, d, color, opacity, y = 0.007) {
  const o = panel3(
    g,
    w,
    d,
    0,
    y,
    0,
    tex(128, 128, (c) => {
      const fade = c.createRadialGradient(64, 64, 5, 64, 64, 64);
      fade.addColorStop(0, color);
      fade.addColorStop(0.51, color + "88");
      fade.addColorStop(1, color + "00");
      c.fillStyle = fade;
      c.fillRect(0, 0, 128, 128);
    }),
    true,
  );
  o.material.opacity = opacity;
  o.rotation.x = -Math.PI / 2;
  return o;
}
// The stripes are evaluated on the curved, baked Blender skin. A virtual
// bank of softboxes gives the clearcoat a highlight even in open space.
function enamel(color, finish, graphics = 0, accent = "#ffffff") {
  const m = own(
    new T.MeshStandardMaterial({
      color,
      roughness: [0.23, 0.77, 0.13][finish],
      metalness: [0.17, 0.02, 0.56][finish],
      vertexColors: true,
      side: T.DoubleSide,
    }),
  );
  m.customProgramCacheKey = () => "motors-" + finish + "-" + graphics;
  m.onBeforeCompile = (s) => {
    s.uniforms.rsAccent = { value: new T.Color(accent) };
    s.vertexShader =
      "varying vec3 rsP;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nrsP=position;",
      );
    s.fragmentShader =
      "varying vec3 rsP;uniform vec3 rsAccent;\n" +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
 float x=abs(rsP.x), mark=${["0.", "step(.045,x)*step(x,.194)", "step(.13,rsP.x)*step(rsP.x,.37)+step(-.4,rsP.x)*step(rsP.x,-.367)", "step(.47,fract((rsP.z+rsP.y*.9)*3.2))*step(.71,x)+step(.28,x)*step(x,.39)"][graphics]};
 diffuseColor.rgb=mix(diffuseColor.rgb,rsAccent,mark*smoothstep(.22,.46,rsP.y));`,
        )
        .replace(
          "#include <opaque_fragment>",
          `
 vec3 ray=reflect(-normalize(vViewPosition),normal);
 float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
 float a=pow(max(0.,1.-abs(ray.y-.52)),16.);
 float b=pow(max(0.,1.-abs(ray.x+.69+ray.y*.31)),27.);
 float c=pow(max(0.,1.-abs(ray.y+.29)),22.);
 outgoingLight+=${[0.71, 0.19, 1.22][finish].toFixed(2)}*(vec3(.69,.86,1.)*(a*.62+rim*.59)+vec3(1.,.34,.44)*b*.48+vec3(.13,.56,.94)*c*.41);
 #include <opaque_fragment>`,
        );
  };
  return m;
}
const black = "#101224",
  rubber = "#151420",
  steel = "#555777",
  white = "!#ffffff";
// Decal artwork drawn on a canvas. Placeholders for final art, behind stable names.
export function decalTexture(kind, color) {
  return tex(256, 256, (c, w) => {
    c.translate(w / 2, w / 2);
    c.lineJoin = "round";
    c.lineWidth = 14;
    c.strokeStyle = "#101226";
    c.fillStyle = color;
    c.beginPath();
    if (kind === 1)
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 46 : 112,
          a = (i * Math.PI) / 5 - Math.PI / 2;
        c.lineTo(r * Math.cos(a), r * Math.sin(a));
      }
    else if (kind === 2)
      [
        [30, -118],
        [-62, 12],
        [-4, 12],
        [-34, 118],
        [66, -22],
        [8, -22],
      ].forEach(([x, y]) => c.lineTo(x, y));
    else if (kind === 3) {
      for (let a = 0; a < 4.4 * Math.PI; a += 0.08) {
        const r = 10 + a * 7.4;
        c.lineTo(r * Math.cos(a), r * Math.sin(a));
      }
      c.lineWidth = 30;
      c.strokeStyle = color;
      c.stroke();
      c.lineWidth = 8;
      c.strokeStyle = "#101226";
    } else if (kind === 4) {
      c.moveTo(-100, 80);
      c.bezierCurveTo(-110, -20, -40, -40, -30, -120);
      c.bezierCurveTo(10, -60, 30, -50, 40, -96);
      c.bezierCurveTo(90, -30, 120, 20, 100, 80);
      c.closePath();
    } else if (kind === 5) {
      c.arc(0, 0, 108, 0.5, 2 * Math.PI - 0.5);
      c.arc(38, 0, 84, -1.2, 1.2, true);
      c.closePath();
    } else if (kind === 6) {
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++)
          if ((i + j) % 2) c.rect(-110 + i * 55, -110 + j * 55, 55, 55);
    }
    if (kind !== 3) {
      c.fill();
      c.stroke();
    }
  });
}
export const carDims = [
  [2.24, 1, 1.31, 0.53, 0.77],
  [1.97, 0.94, 1.52, 0.64, 0.85],
  [2.46, 1.05, 1.29, 0.79, 0.78],
  [2.3, 1, 1.25, 0.62, 0.75],
  [2.43, 1.12, 1.14, 0.36, 0.78],
  [2.35, 1.1, 1.09, 0.39, 0.66],
];
export function vehicle(g, spec, detail = true, driver = true) {
  const { id, paint, accent, metal, glow, look, number } = spec,
    v = fleet[id];
  const [finish, graphics, kit, wing, rim, ride, lit, tint, bulb] = look;
  const [l, w, h, nose, tail] = carDims[id] || [2, 1, 1.29, 0.6, 0.81];
  const light = ["!#e1fbff", "!#4bffb5", "!#ffbb40", "!#ff71ef"][bulb];
  const neon = "!" + glow;
  const root = group(g),
    chassis = group(root),
    hull = group(chassis),
    wheels = [],
    jets = [],
    stops = [];
  const lift = v.ship ? 0.07 + 0.19 * ride : (ride - 1) * 0.049;
  hull.position.y = lift;
  const shell = piece(hull, "Shell" + id),
    glass = piece(hull, "Glass" + id);
  if (shell && glass) {
    shell.material = enamel(paint, finish, graphics, accent);
    glass.material = enamel(["#172643", "#204e74", "#763524"][tint], 2);
  } else {
    ball(hull, paint, 0, 0.49, 0, w, 0.46, l);
    ball(hull, "#182c4d", 0, 0.89, 0, 0.75, 0.41, 1.2);
  }
  if (driver) {
    const y = v.ship ? 1.52 : h + 0.218;
    const head = piece(hull, "RamMascot", 0, y, 0.16, 0.68);
    if (!head) ball(hull, "#ffead9", 0, y, 0.16, 0.25);
  }
  const numberLabel = String(number).padStart(2, "0");
  function plate(x, y, z, side) {
    const p = panel3(
      hull,
      side ? 0.435 : 0.556,
      side ? 0.288 : 0.144,
      x,
      y,
      z,
      tex(256, side ? 166 : 66, (c, a, b) => {
        c.fillStyle = side ? accent : "#ffe992";
        c.fillRect(0, 0, a, b);
        c.fillStyle = "#101226";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.font = "italic 1000 " + (side ? 149 : 51) + "px sans-serif";
        c.fillText(
          side ? numberLabel : "BAA · " + numberLabel,
          128,
          b * 0.53,
          241,
        );
      }),
    );
    p.rotation.y = (side * Math.PI) / 2;
  }
  const shadows = [];
  if (detail) {
    shadows.push(stamp(root, w * 3.79, l * 2.84, "#020317", 0.97));
    if (lit) shadows.push(stamp(root, 3.8, 5.9, glow, lit === 1 ? 0.43 : 0.98, 0.016));
  }
  const spin = (m) => {
    m.rotation.z = Math.PI / 2;
    return m;
  };
  for (const side of [-1, 1]) {
    const sideBody = group(hull);
    sideBody.scale.x = side;
    if (v.ship) {
      const pod = group(sideBody, 0.94, 0.77, 1.75);
      for (let j = 0; j < (rim === 2 ? 3 : 1); j++) {
        const port = group(
          pod,
          rim === 2 ? 0.154 * Math.cos(j * 2.095) : 0,
          rim === 2 ? 0.154 * Math.sin(j * 2.095) : 0,
        );
        if (rim === 2) port.scale.setScalar(0.52);
        cyl(port, metal, 0, 0, 0, 0.321, 0.39, 0.295).rotation.x = Math.PI / 2;
        cyl(port, black, 0, 0, 0.204, 0.285, 0.025).rotation.x = Math.PI / 2;
        ring(port, neon, 0, 0, 0.223, rim === 3 ? 0.17 : 0.237, 0.035);
        if (rim === 1)
          for (let k = 0; k < 6; k++) {
            let vane = group(port);
            vane.rotation.z = (k * Math.PI) / 3;
            box(vane, accent, 0, 0.285, 0.23, 0.162, 0.065, 0.114);
          }
        const plume = ball(port, neon, 0, 0, 0.304, 0.15, 0.15, 0.28);
        jets.push(plume);
      }
      box(sideBody, accent, 0.937, 0.812, 0.3, 0.103, 0.119, 2.4);
      for (let k = 0; k <= kit; k++)
        box(
          sideBody,
          k === 0 ? paint : metal,
          1.083 + k * 0.094,
          0.64,
          0.67,
          0.092,
          0.147,
          1.97,
        ).rotation.y = 0.19;
      const bow = id === 9 ? -2.59 : -0.97 - (id - 6) * 0.148;
      ball(sideBody, light, 0.66, 0.627, bow, 0.093, 0.069, 0.31);
      if (wing)
        for (let u = 0; u < (wing === 3 ? 2 : 1); u++) {
          const blade = group(sideBody, 0.92 + u * 0.247, 0.94, 1.18);
          blade.rotation.z = -[0, 0.21, 0.97, 0.49][wing];
          box(blade, paint, 0, 0.22, 0, 0.09, 0.69, 0.553).rotation.x = 0.47;
          box(blade, neon, 0, 0.545, 0.212, 0.105, 0.065, 0.51).rotation.x =
            0.47;
        }
    } else {
      const width = w * (1 + kit * 0.018);
      for (const z of [-l * 0.605, l * 0.605]) {
        const bogie = group(
          chassis,
          side *
            (width -
              0.077 +
              (z > 0 ? [0.036, 0.01, 0.025, 0.048, 0.067, 0.068][id] : 0)),
          0.378,
          z,
        );
        const wheel = group(bogie);
        wheels.push({ wheel, bogie, front: z < 0 });
        spin(cyl(wheel, rubber, 0, 0, 0, 0.38, 0.288));
        const face = group(wheel, side * 0.15, 0, 0);
        face.rotation.y = (side * Math.PI) / 2;
        spin(cyl(wheel, black, side * 0.148, 0, 0, 0.297, 0.009));
        ring(face, metal, 0, 0, 0.016, 0.274, 0.021);
        if (detail) {
          ring(face, steel, 0, 0, 0.002, 0.315, 0.005);
          ring(face, steel, 0, 0, 0.003, 0.218, 0.019);
          ring(face, "#adadbf", 0, 0, 0.001, 0.169, 0.02);
          const spokes = [5, 8, 12, 4][rim];
          for (let j = 0; j < spokes; j++) {
            const u = group(face);
            u.rotation.z = (j * Math.PI * 2) / spokes;
            box(
              u,
              metal,
              0,
              0.157,
              0.022,
              [0.059, 0.045, 0.026, 0.148][rim],
              0.22,
              0.037,
            ).rotation.z = [0, 0.24, -0.17, 0.32][rim];
            ball(u, black, 0, 0.056, 0.055, 0.012);
          }
        }
        ball(face, metal, 0, 0, 0.031, 0.081, 0.081, 0.033);
        ball(face, accent, 0, 0, 0.059, 0.042, 0.042, 0.014);
        if (kit > 0 && detail) {
          for (let j = 0; j < 16; j++) {
            const a = ((j + 0.5) * Math.PI) / 16;
            box(
              sideBody,
              kit === 1 ? paint : accent,
              width - 0.008,
              0.367 + 0.439 * Math.sin(a),
              z + 0.439 * Math.cos(a),
              0.128,
              0.054,
              0.096,
            ).rotation.x = Math.PI / 2 - a;
          }
        }
      }
      const y = nose * 0.73;
      box(
        sideBody,
        black,
        0.61 * w,
        y,
        -l + 0.01,
        0.552,
        0.136,
        0.11,
      ).rotation.y = -0.12;
      for (let k = -1; k <= 1; k++)
        box(
          sideBody,
          light,
          0.623 * w + k * 0.137,
          y + 0.017 * k,
          -l - 0.047,
          0.116,
          0.058,
          0.027,
        ).rotation.z = 0.15;
      box(
        sideBody,
        black,
        0.622 * w,
        tail - 0.169,
        l - 0.01,
        0.62,
        0.164,
        0.081,
      );
      const stop = box(
        sideBody,
        "!#ff2255",
        0.622 * w,
        tail - 0.147,
        l + 0.039,
        0.566,
        0.074,
        0.026,
      );
      stops.push(stop);
      if (id === 2 || id === 3)
        for (let i = 0; i < 2; i++)
          ring(
            sideBody,
            "!#ff5949",
            0.51 + i * 0.235,
            tail - 0.154,
            l + 0.064,
            0.082,
            0.021,
          );
      box(
        sideBody,
        kit === 2 ? accent : paint,
        width - 0.037,
        0.186,
        0,
        0.159,
        0.153,
        l * 0.852,
      );
      box(sideBody, black, width, 0.123, 0, 0.176, 0.057, l * 0.87);
      if (lit)
        box(sideBody, neon, width - 0.055, 0.093, 0, 0.072, 0.036, l * 0.86);
      if (detail) {
        box(sideBody, black, w * 0.94, 0.686, 0.35, 0.027, 0.039, 0.18);
        for (let j = 0; j < 3; j++)
          box(
            sideBody,
            black,
            w * 0.956,
            0.513,
            0.49 + j * 0.092,
            0.038,
            0.259,
            0.041,
          ).rotation.x = 0.34;
        if (id === 2 || id === 4)
          for (let j = 0; j < 4; j++)
            box(
              sideBody,
              black,
              0.34,
              0.804 - j * 0.028,
              -1.035 - j * 0.117,
              0.259,
              0.044,
              0.08,
            );
      }
      if (wing) {
        box(
          sideBody,
          black,
          0.623,
          tail + 0.18,
          l - 0.304,
          0.057,
          wing === 1 ? 0.19 : 0.45,
          0.142,
        ).rotation.x = 0.299;
        box(
          sideBody,
          accent,
          w * 0.994,
          tail + (wing === 1 ? 0.169 : 0.417),
          l - 0.254,
          0.064,
          0.186,
          0.381,
        );
      }
    }
    if (detail) {
      const ex = v.ship ? 0.94 : w * 0.712;
      if (!v.ship) {
        for (let i = 0; i < 1 + Number(kit > 0); i++) {
          const port = group(sideBody, ex - i * 0.192, 0.245, l + 0.041);
          cyl(port, metal, 0, 0, 0, 0.085, 0.194).rotation.x = Math.PI / 2;
          ball(port, black, 0, 0, 0.103, 0.072, 0.072, 0.015);
          jets.push(ball(port, neon, 0, 0, 0.11, 0.056, 0.056, 0.084));
        }
        plate(side * w * 0.97, 0.463, -0.049, side);
      }
    }
  }
  if (!v.ship) {
    box(hull, black, 0, 0.181, -l, 0.843, 0.183, 0.076);
    for (let j = -4; j <= 4; j++)
      box(hull, steel, j * 0.086, 0.192, -l - 0.043, 0.014, 0.146, 0.019);
    box(hull, black, 0, 0.126, -l + 0.031, w * 1.871, 0.065, 0.242);
    box(
      hull,
      kit === 2 ? accent : paint,
      0,
      0.134,
      -l - 0.083,
      w * 1.78,
      0.036,
      0.038,
    );
    box(hull, black, 0, 0.162, l - 0.038, w * 1.87, 0.117, 0.198);
    for (let j = -3; j <= 3; j++)
      box(hull, black, j * 0.14, 0.16, l + 0.042, 0.043, 0.176, 0.259);
    if (wing === 3)
      for (let s of [-1, 1])
        box(
          hull,
          paint,
          s * 0.606,
          tail + 0.426,
          l - 0.232,
          0.938,
          0.083,
          0.238,
        ).rotation.z = s * 0.121;
    else if (wing)
      box(
        hull,
        paint,
        0,
        tail + (wing === 1 ? 0.14 : 0.394),
        l - 0.237,
        w * 2,
        0.087,
        0.257,
      ).rotation.x = 0.16;
    if (detail) plate(0, 0.419, l + 0.056, 0);
  } else if (detail) plate(0, 0.746, 2.14, 0);
  // Decal on one or both flanks, placed by the garage sliders.
  const [kind, along, rise, size, sides] = spec.decal || [0];
  if (kind && detail)
    for (const side of [-1, 1]) {
      if ((sides === 1 && side > 0) || (sides === 2 && side < 0)) continue;
      const span = 0.2 + size * 0.14;
      const p = v.ship
        ? panel3(hull, span, span, side * 1.255, 0.6 + rise * 0.07, 0.25 + along * 0.17, decalTexture(kind, accent), true)
        : panel3(hull, span, span, side * (w * 0.99 + 0.012), 0.3 + rise * 0.075, along * l * 0.12, decalTexture(kind, accent), true);
      p.rotation.y = (side * Math.PI) / 2;
      p.material.polygonOffset = true;
      p.material.polygonOffsetFactor = -2;
    }
  // Twin recovery rockets, lit only after an island-edge fall.
  const rockets = group(root, 0, v.ship ? 0.9 : 0.62, (v.ship ? 1.2 : l) - 0.1);
  rockets.visible = false;
  const fire = [];
  for (const side of [-1, 1]) {
    const pod = group(rockets, side * (v.ship ? 0.7 : w * 0.55), 0.18, 0);
    cyl(pod, steel, 0, 0, 0, 0.12, 0.62).rotation.x = Math.PI / 2;
    ball(pod, "#ff4b66", 0, 0, -0.34, 0.12, 0.12, 0.16);
    ring(pod, neon, 0, 0, 0.32, 0.12, 0.03);
    fire.push(ball(pod, "!#ffb347", 0, 0, 0.6, 0.11, 0.11, 0.4));
  }
  const animated = new Map([...jets, ...stops].map((o) => [o, o.parent]));
  for (const o of animated.keys()) o.removeFromParent();
  batch(hull);
  for (const [o, p] of animated) p.add(o);
  for (const { wheel } of wheels) batch(wheel);
  return {
    root,
    chassis,
    shadows,
    drive(s, dt, t) {
      for (const { wheel, bogie, front } of wheels) {
        wheel.rotation.x -= (s.speed * dt) / 0.38;
        if (front) bogie.rotation.y = -s.turn * 0.27;
      }
      chassis.rotation.z = s.turn * (v.ship ? -0.32 : -0.043);
      if (v.ship) chassis.position.y = 0.054 * Math.sin(t * 4);
      for (const flame of jets) {
        flame.visible = !!(v.ship || s.boost || s.burst);
        const k = s.boost || s.burst ? 1.1 : 0.23;
        flame.scale.z = k * (0.92 + 0.08 * Math.sin(47 * t));
        flame.position.z = k * 0.91 + (v.ship ? 0.224 : 0.1);
      }
      for (const light of stops) light.scale.y = s.brake ? 0.143 : 0.075;
      rockets.visible = !!s.fall?.rockets;
      if (rockets.visible)
        for (const f of fire) {
          f.scale.z = 1.4 + 0.5 * Math.sin(61 * t);
          f.position.z = 0.55 + 0.2 * f.scale.z;
        }
    },
  };
}
