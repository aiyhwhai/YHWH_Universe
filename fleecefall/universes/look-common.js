// Shared machinery for the universe looks (CartoonSheep, Hand of YHWH, The
// Real Sheep). A look restyles the one game without touching its code:
//
// - Materials: every mesh's material is swapped, once, for the universe's own
//   (cached per source material), whether it came from a placeholder, a GLB
//   or a material the game assigns while playing. GLB materials carry their
//   class in `userData.ff_kind` (wool, skin, eye, shine, ink, glow, glass,
//   metal ...), written by the Blender sources in art/fleecefall/universes.
// - Screen finish: the scene is drawn into an offscreen target and finished by
//   one full-screen pass (outlines, paper, bloom, grading), then shown.
// - Lights, sky and fog are set from the universe's palette.
import { T } from "../src/models.js?v=d46dbc5a196b";

// ---- Material swap -----------------------------------------------------------
const SKIP = new WeakSet();
/** Never restyle this material (labels, the sky, the look's own helpers). */
export const keep = (m) => (m && SKIP.add(m), m);

export function kindOf(m) {
  const k = m.userData?.ff_kind;
  if (k) return k;
  if (m.isMeshBasicMaterial) return "basic";
  if (m.emissive && m.emissiveIntensity > 0.05 && m.emissive.getHex() !== 0) return "glow";
  if (m.transparent && m.opacity < 0.55) return "glass";
  if (m.metalness > 0.5) return "metal";
  return "base";
}

/** Copy what the game reads and writes on a material onto its replacement. */
export function carry(from, to) {
  for (const k of ["transparent", "opacity", "side", "depthWrite", "depthTest", "alphaTest", "vertexColors", "fog", "visible", "name", "blending", "polygonOffset", "polygonOffsetFactor", "polygonOffsetUnits"])
    if (k in from && k in to) to[k] = from[k];
  if (from.color && to.color) to.color.copy(from.color);
  if (from.map && "map" in to) to.map = from.map;
  if (from.emissive && to.emissive) {
    to.emissive.copy(from.emissive);
    to.emissiveIntensity = from.emissiveIntensity;
  }
  if ("flatShading" in from && "flatShading" in to) to.flatShading = from.flatShading;
  to.userData = { ...from.userData, ffFrom: from };
  return to;
}

/** Restyle every mesh in a scene with convert(material, mesh) -> material.
 * Runs every frame but only does work for materials it has not seen. */
export function restyler(convert) {
  const made = new WeakMap();
  const swap = (m, mesh) => {
    if (!m || SKIP.has(m) || m.userData?.ffLook) return m;
    let n = made.get(m);
    if (!n) {
      n = convert(m, mesh) || m;
      if (n !== m) n.userData.ffLook = true;
      made.set(m, n);
    }
    return n;
  };
  return function restyle(root) {
    root.traverse((o) => {
      if (!(o.isMesh || o.isInstancedMesh) || o.userData.ffKeepLook) return;
      const m = o.material;
      if (Array.isArray(m)) {
        for (let i = 0; i < m.length; i++) m[i] = swap(m[i], o);
      } else if (m) o.material = swap(m, o);
    });
  };
}

// A tiny shader patch helper: insert code before or after a three.js chunk.
export function patch(shader, where, code, before = false) {
  const key = `#include <${where}>`;
  shader = shader.replace(key, before ? code + "\n" + key : key + "\n" + code);
  return shader;
}

// World position for fragment effects, instancing included.
export const WORLD_VERT_DECL = "varying vec3 vFFWorld;\nvarying vec3 vFFNormalW;";
export const WORLD_VERT = `{
  vec4 ffw = vec4(transformed, 1.0);
  vec3 ffn = objectNormal;
  #ifdef USE_INSTANCING
    ffw = instanceMatrix * ffw;
    ffn = mat3(instanceMatrix) * ffn;
  #endif
  vFFWorld = (modelMatrix * ffw).xyz;
  vFFNormalW = normalize(mat3(modelMatrix) * ffn);
}`;

// Value noise for shaders.
export const NOISE_GLSL = `
float ffHash(vec3 p){ p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ffNoise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(ffHash(i), ffHash(i + vec3(1,0,0)), f.x), mix(ffHash(i + vec3(0,1,0)), ffHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(ffHash(i + vec3(0,0,1)), ffHash(i + vec3(1,0,1)), f.x), mix(ffHash(i + vec3(0,1,1)), ffHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
float ffFbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * ffNoise(p); p *= 2.03; a *= 0.5; } return s; }
float ffHash2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float ffNoise2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(ffHash2(i), ffHash2(i + vec2(1, 0)), f.x), mix(ffHash2(i + vec2(0, 1)), ffHash2(i + vec2(1, 1)), f.x), f.y); }
`;

// ---- Offscreen target and the final pass ------------------------------------
/** Draw the scene into an offscreen target (with a depth texture when
 * `depth`), then finish it on screen with `finish`, a ShaderMaterial whose
 * uniforms tColor, tDepth, uRes, uTime, uNear and uFar are kept up to date. */
