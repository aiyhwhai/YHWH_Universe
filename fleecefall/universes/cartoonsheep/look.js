// CartoonSheep: a Saturday-morning cartoon. Two hard light bands and a rim
// band, flat saturated colour, thick violet outlines that thin with distance,
// a bright day sky with cotton-ball clouds, solid cartoon puffs for smoke.
import { T } from "../../src/models.js?v=f8cf16bd8305";
import { keep, kindOf, carry, restyler, patch, createFinisher, finishMaterial, DEPTH_GLSL, EDGE_GLSL, rampTexture, canvasTexture, useStyleSheet } from "../look-common.js?v=8649f3ad8407";

const OUTLINE = "#2b1a4c";

export function createLook({ phone, reducedMotion, universe }) {
  useStyleSheet(new URL("./look.css?v=b2ff87c7a10d", import.meta.url).href, universe.id);
  const ramp = rampTexture([0.38, 0.38, 0.38, 0.72, 0.72, 0.72, 1, 1]);
  const rimU = { value: 0.42 };

  // Toon material with a hard rim band on the side away from the camera.
  function toon(from, extra = {}) {
    const m = new T.MeshToonMaterial({ gradientMap: ramp, ...extra });
    carry(from, m);
    m.onBeforeCompile = (s) => {
      s.uniforms.uRim = rimU;
      s.fragmentShader = "uniform float uRim;\n" + s.fragmentShader;
      s.fragmentShader = patch(
        s.fragmentShader,
        "opaque_fragment",
        `{ float ffR = 1.0 - max(dot(normalize(normal), normalize(vViewPosition)), 0.0);
           outgoingLight += diffuseColor.rgb * uRim * smoothstep(0.62, 0.66, ffR); }`,
        true,
      );
    };
    m.customProgramCacheKey = () => "cs-toon";
    return m;
  }
  const restyle = restyler((m) => {
    if (!m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !m.isMeshLambertMaterial && !m.isMeshPhongMaterial) return null;
    const k = kindOf(m);
    if (k === "shine" || k === "ink") return carry(m, new T.MeshBasicMaterial({ color: m.color }));
    if (k === "glow") {
      const b = carry(m, new T.MeshBasicMaterial());
      b.color.copy(m.emissive && m.emissive.getHex() ? m.emissive : m.color).multiplyScalar(1.15);
      return b;
    }
    if (k === "glass") {
      const g = toon(m);
      g.transparent = true;
      g.opacity = Math.max(0.28, Math.min(0.55, m.opacity));
      g.depthWrite = false;
      return g;
    }
    const t = toon(m);
    // Metals have no reflections here: a lighter colour and the rim do the work.
    if (k === "metal" || k === "gold" || k === "chrome") t.color.offsetHSL(0, 0.05, 0.06);
    return t;
  });

  // Solid cartoon puffs: a disc with a dark rim, for smoke, dust and sparks.
  const puff = canvasTexture(64, (g, s) => {
    g.fillStyle = OUTLINE;
    g.beginPath();
    g.arc(s / 2, s / 2, s * 0.46, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(s / 2, s / 2, s * 0.38, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#dfe6ff";
    g.beginPath();
    g.arc(s * 0.56, s * 0.58, s * 0.24, 0, Math.PI * 2);
    g.fill();
  });

  const finish = finishMaterial(
    `uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uRes; uniform float uTime; uniform float uNear; uniform float uFar;
     uniform vec3 uLine; uniform float uThick; uniform vec2 uFade; varying vec2 vUv;
     ${DEPTH_GLSL}
     ${EDGE_GLSL}
     void main(){
       vec2 px = uThick / uRes;
       vec4 c = texture2D(tColor, vUv);
       vec2 e = ffEdges(vUv, px);
       float d = ffDepth(vUv);
       float far = 1.0 - smoothstep(uFade.x, uFade.y, d);
       float line = max(smoothstep(0.18, 0.4, e.x), smoothstep(0.22, 0.42, e.y) * 0.85) * far;
       vec3 col = c.rgb;
       // A touch more saturation, kept in range: cartoon colour never clips to white.
       float l = dot(col, vec3(0.299, 0.587, 0.114));
       col = mix(vec3(l), col, 1.12);
       col = mix(col, uLine, line);
       gl_FragColor = vec4(col, 1.0);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`,
    { uLine: { value: new T.Color(OUTLINE) }, uThick: { value: 1 }, uFade: { value: new T.Vector2(45, 210) } },
  );

  let finisher, engine, clouds;
  const look = {
    id: universe.id,
    models: new URL("./models.json", import.meta.url).href,
    portraits: new URL("../../../assets/fleecefall/universes/cartoonsheep/sheep/", import.meta.url).href,
    puff,
    attach(e) {
      engine = e;
      const { renderer, hemi, sun, rim, stars, scene, sky } = e;
      renderer.toneMapping = T.NoToneMapping;
      finisher = createFinisher(renderer, { depth: true, msaa: phone ? 0 : 4 });
      finish.uniforms.uThick.value = Math.max(1, renderer.getPixelRatio() * (phone ? 0.9 : 1.1));
      hemi.color.set("#ffffff");
      hemi.groundColor.set("#b8a6ff");
      hemi.intensity = 1.55;
      sun.color.set("#fff3dc");
      sun.intensity = 2.4;
      rim.intensity = 0;
      stars.visible = false;
      keep(sky.material);
      clouds = cloudRing(phone ? 10 : 18);
      scene.add(clouds);
    },
    restyle,
    render(scene, camera, time) {
      restyle(scene);
      if (clouds && !reducedMotion) clouds.rotation.y = time * 0.004;
      finish.uniforms.uThick.value = Math.max(1, engine.renderer.getPixelRatio() * (phone ? 0.9 : 1.1));
      finisher.render(scene, camera, finish, time);
    },
    resize() {
      finisher?.resize();
    },
    // A bright cartoon day whatever the district: its colour tints the horizon.
    sky(sky, top, mid, bottom) {
      const u = sky.material.uniforms;
      u.top.value.set("#3f6dff");
      u.mid.value.set("#8fc2ff");
      u.bottom.value.set(new T.Color(bottom).lerp(new T.Color("#ffffff"), 0.45));
    },
    fog(fog, color, near, far) {
      fog.color.set("#bcd9ff");
      fog.near = near * 1.4;
      fog.far = far * 1.5;
      // Outlines fade with a thick fog (Lowfold's Harbour Drop), so none is
      // drawn on what the fog has hidden. In the usual fog they fade as before.
      finish.uniforms.uFade.value.set(Math.min(45, fog.near * 0.46), Math.min(210, fog.far * 0.54));
    },
  };
  return look;

  // Flat cotton-ball clouds around the world, far out.
  function cloudRing(n) {
    const g = new T.Group();
    g.name = "cs-clouds";
    const white = toon(new T.MeshStandardMaterial({ color: "#ffffff" }));
    white.userData.ffLook = true;
    const geo = new T.SphereGeometry(1, 18, 12);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.sin(i * 7.3) * 0.2;
      const r = 230 + ((i * 53) % 120);
      const c = new T.Group();
      c.position.set(Math.cos(a) * r, -20 + ((i * 37) % 70), Math.sin(a) * r);
      const s = 9 + ((i * 17) % 9);
      for (let j = 0; j < 5; j++) {
        const b = new T.Mesh(geo, white);
        b.userData.ffKeepLook = true;
        b.position.set((j - 2) * s * 0.7, Math.sin(j * 1.7) * s * 0.2 + (j % 2) * s * 0.25, Math.cos(j * 2.1) * s * 0.3);
        b.scale.setScalar(s * (j === 2 ? 1.25 : 0.85 + (j % 2) * 0.15));
        c.add(b);
      }
      c.lookAt(0, c.position.y, 0);
      g.add(c);
    }
    return g;
  }
}
