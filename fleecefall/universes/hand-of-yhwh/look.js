// Hand of YHWH: ink and cel, a hand-drawn shonen anime that is also a comic
// page. Colour is flat. Light and shade are two tones with a hard edge
// between them, and that edge breaks up into halftone dots, as on a printed
// page; what lies deepest in shade takes a third, darker tone. Every shape
// is inked in black with a line that swells and thins like a brush pen (the
// silhouette heavy, the lines inside it light) and is redrawn "on twos",
// twelve drawings a second. The sky is painted: a deep blue with hard-edged
// summer clouds. When the view moves fast, focus lines streak in from the
// edge of the frame, and a puff of smoke is a scalloped cloud with a curl
// inked in it, as it would be in a comic.
//
// How it is drawn. The scene is drawn flat: each material writes its own
// colour and, beside it (in alpha), how much light falls on it. The finish
// then inks the lines from the flat colours and the depth, so a line falls
// between two colours and never along the edge of a shadow, and lays the
// tones and their dots from the light. Drawn any other way (a builder
// thumbnail), a material shades itself in the same two tones.
import { T } from "../../src/models.js?v=1eea3ae24252";
import { keep, kindOf, carry, restyler, patch, createFinisher, finishMaterial, DEPTH_GLSL, NOISE_GLSL, canvasTexture, useStyleSheet } from "../look-common.js?v=31226d36ad4f";

const INK = "#0f0d18";
const PAPER = "#fffdf6";
// What shade does to a colour (multiplied, in linear light): cooler and
// deeper, never grey.
const SHADE = [0.4, 0.43, 0.74];
const DEEP = [0.2, 0.21, 0.46];
// Light at which shade begins, half the width of the dotted band round it,
// and the light under which the deep tone begins. (Full sun on level ground
// is about 1.1, the same ground in a cast shadow about 0.5.)
const BAND = [0.6, 0.13, 0.27];

const TONE_GLSL = `
vec3 ffShadeOf(vec3 c, vec3 k){ vec3 s = c * k; float l = dot(s, vec3(0.299, 0.587, 0.114)); return max(mix(vec3(l), s, 1.18), 0.0); }
`;

