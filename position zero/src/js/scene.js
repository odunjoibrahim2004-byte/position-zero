import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, FogExp2, Group, Mesh,
  CylinderGeometry, BoxGeometry, PlaneGeometry, ExtrudeGeometry, Shape, EdgesGeometry, LineSegments,
  LineBasicMaterial, ShaderMaterial, MeshStandardMaterial,
  MeshBasicMaterial, SpriteMaterial, Sprite, PointLight, AmbientLight, PMREMGenerator,
  BackSide, DoubleSide, AdditiveBlending, ACESFilmicToneMapping, SRGBColorSpace,
  Vector3, Vector2, MathUtils
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { xeroTexture, worksTexture, blockLettersTexture, glowTexture, loadProject, browserTexture, searchTexture } from './textures.js';

const NOISE = `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }
`;

const lerp = MathUtils.lerp;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const range = (v, a, b) => clamp01((v - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);

export const PROJECTS = [
  { slug: 'cognexa', title: 'Cognexa' },
  { slug: 'tiny-homes-sa', title: 'Tiny Homes SA' },
  { slug: 'otaku-kulture', title: 'Otaku Kulture' },
  { slug: 'cajee-botes', title: 'Cajee Botes' },
  { slug: 'vital-socks', title: 'Vital Socks' },
  { slug: 'austek-engineering', title: 'Austek Engineering' },
  { slug: 'peak-leads', title: 'Peak Leads' }
];

function makeTunnel(isMobile) {
  const geo = new BoxGeometry(34, 20, 260);
  const mat = new ShaderMaterial({
    side: BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uLevel: { value: 1 } },
    vertexShader: `
      varying vec3 vPos;
      varying float vDepth;
      void main() {
        vPos = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uTime;
      uniform float uLevel;
      varying vec3 vPos;
      varying float vDepth;
      ${NOISE}
      float line(float v, float w) {
        float f = abs(fract(v) - 0.5);
        return smoothstep(0.5 - w, 0.5, f);
      }
      void main() {
        vec2 c;
        if (abs(vPos.x) > 16.9) c = vec2(vPos.z, vPos.y);
        else if (abs(vPos.y) > 9.9) c = vec2(vPos.z, vPos.x);
        else c = vPos.xy;
        vec2 g = c / 1.7;
        float l = max(line(g.x, 0.03), line(g.y, 0.03));
        vec2 blk = floor(c / vec2(6.0, 5.0));
        float on = step(0.55, hash(blk + 3.0));
        float rib = 0.5 + 0.5 * sin(c.x * 5.2 + hash(blk) * 6.0);
        float panel = on * (0.35 + 0.65 * smoothstep(0.35, 0.65, rib));
        float fade = exp(-vDepth * 0.025) * smoothstep(0.5, 4.0, vDepth);
        vec3 col = mix(vec3(0.26, 0.28, 0.3), vec3(0.45, 0.62, 0.72), l);
        float a = (l * 0.24 + panel * 0.45) * fade * uLevel;
        gl_FragColor = vec4(col, a);
      }`
  });
  const mesh = new Mesh(geo, mat);
  mesh.position.z = -90;
  return mesh;
}

