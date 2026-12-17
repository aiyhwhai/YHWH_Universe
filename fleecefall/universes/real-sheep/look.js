// The Real Sheep: a nature film shot on a floating island. Physically based
// materials (fleece with sheen, brushed and polished metal, clear-coated
// paint, wet eyes) lit by an image-based sky; AgX tone mapping, soft bloom on
// anything hot, a gentle lens: vignette, a touch of chromatic fringe at the
// corners and fine film grain. Districts keep their mood, graded toward
// natural daylight.
import { T } from "../../src/models.js?v=f01b07707171";
import { keep, kindOf, carry, restyler, patch, createFinisher, createBloom, finishMaterial, NOISE_GLSL, canvasTexture, useStyleSheet } from "../look-common.js?v=564784305bc4";

// Physical presets per material class (from the Blender sources' ff_kind).
const PRESET = {
  wool: { roughness: 0.92, metalness: 0, sheen: 1, sheenRoughness: 0.55, sheenTint: 0.9 },
  skin: { roughness: 0.55, metalness: 0, sheen: 0.25, sheenRoughness: 0.4, sheenTint: 0.6, clearcoat: 0.08 },
  eye: { roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02 },
  horn: { roughness: 0.42, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.3 },
  hoof: { roughness: 0.5, metalness: 0 },
  metal: { roughness: 0.32, metalness: 1 },
  chrome: { roughness: 0.08, metalness: 1 },
  gold: { roughness: 0.22, metalness: 1 },
  paint: { roughness: 0.35, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08 },
  plastic: { roughness: 0.38, metalness: 0, clearcoat: 0.25 },
  fabric: { roughness: 0.95, metalness: 0, sheen: 0.6, sheenRoughness: 0.7, sheenTint: 0.6 },
  wood: { roughness: 0.72, metalness: 0 },
  stone: { roughness: 0.9, metalness: 0 },
  grass: { roughness: 0.85, metalness: 0, sheen: 0.4, sheenRoughness: 0.5, sheenTint: 0.8 },
  rubber: { roughness: 0.82, metalness: 0 },
  leather: { roughness: 0.55, metalness: 0, clearcoat: 0.1, clearcoatRoughness: 0.4 },
  ice: { roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05 },
  crystal: { roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02 },
  base: { roughness: 0.7, metalness: 0 },
};

