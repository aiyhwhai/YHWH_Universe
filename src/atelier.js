import * as T from "../assets/three.module.min.js?v=f7cee3c75334";

// These static GLBs come from art/workshop.py. Each named part has a single
// indexed primitive. The game supplies joints, dyes and lighting at runtime.
const models = new Map(),
  finishes = new Map();
const decoder = new TextDecoder();
export function decodeParts(data) {
  const view = new DataView(data);
  if (
    view.getUint32(0, true) !== 0x46546c67 ||
    view.getUint32(4, true) !== 2 ||
    view.getUint32(8, true) !== data.byteLength
  )
    throw Error("Invalid GLB");
  const size = view.getUint32(12, true),
    meta = JSON.parse(decoder.decode(new Uint8Array(data, 20, size)));
  const start = 28 + size;
  const attribute = (i, type, dimensions, normalized = false) => {
    const a = meta.accessors[i],
      b = meta.bufferViews[a.bufferView];
    const stride = b.byteStride
      ? b.byteStride / type.BYTES_PER_ELEMENT
      : dimensions;
    const array = new type(
      data,
      start + (b.byteOffset || 0) + (a.byteOffset || 0),
      a.count * stride,
    );
    if (stride === dimensions)
      return new T.BufferAttribute(array, dimensions, normalized);
    return new T.InterleavedBufferAttribute(
      new T.InterleavedBuffer(array, stride),
      dimensions,
      0,
      normalized,
    );
  };
  const parts = new Map();
  for (const mesh of meta.meshes) {
    const { indices, attributes: a } = mesh.primitives[0];
    const g = new T.BufferGeometry();
    g.name = mesh.name;
    g.setAttribute("position", attribute(a.POSITION, Float32Array, 3));
    g.setAttribute("normal", attribute(a.NORMAL, Int8Array, 3, true));
    g.setAttribute("color", attribute(a.COLOR_0, Uint16Array, 4, true));
    g.setIndex(attribute(indices, Uint16Array, 1));
    g.computeBoundingSphere();
    parts.set(g.name, g);
  }
  for (const [name, geo] of parts) {
    const far = parts.get(name + "_far");
    if (far) {
      const levels = { near: geo, far };
      // Kept off userData so Three.js can serialize or clone a whole scene.
      for (const g of [geo, far])
        Object.defineProperty(g, "odysseyLevels", { value: levels });
    }
  }
  return parts;
}
const sources = [
  "../assets/motors.glb?v=e1cd8a808c50",
  "../assets/centrecourt.glb?v=5165717d62b1",
  "../assets/bourse.glb?v=df6a6364b770",
  "../assets/stardust.glb?v=f93456211e72",
  "../assets/flock.glb?v=46542b9b5f3f",
  "../assets/flight.glb?v=77ca38f6d8f0",
  "../assets/gates.glb?v=f404a06ad4d7",
  "../assets/land.glb?v=2808247e8fa3",
  "../assets/lounge.glb?v=6febc0a1c7c9",
  "../assets/palace.glb?v=259871c6621a",
];
async function install(path) {
  const ctrl = new AbortController(),
    timeout = setTimeout(() => ctrl.abort(), 7000);
  try {
    const response = await fetch(new URL(path, import.meta.url), {
      signal: ctrl.signal,
    });
    if (!response.ok) throw Error("Model unavailable");
    const parts = decodeParts(await response.arrayBuffer());
    for (const [key, g] of parts) models.set(key, g);
  } catch (e) {
    // Network hiccups should never force the player into the 2D error screen.
    console.warn("Using lightweight geometry", path, e);
  } finally {
    clearTimeout(timeout);
  }
}
let outer;
export const loadOuter = () =>
  (outer ??= install("../assets/outer.glb?v=0774e9be4de1"));
let club;
export const loadClub = () =>
  (club ??= install("../assets/pool.glb?v=f68685c65fc2"));
let summoning;
export function summonAureus() {
  return (summoning ??= install("../assets/cloudspire.glb?v=9c998bd94650"));
}
export const artReady =
  typeof window === "undefined"
    ? Promise.resolve()
    : Promise.all(sources.map(install));

function finish(kind, dye) {
  const key = kind + dye;
  if (finishes.has(key)) return finishes.get(key);
  const wool = kind === "wool",
    gold = kind === "metal",
    matte = kind === "stone" || kind === "skin";
  const m = new T.MeshStandardMaterial({
    color: dye,
    vertexColors: true,
    roughness: wool ? 0.92 : matte ? 0.61 : gold ? 0.25 : 0.31,
    metalness: gold ? 0.29 : 0.015,
  });
  m.customProgramCacheKey = () => "Odyssey/" + kind;
  m.onBeforeCompile = (shader) => {
    if (wool) {
      shader.vertexShader =
        "varying vec3 woolPosition;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n woolPosition = position;",
        );
      shader.fragmentShader =
        "varying vec3 woolPosition;\n" + shader.fragmentShader;
    }
    const term = wool
      ? `
     // The nap tracks the animated coat. Fade it smoothly below a pixel.
     vec3 thread = woolPosition * 145.;
     float stitch=sin(thread.x+1.4*cos(thread.z))*cos(thread.y+1.6*sin(thread.x+thread.z));
     float fiber=1.-smoothstep(.75,3.8,length(fwidth(thread)));
     outgoingLight*=.968+stitch*.12*fiber;
     outgoingLight+=pow(fresnel,2.1)*vec3(.31,.185,.115)*diffuseColor.rgb;
    `
      : matte
        ? `outgoingLight+=mix(vec3(.085,.044,.077),vec3(.18,.16,.21),normal.y*.5+.5)*fresnel*fresnel;`
        : `
     vec3 bounce=reflect(-eye,normal);
     float strip=pow(max(0.,1.-abs(bounce.y-.48)),11.)*smoothstep(-.7,.3,bounce.z);
     float boxLight=smoothstep(.90,.99,dot(bounce,normalize(vec3(-.57,.57,.65))));
     outgoingLight+=vec3(1.,.86,.68)*(.19*strip+.36*boxLight)+vec3(.16,.18,.255)*pow(fresnel,3.);
    `;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
     vec3 eye=normalize(vViewPosition);
     float fresnel=clamp(1.-abs(dot(eye,normal)),0.,1.);
     ${term}
     #include <opaque_fragment>
   `,
    );
  };
  finishes.set(key, m);
  return m;
}
export function piece(
  parent,
  name,
  x = 0,
  y = 0,
  z = 0,
  size = 1,
  kind = "glaze",
  dye = "#ffffff",
) {
  const geo = models.get(name);
  if (!geo) return null;
  const mesh = new T.Mesh(geo, finish(kind, dye));
  mesh.position.set(x, y, z);
  mesh.name = name;
  mesh.scale.setScalar(size);
  parent.add(mesh);
  return mesh;
}
export const available = (name) => models.has(name);
