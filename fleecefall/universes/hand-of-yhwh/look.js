// Hand of YHWH: ink and watercolour on warm paper. Light is painted as a
// pale wash with soft, wobbling edges; shade gets a cool violet glaze and
// pencil hatching that sits still on the paper; every silhouette is inked
// with a line that "boils" (redrawn eight times a second, like an animated
// drawing); pigment pools darker where washes meet; the page has grain,
// fibres and a warm vignette. Smoke and sparks are ink scribbles.
import { T } from "../../src/models.js?v=126c921198ff";
import { keep, kindOf, carry, restyler, patch, createFinisher, finishMaterial, DEPTH_GLSL, EDGE_GLSL, NOISE_GLSL, WORLD_VERT, WORLD_VERT_DECL, canvasTexture, useStyleSheet } from "../look-common.js?v=a60d73e9a9ec";

const INK = "#2a2546";
const PAPER = "#f3ead6";
const SHADE = "#6c6aa8";

export function createLook({ phone, reducedMotion, universe }) {
  useStyleSheet(new URL("./look.css?v=baa77199af8a", import.meta.url).href, universe.id);
  const shared = {
    uShade: { value: new T.Color(SHADE) },
    uPaper: { value: new T.Color(PAPER) },
    uHatch: { value: phone ? 0.0 : 1.0 },
  };

  // Watercolour: Lambert light pushed through a soft two-tone wash.
  function wash(from, { hatch = true } = {}) {
    const m = new T.MeshLambertMaterial();
    carry(from, m);
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, shared);
      s.vertexShader = WORLD_VERT_DECL + "\n" + patch(s.vertexShader, "project_vertex", WORLD_VERT);
      s.fragmentShader =
        WORLD_VERT_DECL +
        "\nuniform vec3 uShade; uniform vec3 uPaper; uniform float uHatch;\n" +
        NOISE_GLSL +
        s.fragmentShader;
      s.fragmentShader = patch(
        s.fragmentShader,
        "opaque_fragment",
        `{
          vec3 alb = diffuseColor.rgb;
          float lit = dot(outgoingLight, vec3(0.299, 0.587, 0.114)) / max(dot(alb, vec3(0.299, 0.587, 0.114)), 0.04);
          // Wobbly wash edge: the light/shade border drifts with the paper.
          float n = ffFbm(vFFWorld * 1.7);
          float t = smoothstep(0.42, 0.62, lit + (n - 0.5) * 0.28);
          // Pigment granulation and a lighter, paper-showing body.
          float gran = ffNoise(vFFWorld * 9.0) * 0.5 + ffNoise(vFFWorld * 23.0) * 0.5;
          vec3 body = mix(alb, uPaper, 0.26) * (0.93 + gran * 0.1);
          vec3 shade = body * mix(vec3(1.0), uShade * 1.25, 0.55) * 0.78;
          vec3 col = mix(shade, body, t);
          // Highlights let the paper through.
          col = mix(col, uPaper, smoothstep(1.25, 1.6, lit) * 0.6);
          ${hatch ? `
          // Pencil hatching in the shade, fixed to the screen like a drawing.
          vec2 fc = gl_FragCoord.xy;
          float h1 = smoothstep(0.55, 0.9, abs(fract((fc.x + fc.y) / 7.0) - 0.5) * 2.0);
          float h2 = smoothstep(0.55, 0.9, abs(fract((fc.x - fc.y) / 9.0) - 0.5) * 2.0);
          float dark = 1.0 - t;
          float hatchMask = h1 * smoothstep(0.35, 0.8, dark) + h2 * smoothstep(0.8, 1.0, dark) * 0.8;
          col = mix(col, col * 0.62, hatchMask * 0.55 * uHatch * (0.6 + 0.4 * ffNoise(vFFWorld * 4.0)));` : ""}
          outgoingLight = col;
        }`,
        true,
      );
    };
    m.customProgramCacheKey = () => "hy-wash" + (hatch ? "h" : "");
    return m;
  }

  const restyle = restyler((m) => {
    if (!m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !m.isMeshLambertMaterial && !m.isMeshPhongMaterial) return null;
    const k = kindOf(m);
    if (k === "ink" || k === "eye") return carry(m, new T.MeshBasicMaterial({ color: INK }));
    if (k === "shine") return carry(m, new T.MeshBasicMaterial({ color: PAPER }));
    if (k === "glow") {
      // Glow is a gouache dab: the colour, pure and flat, a touch lightened.
      const b = carry(m, new T.MeshBasicMaterial());
      b.color.copy(m.emissive && m.emissive.getHex() ? m.emissive : m.color).lerp(new T.Color(PAPER), 0.15);
      return b;
    }
    if (k === "glass") {
      const g = wash(m, { hatch: false });
      g.transparent = true;
      g.opacity = Math.max(0.25, Math.min(0.5, m.opacity));
      g.depthWrite = false;
      return g;
    }
    const w = wash(m, { hatch: k !== "skin" });
    // Metals are drawn, not reflected: a grey-blue wash, slightly darker.
    if (k === "metal" || k === "chrome") w.color.lerp(new T.Color("#8d93ad"), 0.4);
    if (k === "gold") w.color.lerp(new T.Color("#d9a64a"), 0.3);
    return w;
  });

  // Ink scribble puffs: a hand-drawn loop with a pale wash inside.
  const puff = canvasTexture(64, (g, s) => {
    g.fillStyle = "rgba(255,248,232,0.85)";
    g.beginPath();
    g.arc(s / 2, s / 2, s * 0.34, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 2.2;
    g.lineCap = "round";
    g.beginPath();
    for (let i = 0; i <= 80; i++) {
      const a = (i / 80) * Math.PI * 2.3;
      const r = s * (0.36 + Math.sin(i * 1.7) * 0.03 + Math.sin(i * 0.43) * 0.04);
      const x = s / 2 + Math.cos(a) * r, y = s / 2 + Math.sin(a) * r;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  });

  const finish = finishMaterial(
    `uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uRes; uniform float uTime; uniform float uNear; uniform float uFar;
     uniform vec3 uInk; uniform vec3 uPaper; uniform float uThick; uniform float uBoil; uniform vec2 uFade; varying vec2 vUv;
     ${NOISE_GLSL}
     ${DEPTH_GLSL}
     ${EDGE_GLSL}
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
     // see a step in every slope), at both of the distances the edges are read at.
     float ffStep(vec2 uv, float d){
       vec2 lo = max(1.0, floor(uThick)) / uRes, hi = max(1.0, ceil(uThick)) / uRes;
       float r = max(max(ffStepAt(uv, d, vec2(lo.x, 0.0)), ffStepAt(uv, d, vec2(0.0, lo.y))), max(ffStepAt(uv, d, vec2(hi.x, 0.0)), ffStepAt(uv, d, vec2(0.0, hi.y))));
       return smoothstep(0.25, 0.6, r);
     }
     void main(){
       // Lines boil: the sampling wobbles, redrawn eight times a second.
       float frame = floor(uTime * 8.0) * uBoil;
       vec2 q = vUv * uRes / 3.0;
       vec2 wob = vec2(ffNoise2(q * 0.11 + frame * 7.31), ffNoise2(q * 0.11 + 31.7 + frame * 3.17)) - 0.5;
       vec2 uv = vUv + wob * 1.6 / uRes;
       vec2 px = uThick / uRes;
       vec4 c = texture2D(tColor, uv);
       vec2 e = ffEdges(uv, px);
       float d = ffDepth(uv);
       float far = 1.0 - smoothstep(uFade.x, uFade.y, d);
       // Line weight varies along the stroke, like a dip pen.
       float pressure = 0.65 + 0.5 * ffNoise2(vUv * uRes / 22.0 + frame);
       // Close by, any sharp change of depth takes ink, as it always has. Farther
       // off, only a step does: otherwise ground seen at a low angle is inked
       // solid. (From the eye of a sheep on foot that begins some 20 m away.)
       float rim = 1.0, off = smoothstep(12.0, 28.0, d);
       if (off > 0.0 && e.x > 0.14) rim = mix(1.0, ffStep(uv, d), off);
       float line = max(smoothstep(0.14, 0.34, e.x) * rim, smoothstep(0.2, 0.42, e.y) * 0.55) * far * pressure;
       vec3 col = c.rgb;
       // Pigment pools at the edge of a wash.
       col *= 1.0 - smoothstep(0.08, 0.3, e.y) * 0.16;
       // Paper: grain, fibres and a warm vignette.
       vec2 pp = vUv * uRes;
       float grain = ffNoise2(pp * 0.45) * 0.6 + ffNoise2(pp * 0.12) * 0.4;
       float fibre = smoothstep(0.72, 1.0, ffNoise2(vec2(pp.x * 0.02, pp.y * 0.6)));
       col *= 0.93 + grain * 0.1 - fibre * 0.035;
       vec2 v = vUv - 0.5;
       col = mix(col, col * vec3(0.86, 0.78, 0.66), smoothstep(0.35, 0.85, length(v * vec2(1.1, 1.0))));
       col = mix(col, uInk, clamp(line, 0.0, 1.0));
       gl_FragColor = vec4(col, 1.0);
       #include <colorspace_fragment>
     }`,
    { uInk: { value: new T.Color(INK) }, uPaper: { value: new T.Color(PAPER) }, uThick: { value: 1 }, uBoil: { value: reducedMotion ? 0 : 1 }, uFade: { value: new T.Vector2(60, 260) } },
  );

  // The sky is a watercolour page: a blue wash bleeding into paper, with
  // soft cloud blooms painted in.
  const skyPaint = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { top: { value: new T.Color("#6f86c9") }, mid: { value: new T.Color("#bfcbe6") }, bottom: { value: new T.Color(PAPER) }, paper: { value: new T.Color(PAPER) } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform vec3 paper; varying vec3 vP;
      ${NOISE_GLSL}
      void main(){
        float h = vP.y + (ffFbm(vP * 4.0) - 0.5) * 0.22;
        vec3 c = h > 0. ? mix(mid, top, smoothstep(0.0, 0.85, h)) : mix(mid, bottom, smoothstep(0.0, 0.5, -h));
        float cloud = smoothstep(0.55, 0.75, ffFbm(vP * vec3(3.0, 7.0, 3.0) + 2.0)) * smoothstep(-0.1, 0.25, vP.y);
        c = mix(c, paper, cloud * 0.85);
        // Uneven wash: blotches of more and less pigment.
        c = mix(c, paper, (ffFbm(vP * 11.0) - 0.45) * 0.35);
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  keep(skyPaint);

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
      hemi.color.set("#fffaf0");
      hemi.groundColor.set("#a8a2cc");
      hemi.intensity = 1.6;
      sun.color.set("#fff3de");
      sun.intensity = 2.2;
      // Paper does not take cast shadows well: the hatching does the shading.
      sun.castShadow = false;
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
      finish.uniforms.uThick.value = Math.max(1, engine.renderer.getPixelRatio() * (phone ? 1.1 : 1.7));
      finisher.render(scene, camera, finish, time);
    },
    resize() {
      finisher?.resize();
    },
    // Each district keeps its hue, painted as a thin wash over the paper.
    sky(sky, top, mid, bottom) {
      const u = skyPaint.uniforms;
      const paper = new T.Color(PAPER);
      u.top.value.set(top).lerp(new T.Color("#7f97d4"), 0.7).lerp(paper, 0.2);
      u.mid.value.set(mid).lerp(new T.Color("#c9d3ea"), 0.6).lerp(paper, 0.45);
      u.bottom.value.set(bottom).lerp(paper, 0.8);
      if (sky.material !== skyPaint) sky.material = skyPaint;
    },
    fog(fog, color, near, far) {
      // Distance fades into the paper, not into colour.
      fog.color.set(PAPER).lerp(new T.Color(color), 0.12);
      fog.near = near * 1.1;
      fog.far = far * 1.15;
      // The pen stops where the paper has taken the picture: in a thick fog
      // (Lowfold's Harbour Drop) the lines fade with it, and are never drawn
      // on what can no longer be seen. In the usual fog they fade as before.
      finish.uniforms.uFade.value.set(Math.min(60, fog.near * 0.78), Math.min(260, fog.far * 0.87));
    },
  };
  return look;
}
