import {
  T,
  mesh,
  group,
  ball,
  cyl,
  ring,
  star,
  batch,
} from "./models.js?v=3ea8284f45bb";
import { piece } from "./atelier.js?v=19fa43244366";
import { cloud } from "./cloud-travel.js?v=29609b389777";
import { journal } from "./wishes.js?v=4999973a1def";

// Grade the orbiting sky itself. Keep stars, moons and planets world-anchored.
const palette = {
  cosmic: ["#151446", "#914af1", "#fba6d7"],
  sunrise: ["#4c369e", "#fd996c", "#fff39b"],
  sunset: ["#3f1456", "#df4288", "#ffb65f"],
  midnight: ["#040421", "#0d0e44", "#343372"],
  aurora: ["#120c50", "#046c95", "#2aedc0"],
  ocean: ["#15328d", "#159edf", "#62fffa"],
  rose: ["#671aa4", "#ff6ba0", "#ffbcf2"],
};
export function skyLight(sky) {
  const u = {
    tone: { value: 0 },
    zenith: { value: new T.Color() },
    middle: { value: new T.Color() },
    rimLight: { value: new T.Color() },
    phase: { value: 0 },
    boreal: { value: 0 },
  };
  sky.material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader =
      "varying vec3 arcRay;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n arcRay=position;",
      );
    shader.fragmentShader =
      `varying vec3 arcRay; uniform vec3 zenith,middle,rimLight;uniform float tone,phase,boreal;
 ` +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
 vec3 ray=normalize(arcRay);
 float height=clamp(.19+ray.y*.91,0.,1.);
 vec3 skyCol=mix(mix(rimLight,middle,smoothstep(.03,.38,height)),zenith,smoothstep(.34,.99,height));
 float wave=dot(ray.xz,vec2(4.,2.2));
 float bend=ray.y-.28-.11*sin(wave*2.7+phase*.18)-.15*sin(wave-phase*.21);
 float band=exp(-abs(bend)*6.)*(.52+.2*cos(wave*34.+phase*.5)+.163*sin(wave*17.+phase*.48));
 skyCol+=boreal*band*mix(vec3(.13,1.,.51),vec3(.29,.26,.92),smoothstep(.0,.32,bend));
 diffuseColor.rgb=mix(diffuseColor.rgb,skyCol*(.65+.74*diffuseColor.g)+diffuseColor.rgb*.24,tone);
 // A faint double band of ice dust travels across the ecliptic between planets.
 float lane=ray.y+.18*ray.x-.06*ray.z-.18-.034*sin(phase*.12+wave);
 float wisp=exp(-19.*abs(lane))+.35*exp(-65.*abs(lane+.062));
 diffuseColor.rgb+=wisp*(.032+diffuseColor.b*.087)*vec3(.39,.55,1.);
 `,
      );
  };
  return (key, t, high) => {
    const cols = palette[key];
    u.zenith.value.set(cols[0]);
    u.middle.value.set(cols[1]);
    u.rimLight.value.set(cols[2]);
    u.tone.value = key === "cosmic" ? (high ? 0.33 : 0) : 1;
    u.boreal.value = key === "aurora" ? 1 : high && key === "cosmic" ? 0.38 : 0;
    u.phase.value = t;
  };
}
function weather(root) {
  const count = 407;
  const pts = new T.BufferGeometry(),
    pos = new T.BufferAttribute(new Float32Array(count * 3), 3);
  pts.setAttribute("position", pos);
  const mat = new T.ShaderMaterial({
    uniforms: {
      tint: { value: new T.Color() },
      pixels: { value: 1 },
      shape: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float pixels;varying float fade;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
 fade=smoothstep(.65,3.,-p.z)*(1.-smoothstep(24.,38.,-p.z));
 gl_PointSize=clamp(pixels/max(.1,-p.z),1.,43.);}`,
    fragmentShader: `uniform float shape;uniform vec3 tint;varying float fade;
 void main(){vec2 p=(gl_PointCoord-.5)*2.;
 if(shape==1.)p.x=(p.x+.37*p.y)*10.;
 else if(shape==2.)p.x=(p.x+.76*p.y)*6.;
 else if(shape==3.)p.x=(p.x+.41*p.y)*1.76;
 float r=length(p);
 float a=1.-smoothstep(.2,1.,r);
 gl_FragColor=vec4(tint+vec3(.56*pow(max(0.,1.-r),3.)),a*fade);
 #include <colorspace_fragment>
 }`,
  });
  const points = new T.Points(pts, mat);
  points.frustumCulled = false;
  root.add(points);
  const spec = {
    snow: ["#edfaff", 144, 0, 1.53],
    rain: ["#78dafe", 216, 1, 16],
    petals: ["#ff699f", 134, 3, 1.9],
    meteors: ["#ffd372", 415, 2, 7],
    fireflies: ["#ffcf35", 110, 0, -0.55],
  };
  const wrap = (v, m) => v - m * Math.floor(v / m) - m / 2;
  return (k, t, p, eco) => {
    points.visible = k !== "clear";
    if (!points.visible) return;
    const [color, size, shape, speed] = spec[k],
      n = eco ? 249 : count;
    pts.setDrawRange(0, n);
    mat.uniforms.tint.value.set(color);
    mat.uniforms.shape.value = shape;
    mat.uniforms.pixels.value = size;
    for (let i = 0; i < n; i++) {
      let h = i * 70.143 - speed * t;
      const move =
        shape === 2
          ? t * 5.25
          : shape === 1
            ? t * 4.38
            : Math.sin(i + t * 0.83) * 1.065;
      pos.setXYZ(
        i,
        wrap(i * 18.927 + move - p.x, 36) + p.x,
        wrap(h - p.y, 17) + p.y + 5,
        wrap(i * i * 16.811 + i * 7.526 - p.z, 36) + p.z,
      );
    }
    pos.needsUpdate = true;
  };
}
function buildWish(kind, key) {
  const g = new T.Group();
  const gold = "#ffb02d";
  if (kind === "garden") {
    for (const side of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const x = (4.64 + i * 0.74) * side,
          z = 3.25 - i * 1.52;
        const it = group(g, x, 0, z);
        if (key === "crystals") {
          for (let j = 0; j < 3; j++) {
            const m = mesh(
              it,
              new T.OctahedronGeometry(0.506),
              ["#8b50ed", "#36fff7", "#ff71dc"][j],
              (j - 1) * 0.52,
              0.613 + j * 0.23,
              0,
            );
            m.scale.y = 1.98 + 0.43 * j;
            m.rotation.z = 0.51 - 0.38 * j;
          }
        } else if (key === "flowers") piece(it, "Bloom", 0, 0, 0, 1.66);
        else if (key === "trees") piece(it, "Willow", 0, 0, 0, 0.92);
        else if (key === "lanterns") {
          piece(it, "Lantern", 0, 0, 0, 1.61);
          star(it, 0, 3.8, 0, 0.24, "!#fff495");
        }
      }
  } else if (kind === "arch") {
    const colors =
      key === "rainbow"
        ? ["#ff4b78", "#ff9c29", "#ffea47", "#42f3ae", "#4bc9ff", "#be75ff"]
        : key === "gold"
          ? ["#ff8b1d", "#fff1a3", "#ffc326"]
          : ["#b6faff", "#4db1ff", "#61fffc"];
    colors.forEach((c, i) =>
      mesh(
        g,
        new T.TorusGeometry(10.3 + i * 0.274, 0.191, 8, 64, Math.PI),
        c,
        0,
        0.3,
        -6.47,
      ),
    );
  } else {
    for (const s of [-1, 1]) {
      const bg = group(g, s * 12.98, 2.42, -16.42);
      piece(bg, "Cliff", 0, -0.132, 0, 1.079);
      cyl(bg, "#e8c7ff", 0, 0, 0, 3.933, 0.243);
      if (key === "palace") piece(bg, "Palace", 0, 0.125, 0, 1.369);
      if (key === "beacons") {
        cyl(bg, "#fc94ba", 0, 3, 0, 0.93, 6, 2.388);
        for (let i = 1; i < 4; i++)
          cyl(bg, "#fff9e8", 0, 1.49 * i, 0, 2.52 - i * 0.373, 0.62);
        ball(bg, "!#ffed82", 0, 6.45, 0, 1.241);
        cyl(bg, gold, 0, 8.1, 0, 0.015, 2.377, 1.8);
      }
      if (key === "temple") {
        for (let j = 0; j < 8; j++) {
          const x = Math.sin((Math.PI * j) / 4) * 2.46,
            z = Math.cos((Math.PI * j) / 4) * 2.46;
          cyl(bg, "#fff3d4", x, 2.292, z, 0.267, 4.584, 0.41);
          cyl(bg, gold, x, 4.48, z, 0.54, 0.39);
        }
        ball(bg, "#4362ca", 0, 4.84, 0, 3.201, 2.221, 3.201);
        cyl(bg, gold, 0, 4.687, 0, 3.322, 0.318);
        star(bg, 0, 7.34, 0, 0.679, "!#ffe681");
      }
    }
  }
  batch(g);
  return g;
}
export function wonderland(scene) {
  let storage;
  try {
    storage = window.localStorage;
  } catch {}
  const book = journal(storage),
    root = group(scene),
    storm = weather(root);
  const sites = [group(root), group(root, cloud.x, cloud.y, cloud.z)],
    layers = new Map();
  let previous = null;
  return {
    book,
    update(active, p, t, eco) {
      root.visible = active;
      if (!active) return;
      const state = book.current();
      if (previous !== state) {
        for (const [kind, key] of Object.entries(state)) {
          if (kind === "weather" || kind === "sky" || key === "none") continue;
          const id = kind + ":" + key;
          if (!layers.has(id)) {
            const g = buildWish(kind, key);
            const pair = [g, g.clone()];
            pair.forEach((ob, i) => sites[i].add(ob));
            layers.set(id, { kind, key, pair });
          }
        }
        for (const { kind, key, pair } of layers.values())
          for (const o of pair) o.visible = state[kind] === key;
        previous = state;
      }
      sites[0].visible = Math.hypot(p.x, p.y, p.z) < 92;
      sites[1].visible =
        Math.hypot(p.x - cloud.x, p.y - cloud.y, p.z - cloud.z) < 95;
      storm(state.weather, t, p, eco);
    },
  };
}
