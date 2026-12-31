// The 3D core: one particle cloud that takes a shape for each tool, spins into a knot while the AI
// works, bursts when the answer arrives and moves with the voice while recording.
// Drag spins it, a tap sends a wave through it, holding pulls the points to the finger.
// On opening it first plays a short film: a neural network that lights up and folds into the core.
// It reads window.core (set by app.js) on every frame.
import * as THREE from "./vendor/three.module.min.js";

const rand = (a, b) => a + Math.random() * (b - a);

function sphere(n) {
  const out = new Float32Array(n * 3);
  const v = new THREE.Vector3();
  const tilt = [0.5, -0.7, 1.35].map((a, i) => new THREE.Euler(a, i, a * 0.6));
  const shell = Math.floor(n * 0.62);
  for (let i = 0; i < n; i++) {
    if (i < shell) {
      const y = 1 - (2 * (i + 0.5)) / shell;
      const r = Math.sqrt(1 - y * y);
      const t = i * Math.PI * (3 - Math.sqrt(5));
      v.set(Math.cos(t) * r, y, Math.sin(t) * r).multiplyScalar(2.35);
    } else {
      const t = rand(0, Math.PI * 2);
      v.set(Math.cos(t), rand(-0.012, 0.012), Math.sin(t)).multiplyScalar(3.3).applyEuler(tilt[i % 3]);
    }
    v.toArray(out, i * 3);
  }
  return out;
}

function knot(n) {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 4;
    const r = 2 + Math.cos((3 * t) / 2) * 0.85;
    const a = rand(0, Math.PI * 2);
    const w = Math.sqrt(Math.random()) * 0.34;
    out.set([Math.cos(t) * r + Math.cos(a) * w, Math.sin(t) * r + Math.sin(a) * w, Math.sin((3 * t) / 2) * 1.1 + rand(-w, w)], i * 3);
  }
  return out;
}

// The network of the opening: layers of nodes, and the lines between neighbouring layers.
const upright = window.innerWidth < window.innerHeight * 0.9;
const net = (() => {
  const layers = [4, 7, 9, 7, 4].map((count, l) =>
    Array.from({ length: count }, (_, i) =>
      new THREE.Vector3((l - 2) * 1.62 + rand(-0.18, 0.18), (i - (count - 1) / 2) * (upright ? 0.98 : 0.68) + rand(-0.1, 0.1), rand(-0.9, 0.9)),
    ),
  );
  const links = [];
  for (let l = 0; l < 4; l++) for (const a of layers[l]) for (const b of layers[l + 1]) if (Math.random() < 0.55) links.push([a, b]);
  return { nodes: layers.flat(), links };
})();
function network(n) {
  const out = new Float32Array(n * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    if (i % 5 < 3) v.randomDirection().multiplyScalar(Math.random() < 0.75 ? 0.15 : 0.07).add(net.nodes[i % net.nodes.length]);
    else v.lerpVectors(...net.links[i % net.links.length], Math.random());
    v.toArray(out, i * 3);
  }
  return out;
}

// Turns a 2D drawing into a cloud of points with a little depth.
const drawn = (draw) => (n) => {
  const size = 240;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  c.fillStyle = c.strokeStyle = "#fff";
  c.lineJoin = c.lineCap = "round";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineWidth = 15;
  c.beginPath();
  draw(c);
  c.stroke();
  const px = c.getImageData(0, 0, size, size).data;
  const hits = [];
  for (let i = 0; i < size * size; i++) if (px[i * 4 + 3] > 128) hits.push(i);
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const h = hits[Math.floor(Math.random() * hits.length)];
    out.set([((h % size) / size - 0.5) * 7 + rand(-0.02, 0.02), (0.5 - Math.floor(h / size) / size) * 7, rand(-0.4, 0.4)], i * 3);
  }
  return out;
};
const line = (c, ...p) => p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
const glyph = (text, font) =>
  drawn((c) => {
    // Centred by the ink, not the font's line box, and shrunk if it would leave the drawing.
    c.font = font;
    c.textAlign = "left";
    c.textBaseline = "alphabetic";
    const m = c.measureText(text);
    const wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const high = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const fit = Math.min(1, 210 / wide, 200 / high);
    c.translate(120, 120);
    c.scale(fit, fit);
    c.fillText(text, m.actualBoundingBoxLeft - wide / 2, m.actualBoundingBoxAscent - high / 2);
  });