export function createLook({ phone, reducedMotion, universe }) {
  useStyleSheet(new URL("./look.css?v=fa2ab4818c60", import.meta.url).href, universe.id);
  const shared = {
    uDeferred: { value: 0 },
    uShade: { value: new T.Vector3(...SHADE) },
    uDeep: { value: new T.Vector3(...DEEP) },
    uBand: { value: new T.Vector3(...BAND) },
  };

  // Cel: the surface's own colour, flat, and the light on it kept apart.
  // gloss > 0 adds the hard white glint of polished things.
  function cel(from, { gloss = 0 } = {}) {
    const m = new T.MeshLambertMaterial();
    carry(from, m);
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, shared);
      s.fragmentShader = s.fragmentShader.replace(
        "void main() {",
        `uniform float uDeferred; uniform vec3 uShade; uniform vec3 uDeep; uniform vec3 uBand;
         float ffLit = 1.0;
         ${TONE_GLSL}
         void main() {`,
      );
      s.fragmentShader = patch(
        s.fragmentShader,
        "opaque_fragment",
        `{
          vec3 ffA = diffuseColor.rgb;
          float ffL = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)) / max(max(ffA.r, max(ffA.g, ffA.b)), 0.04);
          ${gloss ? `
          #if NUM_DIR_LIGHTS > 0
          {
            vec3 ffH = normalize(directionalLights[0].direction + normalize(vViewPosition));
            float ffS = pow(max(dot(normalize(normal), ffH), 0.0), ${gloss.toFixed(1)});
            float ffG = step(0.55, ffS) * step(uBand.x, ffL);
            ffA = mix(ffA, vec3(1.0), ffG * 0.92);
            ffL = max(ffL, ffG * 2.0);
          }
          #endif` : ""}
          if (uDeferred > 0.5) {
            outgoingLight = ffA;
            ffLit = clamp(ffL * 0.5, 0.0, 1.0);
          } else {
            vec3 ffC = mix(ffShadeOf(ffA, uShade), ffA, step(uBand.x, ffL));
            outgoingLight = mix(ffShadeOf(ffA, uDeep), ffC, step(uBand.z, ffL));
          }
        }`,
        true,
      );
      s.fragmentShader = patch(s.fragmentShader, "opaque_fragment", "#ifdef OPAQUE\nif (uDeferred > 0.5) gl_FragColor.a = ffLit;\n#endif");
    };
    m.customProgramCacheKey = () => "hy-cel" + gloss;
    return m;
  }

  const GLOSS = { metal: 26, chrome: 40, gold: 26, glass: 40, hoof: 22, horn: 18, plastic: 30, paint: 30, crystal: 40, ice: 34, nose: 22 };
  const restyle = restyler((m) => {
    if (!m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !m.isMeshLambertMaterial && !m.isMeshPhongMaterial) return null;
    const k = kindOf(m);
    // Ink is ink. Eyes and glints are painted flat: they never fall into shade.
    if (k === "ink") return carry(m, new T.MeshBasicMaterial({ color: INK }));
    if (k === "eye") return carry(m, new T.MeshBasicMaterial({ color: m.color }));
    if (k === "shine") return carry(m, new T.MeshBasicMaterial({ color: "#ffffff" }));
    if (k === "glow") {
      // Glow is pure colour, a touch lighter: an aura, a flame, a lit window.
      const b = carry(m, new T.MeshBasicMaterial());
      b.color.copy(m.emissive && m.emissive.getHex() ? m.emissive : m.color).lerp(new T.Color("#ffffff"), 0.12);
      return b;
    }
    if (k === "glass") {
      const g = cel(m, { gloss: GLOSS.glass });
      g.transparent = true;
      g.opacity = Math.max(0.25, Math.min(0.5, m.opacity));
      g.depthWrite = false;
      return g;
    }
    const c = cel(m, { gloss: GLOSS[k] || 0 });
    // Metal is drawn, not reflected: steel is a cool grey, gold a warm yellow.
    if (k === "metal" || k === "chrome") c.color.lerp(new T.Color("#aeb9d6"), 0.35);
    if (k === "gold") c.color.lerp(new T.Color("#ffc533"), 0.35);
    return c;
  });

  // A drawn puff of smoke: a scalloped cloud, inked, with a curl inside.
  const puff = canvasTexture(64, (g, s) => {
    const lobes = [[0.5, 0.33, 0.2], [0.29, 0.47, 0.17], [0.71, 0.47, 0.18], [0.4, 0.65, 0.17], [0.62, 0.64, 0.16], [0.5, 0.5, 0.2]];
    g.fillStyle = INK;
    for (const [x, y, r] of lobes) {
      g.beginPath();
      g.arc(x * s, y * s, r * s + 2.6, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = "#ffffff";
    for (const [x, y, r] of lobes) {
      g.beginPath();
      g.arc(x * s, y * s, r * s, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.lineCap = "round";
    g.beginPath();
    g.arc(s * 0.45, s * 0.5, s * 0.1, Math.PI * 0.1, Math.PI * 1.25);
    g.stroke();
    g.beginPath();
    g.arc(s * 0.63, s * 0.56, s * 0.06, Math.PI * 1.1, Math.PI * 2.1);
    g.stroke();
  });

  const finish = finishMaterial(
    `uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uRes; uniform float uTime; uniform float uNear; uniform float uFar;
     uniform vec3 uInk; uniform vec3 uShade; uniform vec3 uDeep; uniform vec3 uBand; uniform float uThick; uniform float uBoil; uniform vec2 uFade;
     uniform float uDot; uniform float uSpeed; uniform vec2 uFog; varying vec2 vUv;
     ${NOISE_GLSL}
     ${DEPTH_GLSL}
     ${TONE_GLSL}
     // How sharply depth changes round uv: the rim of a shape, a crease.
     float ffRim(vec2 uv, vec2 px, float d){
       float gx = 0.0, gy = 0.0;
       for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
         if (i == 0 && j == 0) continue;
         float dd = ffDepth(uv + vec2(float(i), float(j)) * px);
         gx += dd * float(i) * (j == 0 ? 2.0 : 1.0);
         gy += dd * float(j) * (i == 0 ? 2.0 : 1.0);
       }
       return sqrt(gx * gx + gy * gy) / max(d, 0.001);
     }
     // How sharply the flat colour changes round uv: where two colours meet.
     // (Read as the eye reads it, so dark colours part as clearly as light.)
     // y is the most light any of those colours holds: what is painted flat
     // (an eye, a glint, ink itself, a label) holds all of it.
     vec2 ffSeam(vec2 uv, vec2 px){
       vec3 gx = vec3(0.0), gy = vec3(0.0);
       float most = texture2D(tColor, uv).a;
       for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
         if (i == 0 && j == 0) continue;
         vec4 t = texture2D(tColor, uv + vec2(float(i), float(j)) * px);
         vec3 c = sqrt(t.rgb);
         most = max(most, t.a);
         gx += c * float(i) * (j == 0 ? 2.0 : 1.0);
         gy += c * float(j) * (i == 0 ? 2.0 : 1.0);
       }
       return vec2(sqrt(dot(gx, gx) + dot(gy, gy)), most);
     }
     // Is there a step in depth at uv, and not just a slope? Flat ground running
     // to the horizon (a long street, the sea round Lowfold) changes depth fast
     // from one pixel to the next, but evenly: what it gains on one side of a
     // pixel it loses on the other. At the rim of a thing all the change is on
     // one side. So: the change of the change, as a share of the change.
     float ffStepAt(vec2 uv, float d, vec2 o){
       float a = ffDepth(uv + o), b = ffDepth(uv - o);
       return abs(a + b - 2.0 * d) / max(abs(a - b), d * 0.0005);
     }
     // The two samples sit a whole number of pixels either side of the middle
     // one (the depth is read from the nearest pixel, so an uneven pair would
     // see a step in every slope), at both of the distances the rims are read at.
     float ffStep(vec2 uv, float d, float t){
       vec2 lo = max(1.0, floor(t)) / uRes, hi = max(1.0, ceil(t)) / uRes;
       float r = max(max(ffStepAt(uv, d, vec2(lo.x, 0.0)), ffStepAt(uv, d, vec2(0.0, lo.y))), max(ffStepAt(uv, d, vec2(hi.x, 0.0)), ffStepAt(uv, d, vec2(0.0, hi.y))));
       return smoothstep(0.25, 0.6, r);
     }
     void main(){
       // Drawn on twos: the line is redrawn twelve times a second, a hair off
       // where it was, as in an animated drawing.
       float frame = floor(uTime * 12.0) * uBoil;
       vec2 fc = vUv * uRes;
       vec2 wob = vec2(ffNoise2(fc * 0.03 + frame * 7.31), ffNoise2(fc * 0.03 + 31.7 + frame * 3.17)) - 0.5;
       vec2 uv = vUv + wob * 1.3 * uBoil / uRes;
       vec4 c = texture2D(tColor, uv);
       float d = ffDepth(uv);
       float far = 1.0 - smoothstep(uFade.x, uFade.y, d);
       float fog = smoothstep(uFog.x, uFog.y, d);

       // Tones. Alpha holds the light (half of it): shade below the band,
       // dots growing across it, the deep tone under that.
       float lit = c.a * 2.0;
       float tone = 1.0 - smoothstep(uBand.x - uBand.y, uBand.x + uBand.y, lit);
       vec2 g = mat2(0.7071, -0.7071, 0.7071, 0.7071) * fc / uDot;
       float r = length(fract(g) - 0.5);
       float rad = 0.8 * sqrt(tone), aa = 0.75 / uDot;
       float dots = (1.0 - smoothstep(rad - aa, rad + aa, r)) * step(0.004, tone);
       float deep = 1.0 - smoothstep(uBand.z - 0.02, uBand.z + 0.02, lit);
       float keepTone = 1.0 - fog;
       vec3 col = mix(c.rgb, ffShadeOf(c.rgb, uShade), dots * keepTone);
       col = mix(col, ffShadeOf(c.rgb, uDeep), deep * keepTone);
       // Print: a little more colour than the paint has.
       float l = dot(col, vec3(0.299, 0.587, 0.114));
       col = max(mix(vec3(l), col, 1.1), 0.0);

       // Ink. The pen presses harder here and lighter there along a stroke,
       // and a thing far off is drawn with a finer nib than one close by.
       float press = 0.6 + 0.85 * ffNoise2(fc / 46.0 + frame * 0.37);
       float nib = mix(1.0, 0.5, smoothstep(5.0, 22.0, d));
       float wide = max(1.0, uThick * press * nib);
       float rimE = ffRim(uv, wide / uRes, d);
       // Close by, any sharp change of depth takes ink. Farther off, only a
       // step does: otherwise ground seen at a low angle is inked solid.
       float rim = 1.0, off = smoothstep(12.0, 28.0, d);
       if (off > 0.0 && rimE > 0.14) rim = mix(1.0, ffStep(uv, d, wide), off);
       // A line where two colours meet, finer than the rim's. None round what
       // is painted flat: an eye, a glint and a stroke of ink are drawn as they
       // are, and a label is not outlined letter by letter.
       vec2 seam = ffSeam(uv, max(1.0, uThick * 0.55 * nib) / uRes);
       float painted = smoothstep(0.985, 0.995, seam.y);
       // The sky is painted, not inked: no line round a cloud.
       float land = step(d, uFar * 0.92);
       float line = max(smoothstep(0.14, 0.3, rimE) * rim, smoothstep(0.5, 0.95, seam.x) * 0.92 * land * (1.0 - painted)) * far;
       col = mix(col, uInk, clamp(line, 0.0, 1.0));

       // Focus lines: when the view moves fast, streaks run in from the edge
       // of the frame toward what it is following: a few from the corners at
       // a run, a burst of them at full speed. They are redrawn on twos.
       if (uSpeed > 0.01) {
         vec2 v = vUv - 0.5;
         float asp = uRes.x / uRes.y;
         float rr = length(v * vec2(asp, 1.0)) / (0.5 * sqrt(asp * asp + 1.0));
         float a = atan(v.y, v.x * asp);
         vec2 k = vec2(cos(a), sin(a));
         float fr = floor(uTime * 12.0);
         float n = ffNoise2(k * 31.0 + fr * 5.3) * 0.62 + ffNoise2(k * 83.0 - fr * 3.1) * 0.38;
         float start = 0.95 - 0.36 * uSpeed + 0.3 * (ffNoise2(k * 11.0 + fr * 1.7) - 0.5);
         float w = smoothstep(start, start + 0.4, rr);
         float gate = 0.74 - 0.13 * uSpeed - 0.09 * w;
         float streak = smoothstep(gate, gate + 0.02, n) * step(0.001, w);
         float thin = smoothstep(0.83, 0.845, ffNoise2(k * 57.0 + 17.0 + fr * 2.7)) * smoothstep(start + 0.06, start + 0.3, rr) * smoothstep(0.12, 0.3, uSpeed);
         col = mix(col, vec3(1.0), streak * 0.96);
         col = mix(col, uInk, thin * 0.92);
       }
       gl_FragColor = vec4(col, 1.0);
       #include <colorspace_fragment>
     }`,
    {
      uInk: { value: new T.Color(INK) },
      uShade: shared.uShade,
      uDeep: shared.uDeep,
      uBand: shared.uBand,
      uThick: { value: 1 },
      uBoil: { value: reducedMotion ? 0 : 1 },
      uFade: { value: new T.Vector2(70, 300) },
      uDot: { value: 6 },
      uSpeed: { value: 0 },
      uFog: { value: new T.Vector2(70, 260) },
    },
  );

  // The sky is painted on a cel of its own: a deep blue that pales toward
  // the horizon, and summer clouds drawn the way a background painter draws
  // them, in billows with a hard edge, white on top and blue in their own
  // shade: towers of cumulus standing on the horizon, small clouds adrift
  // above them, and far below a floor of cloud. A dark sky keeps its stars.
  const skyPaint = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new T.Color("#1b50d8") },
      mid: { value: new T.Color("#58b2ff") },
      bottom: { value: new T.Color("#c4eaff") },
      cloud: { value: new T.Color("#ffffff") },
      cloudShade: { value: new T.Color("#a9c8f5") },
      uStars: { value: 0 },
    },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform vec3 cloud; uniform vec3 cloudShade; uniform float uStars; varying vec3 vP;
      ${NOISE_GLSL}
      // A row of billows: half circles side by side, each its own height.
      // (per: how many of them before the row repeats, so that a row drawn
      // round the whole sky meets itself.)
      float ffBillow(float x, float seed, float per){
        float f = fract(x) * 2.0 - 1.0;
        return sqrt(max(0.0, 1.0 - f * f)) * (0.55 + 0.45 * ffHash(vec3(mod(floor(x), per), seed, 1.0)));
      }
      // Billows on billows: the outline of a cumulus cloud, along x.
      float ffHeap(float x, float seed, float per){
        return 0.58 * ffBillow(x, seed, per) + 0.27 * ffBillow(x * 2.0 + 0.37, seed + 3.0, per * 2.0) + 0.15 * ffBillow(x * 5.0 + 0.11, seed + 7.0, per * 5.0);
      }
      // One row of clouds adrift: x runs round the sky (n clouds to the turn),
      // y is the height above the row's line as a share of a cloud's height.
      // Returns 1 in the cloud's lit top, 2 in its shaded underside, else 0.
      float ffDrift(float x, float y, float n, float seed){
        float id = mod(floor(x * n), n), u = fract(x * n);
        float r = ffHash(vec3(id, seed, 2.0));
        if (r < 0.42) return 0.0;
        float wide = 0.55 + 0.4 * ffHash(vec3(id, seed, 3.0));
        float t = (u - 0.5) / wide + 0.5;
        if (t <= 0.0 || t >= 1.0) return 0.0;
        y -= (ffHash(vec3(id, seed, 4.0)) - 0.5) * 1.6;
        float dome = sqrt(max(0.0, 1.0 - (2.0 * t - 1.0) * (2.0 * t - 1.0)));
        float hi = dome * (0.35 + 0.65 * ffHeap(t * 2.0 + r * 9.0, seed + id, 64.0));
        if (y < 0.0 || y > hi) return 0.0;
        float lo = dome * (0.1 + 0.36 * ffHeap(t * 3.0 + r * 5.0, seed + id + 11.0, 64.0));
        return y < lo ? 2.0 : 1.0;
      }
      void main(){
        float h = vP.y;
        // Zenith to horizon; under the horizon the sky deepens again, a long way down.
        vec3 c = h > 0. ? mix(bottom, mix(mid, top, smoothstep(0.1, 0.72, h)), smoothstep(-0.02, 0.2, h)) : mix(mix(bottom, mid, smoothstep(0.0, 0.16, -h)), mix(mid, top, 0.6), smoothstep(0.16, 0.85, -h));
        // Stars, for a dark sky.
        vec3 sp = floor(vP * 150.0);
        c = mix(c, vec3(1.0), step(0.9972, ffHash(sp)) * uStars * smoothstep(0.02, 0.2, h));
        float x = atan(vP.z, vP.x) / 6.2831853 + 0.5;
        // Clouds adrift, two rows of them, the higher row smaller.
        float drift = max(ffDrift(x, (h - 0.3) / 0.085, 9.0, 5.0), ffDrift(x + 0.031, (h - 0.5) / 0.06, 13.0, 23.0));
        // Towers of cumulus standing on the horizon, with clear sky between:
        // three heaps one before the other, each lit on top and in its own
        // shade below.
        float stand = smoothstep(0.38, 0.62, ffNoise2(vec2(cos(x * 6.2831853), sin(x * 6.2831853)) * 1.9 + 4.0));
        float swell = ffBillow(x * 5.0, 43.0, 5.0);
        float t0 = stand * (0.035 + 0.2 * ffHeap(x * 19.0, 41.0, 19.0) + 0.07 * swell);
        float t1 = stand * (0.02 + 0.125 * ffHeap(x * 23.0 + 0.3, 57.0, 23.0) + 0.04 * swell);
        float t2 = stand * (0.008 + 0.065 * ffHeap(x * 31.0 + 0.7, 73.0, 31.0) + 0.015 * swell);
        float hh = h + 0.02, tower = 0.0;
        if (hh > 0.0) {
          if (hh < t2) tower = hh > t2 * 0.5 ? 1.0 : 2.0;
          else if (hh < t1) tower = hh > t1 * 0.62 ? 1.0 : 2.0;
          else if (hh < t0) tower = hh > t0 * 0.7 ? 1.0 : 2.0;
        }
        float kind = tower > 0.0 ? tower : drift;
        c = mix(c, mix(cloud, cloudShade, step(1.5, kind)), step(0.5, kind));
        // Far below, a floor of cloud running to the horizon.
        if (h < -0.02) {
          vec2 fl = vP.xz / -h;
          float f = ffFbm(vec3(fl * 0.55, 3.0));
          float fb = step(0.52 - 0.14 * smoothstep(-0.16, -0.02, h), f);
          float fs = step(0.62, ffFbm(vec3(fl * 0.55 + vec2(0.18, 0.12), 3.0)));
          c = mix(c, mix(cloud, cloudShade, fs), fb);
        }
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  keep(skyPaint);

  // How fast the view travels, for the focus lines. Two points are followed:
  // the camera, and the point it looks at some nine metres ahead. Travel
  // moves both. Swinging the camera round a sheep that stands still moves
  // only the first, and a camera that turns where it stands, or lags and
  // catches up, moves mostly the second: so the slower of the two is the
  // speed, taken over a few frames. A leap of the camera (a cut, a respawn)
  // is no speed at all.
  const eye = new T.Vector3(), ahead = new T.Vector3(), aim = new T.Vector3(), wasEye = new T.Vector3(), wasAim = new T.Vector3();
  let lastTime = 0, pace = 0, rush = 0, lastCamera = null;
  function travel(camera, time) {
    camera.getWorldPosition(eye);
    camera.getWorldDirection(ahead);
    aim.copy(eye).addScaledVector(ahead, 9);
    const dt = time - lastTime;
    const step = Math.min(0.05, Math.max(dt, 0.016));
    let speed = 0;
    if (camera === lastCamera && dt > 0.001 && dt < 0.2) {
      const a = eye.distanceTo(wasEye), b = aim.distanceTo(wasAim);
      if (Math.max(a, b) < 12) speed = Math.min(a, b) / dt;
      else pace = 0;
    } else pace = 0;
    wasEye.copy(eye);
    wasAim.copy(aim);
    lastTime = time;
    lastCamera = camera;
    pace += (speed - pace) * Math.min(1, 7 * step);
    // A walk (6.4 m/s) draws none and a sprint (9.2) a few, from the
    // corners; a car in town or a fall draws those and little more. A race
    // (30 to 60 m/s) lines the sides of the frame and leaves the road ahead
    // clear, and only its fastest moments, a speed pad or a long dive, draw
    // the whole burst.
    const want = reducedMotion ? 0 : pace < 16 ? 0.35 * Math.max(0, (pace - 7.6) / 8.4) : pace < 60 ? 0.35 + 0.45 * ((pace - 16) / 44) : 0.8 + 0.2 * Math.min(1, (pace - 60) / 40);
    rush += (want - rush) * Math.min(1, (want > rush ? 6 : 3) * step);
    if (!(rush > 0.004)) rush = 0;
    return rush;
  }

  // While the scene is drawn flat, alpha holds the light, and whatever is
  // drawn over a thing and lets it show through has to leave that light as it
  // found it. Mixed in the usual way, a beam of light or a pane of glass
  // before a wall in shade lifts the wall halfway into the light, and it
  // fills with dots; a sheep's own shadow, in the shade, comes out paler
  // than the ground round it. So for the length of that drawing a
  // see-through material mixes its colour in as it always does and keeps the
  // light that is there. One with a picture on it (a puff of smoke, a
  // label) is paint wherever the picture is solid, and is nothing where it
  // is faint.
  const veils = [], veiled = new WeakMap();
  const BLEND = ["blending", "blendEquation", "blendSrc", "blendDst", "blendEquationAlpha", "blendSrcAlpha", "blendDstAlpha"];
  function veilOne(m) {
    if (!m.transparent || m.blending === T.NoBlending || m.blending === T.CustomBlending || m.blending === T.SubtractiveBlending) return;
    let was = veiled.get(m);
    if (!was) veiled.set(m, (was = { on: false }));
    if (was.on) return;
    was.on = true;
    for (const k of BLEND) was[k] = m[k];
    const add = m.blending === T.AdditiveBlending, mul = m.blending === T.MultiplyBlending;
    const picture = !add && !mul && (!!m.map || !!m.alphaMap || m.opacity >= 0.6);
    m.blending = T.CustomBlending;
    m.blendEquation = T.AddEquation;
    m.blendSrc = mul ? T.ZeroFactor : m.premultipliedAlpha ? T.OneFactor : T.SrcAlphaFactor;
    m.blendDst = mul ? T.SrcColorFactor : add ? T.OneFactor : T.OneMinusSrcAlphaFactor;
    m.blendEquationAlpha = picture ? T.MaxEquation : T.AddEquation;
    m.blendSrcAlpha = picture ? T.OneFactor : T.ZeroFactor;
    m.blendDstAlpha = T.OneFactor;
    veils.push(m);
  }
  function veil(scene) {
    scene.traverseVisible((o) => {
      const m = o.material;
      if (!m) return;
      if (Array.isArray(m)) for (const x of m) veilOne(x);
      else veilOne(m);
    });
  }
  function unveil() {
    for (const m of veils) {
      const was = veiled.get(m);
      for (const k of BLEND) m[k] = was[k];
      was.on = false;
    }
    veils.length = 0;
  }

  let finisher, engine, oldSky;
  const look = {
    id: universe.id,
    models: new URL("./models.json", import.meta.url).href,
    portraits: new URL("../../../assets/fleecefall/universes/hand-of-yhwh/sheep/", import.meta.url).href,
    puff,
    attach(e) {
      engine = e;
      const { renderer, hemi, sun, rim, stars, sky, glow } = e;
      renderer.toneMapping = T.NoToneMapping;
      finisher = createFinisher(renderer, { depth: true, msaa: phone ? 0 : 4, half: false });
      // Plain white light: the tones do the colouring. (What the ground
      // gives back is grey, half of what the sky gives: with a colour in it,
      // a red thing would fall into shade sooner than a blue one.)
      hemi.color.set("#ffffff");
      hemi.groundColor.set("#bcbcbc");
      hemi.intensity = 1.5;
      sun.color.set("#ffffff");
      sun.intensity = 2.4;
      rim.intensity = 0;
      stars.visible = false;
      glow.visible = false;
      oldSky = sky.material;
      keep(oldSky);
      sky.material = skyPaint;
    },
    restyle,
    render(scene, camera, time) {
      restyle(scene);
      const ratio = engine.renderer.getPixelRatio();
      const u = finish.uniforms;
      u.uThick.value = Math.max(1, ratio * (phone ? 1.25 : 1.9));
      u.uDot.value = Math.max(3.5, ratio * (phone ? 4.5 : 5.5));
      u.uSpeed.value = travel(camera, time);
      const fog = scene.fog;
      if (fog && fog.isFog) u.uFog.value.set(fog.near, fog.far);
      else u.uFog.value.set(1e6, 2e6);
      shared.uDeferred.value = 1;
      veil(scene);
      try {
        finisher.render(scene, camera, finish, time);
      } finally {
        unveil();
        shared.uDeferred.value = 0;
      }
    },
    resize() {
      finisher?.resize();
    },
    // Each district keeps a little of its own hue, under a sky that is always
    // a painted blue; a dark district keeps its night, and its stars.
    sky(sky, top, mid, bottom) {
      const u = skyPaint.uniforms;
      const t = new T.Color(top), m = new T.Color(mid), b = new T.Color(bottom);
      const lum = (c) => 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
      const night = lum(t) < 0.05 && lum(m) < 0.12 && lum(b) < 0.35;
      if (night) {
        u.top.value.copy(t).lerp(new T.Color("#0a1550"), 0.6);
        u.mid.value.copy(m).lerp(new T.Color("#2440b8"), 0.55);
        u.bottom.value.copy(b).lerp(new T.Color("#6f8cff"), 0.45);
        u.cloud.value.set("#c9d6ff");
        u.cloudShade.value.set("#5f74d8");
        u.uStars.value = 1;
      } else {
        u.top.value.copy(t).lerp(new T.Color("#1b50d8"), 0.74);
        u.mid.value.copy(m).lerp(new T.Color("#58b2ff"), 0.72);
        u.bottom.value.copy(b).lerp(new T.Color("#c4eaff"), 0.86);
        u.cloud.value.set("#ffffff");
        u.cloudShade.value.copy(u.mid.value).lerp(new T.Color("#ffffff"), 0.5);
        u.uStars.value = 0;
      }
      if (sky.material !== skyPaint) sky.material = skyPaint;
    },
    fog(fog, color, near, far) {
      // Distance pales into the sky at the horizon.
      fog.color.copy(skyPaint.uniforms.bottom.value).lerp(new T.Color(color), 0.15);
      fog.near = near * 1.2;
      fog.far = far * 1.3;
      // The pen stops where the haze has taken the picture: in a thick fog
      // (Lowfold's Harbour Drop) the lines fade with it, and are never drawn
      // on what can no longer be seen. In the usual fog they fade as before.
      finish.uniforms.uFade.value.set(Math.min(70, fog.near * 0.8), Math.min(300, fog.far * 0.88));
    },
  };
  return look;
}
