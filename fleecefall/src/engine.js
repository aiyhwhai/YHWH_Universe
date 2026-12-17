// Renderer, sky, lights and the frame loop. One WebGL 2 context for the whole
// game; the island, district hubs and the star map are scenes drawn into it.
import { T, make, ball } from "./models.js?v=90a554a841dc";

export function createEngine(canvas, { phone, reducedMotion, look = null }) {
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: !phone, powerPreference: "high-performance" });
  } catch {
    renderer = new T.WebGLRenderer({ canvas, antialias: false });
  }
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !phone;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  // K5 lighter phone mode: no shadows or antialiasing, a lower pixel ratio and
  // fewer stars. The ratio drops to 1 by itself if frames stay slow.
  const maxRatio = phone ? 1.25 : 2;

  const scene = new T.Scene();
  scene.fog = new T.Fog("#2a1a66", 70, 260);
  const camera = new T.PerspectiveCamera(55, 1, 0.1, 1200);

  // Sky: a gradient dome, stars and the Loom far away.
  const sky = skyDome();
  scene.add(sky);
  const stars = starField(phone ? 600 : 1400, 520);
  scene.add(stars);
  const loom = make("ff.loom");
  loom.position.set(-160, 70, -300);
  loom.scale.setScalar(2.2);
  loom.traverse((o) => o.isMesh && ((o.material = o.material.clone()), (o.material.fog = false)));
  scene.add(loom);
  const glow = glowSprite("#ffd38a", 140);
  glow.position.copy(loom.position);
  scene.add(glow);

  const hemi = new T.HemisphereLight("#cfd8ff", "#5b3f6e", 1.25);
  scene.add(hemi);
  const sun = new T.DirectionalLight("#fff1dc", 2.1);
  sun.position.set(18, 30, 14);
  sun.castShadow = !phone;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -32;
  sc.right = sc.top = 32;
  sc.near = 1;
  sc.far = 90;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  // Pink rim light from behind, part of the look in the design document.
  const rim = new T.DirectionalLight("#ff9ad8", 1.0);
  rim.position.set(-20, 12, -26);
  scene.add(rim);
  // A universe other than The RocketSheep restyles lights, sky, materials and
  // the screen finish (fleecefall/src/universe.js).
  look?.attach({ renderer, scene, camera, sky, stars, loom, glow, hemi, sun, rim, phone });

  function resize() {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, maxRatio));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 68 : 55;
    camera.updateProjectionMatrix();
    look?.resize();
  }
  addEventListener("resize", resize);
  resize();

  const tickers = new Set();
  let last = performance.now(),
    running = true,
    frameScene = scene,
    frameCamera = camera,
    frames = 0,
    slow = 0;
  // Frame times for the opt-in diagnostics (K6): the last 600 frames, in ms.
  const times = new Float32Array(600);
  const stats = {
    fps: 60,
    frames: 0,
    long: 0,
    firstFrame: 0,
    times: () => {
      const n = Math.min(stats.frames, times.length);
      return Array.from(times.subarray(0, n));
    },
  };
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const raw = now - last;
    const dt = Math.min(0.05, raw / 1000);
    last = now;
    times[stats.frames % times.length] = raw;
    if (raw > 50) stats.long++;
    stats.frames++;
    frames++;
    if (frames === 60) {
      frames = 0;
      stats.fps = Math.round(1 / Math.max(dt, 1e-3));
    }
    // Shadows follow the player so the sun's map stays sharp where it matters.
    for (const t of tickers) t(dt, now / 1000);
    if (!reducedMotion) {
      loom.userData.rig.threads?.forEach((t, i) => (t.rotation.z += dt * (0.05 + i * 0.02)));
      stars.rotation.y += dt * 0.003;
    }
    if (look) look.render(frameScene, frameCamera, now / 1000);
    else renderer.render(frameScene, frameCamera);
    if (!stats.firstFrame) {
      stats.firstFrame = performance.now();
      performance.mark?.("ff-first-frame");
    }
    // Drop to the lighter renderer if frames stay slow for two seconds.
    if (dt > 1 / 24) slow++;
    else slow = Math.max(0, slow - 1);
    if (slow > 120 && renderer.getPixelRatio() > 1) {
      renderer.setPixelRatio(1);
      slow = 0;
    }
  }
  requestAnimationFrame(frame);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) running = false;
    else if (!running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    }
  });

  return {
    renderer,
    scene,
    camera,
    sun,
    look,
    stats,
    resize,
    tick: (fn) => (tickers.add(fn), () => tickers.delete(fn)),
    // Draw another scene (the star map) instead of the world.
    // J10: draw the current frame now, so photo mode can copy it before the
    // browser clears the drawing buffer.
    renderNow() {
      renderer.render(frameScene, frameCamera);
    },
    show(s = scene, c = camera) {
      frameScene = s;
      frameCamera = c;
    },
    followShadow(p) {
      sun.position.set(p.x + 18, p.y + 30, p.z + 14);
      sun.target.position.copy(p);
    },
    setFog(color, near, far) {
      if (look?.fog) return look.fog(scene.fog, color, near, far);
      scene.fog.color.set(color);
      scene.fog.near = near;
      scene.fog.far = far;
    },
    setSky(top, mid, bottom) {
      if (look?.sky) return look.sky(sky, top, mid, bottom);
      sky.material.uniforms.top.value.set(top);
      sky.material.uniforms.mid.value.set(mid);
      sky.material.uniforms.bottom.value.set(bottom);
    },
  };
}