export function createFinisher(renderer, { depth = true, msaa = 4, half = true } = {}) {
  const size = new T.Vector2();
  const make = () => {
    const rt = new T.WebGLRenderTarget(2, 2, {
      type: half ? T.HalfFloatType : T.UnsignedByteType,
      samples: msaa,
      depthBuffer: true,
    });
    if (depth) {
      rt.depthTexture = new T.DepthTexture(2, 2);
      rt.depthTexture.type = T.UnsignedIntType;
    }
    return rt;
  };
  const rt = make();
  const quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const quadScene = new T.Scene();
  quadScene.add(quad);
  const extra = [];
  const api = {
    rt,
    quadScene,
    quadCam,
    quad,
    resize() {
      renderer.getDrawingBufferSize(size);
      rt.setSize(size.x, size.y);
      for (const e of extra) e.resize?.(size.x, size.y);
    },
    /** A pass drawn between the scene and the finish (bloom). */
    add(pass) {
      extra.push(pass);
      pass.resize?.(size.x, size.y);
    },
    render(scene, camera, finish, time) {
      renderer.getDrawingBufferSize(size);
      if (rt.width !== size.x || rt.height !== size.y) api.resize();
      renderer.setRenderTarget(rt);
      renderer.render(scene, camera);
      for (const e of extra) e.render(renderer, rt, quadScene, quadCam, quad);
      const u = finish.uniforms;
      u.tColor.value = rt.texture;
      if (u.tDepth) u.tDepth.value = rt.depthTexture;
      u.uRes.value.set(size.x, size.y);
      u.uTime.value = time;
      if (u.uNear) {
        u.uNear.value = camera.near;
        u.uFar.value = camera.far;
      }
      quad.material = finish;
      renderer.setRenderTarget(null);
      renderer.render(quadScene, quadCam);
    },
  };
  return api;
}

export const FINISH_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
export const DEPTH_GLSL = `
float ffLinear(float d){ float z = d * 2.0 - 1.0; return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear)); }
float ffDepth(vec2 uv){ return ffLinear(texture2D(tDepth, uv).r); }
`;
/** Outline strength at uv from depth and colour edges (a Sobel of both). */
export const EDGE_GLSL = `
float ffLum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
vec2 ffEdges(vec2 uv, vec2 px){
  float d = ffDepth(uv);
  float gx = 0.0, gy = 0.0, cx = 0.0, cy = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    if (i == 0 && j == 0) continue;
    vec2 o = vec2(float(i), float(j)) * px;
    float wx = float(i) * (j == 0 ? 2.0 : 1.0);
    float wy = float(j) * (i == 0 ? 2.0 : 1.0);
    float dd = ffDepth(uv + o);
    vec3 c = texture2D(tColor, uv + o).rgb;
    float l = ffLum(c / (1.0 + c));
    gx += dd * wx; gy += dd * wy;
    cx += l * wx; cy += l * wy;
  }
  float depthEdge = sqrt(gx * gx + gy * gy) / max(d, 0.001);
  float colourEdge = sqrt(cx * cx + cy * cy);
  return vec2(depthEdge, colourEdge);
}
`;

export function finishMaterial(fragment, uniforms = {}, defines = {}) {
  return new T.ShaderMaterial({
    vertexShader: FINISH_VERT,
    fragmentShader: fragment,
    defines,
    uniforms: {
      tColor: { value: null },
      tDepth: { value: null },
      uRes: { value: new T.Vector2(1, 1) },
      uTime: { value: 0 },
      uNear: { value: 0.1 },
      uFar: { value: 1200 },
      ...uniforms,
    },
    depthTest: false,
    depthWrite: false,
  });
}

// ---- Bloom (The Real Sheep) ---------------------------------------------------
/** A small mip-chain bloom: bright parts of the HDR image are downsampled five
 * times and added back up, then read by the finish as tBloom. */