const shapes = {
  home: sphere,
  net: network,
  think: knot,
  summary: drawn((c) => {
    line(c, [24, 40], [216, 40]); line(c, [24, 76], [216, 76]); line(c, [24, 112], [216, 112]);
    line(c, [84, 140], [120, 168], [156, 140]);
    line(c, [70, 206], [170, 206]);
  }),
  translate: glyph("अ A", "800 116px 'Anek Devanagari', 'Nirmala UI', sans-serif"),
  grammar: drawn((c) => {
    line(c, [40, 116], [96, 170], [204, 50]);
    c.moveTo(40, 212); c.bezierCurveTo(80, 188, 80, 236, 120, 212); c.bezierCurveTo(160, 188, 160, 236, 200, 212);
  }),
  quiz: glyph("?", "800 250px 'Anek Devanagari', Arial, sans-serif"),
  email: drawn((c) => { c.rect(22, 56, 196, 132); line(c, [28, 64], [120, 136], [212, 64]); }),
  bio: drawn((c) => {
    c.arc(120, 86, 40, 0, 7);
    c.moveTo(42, 212); c.bezierCurveTo(46, 146, 194, 146, 198, 212); c.closePath();
  }),
  voice: drawn((c) => [40, 90, 150, 200, 120, 190, 140, 80, 44].forEach((h, i) => line(c, [24 + i * 24, 120 - h / 2], [24 + i * 24, 120 + h / 2]))),
  script: drawn((c) => {
    c.rect(20, 48, 200, 144);
    c.stroke();
    c.beginPath();
    line(c, [98, 88], [152, 120], [98, 152], [98, 88]);
    c.fill();
  }),
  hashtags: drawn((c) => { line(c, [96, 28], [74, 212]); line(c, [166, 28], [144, 212]); line(c, [38, 88], [212, 88]); line(c, [28, 152], [202, 152]); }),
};

// Used by the points and the lines: colour changes along x, a light runs through at x = signal.
const film = `
  uniform float signal, prism;
  vec3 hue(float x) { return .62 + .38 * cos(6.2832 * (x * .085 + vec3(0., .36, .62))); }
  float run(float x) { return exp(-pow((x - signal) / .42, 2.)) * prism; }
`;
const lineVertex = film + `
  uniform float reveal;
  varying vec3 tint;
  varying float light;
  void main() {
    float on = smoothstep(position.x, position.x + 1.2, reveal);
    tint = hue(position.x);
    light = on * (.34 + run(position.x) * .66);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;
const lineFragment = `
  uniform float alpha;
  varying vec3 tint;
  varying float light;
  void main() { gl_FragColor = vec4(mix(tint, vec3(1.), light * light * .6), light * alpha); }