export function skyDome() {
  const g = new T.SphereGeometry(900, 32, 16);
  const m = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new T.Color("#0b0630") },
      mid: { value: new T.Color("#3b1d7a") },
      bottom: { value: new T.Color("#ff9ad8") },
    },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; varying vec3 vP;
      void main(){ float h = vP.y; vec3 c = h > 0. ? mix(mid, top, pow(h, .55)) : mix(mid, bottom, pow(-h, .5));
      gl_FragColor = vec4(c, 1.); }`,
  });
  const s = new T.Mesh(g, m);
  s.renderOrder = -10;
  return s;
}
export function starField(n, radius) {
  const pos = [], col = [];
  const c = new T.Color();
  for (let i = 0; i < n; i++) {
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(1 - u * u);
    pos.push(Math.cos(a) * r * radius, u * radius * 0.8 + 60, Math.sin(a) * r * radius);
    c.setHSL(0.55 + Math.random() * 0.4, 0.6, 0.75 + Math.random() * 0.25);
    col.push(c.r, c.g, c.b);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  return new T.Points(g, new T.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false, transparent: true, opacity: 0.9 }));
}
const glowTex = new Map();
export function glowSprite(color, size) {
  if (!glowTex.has(color)) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, color);
    gr.addColorStop(0.25, color + "aa");
    gr.addColorStop(1, color + "00");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    glowTex.set(color, t);
  }
  const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex.get(color), blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  s.scale.setScalar(size);
  return s;
}

// A small pool of soft puffs for smoke, dust, sparkles and the jetpack.
export function particles(scene, max = 160, look = null) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "#ffffffff");
  gr.addColorStop(0.5, "#ffffff88");
  gr.addColorStop(1, "#ffffff00");
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  // A universe may draw its own puff (CartoonSheep's outlined discs ...).
  const tex = look?.puff || new T.CanvasTexture(c);
  const pool = [];
  for (let i = 0; i < max; i++) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, color: "#fff" }));
    s.visible = false;
    s.userData = { life: 0 };
    scene.add(s);
    pool.push(s);
  }
  let next = 0;
  return {
    emit(p, { color = "#ffffff", v = [0, 1, 0], spread = 0.6, life = 1, size = 0.6, grow = 1.2, glow = false, gravity = 0 } = {}) {
      const s = pool[next++ % max];
      s.position.copy(p);
      s.material.color.set(color);
      s.material.blending = glow ? T.AdditiveBlending : T.NormalBlending;
      s.userData = {
        life,
        max: life,
        size,
        grow,
        gravity,
        v: new T.Vector3(v[0] + (Math.random() - 0.5) * spread, v[1] + (Math.random() - 0.5) * spread, v[2] + (Math.random() - 0.5) * spread),
      };
      s.visible = true;
    },
    update(dt) {
      for (const s of pool) {
        const u = s.userData;
        if (!s.visible) continue;
        u.life -= dt;
        if (u.life <= 0) {
          s.visible = false;
          continue;
        }
        u.v.y -= u.gravity * dt;
        s.position.addScaledVector(u.v, dt);
        const k = 1 - u.life / u.max;
        s.scale.setScalar(u.size * (1 + k * u.grow));
        s.material.opacity = Math.min(1, u.life / u.max * 1.6);
      }
    },
    clear() {
      for (const s of pool) s.visible = false;
    },
  };
}
export { ball };