export function createLook({ phone, reducedMotion, universe }) {
  useStyleSheet(new URL("./look.css?v=1862deb5ad54", import.meta.url).href, universe.id);

  const restyle = restyler((m) => {
    if (!m.isMeshStandardMaterial && !m.isMeshLambertMaterial && !m.isMeshPhongMaterial) return null;
    // A GLB from the Real Sheep sources already carries tuned physical values.
    if (m.isMeshPhysicalMaterial && m.userData?.ff_kind) return null;
    const k = kindOf(m);
    if (k === "basic") return null;
    const p = new T.MeshPhysicalMaterial();
    carry(m, p);
    if (m.isMeshStandardMaterial) {
      for (const key of ["roughnessMap", "metalnessMap", "normalMap", "aoMap", "emissiveMap"]) if (m[key]) p[key] = m[key];
      p.roughness = m.roughness;
      p.metalness = m.metalness;
    }
    if (k === "glow") {
      p.emissive.copy(m.emissive && m.emissive.getHex() ? m.emissive : m.color);
      // Emissive parts read as real lamps: hot enough to bloom.
      p.emissiveIntensity = Math.min(6, Math.max(2.2, (m.emissiveIntensity || 1) * 2.5));
      p.roughness = 0.4;
      return p;
    }
    if (k === "glass") {
      p.roughness = 0.04;
      p.metalness = 0;
      p.ior = 1.5;
      p.clearcoat = 1;
      p.transparent = true;
      p.opacity = Math.max(0.18, Math.min(0.45, m.opacity));
      p.depthWrite = false;
      return p;
    }
    if (k === "shine") {
      p.roughness = 0.02;
      p.clearcoat = 1;
      return p;
    }
    const pre = PRESET[k] || guess(m);
    Object.assign(p, { roughness: pre.roughness, metalness: pre.metalness, clearcoat: pre.clearcoat || 0, clearcoatRoughness: pre.clearcoatRoughness ?? 0.2 });
    if (pre.sheen) {
      p.sheen = pre.sheen;
      p.sheenRoughness = pre.sheenRoughness;
      // sheenTint: how far the sheen takes the surface's own colour (1)
      // rather than white (0). Without one the colour would not be a
      // number, and the surface would draw black.
      p.sheenColor.copy(p.color).lerp(new T.Color("#ffffff"), 1 - (pre.sheenTint ?? 1));
    }
    // Real colour is never candy: pull saturation and value toward nature
    // (the Real Sheep's own models are already graded in Blender).
    if (m.userData?.ff_kind) return p;
    const hsl = {};
    p.color.getHSL(hsl);
    p.color.setHSL(hsl.h, hsl.s * 0.78, Math.min(hsl.l, 0.86));
    return p;
  });
  // Untagged placeholder materials: guess the class from how they look.
  function guess(m) {
    if (m.metalness > 0.5) return m.roughness < 0.2 ? PRESET.chrome : PRESET.metal;
    if (m.roughness > 0.85) return PRESET.fabric;
    if (m.roughness < 0.35) return PRESET.plastic;
    return { roughness: Math.max(0.45, m.roughness), metalness: m.metalness };
  }

  // A soft, warm dust mote for smoke and sparks.
  const puff = canvasTexture(64, (g, s) => {
    const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    gr.addColorStop(0, "rgba(255,255,255,0.9)");
    gr.addColorStop(0.35, "rgba(240,236,228,0.45)");
    gr.addColorStop(1, "rgba(220,215,205,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, s, s);
  });

  // The environment: a small sky scene (zenith, horizon haze, a warm sun
  // disc and a ground bounce) baked by PMREM into reflections and ambient.
  function envScene() {
    const s = new T.Scene();
    const dome = new T.Mesh(
      new T.SphereGeometry(50, 48, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        uniforms: { sunDir: { value: new T.Vector3(0.55, 0.62, 0.42).normalize() } },
        vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform vec3 sunDir; varying vec3 vP;
          void main(){
            float h = vP.y;
            vec3 zen = vec3(0.16, 0.32, 0.72), hor = vec3(0.78, 0.84, 0.92), gnd = vec3(0.22, 0.24, 0.16);
            vec3 c = h > 0.0 ? mix(hor, zen, pow(h, 0.5)) : mix(hor * 0.6, gnd, pow(-h, 0.4));
            float sd = max(dot(vP, sunDir), 0.0);
            c += vec3(1.0, 0.86, 0.66) * (pow(sd, 900.0) * 60.0 + pow(sd, 12.0) * 0.7);
            gl_FragColor = vec4(c * 1.2, 1.0);
          }`,
      }),
    );
    s.add(dome);
    return s;
  }

  const finish = finishMaterial(
    `uniform sampler2D tColor; uniform sampler2D tBloom; uniform vec2 uRes; uniform float uTime; uniform float uBloom; uniform float uGrain; varying vec2 vUv;
     ${NOISE_GLSL}
     void main(){
       vec2 v = vUv - 0.5;
       float r2 = dot(v, v);
       // A gentle lens: chromatic fringe only near the corners.
       vec2 ca = v * r2 * 0.005;
       vec3 c;
       c.r = texture2D(tColor, vUv - ca).r;
       c.g = texture2D(tColor, vUv).g;
       c.b = texture2D(tColor, vUv + ca).b;
       c += texture2D(tBloom, vUv).rgb * uBloom;
       // Vignette in light, before the tone curve.
       c *= mix(1.0, 0.62, smoothstep(0.08, 0.55, r2 * 1.6));
       gl_FragColor = vec4(c, 1.0);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
       // Film grain after the curve, strongest in the mid-tones.
       float l = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
       float n = ffHash2(vUv * uRes + fract(uTime * 13.7) * 91.0) - 0.5;
       gl_FragColor.rgb += n * uGrain * (1.0 - abs(l - 0.5) * 1.4);
     }`,
    { tBloom: { value: null }, uBloom: { value: phone ? 0.0 : 0.11 }, uGrain: { value: reducedMotion ? 0.0 : 0.035 } },
  );

  let finisher, bloom, engine, pmrem, envRT;
  const look = {
    id: universe.id,
    models: new URL("./models.json", import.meta.url).href,
    portraits: new URL("../../../assets/fleecefall/universes/real-sheep/sheep/", import.meta.url).href,
    puff,
    attach(e) {
      engine = e;
      const { renderer, scene, hemi, sun, rim, stars, sky } = e;
      renderer.toneMapping = T.AgXToneMapping;
      renderer.toneMappingExposure = 1.2;
      finisher = createFinisher(renderer, { depth: false, msaa: phone ? 0 : 4, half: true });
      if (!phone) {
        bloom = createBloom({ threshold: 1.2 });
        finisher.add(bloom);
      }
      pmrem = new T.PMREMGenerator(renderer);
      envRT = pmrem.fromScene(envScene(), 0.02);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.9;
      hemi.color.set("#dfe8ff");
      hemi.groundColor.set("#4a4632");
      hemi.intensity = 0.35;
      sun.color.set("#fff0da");
      sun.intensity = 3.4;
      if (sun.castShadow) {
        sun.shadow.mapSize.set(4096, 4096);
        sun.shadow.radius = 3;
        sun.shadow.bias = -0.0002;
      }
      // Cool sky fill from behind instead of the candy-pink rim.
      rim.color.set("#a9c4ff");
      rim.intensity = 0.55;
      stars.material.opacity = 0.35;
      keep(sky.material);
    },
    restyle,
    render(scene, camera, time) {
      restyle(scene);
      // Scenes the engine draws other than its own (the star map) get the
      // same environment.
      if (envRT && !scene.environment) {
        scene.environment = envRT.texture;
        scene.environmentIntensity = 0.9;
      }
      if (bloom) finish.uniforms.tBloom.value = bloom.texture;
      else finish.uniforms.tBloom.value = blackTex;
      finisher.render(scene, camera, finish, time);
    },
    resize() {
      finisher?.resize();
    },
    // Each district's sky graded toward a real one: deeper zenith, hazy horizon.
    sky(sky, top, mid, bottom) {
      const u = sky.material.uniforms;
      u.top.value.set(top).lerp(new T.Color("#1d3f86"), 0.55);
      u.mid.value.set(mid).lerp(new T.Color("#7ea6dc"), 0.55);
      u.bottom.value.set(bottom).lerp(new T.Color("#e6ddd0"), 0.6);
    },
    fog(fog, color, near, far) {
      fog.color.set(color).lerp(new T.Color("#b9c6d8"), 0.3);
      fog.near = near * 1.4;
      fog.far = far * 1.7;
    },
  };
  const blackTex = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  blackTex.needsUpdate = true;
  return look;
}