`;
const cloudVertex = film + `
  attribute vec3 to;
  attribute float seed;
  uniform float mixv, time, size, level, burst, think, reach, pull;
  uniform vec2 mouse, grip;
  uniform vec3 shock; // where a tap landed, and seconds since
  varying float glow;
  varying vec3 tint;
  void main() {
    float m = smoothstep(seed * .45, seed * .45 + .55, mixv);
    vec3 p = mix(position, to, m);
    float mid = sin(m * 3.1416);
    p += vec3(sin(seed * 91. + time), cos(seed * 57. + time), sin(seed * 33.)) * mid * 1.7;
    p += vec3(sin(time * 1.3 + p.y * 1.7), sin(time * 1.1 + p.x * 1.4), cos(time * .9 + p.x)) * (.045 + think * .07);
    p.y *= 1. + level * (.35 + .9 * abs(sin(p.x * 2.2 + time * 9.)));
    p += normalize(p + .001) * burst * (.4 + seed * 2.6);
    tint = hue(p.x);
    float lit = run(p.x);
    vec4 world = modelMatrix * vec4(p, 1.);
    vec2 away = world.xy - mouse;
    float d = length(away);
    float push = smoothstep(reach, 0., d) * (1. - pull);
    world.xy += away / max(d, .001) * push * reach * .75;
    world.z += push * reach * .6;
    vec2 out2 = world.xy - shock.xy;
    float far = length(out2);
    float ring = exp(-pow((far - shock.z * reach * 5.5) / (reach * .5), 2.)) * exp(-shock.z * 1.6);
    world.xy += out2 / max(far, .001) * ring * reach * .9;
    world.z += ring * reach * .9;
    float swirl = time * (2.5 + seed * 3.) + seed * 6.2832;
    vec2 orbit = grip + vec2(cos(swirl), sin(swirl)) * reach * (.12 + fract(seed * 17.) * .75);
    world.xy = mix(world.xy, orbit, pull * (.35 + .6 * fract(seed * 7.)));
    vec4 view = viewMatrix * world;
    float spark = step(.955, seed) * (1. + sin(time * 3. + seed * 400.));
    glow = clamp(lit * .7 + push * .3 + ring * .25 + pull * .2 + burst + level * .6 + .12 + spark * .5 + smoothstep(-12., -8., view.z) * .35, 0., 1.);
    gl_Position = projectionMatrix * view;
    gl_PointSize = size * (.65 + seed * .8 + push * .4 + lit * .8 + ring * .7 + spark * .5) * (10. / -view.z);
  }
`;
const cloudFragment = `
  uniform vec3 color;
  uniform float alpha, prism;
  varying float glow;
  varying vec3 tint;
  void main() {
    float d = length(gl_PointCoord - .5);
    if (d > .5) discard;
    gl_FragColor = vec4(mix(mix(color, tint, prism), vec3(1.), glow * glow * .85), smoothstep(.5, .12, d) * alpha * (.45 + glow * .55));
  }
`;
const heartVertex = `
  uniform float time, level, think;
  varying vec3 n, v;
  float wave(vec3 p) {
    float t = time * (1. + think * 1.6);
    return sin(p.x * 2.1 + t) * sin(p.y * 2.6 - t * .8) * sin(p.z * 2.3 + t * .6) + .4 * sin(p.x * 5. - t * 1.7) * sin(p.y * 4.4 + t);
  }
  void main() {
    vec3 p = position * (1. + wave(position) * (.13 + level * .3 + think * .1));
    vec4 view = modelViewMatrix * vec4(p, 1.);
    n = normalize(normalMatrix * (normal + wave(position * 1.3) * .35));
    v = normalize(-view.xyz);
    gl_Position = projectionMatrix * view;
  }
`;
const heartFragment = `
  uniform vec3 color;
  uniform float alpha;
  varying vec3 n, v;
  void main() {
    float edge = pow(1. - abs(dot(normalize(n), normalize(v))), 1.8);
    gl_FragColor = vec4(mix(color, vec3(1.), edge * .45), (edge * .85 + .1) * alpha);
  }