function makeXero() {
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTex: { value: xeroTexture() },
      uTime: { value: 0 },
      uBreak: { value: 0.18 },
      uGlare: { value: 1 },
      uOpacity: { value: 1 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D uTex;
      uniform float uTime, uBreak, uOpacity, uGlare;
      varying vec2 vUv;
      ${NOISE}
      void main() {
        vec2 uv = vUv;
        float j = noise(uv * vec2(70.0, 22.0) + uTime * 0.25);
        uv += (j - 0.5) * vec2(0.007, 0.012);
        float row = floor(uv.y * 38.0);
        float tear = step(0.9, hash(vec2(row, floor(uTime * 6.0)))) * (hash(vec2(row, 3.0)) - 0.5) * 0.04;
        uv.x += tear * (0.4 + uBreak);
        float drag = fbm(vec2(uv.y * 30.0, uTime * 0.08)) * 0.014 * (0.4 + uBreak * 1.5);
        float split = 0.004 + uBreak * 0.012;
        float r = 0.0, g = 0.0, b = 0.0;
        for (int i = 0; i < 5; i++) {
          float o = (float(i) / 4.0) * drag;
          r += texture2D(uTex, uv + vec2(split + o, 0.0)).a;
          g += texture2D(uTex, uv + vec2(o, 0.0)).a;
          b += texture2D(uTex, uv + vec2(-split + o, 0.0)).a;
        }
        r /= 5.0; g /= 5.0; b /= 5.0;
        vec2 q = vec2(uv.x * 5.0 + uv.y * 9.0, uv.y * 46.0 - uv.x * 4.0);
        float n = fbm(q + uTime * 0.04);
        float blot = fbm(vec2(uv.x * 4.0, uv.y * 3.0) + 7.0);
        float field = n * 0.7 + blot * 0.45 + smoothstep(0.68, 0.88, uv.x) * 0.45;
        float erode = smoothstep(uBreak + 0.05, uBreak + 0.18, field);
        float a = max(max(r, g), b) * erode;
        vec3 col = vec3(r, g, b);
        float rim = smoothstep(0.0, 0.14, field - uBreak - 0.05);
        col = mix(col, vec3(1.0), 0.7);
        col = mix(vec3(0.55, 0.78, 1.0), col, clamp(rim * 2.0, 0.0, 1.0)) * (0.95 + 0.08 * n) * (1.0 - 0.3 * uGlare);
        gl_FragColor = vec4(col, a * uOpacity);
      }`
  });
  const mesh = new Mesh(new PlaneGeometry(8.4, 2.62), mat);
  return mesh;
}

const GLASS_PIECES = [
  [[-1.2, 0], [0, 0.9], [1.2, 0], [0, -0.9]],
  [[-2.2, 2.2], [-1, 2.2], [0, 0.9], [-1.2, 0]],
  [[1, 2.2], [2.2, 2.2], [1.2, 0], [0, 0.9]],
  [[1.2, 0], [2.2, -2.2], [1, -2.2], [0, -0.9]],
  [[-1.2, 0], [0, -0.9], [-1, -2.2], [-2.2, -2.2]]
];

function makeBigX() {
  const mat = new ShaderMaterial({
    transparent: true,
    side: DoubleSide,
    depthWrite: false,
    uniforms: { uTint: { value: new Color(0xdfe6ee) }, uOpacity: { value: 1 }, uTime: { value: 0 }, uGlare: { value: 0 } },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform vec3 uTint;
      uniform float uOpacity, uTime, uGlare;
      varying vec3 vWorld;
      void main() {
        vec3 N = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
        vec3 V = normalize(cameraPosition - vWorld);
        if (dot(N, V) < 0.0) N = -N;
        vec3 R = reflect(-V, N);
        float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.2);
        float stripe = smoothstep(0.42, 0.5, abs(fract(R.x * 2.6 + R.y * 1.4 + 0.15 * sin(uTime * 0.2)) - 0.5) * 2.0);
        float soft = 0.5 + 0.5 * sin(R.x * 5.0 + R.y * 3.0);
        vec3 rainbow = 0.5 + 0.5 * cos(6.2831 * (fres * 1.3 + R.x * 0.5 + vec3(0.0, 0.33, 0.67)));
        vec3 base = uTint * (0.06 + 0.2 * soft);
        vec3 col = base + vec3(0.95, 0.97, 1.0) * stripe * 0.85 * (0.35 + fres) + rainbow * fres * 0.42;
        col = mix(col, vec3(0.78, 0.88, 1.0), uGlare * 0.8);
        float a = (0.34 + 0.5 * fres + 0.34 * stripe + 0.4 * uGlare) * uOpacity;
        gl_FragColor = vec4(col, a);
      }`
  });
  const lineMat = new LineBasicMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.4 });
  const group = new Group();
  const pieces = GLASS_PIECES.map((pts, i) => {
    const sh = new Shape();
    pts.forEach(([x, y], k) => (k ? sh.lineTo(x, y) : sh.moveTo(x, y)));
    sh.closePath();
    const geo = new ExtrudeGeometry(sh, { depth: 0.9 + (i % 3) * 0.25, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 1 });
    geo.translate(0, 0, -0.5);
    const mesh = new Mesh(geo, mat);
    mesh.add(new LineSegments(new EdgesGeometry(geo, 25), lineMat));
    const cx = pts.reduce((t, q) => t + q[0], 0) / pts.length;
    const cy = pts.reduce((t, q) => t + q[1], 0) / pts.length;
    mesh.userData.dir = new Vector3(cx, cy, i % 2 ? 0.3 : -0.2);
    mesh.userData.seed = i * 1.7;
    group.add(mesh);
    return mesh;
  });
  group.userData.set = (color, opacity, time, glare) => {
    mat.uniforms.uGlare.value = glare || 0;
    mat.uniforms.uTint.value.copy(color);
    mat.uniforms.uOpacity.value = opacity;
    mat.uniforms.uTime.value = time;
    lineMat.opacity = 0.4 * opacity;
    group.visible = opacity > 0.01;
  };
  group.userData.spread = (amount, time) => {
    pieces.forEach((m) => {
      const k = 0.03 + amount * 0.3 + Math.sin(time * 0.6 + m.userData.seed) * 0.02;
      m.position.copy(m.userData.dir).multiplyScalar(k);
      m.rotation.set(Math.sin(time * 0.4 + m.userData.seed) * 0.05 * (1 + amount * 3), Math.cos(time * 0.35 + m.userData.seed) * 0.06, Math.sin(time * 0.3 + m.userData.seed) * 0.04);
    });
  };
  return group;
}