export function createBloom({ threshold = 1.0, levels = 5 } = {}) {
  const mk = () => new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, depthBuffer: false });
  const down = Array.from({ length: levels }, mk);
  const up = Array.from({ length: levels }, mk);
  const vert = FINISH_VERT;
  const pre = new T.ShaderMaterial({
    vertexShader: vert,
    uniforms: { tIn: { value: null }, uPx: { value: new T.Vector2() }, uThreshold: { value: threshold } },
    fragmentShader: `uniform sampler2D tIn; uniform vec2 uPx; uniform float uThreshold; varying vec2 vUv;
      void main(){ vec3 c = vec3(0.0);
        c += texture2D(tIn, vUv + uPx * vec2(-1.0, -1.0)).rgb; c += texture2D(tIn, vUv + uPx * vec2(1.0, -1.0)).rgb;
        c += texture2D(tIn, vUv + uPx * vec2(-1.0, 1.0)).rgb; c += texture2D(tIn, vUv + uPx * vec2(1.0, 1.0)).rgb; c *= 0.25;
        float l = max(c.r, max(c.g, c.b)); float k = max(0.0, l - uThreshold) / max(l, 1e-4);
        gl_FragColor = vec4(min(c * k, vec3(40.0)), 1.0); }`,
    depthTest: false,
  });
  const blur = new T.ShaderMaterial({
    vertexShader: vert,
    uniforms: { tIn: { value: null }, uPx: { value: new T.Vector2() } },
    fragmentShader: `uniform sampler2D tIn; uniform vec2 uPx; varying vec2 vUv;
      void main(){ vec3 c = texture2D(tIn, vUv).rgb * 4.0;
        c += texture2D(tIn, vUv + uPx * vec2(-1.0, -1.0)).rgb + texture2D(tIn, vUv + uPx * vec2(1.0, -1.0)).rgb;
        c += texture2D(tIn, vUv + uPx * vec2(-1.0, 1.0)).rgb + texture2D(tIn, vUv + uPx * vec2(1.0, 1.0)).rgb;
        gl_FragColor = vec4(c / 8.0, 1.0); }`,
    depthTest: false,
  });
  const upMat = new T.ShaderMaterial({
    vertexShader: vert,
    uniforms: { tIn: { value: null }, tAdd: { value: null }, uPx: { value: new T.Vector2() } },
    fragmentShader: `uniform sampler2D tIn; uniform sampler2D tAdd; uniform vec2 uPx; varying vec2 vUv;
      void main(){ vec3 c = vec3(0.0);
        c += texture2D(tIn, vUv + uPx * vec2(-1.0, 0.0)).rgb * 2.0; c += texture2D(tIn, vUv + uPx * vec2(1.0, 0.0)).rgb * 2.0;
        c += texture2D(tIn, vUv + uPx * vec2(0.0, -1.0)).rgb * 2.0; c += texture2D(tIn, vUv + uPx * vec2(0.0, 1.0)).rgb * 2.0;
        c += texture2D(tIn, vUv + uPx * vec2(-1.0, -1.0)).rgb; c += texture2D(tIn, vUv + uPx * vec2(1.0, -1.0)).rgb;
        c += texture2D(tIn, vUv + uPx * vec2(-1.0, 1.0)).rgb; c += texture2D(tIn, vUv + uPx * vec2(1.0, 1.0)).rgb;
        gl_FragColor = vec4(c / 12.0 + texture2D(tAdd, vUv).rgb, 1.0); }`,
    depthTest: false,
  });
  const api = {
    texture: up[0].texture,
    resize(w, h) {
      let x = Math.max(1, w >> 1), y = Math.max(1, h >> 1);
      for (let i = 0; i < levels; i++) {
        down[i].setSize(x, y);
        up[i].setSize(x, y);
        x = Math.max(1, x >> 1);
        y = Math.max(1, y >> 1);
      }
    },
    render(renderer, src, scene, cam, quad) {
      const draw = (m, target) => {
        quad.material = m;
        renderer.setRenderTarget(target);
        renderer.render(scene, cam);
      };
      pre.uniforms.tIn.value = src.texture;
      pre.uniforms.uPx.value.set(1 / src.width, 1 / src.height);
      draw(pre, down[0]);
      for (let i = 1; i < levels; i++) {
        blur.uniforms.tIn.value = down[i - 1].texture;
        blur.uniforms.uPx.value.set(1 / down[i - 1].width, 1 / down[i - 1].height);
        draw(blur, down[i]);
      }
      let prev = down[levels - 1];
      for (let i = levels - 2; i >= 0; i--) {
        upMat.uniforms.tIn.value = prev.texture;
        upMat.uniforms.tAdd.value = down[i].texture;
        upMat.uniforms.uPx.value.set(0.5 / prev.width, 0.5 / prev.height);
        draw(upMat, up[i]);
        prev = up[i];
      }
      api.texture = up[0].texture;
    },
  };
  return api;
}

// ---- Interface skin ------------------------------------------------------------
export function useStyleSheet(href, id) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.universe = id;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = href;
  document.head.append(l);
}

// ---- Canvas textures -------------------------------------------------------------
export function canvasTexture(size, draw, { repeat = false, srgb = true } = {}) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new T.CanvasTexture(c);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}

/** A gradient ramp texture for toon shading (nearest filtering keeps the
 * bands hard). */
export function rampTexture(steps) {
  const data = new Uint8Array(steps.length * 4);
  steps.forEach((v, i) => data.set([v * 255, v * 255, v * 255, 255], i * 4));
  const t = new T.DataTexture(data, steps.length, 1, T.RGBAFormat);
  t.minFilter = t.magFilter = T.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

/** Load a universe's models map on top of the game's own. */
export async function loadModels(loadOverrides, url) {
  try {
    return await loadOverrides(url);
  } catch {
    return 0;
  }
}