`;

const HOLD = 260; // ms before a press starts pulling the points in

function start() {
  const box = document.getElementById("scene");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, powerPreference: "low-power" });
  } catch {
    window.endIntro();
    return; // no WebGL: the tools work without the picture
  }
  box.append(renderer.domElement);
  const small = window.innerWidth < 800;
  const n = small ? 4200 : 9000;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 60);
  camera.position.z = 10;
  const worldH = 2 * Math.tan((22.5 * Math.PI) / 180) * 10;

  const cache = {};
  const shape = (id) => (cache[id] ??= shapes[id](n));
  const seeds = Float32Array.from({ length: n }, Math.random);
  // Skipped when the page has already appeared because the download was slow.
  let opening = document.documentElement.classList.contains("intro") ? 0 : null; // seconds into the film
  const to = new THREE.BufferAttribute(shape(opening === null ? "home" : "net").slice(), 3);
  // The film starts from dust all over the screen, a plain visit from a far shell.
  const from = new THREE.BufferAttribute(opening === null ? sphere(n).map((x) => x * 3) : Float32Array.from({ length: n * 3 }, (_, i) => rand(-1, 1) * [upright ? 3.4 : 6, upright ? 6 : 3.6, 2][i % 3]), 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", from);
  geo.setAttribute("to", to);
  geo.setAttribute("seed", new THREE.BufferAttribute(seeds, 1));
  const color = new THREE.Color("#ff7a59");
  const shared = { time: { value: 0 }, level: { value: 0 }, think: { value: 0 }, color: { value: color } };
  const u = { ...shared, mixv: { value: 0 }, size: { value: 2 }, burst: { value: 0 }, alpha: { value: 1 }, mouse: { value: new THREE.Vector2(99, 99) }, grip: { value: new THREE.Vector2() }, shock: { value: new THREE.Vector3(0, 0, 99) }, reach: { value: 1 }, pull: { value: 0 }, signal: { value: -9 }, prism: { value: opening === null ? 0 : 1 } };
  // Additive light, with the alpha adding up too so every browser shows the same brightness.
  const look = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };
  const cloud = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: cloudVertex, fragmentShader: cloudFragment, ...look }));
  cloud.frustumCulled = false;
  const hu = { ...shared, alpha: { value: 0 } };
  const heart = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45, small ? 16 : 28), new THREE.ShaderMaterial({ uniforms: hu, vertexShader: heartVertex, fragmentShader: heartFragment, ...look }));
  const wires = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(net.links.flat()),
    new THREE.ShaderMaterial({ uniforms: { signal: u.signal, prism: u.prism, reveal: { value: -9 }, alpha: { value: 1 } }, vertexShader: lineVertex, fragmentShader: lineFragment, ...look }),
  );
  wires.frustumCulled = false;
  wires.visible = opening !== null;
  const group = new THREE.Group();
  group.add(cloud, heart, wires);
  scene.add(group);

  let W = 1, H = 1, k = 1;
  const size = () => {
    W = box.clientWidth;
    H = box.clientHeight;
    renderer.setSize(W, H);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    k = worldH / H;
  };
  size();
  window.addEventListener("resize", size);

  const mouse = new THREE.Vector2(99, 99);
  const tilt = new THREE.Vector2();
  const point = (e) => {
    tilt.set((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2);
    mouse.set((e.clientX - W / 2) * k, (H / 2 - e.clientY) * k);
  };
  const gone = (e) => e.pointerType !== "mouse" && mouse.set(99, 99);
  const stages = [...document.querySelectorAll("[data-stage]")];
  // Drag, tap and hold on the core itself. Up and down swipes on a phone still scroll the page.
  let held = null; // { id, x, y, t, moved }
  let rot = 0, lean = 0, spinY = 0, spinX = 0;
  for (const el of stages) {
    el.addEventListener("pointerdown", (e) => {
      if (held || e.button) return;
      held = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), far: 0 };
      spinX = spinY = 0;
      el.setPointerCapture(e.pointerId);
      window.core.touched = true;
    });
    el.addEventListener("pointermove", (e) => {
      if (held?.id !== e.pointerId) return;
      const dx = e.clientX - held.x, dy = e.clientY - held.y;
      const now = performance.now(), dt = Math.max(8, now - (held.last || now - 16)) / 1000;
      Object.assign(held, { x: e.clientX, y: e.clientY, last: now, far: held.far + Math.hypot(dx, dy) });
      const turn = (Math.PI * 1.3) / Math.min(el.clientWidth, el.clientHeight);
      rot += dx * turn;
      lean = Math.max(-1.3, Math.min(1.3, lean + dy * turn));
      spinY += ((dx * turn) / dt - spinY) * 0.4;
      spinX += ((dy * turn) / dt - spinX) * 0.4;
    });
    const drop = (e) => {
      if (held?.id !== e.pointerId) return;
      const { far, t, last } = held;
      held = null;
      if (performance.now() - (last || 0) > 90) spinX = spinY = 0; // stopped before letting go
      if (e.type !== "pointerup" || far > 10) return;
      u.shock.value.set((e.clientX - W / 2) * k, (H / 2 - e.clientY) * k, 0);
      if (performance.now() - t > HOLD) u.burst.value = 0.7;
    };
    el.addEventListener("pointerup", drop);
    el.addEventListener("pointercancel", drop);
  }
  window.addEventListener("pointermove", point);
  window.addEventListener("pointerdown", point);
  window.addEventListener("pointerup", gone);
  window.addEventListener("pointercancel", gone);

  let now = opening === null ? "home" : "net";
  function morph(id) {
    now = id;
    const f = from.array;
    const t = to.array;
    for (let i = 0; i < n; i++) {
      const s = seeds[i] * 0.45;
      let m = Math.min(1, Math.max(0, (u.mixv.value - s) / 0.55));
      m = m * m * (3 - 2 * m);
      for (let j = i * 3; j < i * 3 + 3; j++) f[j] += (t[j] - f[j]) * m;
    }
    t.set(shape(id));
    from.needsUpdate = to.needsUpdate = true;
    u.mixv.value = 0;
  }

  // The core sits on whichever [data-stage] element is nearest the middle of the screen.
  const target = { x: 0, y: 0, s: 0.6, dim: 1 };
  const place = () => {
    if (opening !== null) {
      const fold = now === "home" ? 0.8 : 1;
      Object.assign(target, { x: 0, y: 0, dim: 1, s: ((Math.min(W * 0.98, H * (upright ? 0.8 : 1.12)) * k) / 7.4) * fold });
      return;
    }
    let best = Infinity;
    for (const el of stages) {
      const r = el.getBoundingClientRect();
      const top = Math.max(r.top, 0), bottom = Math.min(r.bottom, H);
      const off = Math.abs((r.top + r.bottom) / 2 - H / 2) - Math.max(0, bottom - top);
      if (off >= best || !r.width) continue;
      best = off;
      const px = Math.min(r.width, Math.min(r.height, H * 0.86));
      const long = r.height > H;
      target.x = (r.left + r.width / 2 - W / 2) * k;
      target.y = (H / 2 - (long ? H / 2 : r.top + r.height / 2)) * k;
      target.s = (px * k) / 7.4;
      target.dim = Number(el.dataset.stage) || 1;
    }
  };
  place();
  group.position.set(target.x, target.y, 0);
  group.scale.setScalar(target.s);

  let last = performance.now();
  let sway = 0;

  const finish = () => {
    if (opening === null) return;
    opening = null;
    window.endIntro();
    for (const e of ["pointerdown", "keydown", "wheel"]) window.removeEventListener(e, finish);
  };
  if (opening !== null) {
    document.documentElement.classList.add("playing");
    clearTimeout(window.introTimer);
    window.introTimer = setTimeout(finish, 6000); // e.g. opened in a background tab
    for (const e of ["pointerdown", "keydown", "wheel"]) window.addEventListener(e, finish, { passive: true });
  }
  // 0-1 s the network grows, 0.8-1.9 s two signals run through it, then it folds into the core.
  function play(dt) {
    const before = opening;
    opening += dt;
    const w = wires.material.uniforms;
    w.reveal.value = -4.5 + opening * 8;
    u.signal.value = opening < 0.8 ? -9 : -4.6 + (((opening - 0.8) / 0.55) % 1) * 9.2;
    if (before < 1.9 && opening >= 1.9) {
      u.burst.value = 0.35;
      u.shock.value.set(0, 0, 0);
    }
    if (opening >= 2.8) finish();
  }

  const wanted = new THREE.Color();
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.5 : 1;
  function tick(t) {
    // Always keeps running: browsers pause it by themselves in the background, and some iPhone
    // in-app browsers report a page as hidden while it is opening.
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    const core = window.core;
    const thinking = core.state === "thinking";
    if (opening !== null) play(dt);
    const id = opening !== null ? (opening < 1.9 ? "net" : "home") : thinking ? "think" : core.tool;
    if (wires.visible) {
      const a = wires.material.uniforms.alpha;
      a.value += ((now === "net" ? 1 : 0) - a.value) * (1 - Math.exp(-dt * 9));
      u.prism.value += ((now === "net" ? 1 : 0) - u.prism.value) * (1 - Math.exp(-dt * 3));
      wires.visible = u.prism.value > 0.01;
      if (!wires.visible) u.prism.value = 0;
    }
    if (id !== now && shapes[id]) morph(id);
    if (core.burst) {
      u.burst.value = 0.9 * calm;
      core.burst = false;
    }
    const ease = 1 - Math.exp(-dt * 5);
    shared.time.value += dt * calm;
    shared.level.value += ((core.level || 0) - shared.level.value) * (1 - Math.exp(-dt * 14));
    shared.think.value += ((thinking ? 1 : 0) - shared.think.value) * ease;
    u.mixv.value = Math.min(1, u.mixv.value + dt / (thinking ? 0.7 : opening !== null ? 0.95 : 1.2));
    u.burst.value *= Math.exp(-dt * 3.2);
    color.lerp(wanted.set(core.color), ease * 0.8);

    place();
    group.position.x += (target.x - group.position.x) * ease;
    group.position.y += (target.y - group.position.y) * Math.min(1, ease * 2.4);
    group.scale.setScalar(group.scale.x + (target.s - group.scale.x) * ease);
    u.alpha.value += (target.dim - u.alpha.value) * ease;
    u.size.value = Math.min(3.4, Math.max(1.7, (target.s / k) * 0.047)) * renderer.getPixelRatio();
    const showHeart = now === "home" || thinking ? 1 : 0;
    hu.alpha.value += (showHeart * target.dim - hu.alpha.value) * ease;
    heart.scale.setScalar(0.35 + hu.alpha.value * (thinking ? 0.45 : 0.65));
    heart.visible = hu.alpha.value > 0.01;

    const free = now === "home" || thinking;
    if (!held) {
      rot += spinY * dt;
      lean += spinX * dt;
      spinY *= Math.exp(-dt * (free ? 1.1 : 2.2));
      spinX *= Math.exp(-dt * 3);
      lean -= lean * (1 - Math.exp(-dt * 1.8));
      if (free) rot += dt * (thinking ? 2.6 : 0.28) * calm;
      // Flat pictures turn back to face the front once the spin has died down.
      else if (Math.abs(spinY) < 2) rot += (Math.round(rot / (Math.PI * 2)) * Math.PI * 2 - rot) * ease * 0.6;
    }
    const pulling = held && held.far < 14 && t - held.t > HOLD;
    if (held) u.grip.value.set((held.x - W / 2) * k, (H / 2 - held.y) * k);
    u.pull.value += ((pulling ? 1 : 0) - u.pull.value) * (1 - Math.exp(-dt * (pulling ? 3.5 : 7)));
    u.shock.value.z += dt;
    u.reach.value = group.scale.x * 1.5;
    cloud.rotation.y = rot + tilt.x * 0.3 + (showHeart ? 0 : Math.sin(shared.time.value * 0.7) * 0.42);
    sway += (-tilt.y * 0.2 + (thinking ? Math.sin(rot * 0.4) * 0.5 : 0) - sway) * ease;
    cloud.rotation.x = sway + lean;
    heart.rotation.set(cloud.rotation.x, cloud.rotation.y, 0);
    wires.rotation.copy(cloud.rotation);
    u.mouse.value.lerp(mouse, mouse.x > 90 || u.mouse.value.x > 90 ? 1 : 0.2);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(tick);
}
start();