function makeWorksWall() {
  const tex = worksTexture();
  tex.repeat.set(3, 1);
  const geo = new CylinderGeometry(10, 10, 9, 48, 1, true, -1.25, 2.5);
  const mat = new ShaderMaterial({
    side: BackSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uTex: { value: tex }, uTime: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D uTex;
      uniform float uTime, uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 uv = vec2(1.0 - vUv.x, vUv.y) * vec2(3.0, 1.0);
        float row = floor(vUv.y * 9.0);
        float dir = mod(row, 2.0) * 2.0 - 1.0;
        uv.x += dir * uTime * 0.02;
        float a = texture2D(uTex, uv).a;
        float edge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x) * smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.8, vUv.y);
        vec3 col = mix(vec3(0.15, 0.3, 1.0), vec3(0.4, 0.85, 1.0), vUv.y);
        gl_FragColor = vec4(col * a, 1.0) * uOpacity * edge;
      }`
  });
  const mesh = new Mesh(geo, mat);
  mesh.rotation.y = Math.PI;
  return mesh;
}

const SCREEN_W = 4.8;
const SCREEN_H = 3.0;

function screenMaterial(reflect) {
  return new ShaderMaterial({
    transparent: true,
    side: DoubleSide,
    depthWrite: false,
    uniforms: {
      uTex: { value: null },
      uAspect: { value: 1.6 },
      uDim: { value: 1 },
      uOpacity: { value: 1 },
      uBusy: { value: 0 },
      uTime: { value: 0 },
      uRefl: { value: reflect ? 1 : 0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D uTex;
      uniform float uAspect, uDim, uOpacity, uBusy, uTime, uRefl;
      varying vec2 vUv;
      ${NOISE}
      void main() {
        vec2 uv = vUv;
        float panel = ${(SCREEN_W / SCREEN_H).toFixed(4)};
        vec2 s = uAspect > panel ? vec2(panel / uAspect, 1.0) : vec2(1.0, uAspect / panel);
        float row = floor(uv.y * 28.0);
        float jump = step(0.9, hash(vec2(row, floor(uTime * 12.0)))) * uBusy;
        uv.x += (hash(vec2(row, 7.0)) - 0.5) * 0.08 * jump;
        vec2 c = (uv - 0.5) * s + 0.5;
        float split = 0.002 + 0.012 * uBusy;
        vec3 col = vec3(texture2D(uTex, c + vec2(split, 0.0)).r, texture2D(uTex, c).g, texture2D(uTex, c - vec2(split, 0.0)).b);
        col *= uDim;
        float edge = smoothstep(0.0, 0.012, vUv.x) * smoothstep(1.0, 0.988, vUv.x) * smoothstep(0.0, 0.02, vUv.y) * smoothstep(1.0, 0.98, vUv.y);
        float a = uOpacity * edge;
        if (uRefl > 0.5) a *= 0.32 * (1.0 - vUv.y) * (1.0 - vUv.y);
        else col += vec3(0.1, 0.5, 0.6) * 0.04 * sin(vUv.y * 300.0);
        gl_FragColor = vec4(col, a);
      }`
  });
}

