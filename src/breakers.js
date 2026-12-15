import { T, mesh, group, box, cyl, batch } from "./models.js?v=cbe06fb81e70";
import { lineAt, barrel, railX, clamp } from "./freestyle.js?v=149d8f1e9a1c";

export function horizon(root, surf) {
  const palettes = surf
    ? [
        ["#184fbf", "#41dffa", "#fff1a7"],
        ["#5d24af", "#ef85ad", "#ffca66"],
        ["#270d73", "#ee4d93", "#ffad47"],
      ]
    : [
        ["#24248a", "#7acaff", "#ffdae9"],
        ["#190e68", "#6057c5", "#ee91cf"],
        ["#0c1144", "#174876", "#23d1dc"],
      ];
  const sky = new T.ShaderMaterial({
    depthWrite: false,
    uniforms: {
      zenith: { value: new T.Color() },
      mid: { value: new T.Color() },
      rim: { value: new T.Color() },
      sun: { value: new T.Vector2() },
      time: { value: 0 },
      night: { value: 0 },
    },
    vertexShader: `varying vec3 local;
  void main(){local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `varying vec3 local;
  uniform vec3 zenith,mid,rim;
  uniform vec2 sun;
  uniform float time,night;
  void main(){
    vec2 p=local.xy/92.;
    float h=max(.0,p.y+.065);
    vec3 col=mix(rim,mid,smoothstep(-.05,.23,h));
    col=mix(col,zenith,smoothstep(.15,.55,h));
    float l=length(p-sun);
    col+=mix(vec3(1.,.55,.18),vec3(.5,.8,1.),night)*(.15/(1.+120.*l*l)+.55*exp(-19.*l));
    col=mix(col,vec3(1.,.99,.84),1.-smoothstep(.078,.08,l));
    vec2 st=p*95.;
    float key=fract(sin(dot(floor(st),vec2(8.43,72.981)))*17478.);
    col+=step(.974,key)*(1.-smoothstep(.0,.145,length(fract(st)-.5)))*(.45+.34*sin(time+key*480.))*smoothstep(.15,.35,h);
    float band=sin(9.*p.x+time*.4+3.*sin(2.4*p.x))*.05+.014*sin(43.*p.x+time*.5);
    float wave=exp(-19.*abs(p.y-.34-band));
    col+=vec3(.04,.53,.27)*night*wave*(.76+.18*sin(214.*p.x));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }`,
  });
  const backdrop = mesh(root, new T.PlaneGeometry(390, 245), sky, 0, 0, -94);
  backdrop.renderOrder = -2;
  let previous;
  return (k, t) => {
    if (previous !== k) {
      previous = k;
      for (const [i, name] of ["zenith", "mid", "rim"].entries())
        sky.uniforms[name].value.set(palettes[k][i]);
      sky.uniforms.sun.value.set(
        surf ? 0.32 : -0.32,
        surf ? 0.17 - k * 0.025 : 0.235,
      );
      sky.uniforms.night.value = surf ? 0 : k / 2;
    }
    sky.uniforms.time.value = t;
  };
}

export const waveRadius = 6.9;
export function waterHeight(x, d, lane, t) {
  const a = clamp((lane - x) / waveRadius, 0, 0.99);
  return (
    4.2 * (1 - Math.sqrt(1 - a * a)) +
    0.24 * Math.sin(d * 0.123 + t * 1.41) +
    0.078 * Math.sin(d * 0.75 - x * 0.52 - t * 2)
  );
}
export function breakers(root) {
  const nx = 52,
    nz = 108;
  const vertices = (nx + 1) * (nz + 1),
    data = new Float32Array(vertices * 3),
    uv = new Float32Array(vertices * 2),
    idx = [];
  const geometry = new T.BufferGeometry();
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i;
      if (i < nx && j < nz)
        idx.push(k, k + 1, k + nx + 1, k + nx + 1, k + 1, k + nx + 2);
      uv[k * 2] = (i - 31) / 31;
      uv[k * 2 + 1] = j;
    }
  const attribute = new T.BufferAttribute(data, 3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("position", attribute);
  geometry.setAttribute("uv", new T.BufferAttribute(uv, 2));
  geometry.setIndex(idx);
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      clock: { value: 0 },
      distanceRun: { value: 0 },
      sunset: { value: 0 },
    },
    vertexShader: `varying vec3 pt;
   varying float wall;
   void main(){wall=uv.x;pt=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `varying vec3 pt;
   varying float wall;
   uniform float clock,distanceRun,sunset;
   void main(){
     float d=distanceRun-pt.z,t=clock;
     float f=wall*17.+t*1.9;
     float r=sin(f*3.1+d*.3+sin(d*.47+t))+sin(d*1.37+f*2.7-t*1.5);
     float ripple=sin(f*4.+sin(d*.69+t)*.87+sin(d*.51+f*.23));
     float caustic=pow(abs(ripple),14.)*.16;
     vec3 col=mix(vec3(.006,.17,.48),vec3(.003,.71,.72),smoothstep(.0,4.7,pt.y+max(.0,wall)*9.));
     col+=vec3(.002,.17,.21)*(.5+.39*sin(f*.79+sin(d*.21))+.23*r);
     col+=vec3(.02,.84,.83)*caustic;
     col=mix(col,vec3(.08,.27,.68),sunset*.36);
     float foam=smoothstep(.88,.994,-wall+.03*r+.011*ripple);
     foam+=.64*smoothstep(1.75,2.,r)*smoothstep(.6,.9,-wall);
     float sun=exp(-.26*abs(pt.x+pt.z*.32+2.*r));
     col+=vec3(1.,.7,.3)*sun*(.23+.46*sunset)*smoothstep(.48,1.,ripple);
     col=mix(col,vec3(.87,1.,.99),clamp(foam,0.,1.));
     col+=vec3(.08,.18,.22)*smoothstep(.49,.91,-wall);
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
   }`,
  });
  const water = mesh(root, geometry, material);
  water.frustumCulled = false;
  const foam = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 5),
    new T.MeshBasicMaterial({ color: "#f0ffff" }),
    nz * 2,
  );
  foam.frustumCulled = false;
  root.add(foam);
  const m = new T.Matrix4();
  return (s, t, offset) => {
    material.uniforms.clock.value = t;
    material.uniforms.distanceRun.value = s.d;
    material.uniforms.sunset.value = s.stage / 2;
    let k = 0;
    for (let j = 0; j <= nz; j++) {
      const a = j - 13,
        d = s.d + a,
        dx = offset(a),
        lane = lineAt("surf", d, s.stage);
      const curl =
        1.94 + 2.55 * barrel(d, s.stage) + 0.09 * Math.sin(d * 0.6 - t);
      for (let i = 0; i <= nx; i++) {
        const theta = (Math.max(0, 31 - i) / 31) * curl;
        const x =
          i < 31
            ? lane - waveRadius * Math.sin(theta)
            : lane + 0.64 * (i - 31) + 0.051 * (i - 31) ** 2;
        const y =
          i < 31
            ? 4.2 * (1 - Math.cos(theta)) +
              0.24 * Math.sin(d * 0.123 + t * 1.41) +
              0.078 * Math.sin(d * 0.75 - x * 0.52 - t * 2)
            : waterHeight(x, d, lane, t);
        data[k++] = x + dx;
        data[k++] = y;
        data[k++] = -a;
        if (!i && j < nz)
          for (let f = 0; f < 2; f++) {
            const p = 0.5 + 0.5 * Math.sin(d * 3.6 + f * 13 + t * 3);
            m.makeScale(0.19 + 0.25 * p, 0.27 + 0.14 * p, 0.67);
            m.setPosition(
              x + dx + 0.38 * f,
              y + 0.36 * p - 0.24 * f,
              -a + 0.36 * f,
            );
            foam.setMatrixAt(j * 2 + f, m);
          }
      }
    }
    foam.instanceMatrix.needsUpdate = attribute.needsUpdate = true;
  };
}
function kicker(parent) {
  const g = group(parent);
  box(g, "#8a5ae7", 0, 0.44, 0, 3.8, 0.89, 5);
  box(g, "#ff4a96", 0, 0.94, 0, 3.83, 0.18, 5);
  for (let i = 0; i < 3; i++)
    for (let sign of [-1, 1])
      box(
        g,
        "!#fffa81",
        sign * 0.57,
        1.05,
        1.5 - i * 1.36,
        1.47,
        0.05,
        0.35,
      ).rotation.y = -sign * 0.51;
  batch(g);
  return g;
}
export function parkProps(root) {
  const kicks = Array.from({ length: 5 }, () => kicker(root));
  const rails = Array.from({ length: 3 }, () => {
    const p = group(root);
    for (let j = 0; j < 9; j++) {
      cyl(p, "#4b2684", 0, 0.35, -j * 2.05, 0.074, 1.09);
      box(p, "#f28b08", 0, 0.94, -j * 2.05, 0.44, 0.28, 2.1);
      box(p, "!#fffd86", 0, 1.096, -j * 2.05, 0.31, 0.05, 2.1);
    }
    batch(p);
    return p;
  });
  return (s, level, offset) => {
    let idx = 0;
    for (const r of s.ramps) {
      const a = r.d - s.d;
      if (a < -7 || a > 80 || idx >= kicks.length) continue;
      const p = kicks[idx++];
      p.visible = true;
      const h = level(r.x, a);
      p.position.set(
        r.x + offset(a - 2.5),
        h - 0.29 + Math.max(0, level(r.x, a - 5) - h) * 0.55,
        -a + 2.5,
      );
      p.rotation.set(
        0.195 + Math.atan((h - level(r.x, a - 5)) * 0.2),
        -Math.atan((offset(a) - offset(a - 5)) * 0.2),
        0,
        "YXZ",
      );
    }
    while (idx < kicks.length) kicks[idx++].visible = false;
    idx = 0;
    for (const r of s.rails) {
      const a = r.d - s.d,
        b = r.end - s.d;
      if (b < -6 || a > 76 || idx >= rails.length) continue;
      const p = rails[idx++];
      p.visible = true;
      const x = railX(r, r.d) + offset(a),
        dx = r.to + offset(b) - x;
      const y = level(r.x, a),
        dy = level(r.to, b) - y;
      const len = Math.hypot(dx, b - a);
      p.position.set(x, y, -a);
      p.rotation.set(Math.atan2(dy, len), -Math.atan2(dx, b - a), 0, "YXZ");
      p.scale.z = Math.hypot(dy, len) / 16.4;
    }
    while (idx < rails.length) rails[idx++].visible = false;
  };
}