function makeScreen() {
  const group = new Group();
  const geo = new PlaneGeometry(SCREEN_W, SCREEN_H);
  const front = new Mesh(geo, screenMaterial(false));
  const mirror = new Mesh(geo, screenMaterial(true));
  mirror.scale.y = -1;
  mirror.position.y = -SCREEN_H - 0.12;
  group.add(front, mirror);
  group.userData.mats = [front.material, mirror.material];
  return group;
}

function makeBlockLetters() {
  const mat = new MeshBasicMaterial({
    map: blockLettersTexture('COGNEXA'),
    transparent: true,
    opacity: 0,
    color: 0x6b7378,
    depthWrite: false
  });
  return new Mesh(new PlaneGeometry(22, 5.5), mat);
}

const COLORS = {
  chrome: new Color(0xdfe6ee),
  blue: new Color(0x2f4bff),
  teal: new Color(0x25b3b0),
  night: new Color(0x16257a)
};
const tmpColor = new Color();

export function createScene(canvas) {
  const isMobile = window.matchMedia('(max-width: 899px)').matches;
  const renderer = new WebGLRenderer({ canvas, antialias: !isMobile, alpha: false, powerPreference: 'high-performance' });
  const maxRatio = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75);
  let ratio = isMobile ? Math.min(maxRatio, 1.25) : maxRatio;
  renderer.setPixelRatio(ratio);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 1);

  const scene = new Scene();
  scene.background = new Color(0x000000);
  scene.fog = new FogExp2(0x000000, 0.04);

  const camera = new PerspectiveCamera(isMobile ? 62 : 48, 1, 0.1, 200);
  camera.position.set(0, 0, 9);

  const pmrem = new PMREMGenerator(renderer);
  const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  scene.add(new AmbientLight(0x6f86a0, 0.45));
  const blue = new PointLight(0x3d6bff, 40, 40);
  const cyan = new PointLight(0x37d4ff, 26, 40);
  scene.add(blue, cyan);

  const world = new Group();
  scene.add(world);

  const tunnel = makeTunnel(isMobile);
  world.add(tunnel);

  const glare = new Mesh(
    new PlaneGeometry(46, 28),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: { uOpacity: { value: 1 }, uTime: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uOpacity, uTime; varying vec2 vUv;
        void main() {
          float r = distance(vUv, vec2(0.5, 0.5));
          vec3 col = mix(vec3(1.0), vec3(0.8, 0.9, 1.0), smoothstep(0.1, 0.9, r));
          float band = 0.5 + 0.5 * sin(vUv.x * 40.0 + vUv.y * 6.0);
          col *= 0.94 + 0.06 * band;
          float sweep = smoothstep(0.25, 0.0, abs(vUv.y - 0.55 - 0.08 * sin(vUv.x * 5.0 + uTime))) * smoothstep(0.1, 0.5, vUv.x);
          col = mix(col, vec3(0.1, 0.18, 1.0), sweep * 0.8);
          col = mix(col, vec3(0.1, 0.55, 0.4), smoothstep(0.35, 0.0, vUv.y) * smoothstep(0.6, 0.9, vUv.x) * 0.6);
          gl_FragColor = vec4(col, uOpacity);
        }`
    })
  );
  glare.position.set(0, 0, -1.4);
  world.add(glare);

  const xero = makeXero();
  xero.position.set(0, 0.9, 0);
  world.add(xero);

  const bigX = makeBigX();
  world.add(bigX);

  const wall = makeWorksWall();
  wall.position.set(0, 0, -44);
  world.add(wall);

  const carousel = new Group();
  carousel.position.set(0, -0.35, -45);
  world.add(carousel);
  const screens = PROJECTS.map(() => {
    const m = makeScreen();
    carousel.add(m);
    return m;
  });

  const glow = new Sprite(new SpriteMaterial({ map: glowTexture(), color: 0x9aa6b0, transparent: true, opacity: 0, depthWrite: false }));
  glow.scale.set(7, 5, 1);
  glow.position.set(0.8, 0.6, -78);
  world.add(glow);

  const letters = makeBlockLetters();
  letters.position.set(0, 1.2, -100);
  world.add(letters);

  const svcWall = new Mesh(new PlaneGeometry(21, 5.25), new MeshBasicMaterial({ map: blockLettersTexture('SERVICES'), transparent: true, opacity: 0, color: 0x59636a, depthWrite: false, fog: false }));
  svcWall.position.set(0, 0.6, -100);
  world.add(svcWall);

  const panelMat = (map) => new MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const browser = new Mesh(new PlaneGeometry(4.4, 2.75), panelMat(null));
  const search = new Mesh(new PlaneGeometry(4.4, 2.75), panelMat(searchTexture()));
  world.add(browser, search);

  const textures = new Array(PROJECTS.length).fill(null);
  const ready = Promise.all(
    PROJECTS.map((p, i) =>
      loadProject(`/img/work/${p.slug}.jpg`, p.title).then((t) => {
        textures[i] = t;
        const img = t.image;
        const aspect = img && img.width ? img.width / img.height : 1.6;
        screens[i].userData.mats.forEach((m) => {
          m.uniforms.uTex.value = t;
          m.uniforms.uAspect.value = aspect;
        });
        renderer.initTexture(t);
        if (p.slug === 'austek-engineering') {
          browser.material.map = browserTexture(img);
          browser.material.needsUpdate = true;
        }
      })
    )
  );

  const state = { demand: 0, proof: 0, services: 0, zone: 'dark', visible: true };
  const pointer = new Vector2();
  const pointerSmooth = new Vector2();
  const camTarget = new Vector3(0, 0, 9);
  const lookTarget = new Vector3(0, 0, 0);
  const lookSmooth = new Vector3(0, 0, 0);
  let lastZone = 'dark';
  let wide = false;
  let introStart = null;

  function setRatio(r) {
    ratio = Math.max(0.75, Math.min(maxRatio, r));
    renderer.setPixelRatio(ratio);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    wide = w >= 900;
    xero.scale.setScalar(wide ? 1 : Math.min(0.62, (w / h) * 1.15));
    xero.position.y = wide ? 0.9 : 1.1;
    carousel.scale.setScalar(wide ? 1 : 0.7);
    carousel.position.y = wide ? -0.35 : -0.5;
  }
  resize();
  window.addEventListener('resize', resize);

  if (!isMobile) {
    window.addEventListener('pointermove', (e) => {
      pointer.set(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
    });
  }

  const START = 0.14;
  const END = 0.92;

  function update(time, dt) {
    const ease = 1 - Math.exp(-dt * 8);
    const d = state.demand;
    const p = state.proof;
    const s = state.services;
    const zone = state.zone;

    const since = introStart === null ? 0 : (performance.now() - introStart) / 1000;
    const glareAmt = 1 - smooth(range(since, 0.5, 3.2));
    const glareFade = glareAmt * (1 - range(d, 0, 0.06));
    glare.material.uniforms.uOpacity.value = glareFade;
    glare.material.uniforms.uTime.value = time;
    glare.visible = glareFade > 0.01;

    xero.material.uniforms.uTime.value = time;
    xero.material.uniforms.uGlare.value = glareFade;
    xero.material.uniforms.uBreak.value = 0.14 + glareAmt * 0.08 + range(d, 0.3, 0.56) * 0.75;
    xero.material.uniforms.uOpacity.value = (1 - range(d, 0.12, 0.2)) * (1 - range(d, 0.46, 0.56));

    wall.material.uniforms.uTime.value = time;
    wall.material.uniforms.uOpacity.value = range(d, 0.55, 0.85) * (1 - range(p, 0.08, 0.2) * 0.7) * (1 - range(p, 0.92, 1));

    let z, y = 0, look;
    if (zone === 'services') {
      z = lerp(-62, -88, s);
      look = z - 12;
      glow.material.opacity = 0.3 * range(s, 0, 0.15) * (1 - range(s, 0.55, 0.7));
      glow.position.x = 0.8 + Math.sin(time * 0.3) * 0.6;
      letters.material.opacity = 0.55 * range(s, 0.55, 0.75);
      svcWall.material.opacity = 0.5 * range(s, 0, 0.1) * (1 - range(s, 0.5, 0.65));
      tunnel.material.uniforms.uLevel.value = 0.6;
    } else {
      glow.material.opacity = 0;
      letters.material.opacity = 0;
      svcWall.material.opacity = 0;
      tunnel.material.uniforms.uLevel.value = 1;
      if (p <= 0) {
        z = d < 0.45 ? lerp(9, 4.5, d / 0.45) : lerp(4.5, -30, smooth(range(d, 0.45, 1)));
        y = lerp(0, -0.3, d);
        look = z - 10;
      } else {
        z = lerp(-30, -38.5, smooth(range(p, 0, 0.12))) + Math.sin(time * 0.4) * 0.06;
        look = -47;
      }
    }
    camTarget.set(pointerSmooth.x * 0.6, y - pointerSmooth.y * 0.4, z);
    lookTarget.set(0, y * 0.5, look);
    if (zone !== lastZone) {
      camera.position.copy(camTarget);
      lookSmooth.copy(lookTarget);
      lastZone = zone;
    }
    camera.position.lerp(camTarget, ease);
    lookSmooth.lerp(lookTarget, ease);
    camera.lookAt(lookSmooth.x, lookSmooth.y, lookSmooth.z);
    pointerSmooth.lerp(pointer, 1 - Math.exp(-dt * 3));

    let xo = 0.9 + 0.1 * range(d, 0.1, 0.22);
    if (zone === 'services') xo = 0;
    xo *= 1 - range(p, 0.94, 1) * 0.0;
    const col = tmpColor.copy(COLORS.chrome);
    col.lerp(COLORS.blue, smooth(range(d, 0.14, 0.3)));
    col.lerp(COLORS.teal, smooth(range(d, 0.5, 0.66)));
    col.lerp(COLORS.night, smooth(range(p, 0.9, 1)));
    bigX.userData.set(col, xo, time, glareFade);
    bigX.userData.spread(smooth(range(d, 0.2, 0.7)) * 0.25 + range(p, 0, 0.5) * 0.2, time);

    const inProof = p > 0;
    const dist = inProof ? lerp(10, 13.5, smooth(range(p, 0, 0.12))) : lerp(9.5, 10.5, d);
    const heroShift = wide ? 2.6 : 0;
    const searchPhase = smooth(range(d, 0.5, 0.64));
    const sx = lerp(heroShift, wide ? 1.2 : 0, searchPhase);
    const px = inProof ? 0 : lerp(0, sx, smooth(range(d, 0.08, 0.24)));
    const sy = inProof ? (wide ? 0.55 : 1.0) : lerp(lerp(wide ? 0.75 : 1.0, wide ? -0.2 : -0.9, smooth(range(d, 0.08, 0.24))), 0.2, searchPhase);
    const sc = inProof ? (wide ? 1.15 : 0.85) : lerp(lerp(wide ? 0.8 : 0.7, wide ? 1.0 : 0.8, smooth(range(d, 0.08, 0.24))), wide ? 1.2 : 0.95, searchPhase);
    bigX.position.set(px, sy, camera.position.z - dist);
    bigX.scale.setScalar(sc);
    bigX.rotation.set(
      lerp(0.06, 0.28, searchPhase) + Math.sin(time * 0.3) * 0.04,
      lerp(-0.45, 0.5, searchPhase) + Math.sin(time * 0.25) * 0.12 + (inProof ? 0.15 : 0),
      lerp(0, 0.22, searchPhase) * (inProof ? 0.3 : 1)
    );

    const u = clamp01((p - START) / (END - START)) * PROJECTS.length;
    const idx = Math.min(PROJECTS.length - 1, Math.floor(u));
    const f = Math.min(1, u - idx);
    const slide = smooth(range(f, 0.72, 1));
    const c = Math.min(PROJECTS.length - 1, idx + slide);
    const busy = idx < PROJECTS.length - 1 ? Math.sin(slide * Math.PI) : 0;
    const carOpacity = range(p, 0.1, 0.17) * (1 - range(p, 0.94, 1));
    const spacing = wide ? 4.9 : 5.3;
    screens.forEach((m, i) => {
      const off = i - c;
      const a = Math.abs(off);
      m.visible = a < 2.2 && carOpacity > 0.01;
      m.position.x = off * spacing + (wide ? 0.85 : 0);
      m.position.z = -Math.min(a, 1.5) * 1.3;
      m.rotation.y = -Math.max(-1, Math.min(1, off)) * 0.5;
      m.position.y = Math.sin(time * 0.6 + i) * 0.05;
      m.userData.mats.forEach((mat) => {
        mat.uniforms.uDim.value = lerp(1, 0.28, clamp01(a));
        mat.uniforms.uOpacity.value = carOpacity * (1 - range(a, 1.2, 2.1));
        mat.uniforms.uBusy.value = busy * (1 - clamp01(a - 0.2));
        mat.uniforms.uTime.value = time;
      });
    });

    const bo = zone === 'services' ? range(s, 0.04, 0.12) * (1 - range(s, 0.36, 0.44)) : 0;
    const so = zone === 'services' ? range(s, 0.42, 0.5) * (1 - range(s, 0.66, 0.74)) : 0;
    browser.material.opacity = bo;
    search.material.opacity = so;
    browser.visible = bo > 0.01;
    search.visible = so > 0.01;
    const px2 = wide ? 3.3 : 0;
    const py2 = wide ? 0.1 : 1.6;
    const ps = wide ? 0.85 : 0.62;
    [browser, search].forEach((m, k) => {
      m.position.set(px2, py2 + Math.sin(time * 0.7 + k) * 0.12, camera.position.z - 7.5);
      m.rotation.set(0.04, wide ? -0.3 : -0.12, 0.03 * Math.sin(time * 0.5 + k));
      m.scale.setScalar(ps);
    });

    blue.position.set(-4, 3, camera.position.z - 6);
    cyan.position.set(4, -2, camera.position.z - 9);
  }

  let raf = 0;
  let last = 0;
  let slow = 0;
  let fast = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (!state.visible || document.hidden) { last = 0; return; }
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 1 / 60;
    last = now;
    update(now / 1000, dt);
    renderer.render(scene, camera);
    const ms = dt * 1000;
    if (ms > 22) { slow++; fast = 0; } else if (ms < 14) { fast++; slow = Math.max(0, slow - 1); } else { slow = Math.max(0, slow - 1); }
    if (slow > 20) { setRatio(ratio - 0.25); slow = 0; }
    else if (fast > 240 && ratio < maxRatio) { setRatio(ratio + 0.25); fast = 0; }
  }
  raf = requestAnimationFrame(loop);

  return {
    ready,
    startIntro() { introStart = performance.now(); },
    set(key, value) { state[key] = value; },
    setVisible(v) { state.visible = v; },
    dispose() { cancelAnimationFrame(raf); renderer.dispose(); }
  };
}
