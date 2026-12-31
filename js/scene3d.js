// Real-time 3D for the ChatNest website: floating glass chat bubbles behind
// the hero, and a draggable "everything orbits one inbox" model.
// Three.js is loaded from the site itself (vendor/), so no CDN is needed.
import * as THREE from '../vendor/three-0.170.0.module.min.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SMALL = innerWidth < 700;
const DPR = Math.min(devicePixelRatio || 1, SMALL ? 1.5 : 1.75);

// Read a CSS colour (including light-dark()) as a resolved THREE.Color.
function cssColor(expr) {
  const el = document.createElement('i');
  el.style.color = expr; el.style.display = 'none';
  document.body.appendChild(el);
  const c = getComputedStyle(el).color; el.remove();
  const m = c.match(/[\d.]+/g) || [0, 0, 0];
  return new THREE.Color(+m[0] / 255, +m[1] / 255, +m[2] / 255);
}
const isDark = () => cssColor('var(--bg)').getHSL({ h: 0, s: 0, l: 0 }).l < 0.4;

// Rounded speech bubble with a tail, extruded with a soft bevel.
function bubbleGeometry(w = 2.2, h = 1.4, r = 0.45, depth = 0.32, tailLeft = true) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  if (tailLeft) { s.lineTo(x + r * 0.9, y); s.lineTo(x - 0.15, y - 0.42); s.lineTo(x + r * 1.9, y); }
  s.lineTo(x + w - r, y);
  if (!tailLeft) { s.lineTo(x + w - r * 1.9, y); s.lineTo(x + w + 0.15, y - 0.42); s.lineTo(x + w - r * 0.9, y); }
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 6, curveSegments: 18 });
  g.center();
  return g;
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

function makeRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !SMALL, powerPreference: 'low-power' });
  // if the phone runs out of graphics memory, hide this scene instead of showing a black box
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.style.display = 'none'; });
  r.setClearColor(0x000000, 0);
  r.setPixelRatio(DPR);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  return r;
}

// Runs a loop only while the canvas is on screen and the tab is visible.
function loop(canvas, frame, watch = canvas) {
  let on = false, raf = 0, t0 = performance.now();
  const tick = now => { frame((now - t0) / 1000); if (on) raf = requestAnimationFrame(tick); };
  const start = () => { if (!on && !document.hidden) { on = true; raf = requestAnimationFrame(tick); } };
  const stop = () => { on = false; cancelAnimationFrame(raf); };
  if (calm) { frame(1.2); return; }
  new IntersectionObserver(es => (es[0].isIntersecting ? start() : stop()), { threshold: 0 }).observe(watch);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
}

function fit(renderer, camera, canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  if (canvas.width !== Math.round(w * DPR) || canvas.height !== Math.round(h * DPR)) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
}

function lights(scene, neon) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x0b2a1f, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 6, 8); scene.add(key);
  const rim = new THREE.PointLight(neon, 40, 30); rim.position.set(-6, 2, 3); scene.add(rim);
  const blue = new THREE.PointLight(0x62d6ff, 30, 30); blue.position.set(7, -3, 4); scene.add(blue);
}

/* ---------------- Hero: floating glass bubbles ---------------- */
function hero(canvas) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 2, 0.1, 100);
  camera.position.set(0, 0, 14);
  const neon = cssColor('var(--neon)');
  const dark = isDark();
  lights(scene, neon);

  const world = new THREE.Group(); scene.add(world);
  const palette = dark ? [0x5cf2a4, 0x62d6ff, 0xe6f6ee, 0x9fe2bf] : [0xffffff, 0xd9fbe8, 0xcdeeff, 0x9fe2bf];
  const spots = [[6.4, 2.8, -2, 1.0], [7.6, -2.2, -3.5, 1.15], [3.6, -3.9, -2, 0.75], [-11.5, 4.6, -9, 0.8], [-12.5, -4.4, -8, 0.7], [1.8, 4.6, -7, 0.7], [9.4, 4.2, -7, 0.85], [9.8, -0.2, -6, 0.8], [4.8, 0.6, -9, 1.3]];
  const geoL = bubbleGeometry(2.2, 1.4, 0.45, 0.32, true), geoR = bubbleGeometry(2.2, 1.4, 0.45, 0.32, false);
  const dotGeo = new THREE.SphereGeometry(0.14, 20, 16);
  const bubbles = spots.map(([x, y, z, s], i) => {
    const mat = new THREE.MeshPhysicalMaterial({ color: palette[i % palette.length], roughness: 0.18, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12, transparent: true, opacity: dark ? 0.82 : 0.92, emissive: dark ? palette[i % palette.length] : 0x000000, emissiveIntensity: dark ? 0.12 : 0 });
    const m = new THREE.Mesh(i % 2 ? geoR : geoL, mat);
    const g = new THREE.Group(); g.add(m);
    // typing dots on the front face
    const dots = [-0.5, 0, 0.5].map(dx => { const d = new THREE.Mesh(dotGeo, new THREE.MeshStandardMaterial({ color: i % 3 === 0 ? 0xff7a59 : (dark ? 0x0b1a14 : 0x2e9e6a), roughness: 0.4 })); d.position.set(dx, 0, 0.32); g.add(d); return d; });
    g.position.set(x, y, z); g.scale.setScalar(s);
    g.userData = { x, y, z, s, ph: i * 1.7, sp: 0.4 + (i % 4) * 0.12, dots };
    world.add(g);
    return g;
  });

  // glowing "nest" rings behind the product preview
  const ringMat = new THREE.MeshBasicMaterial({ color: neon, transparent: true, opacity: 0.55 });
  const rings = [3.6, 4.4].map((r, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 12, 160), ringMat.clone()); m.position.set(4.4, 0.2, -5); m.rotation.set(1.15 + i * 0.25, 0.2, 0); world.add(m); return m; });

  // particle field
  const N = 420, pos = new Float32Array(N * 3);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) { pos[i * 3] = (rnd() - 0.5) * 26; pos[i * 3 + 1] = (rnd() - 0.5) * 14; pos[i * 3 + 2] = -rnd() * 14; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(pg, new THREE.PointsMaterial({ color: neon, size: 0.06, transparent: true, opacity: dark ? 0.8 : 0.55, depthWrite: false }));
  world.add(points);

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; }, { passive: true });
  // click empty space in the hero: a new 3D chat bubble pops out there and floats away
  const pops = [];
  const section = canvas.closest('section');
  const ndc = new THREE.Vector3(), dir = new THREE.Vector3();
  section?.addEventListener('click', e => {
    if (e.target.closest('a,button,input,form,.mock,.stk,.mwrapo,label')) return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1, 0.5).unproject(camera);
    dir.copy(ndc).sub(camera.position).normalize();
    const p = camera.position.clone().add(dir.multiplyScalar((camera.position.z - 1) / -dir.z));
    const col = palette[pops.length % palette.length];
    const g = new THREE.Group();
    g.add(new THREE.Mesh(pops.length % 2 ? geoR : geoL, new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.18, clearcoat: 1, transparent: true, opacity: 1, emissive: dark ? col : 0x000000, emissiveIntensity: dark ? 0.15 : 0 })));
    const dts = [-0.5, 0, 0.5].map(dx => { const d = new THREE.Mesh(dotGeo, new THREE.MeshStandardMaterial({ color: 0xff7a59 })); d.position.set(dx, 0, 0.32); g.add(d); return d; });
    g.position.copy(p).sub(world.position); g.scale.setScalar(0.01);
    g.userData = { born: performance.now() / 1000, vx: (Math.random() - 0.5) * 0.6, spin: (Math.random() - 0.5) * 2, dts };
    world.add(g); pops.push(g);
    if (pops.length > 14) { const old = pops.shift(); world.remove(old); }
  });

  loop(canvas, t => {
    fit(renderer, camera, canvas);
    const now = performance.now() / 1000;
    for (let i = pops.length - 1; i >= 0; i--) {
      const g = pops[i], u = g.userData, a = now - u.born;
      const k = Math.min(1, a / 0.45), sc = a < 0.45 ? 1.25 * Math.sin(k * Math.PI * 0.62) / Math.sin(Math.PI * 0.62) : 1;
      g.scale.setScalar(Math.max(0.01, sc * 0.9));
      g.position.y += 0.025; g.position.x += u.vx * 0.02; g.rotation.y += u.spin * 0.02; g.rotation.z = Math.sin(a * 2) * 0.15;
      u.dts.forEach((d, j) => d.scale.setScalar(0.8 + 0.4 * Math.max(0, Math.sin(a * 6 - j * 0.8))));
      const fade = Math.max(0, 1 - Math.max(0, a - 3) / 1.5);
      g.children[0].material.opacity = fade;
      if (fade <= 0) { world.remove(g); pops.splice(i, 1); }
    }
    mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
    const sc = Math.min(1, scrollY / innerHeight);
    world.rotation.y = mouse.x * 0.35;
    world.rotation.x = mouse.y * 0.2 + sc * 0.25;
    world.position.y = sc * 2.5;
    bubbles.forEach(b => {
      const u = b.userData;
      b.position.y = u.y + Math.sin(t * u.sp + u.ph) * 0.35;
      b.position.x = u.x + Math.cos(t * u.sp * 0.7 + u.ph) * 0.18;
      b.rotation.y = Math.sin(t * 0.4 + u.ph) * 0.45;
      b.rotation.z = Math.sin(t * 0.3 + u.ph) * 0.12;
      u.dots.forEach((d, k) => d.scale.setScalar(0.8 + 0.35 * Math.max(0, Math.sin(t * 5 - k * 0.7 + u.ph))));
    });
    rings.forEach((r, i) => { r.rotation.z = t * (0.12 + i * 0.05); });
    points.rotation.y = t * 0.02;
    renderer.render(scene, camera);
  });
}

/* ---------------- Orbit: features around the inbox ---------------- */
async function orbit(canvas) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 1.2, 12.5);
  camera.lookAt(0, 0, 0);
  const neon = cssColor('var(--neon)');
  const dark = isDark();
  lights(scene, neon);
  const rig = new THREE.Group(); scene.add(rig);

  // centre: the ChatNest bubble with the logo on its face
  const core = new THREE.Mesh(bubbleGeometry(2.6, 2.1, 0.7, 0.5, true), new THREE.MeshPhysicalMaterial({ color: 0x25c76a, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, emissive: 0x25c76a, emissiveIntensity: dark ? 0.35 : 0.12 }));
  const coreG = new THREE.Group(); coreG.add(core); rig.add(coreG);
  const img = new Image(); img.src = 'logo-mark.svg';
  await img.decode().catch(() => {});
  const logoTex = canvasTex(512, 512, (g, w, h) => { if (img.naturalWidth) g.drawImage(img, 0, 0, w, h); });
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.86, 48), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  face.position.z = 0.42; coreG.add(face);
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, toneMapped: false }));
  logo.position.z = 0.43; coreG.add(logo);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 256, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(92,242,164,0.75)'); r.addColorStop(1, 'rgba(92,242,164,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.set(7, 7, 1); glow.position.z = -1; rig.add(glow);

  // three tilted orbits
  const orbits = [{ r: 2.9, tilt: [1.2, 0, 0.2], speed: 0.32 }, { r: 3.6, tilt: [1.35, 0, -0.35], speed: -0.22 }, { r: 4.0, tilt: [1.05, 0, 0.55], speed: 0.16 }];
  orbits.forEach(o => {
    o.g = new THREE.Group(); o.g.rotation.set(...o.tilt); rig.add(o.g);
    o.g.add(new THREE.Mesh(new THREE.TorusGeometry(o.r, 0.018, 8, 200), new THREE.MeshBasicMaterial({ color: neon, transparent: true, opacity: 0.5 })));
  });

  // feature chips riding the orbits
  const FEAT = [['Shared inbox', '#25c76a'], ['Notes & @mentions', '#ffcf5c'], ['Sales pipeline', '#62d6ff'], ['Chatbot', '#5cf2a4'], ['Live dashboard', '#9f8cff'], ['Broadcasts', '#ff7a59'], ['Reminders', '#ff8fb0'], ['Drive backups', '#7fdcaa']];
  const chips = FEAT.map(([label, col], i) => {
    const tex = canvasTex(560, 140, (g, w, h) => {
      rr(g, 6, 6, w - 12, h - 12, 62); g.fillStyle = dark ? 'rgba(15,26,32,0.92)' : 'rgba(255,255,255,0.95)'; g.fill();
      g.lineWidth = 4; g.strokeStyle = col; g.stroke();
      g.beginPath(); g.arc(70, h / 2, 26, 0, Math.PI * 2); g.fillStyle = col; g.fill();
      g.font = '700 46px "Space Grotesk","Hanken Grotesk",sans-serif'; g.textBaseline = 'middle'; g.fillStyle = dark ? '#e6f6ee' : '#122f23'; g.fillText(label, 118, h / 2 + 2);
    });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
    sp.scale.set(2.4, 0.6, 1);
    const o = orbits[i % 3];
    sp.userData = { o, a0: (i / FEAT.length) * Math.PI * 2 + i * 0.4, base: 1, hover: 0 };
    rig.add(sp);
    return sp;
  });

  // dragging rotates the model; it drifts back to auto-rotate when released
  const rot = { x: 0.15, y: 0, vx: 0, vy: 0, drag: false, px: 0, py: 0, idle: 0 };
  canvas.addEventListener('pointerdown', e => { rot.drag = true; rot.px = e.clientX; rot.py = e.clientY; canvas.setPointerCapture(e.pointerId); canvas.classList.add('grab'); });
  canvas.addEventListener('pointerup', e => { rot.drag = false; canvas.classList.remove('grab'); });
  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    if (!rot.drag) return;
    rot.vy = (e.clientX - rot.px) * 0.006; rot.vx = (e.clientY - rot.py) * 0.004;
    rot.y += rot.vy; rot.x = Math.max(-0.6, Math.min(0.8, rot.x + rot.vx));
    rot.px = e.clientX; rot.py = e.clientY; rot.idle = 0;
  });
  const ndc = new THREE.Vector2(9, 9), ray = new THREE.Raycaster();
  const tmp = new THREE.Vector3();

  loop(canvas, t => {
    fit(renderer, camera, canvas);
    const oz = Math.max(12.5, 15.5 / camera.aspect); camera.position.set(0, oz * 0.096, oz); camera.lookAt(0, 0, 0);
    if (!rot.drag) { rot.vy *= 0.94; rot.y += rot.vy + 0.003; }
    rig.rotation.y = rot.y; rig.rotation.x = rot.x;
    coreG.rotation.y = -rig.rotation.y + Math.sin(t * 0.8) * 0.3; coreG.rotation.x = -rig.rotation.x; coreG.position.y = Math.sin(t * 1.2) * 0.12;
    orbits.forEach(o => { o.g.rotation.z = o.tilt[2] + t * 0.05; });
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(chips)[0]?.object;
    chips.forEach(c => {
      const u = c.userData, o = u.o, a = u.a0 + t * o.speed;
      tmp.set(Math.cos(a) * o.r, Math.sin(a) * o.r, 0).applyEuler(o.g.rotation);
      c.position.copy(tmp);
      u.hover += ((c === hit ? 1 : 0) - u.hover) * 0.15;
      const s = (1 + u.hover * 0.25) * Math.pow(oz / 12.5, 0.6);
      c.scale.set(2.4 * s, 0.6 * s, 1);
    });
    canvas.style.cursor = rot.drag ? 'grabbing' : hit ? 'pointer' : 'grab';
    renderer.render(scene, camera);
  });
}

/* ---------------- Pricing: floating 3D rupee coins ---------------- */
function coinMaterials(gold, dark) {
  const cap = canvasTex(256, 256, (g, w, h) => {
    const r = g.createRadialGradient(w * 0.4, h * 0.35, 10, w / 2, h / 2, w / 2);
    r.addColorStop(0, gold ? '#fff3c4' : '#d9fff0'); r.addColorStop(1, gold ? '#d9a93a' : '#2fbf7f');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
    g.lineWidth = 10; g.strokeStyle = gold ? 'rgba(120,80,10,0.45)' : 'rgba(6,60,40,0.45)'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 22, 0, Math.PI * 2); g.stroke();
    g.font = '800 150px "Space Grotesk","Hanken Grotesk",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = gold ? '#7a5208' : '#06402a'; g.fillText('₹', w / 2, h / 2 + 8);
  });
  const side = new THREE.MeshPhysicalMaterial({ color: gold ? 0xe9c46a : 0x5cf2a4, metalness: 0.85, roughness: 0.28, clearcoat: 0.6, emissive: gold ? 0x2a1a00 : 0x0a3a24, emissiveIntensity: dark ? 0.6 : 0.2 });
  const face = new THREE.MeshPhysicalMaterial({ map: cap, metalness: 0.55, roughness: 0.3, clearcoat: 0.8 });
  return [side, face, face];
}
function pricing(canvas) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 2, 0.1, 100);
  camera.position.set(0, 0, 16);
  const neon = cssColor('var(--neon)'), dark = isDark();
  lights(scene, neon);
  const world = new THREE.Group(); scene.add(world);
  const geo = new THREE.CylinderGeometry(0.75, 0.75, 0.16, 64);
  const mats = [coinMaterials(true, dark), coinMaterials(false, dark)];
  // positions in screen space (nx, ny from -1 to 1) and depth, so the coins stay in view at any width
  const spots = [[0.62, 0.86, -2], [0.88, 0.62, -5], [0.38, 0.72, -8], [-0.92, 0.3, -3], [0.95, -0.1, -3], [-0.45, -0.05, -6], [0.12, -0.25, -7], [0.55, 0.05, -4], [-0.85, -0.7, -5], [0.82, -0.75, -6], [-0.2, -0.85, -9], [0.3, -0.6, -10]];
  const coins = spots.map(([x, y, z], i) => {
    const m = new THREE.Mesh(geo, mats[i % 3 === 0 ? 1 : 0]);
    m.scale.setScalar(1.0 + (i % 4) * 0.2);
    m.rotation.set(Math.PI / 2 + (i % 3 - 1) * 0.4, 0, (i % 5) * 0.3);
    m.userData = { nx: x, ny: y, z, ph: i * 1.3, sp: 0.5 + (i % 4) * 0.15 };
    world.add(m); return m;
  });
  // soft sparkles
  const N = 160, pos = new Float32Array(N * 3); let sd = 11; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) { pos[i * 3] = (rnd() - 0.5) * 30; pos[i * 3 + 1] = (rnd() - 0.5) * 16; pos[i * 3 + 2] = -2 - rnd() * 12; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const sparks = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffe08a, size: 0.07, transparent: true, opacity: dark ? 0.85 : 0.6, depthWrite: false }));
  world.add(sparks);
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; }, { passive: true });
  loop(canvas, t => {
    fit(renderer, camera, canvas);
    mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
    const r = canvas.getBoundingClientRect(), prog = 1 - (r.top + r.height / 2) / innerHeight;
    world.rotation.y = mouse.x * 0.25; world.rotation.x = mouse.y * 0.15;
    const th = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    coins.forEach(c => { const u = c.userData, d = camera.position.z - u.z, hh = th * d, hw = hh * camera.aspect;
      c.position.set(u.nx * hw * 0.92, u.ny * hh * 0.9 + Math.sin(t * u.sp + u.ph) * 0.45 + prog * 1.2, u.z); c.rotation.z = t * u.sp * 0.9 + u.ph; c.rotation.x = Math.PI / 2 + Math.sin(t * 0.6 + u.ph) * 0.5; });
    sparks.rotation.z = t * 0.015;
    renderer.render(scene, camera);
  });
}

/* ---------------- Estimator: 3D stacked bill ---------------- */
function bill(canvas) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 2, 0.1, 100);
  camera.position.set(6.2, 4.4, 7.6); camera.lookAt(0, 1.3, 0);
  const neon = cssColor('var(--neon)'), dark = isDark();
  lights(scene, neon);
  const rig = new THREE.Group(); scene.add(rig);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.18, 72), new THREE.MeshPhysicalMaterial({ color: dark ? 0x14262d : 0xeef9f3, metalness: 0.3, roughness: 0.35, clearcoat: 1 }));
  base.position.y = -0.09; rig.add(base);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.22, 0.02, 8, 160), new THREE.MeshBasicMaterial({ color: neon })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.01; rig.add(ring);
  const box = new THREE.BoxGeometry(1.7, 1, 1.7);
  const edges = new THREE.EdgesGeometry(box);
  const blocks = [0, 1, 2, 3].map(() => {
    const m = new THREE.Mesh(box, new THREE.MeshPhysicalMaterial({ color: 0x5fc795, roughness: 0.2, metalness: 0.05, clearcoat: 1, transparent: true, opacity: 0.92 }));
    const e = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
    m.add(e); m.userData = { h: 0.01, th: 0.01 }; rig.add(m); return m;
  });
  const apply = rows => {
    const tot = rows.reduce((a, r) => a + r[1], 0) || 1;
    const H = 0.5 + 3.0 * Math.min(1, tot / 14000);
    rows.forEach((r, i) => { const b = blocks[i]; if (!b) return; b.userData.th = Math.max(0.015, (r[1] / tot) * H); b.material.color.set(r[2]); });
  };
  addEventListener('bill', e => apply(e.detail));
  if (window.__bill) apply(window.__bill);
  let drag = false, px = 0, ry = 0.6, vy = 0;
  canvas.addEventListener('pointerdown', e => { drag = true; px = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointerup', () => { drag = false; });
  canvas.addEventListener('pointermove', e => { if (!drag) return; vy = (e.clientX - px) * 0.01; ry += vy; px = e.clientX; });
  loop(canvas, t => {
    fit(renderer, camera, canvas);
    if (!drag) { vy *= 0.92; ry += vy + 0.004; }
    rig.rotation.y = ry;
    let y = 0;
    blocks.forEach((b, i) => {
      const u = b.userData; u.h += (u.th - u.h) * 0.12;
      b.scale.y = u.h; b.position.y = y + u.h / 2 + 0.002 + Math.sin(t * 2 + i) * 0.01; y += u.h + 0.04;
    });
    renderer.render(scene, camera);
  });
}

/* ---------------- Features: a 3D icon on every card (one shared canvas) ---------------- */
function featureIcons(canvas, section) {
  const cards = [...section.querySelectorAll('.fc')];
  const slots = cards.map(c => c.querySelector('svg'));
  if (!cards.length) return;
  const renderer = makeRenderer(canvas);
  renderer.setScissorTest(true);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.4, 6.2); camera.lookAt(0, 0, 0);
  const neon = cssColor('var(--neon)'), dark = isDark();
  lights(scene, neon);
  const P = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.22, metalness: 0.08, clearcoat: 1, clearcoatRoughness: 0.15, emissive: dark ? c : 0x000000, emissiveIntensity: dark ? 0.12 : 0, ...o });
  const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  const ext = (shape, depth, m) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 4 }); g.center(); return new THREE.Mesh(g, m); };
  const dots = (g, z, col) => [-0.38, 0, 0.38].map(x => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), P(col)); d.position.set(x, 0.05, z); g.add(d); return d; });
  const build = [
    () => { const g = new THREE.Group(); g.add(new THREE.Mesh(bubbleGeometry(2, 1.35, 0.42, 0.3), P(0x25c76a))); g.userData.d = dots(g, 0.3, 0xffffff); return g; },                         // shared inbox
    () => { const g = new THREE.Group(); const n = box(1.6, 1.6, 0.12, P(0xffd76a)); n.rotation.z = -0.12; g.add(n); const at = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.11, 16, 48, Math.PI * 1.7), P(0x2e9e6a)); at.position.z = 0.15; g.add(at); const c = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), P(0x2e9e6a)); c.position.z = 0.15; g.add(c); return g; }, // notes
    () => { const g = new THREE.Group(); const f = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.3, 48, 1, true), P(0x62d6ff, { side: THREE.DoubleSide })); f.rotation.x = Math.PI; f.position.y = 0.35; g.add(f); const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.7, 24), P(0x62d6ff)); sp.position.y = -0.6; g.add(sp); g.userData.d = [0, 1, 2].map(i => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), P([0xff7a59, 0x25c76a, 0xffd76a][i])); g.add(d); return d; }); return g; }, // pipeline
    () => { const g = new THREE.Group(); const h = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), P(0xff8fb0)); h.position.y = 0.55; const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 0.5, 8, 24), P(0xff8fb0)); b.position.y = -0.45; g.add(h, b); const tag = box(0.5, 0.28, 0.08, P(0x25c76a)); tag.position.set(0.55, -0.2, 0.5); tag.rotation.z = 0.3; g.add(tag); return g; }, // contacts
    () => { const g = new THREE.Group(); const horn = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.5, 40, 1, true), P(0xff7a59, { side: THREE.DoubleSide })); horn.rotation.z = Math.PI / 2; horn.position.x = 0.25; const back = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.45, 24), P(0xff7a59)); back.rotation.z = Math.PI / 2; back.position.x = -0.65; g.add(horn, back); g.userData.w = [0, 1, 2].map(i => { const w = new THREE.Mesh(new THREE.TorusGeometry(0.35 + i * 0.25, 0.035, 8, 40, Math.PI / 2), P(0xffd76a)); w.rotation.z = -Math.PI / 4; w.position.x = 1.0; g.add(w); return w; }); return g; }, // broadcasts
    () => { const s = new THREE.Shape(); s.moveTo(0.25, 1); s.lineTo(-0.55, -0.1); s.lineTo(-0.05, -0.1); s.lineTo(-0.3, -1); s.lineTo(0.6, 0.15); s.lineTo(0.08, 0.15); s.closePath(); return ext(s, 0.28, P(0xffcf3a, { emissive: 0xffcf3a, emissiveIntensity: dark ? 0.35 : 0.12 })); }, // quick replies
    () => { const g = new THREE.Group(); const base = box(1.8, 0.1, 1.1, P(0xcfdcd5, { metalness: 0.8, roughness: 0.3 })); base.position.y = -0.55; const scr = box(1.7, 1.05, 0.07, P(0x14262d)); scr.position.set(0, 0.05, -0.5); scr.rotation.x = -0.15; const gl = box(1.5, 0.85, 0.02, new THREE.MeshBasicMaterial({ color: 0x5cf2a4 })); gl.position.set(0, 0.07, -0.45); gl.rotation.x = -0.15; const ph = box(0.42, 0.8, 0.06, P(0x173a2b)); ph.position.set(1.05, -0.15, 0.35); ph.rotation.y = -0.4; g.add(base, scr, gl, ph); return g; }, // any device
    () => { const g = new THREE.Group(); const face = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.2, 48), P(0xffffff)); face.rotation.x = Math.PI / 2; const rim = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.1, 16, 64), P(0x25c76a)); g.add(face, rim); const hh = box(0.08, 0.5, 0.06, P(0x173a2b)); hh.geometry.translate(0, 0.25, 0); hh.position.z = 0.14; const mh = box(0.06, 0.75, 0.06, P(0xff7a59)); mh.geometry.translate(0, 0.37, 0); mh.position.z = 0.16; g.add(hh, mh); g.userData.h = [hh, mh]; return g; }, // reminders
    () => { const g = new THREE.Group(); const head = box(1.5, 1.15, 1.0, P(0xe6f6ee)); g.add(head); const eyes = [-0.33, 0.33].map(x => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), new THREE.MeshBasicMaterial({ color: 0x25c76a })); e.position.set(x, 0.08, 0.51); g.add(e); return e; }); const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 12), P(0x173a2b)); ant.position.y = 0.78; const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff7a59 })); bulb.position.y = 1.0; g.add(ant, bulb); g.userData.e = eyes; return g; }, // chatbot
    () => { const g = new THREE.Group(); g.userData.b = [0.5, 0.9, 0.7, 1.3].map((h, i) => { const b = box(0.32, 1, 0.32, P([0x9f8cff, 0x62d6ff, 0x5cf2a4, 0x25c76a][i])); b.geometry.translate(0, 0.5, 0); b.position.set(-0.6 + i * 0.4, -0.75, 0); b.userData.h = h; g.add(b); return b; }); return g; }, // dashboard
    () => { const s = new THREE.Shape(); s.moveTo(0, 1); s.lineTo(0.85, 0.65); s.lineTo(0.8, -0.1); s.quadraticCurveTo(0.6, -0.75, 0, -1.05); s.quadraticCurveTo(-0.6, -0.75, -0.8, -0.1); s.lineTo(-0.85, 0.65); s.closePath(); const g = new THREE.Group(); g.add(ext(s, 0.25, P(0x2e9e6a))); const c1 = box(0.16, 0.45, 0.1, P(0xffffff)); c1.position.set(-0.18, -0.08, 0.22); c1.rotation.z = 0.8; const c2 = box(0.16, 0.8, 0.1, P(0xffffff)); c2.position.set(0.17, 0.05, 0.22); c2.rotation.z = -0.6; g.add(c1, c2); return g; }, // secure
    () => { const g = new THREE.Group(); const cal = box(1.5, 1.45, 0.25, P(0xffffff)); const top = box(1.5, 0.38, 0.27, P(0xff7a59)); top.position.y = 0.55; g.add(cal, top); [-0.4, 0.4].map(x => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.04, 8, 24), P(0x173a2b)); r.position.set(x, 0.78, 0.05); g.add(r); }); const t = canvasTex(256, 256, (c, w, h) => { c.font = '800 190px "Space Grotesk",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#25c76a'; c.fillText('7', w / 2, h / 2 + 10); }); const n = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); n.position.set(0, -0.15, 0.14); g.add(n); return g; } // free trial
  ];
  const icons = cards.map((_, i) => { const g = (build[i] || build[0])(); g.visible = false; scene.add(g); g.userData.hover = 0; return g; });
  let hovered = -1;
  cards.forEach((c, i) => { c.addEventListener('pointerenter', () => (hovered = i)); c.addEventListener('pointerleave', () => { if (hovered === i) hovered = -1; }); });
  document.documentElement.classList.add('icons3d');
  canvas.style.visibility = 'hidden';
  new IntersectionObserver(es => { canvas.style.visibility = es[0].isIntersecting ? 'visible' : 'hidden'; }).observe(section);

  loop(canvas, t => {
    const cr = canvas.getBoundingClientRect();
    const w = Math.round(cr.width), h = Math.round(cr.height);
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * DPR) || canvas.height !== Math.round(h * DPR)) renderer.setSize(w, h, false);
    renderer.setScissor(0, 0, w, h); renderer.setViewport(0, 0, w, h); renderer.clear();
    icons.forEach((g, i) => {
      const r = slots[i].getBoundingClientRect();
      const pad = r.width * 0.6;
      const x = r.left - cr.left - pad, y = r.top - cr.top - pad, s = r.width + pad * 2;
      if (y + s < 0 || y > h) return;
      if (cards[i].classList.contains('rv') && !cards[i].classList.contains('in')) return;
      const u = g.userData; u.hover += ((hovered === i ? 1 : 0) - u.hover) * 0.12;
      g.visible = true;
      g.rotation.y = Math.sin(t * 0.9 + i) * 0.55 + u.hover * t * 3.2;
      g.rotation.x = 0.18 + Math.sin(t * 0.7 + i * 2) * 0.12;
      g.position.y = Math.sin(t * 1.6 + i) * 0.08;
      g.scale.setScalar(1 + u.hover * 0.18);
      if (u.d) u.d.forEach((d, k) => { if (i === 2) { const p = ((t * 0.6 + k / 3) % 1); d.position.set(Math.sin(p * 9) * 0.3 * (1 - p), 1.0 - p * 2.1, 0); } else d.scale.setScalar(0.8 + 0.4 * Math.max(0, Math.sin(t * 5 - k * 0.8))); });
      if (u.w) u.w.forEach((wv, k) => { const p = (t * 0.8 + k / 3) % 1; wv.scale.setScalar(0.6 + p * 0.8); wv.material.opacity = 1 - p; wv.material.transparent = true; });
      if (u.h) { u.h[0].rotation.z = -t * 0.4; u.h[1].rotation.z = -t * 2.4; }
      if (u.e) u.e.forEach(e => e.scale.y = (Math.sin(t * 2.3 + i) > 0.96) ? 0.1 : 1);
      if (u.b) u.b.forEach((b, k) => { b.scale.y = b.userData.h * (0.75 + 0.25 * Math.sin(t * 2 + k)) * (1 + u.hover * 0.3); });
      renderer.setViewport(x, h - y - s, s, s); renderer.setScissor(x, h - y - s, s, s);
      renderer.render(scene, camera);
      g.visible = false;
    });
  }, section);
}

/* ---------------- Features: undulating 3D wave of light behind the cards ---------------- */
function featureWave(canvas) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 2, 0.1, 200);
  camera.position.set(0, 9, 26); camera.lookAt(0, 0, 0);
  const neon = cssColor('var(--neon)'), dark = isDark();
  const X = 120, Z = 60, N = X * Z, pos = new Float32Array(N * 3);
  for (let i = 0; i < X; i++) for (let j = 0; j < Z; j++) { const k = (i * Z + j) * 3; pos[k] = (i - X / 2) * 0.7; pos[k + 1] = 0; pos[k + 2] = (j - Z / 2) * 0.7; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uT: { value: 0 }, uC: { value: neon }, uC2: { value: new THREE.Color(0x62d6ff) }, uA: { value: dark ? 0.9 : 0.55 }, uM: { value: new THREE.Vector2() } },
    vertexShader: `uniform float uT; uniform vec2 uM; varying float vH; varying float vD;
      void main(){ vec3 p=position; float d=length(p.xz-uM*vec2(30.0,15.0));
        p.y=sin(p.x*0.18+uT*1.2)*1.1+cos(p.z*0.25+uT*0.9)*0.9+sin(d*0.35-uT*3.0)*0.9*exp(-d*0.06);
        vH=p.y; vec4 mv=modelViewMatrix*vec4(p,1.0); vD=-mv.z; gl_PointSize=(2.2+vH*0.6)*(40.0/vD); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uC; uniform vec3 uC2; uniform float uA; varying float vH; varying float vD;
      void main(){ vec2 c=gl_PointCoord-0.5; if(length(c)>0.5) discard; float f=smoothstep(60.0,15.0,vD);
        gl_FragColor=vec4(mix(uC2,uC,clamp(vH*0.4+0.5,0.0,1.0)),uA*f*(1.0-length(c)*1.6)); }`
  });
  scene.add(new THREE.Points(g, mat));
  const m = { x: 0, y: 0, tx: 0, ty: 0 };
  canvas.parentElement.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); m.tx = (e.clientX - r.left) / r.width - 0.5; m.ty = (e.clientY - r.top) / r.height - 0.5; }, { passive: true });
  loop(canvas, t => {
    fit(renderer, camera, canvas);
    m.x += (m.tx - m.x) * 0.05; m.y += (m.ty - m.y) * 0.05;
    mat.uniforms.uT.value = t; mat.uniforms.uM.value.set(m.x * 2, m.y * 2);
    renderer.render(scene, camera);
  });
}

/* ---------------- Contact: dotted globe, Bengaluru pin, paper plane ---------------- */
function contact(canvas, form) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1.6, 0.1, 100);
  camera.position.set(0, 0.6, 9.5); camera.lookAt(0, 0, 0);
  const neon = cssColor('var(--neon)'), dark = isDark();
  lights(scene, neon);
  const R = 2.4;
  const globe = new THREE.Group(); scene.add(globe);
  // dotted sphere (Fibonacci points)
  const N = 1600, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963; pos[i * 3] = Math.cos(th) * r * R; pos[i * 3 + 1] = y * R; pos[i * 3 + 2] = Math.sin(th) * r * R; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  globe.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: dark ? neon : new THREE.Color(0x1a8f5a), size: dark ? 0.045 : 0.055, transparent: true, opacity: dark ? 0.85 : 0.9 })));
  const core = new THREE.Mesh(new THREE.SphereGeometry(R * 0.985, 48, 32), new THREE.MeshPhysicalMaterial({ color: dark ? 0x0d1d1a : 0xcdeedb, roughness: 0.4, transparent: true, opacity: dark ? 0.85 : 0.6, clearcoat: 0.6 }));
  globe.add(core);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(R * 1.12, 48, 32), new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: neon } },
    vertexShader: 'varying vec3 vN; void main(){ vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'uniform vec3 c; varying vec3 vN; void main(){ float i=pow(0.75-dot(vN,vec3(0,0,1.0)),3.0); gl_FragColor=vec4(c,1.0)*i; }' }));
  scene.add(atm);
  const ll = (lat, lon, r = R) => { const p = THREE.MathUtils.degToRad(90 - lat), t = THREE.MathUtils.degToRad(lon + 180); return new THREE.Vector3(-r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t)); };
  // Bengaluru pin with pulse rings
  const blr = ll(12.97, 77.59);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff7a59 }));
  pin.position.copy(blr); globe.add(pin);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.7, 8), new THREE.MeshBasicMaterial({ color: 0xff7a59 }));
  beam.position.copy(ll(12.97, 77.59, R + 0.35)); beam.lookAt(0, 0, 0); beam.rotateX(Math.PI / 2); globe.add(beam);
  const pulses = [0, 1, 2].map(k => { const m = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.16, 40), new THREE.MeshBasicMaterial({ color: 0xff7a59, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.position.copy(ll(12.97, 77.59, R + 0.01)); m.lookAt(0, 0, 0); m.userData.k = k; globe.add(m); return m; });
  // message arcs flying out of Bengaluru
  const ends = [[25.2, 55.3], [1.35, 103.8], [51.5, -0.1], [40.7, -74], [-33.9, 151.2], [19.1, 72.9], [28.6, 77.2], [13.1, 80.3]];
  const arcs = ends.map(([la, lo], i) => {
    const b = ll(la, lo), mid = blr.clone().add(b).multiplyScalar(0.5); mid.setLength(R + 0.5 + blr.distanceTo(b) * 0.35);
    const curve = new THREE.QuadraticBezierCurve3(blr, mid, b);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(60)), new THREE.LineBasicMaterial({ color: i % 2 ? 0x62d6ff : neon, transparent: true, opacity: 0.6 }));
    globe.add(line);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    globe.add(dot);
    return { curve, dot, line, off: i / ends.length };
  });
  // paper plane: simple folded wings
  const pg2 = new THREE.BufferGeometry();
  pg2.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0.6, -0.42, 0.04, -0.35, 0, -0.06, -0.2, 0, 0, 0.6, 0, -0.06, -0.2, 0.42, 0.04, -0.35, 0, 0, 0.6, 0, -0.06, -0.2, 0, -0.2, -0.3]), 3));
  pg2.computeVertexNormals();
  const plane = new THREE.Mesh(pg2, new THREE.MeshPhysicalMaterial({ color: dark ? 0xffffff : 0x25c76a, side: THREE.DoubleSide, roughness: 0.4, clearcoat: 0.5, emissive: dark ? 0x5cf2a4 : 0x000000, emissiveIntensity: dark ? 0.15 : 0 }));
  plane.scale.setScalar(0.9); scene.add(plane);
  const trailN = 40, trail = new Float32Array(trailN * 3);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(trail, 3));
  const tr = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: neon, transparent: true, opacity: 0.6 })); scene.add(tr);
  let boost = 0, ang = 0;
  form?.addEventListener('submit', () => { boost = 1; }, true);
  const prev = new THREE.Vector3(), cur = new THREE.Vector3(), m = { x: 0, tx: 0 };
  canvas.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); m.tx = (e.clientX - r.left) / r.width - 0.5; });
  canvas.addEventListener('pointerleave', () => { m.tx = 0; });
  // turn the globe so Bengaluru faces the viewer
  const face = Math.atan2(blr.x, blr.z);
  let last = 0;
  loop(canvas, t => {
    fit(renderer, camera, canvas);
    const dt = Math.min(0.05, t - last); last = t;
    m.x += (m.tx - m.x) * 0.06;
    globe.rotation.y = -face + Math.sin(t * 0.25) * 0.5 + m.x * 1.2;
    globe.rotation.x = 0.25;
    pulses.forEach(p => { const k = ((t * 0.7 + p.userData.k / 3) % 1); p.scale.setScalar(1 + k * 4); p.material.opacity = 0.8 * (1 - k); });
    arcs.forEach(a => { const k = ((t * 0.35 + a.off) % 1); a.dot.position.copy(a.curve.getPoint(k)); a.dot.visible = k < 0.98; });
    boost *= 0.985;
    ang += dt * (0.6 + boost * 4);
    const rr = 3.4 + boost * 1.6, y = Math.sin(ang * 1.3) * 0.9 + boost * 0.6;
    prev.copy(plane.position);
    cur.set(Math.cos(ang) * rr, y, Math.sin(ang) * rr * 0.8);
    plane.position.copy(cur);
    plane.lookAt(cur.clone().add(cur.clone().sub(prev).normalize()));
    plane.rotateZ(-0.4);
    for (let i = trailN - 1; i > 0; i--) { trail[i * 3] = trail[(i - 1) * 3]; trail[i * 3 + 1] = trail[(i - 1) * 3 + 1]; trail[i * 3 + 2] = trail[(i - 1) * 3 + 2]; }
    trail[0] = cur.x; trail[1] = cur.y; trail[2] = cur.z; tg.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  });
}

/* ---------------- FAQ: a 3D question mark that becomes a tick ---------------- */
function faq(canvas, list) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0.2, 9); camera.lookAt(0, 0, 0);
  const neon = cssColor('var(--neon)'), dark = isDark();
  lights(scene, neon);
  const rig = new THREE.Group(); scene.add(rig);
  const glossy = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.15, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08, emissive: c, emissiveIntensity: dark ? 0.25 : 0.08 });
  // glass speech bubble behind
  const bub = new THREE.Mesh(bubbleGeometry(3.6, 3.2, 1.1, 0.5, true), new THREE.MeshPhysicalMaterial({ color: dark ? 0x1a3a30 : 0xffffff, roughness: 0.1, clearcoat: 1, transparent: true, opacity: dark ? 0.55 : 0.7, emissive: neon, emissiveIntensity: dark ? 0.06 : 0 }));
  bub.position.z = -0.9; rig.add(bub);
  // question mark: tube hook + dot
  const hook = [];
  for (let i = 0; i <= 40; i++) { const a = THREE.MathUtils.lerp(Math.PI * 0.95, -Math.PI * 0.45, i / 40); hook.push(new THREE.Vector3(Math.cos(a) * 0.62, 0.62 + Math.sin(a) * 0.62, 0)); }
  hook.push(new THREE.Vector3(0.12, -0.05, 0), new THREE.Vector3(0, -0.3, 0), new THREE.Vector3(0, -0.45, 0));
  const q = new THREE.Group();
  q.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hook), 120, 0.17, 24, false), glossy(0x25c76a)));
  const qdot = new THREE.Mesh(new THREE.SphereGeometry(0.21, 32, 24), glossy(0x25c76a)); qdot.position.y = -0.95; q.add(qdot);
  [hook[0], hook[hook.length - 1]].forEach(p => { const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), glossy(0x25c76a)); cap.position.copy(p); q.add(cap); });
  q.position.y = 0.05; rig.add(q);
  // tick
  const tk = new THREE.Group();
  const tickPts = [new THREE.Vector3(-0.85, 0.05, 0), new THREE.Vector3(-0.25, -0.55, 0), new THREE.Vector3(0.95, 0.75, 0)];
  tk.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tickPts, false, 'catmullrom', 0.01), 60, 0.2, 24, false), glossy(0x5cf2a4)));
  tickPts.forEach((p, i) => { if (i !== 1) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), glossy(0x5cf2a4)); c.position.copy(p); tk.add(c); } });
  tk.scale.setScalar(0.001); rig.add(tk);
  // little orbiting bubbles
  const minis = [0, 1, 2, 3, 4].map(i => { const m = new THREE.Mesh(bubbleGeometry(0.8, 0.55, 0.2, 0.14, i % 2 === 0), glossy([0x62d6ff, 0xffcf5c, 0xff8fb0, 0x9f8cff, 0x5cf2a4][i])); m.scale.setScalar(0.55); m.userData = { a: (i / 5) * Math.PI * 2, r: 2.35 + (i % 2) * 0.35, y: (i - 2) * 0.45 }; rig.add(m); return m; });
  // burst particles
  const B = 60, bp = new Float32Array(B * 3), bv = [];
  for (let i = 0; i < B; i++) bv.push(new THREE.Vector3());
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
  const burst = new THREE.Points(bg, new THREE.PointsMaterial({ color: neon, size: 0.09, transparent: true, opacity: 0, depthWrite: false }));
  rig.add(burst);
  let answered = 0, spin = 0, burstT = 9;
  const pop = () => {
    answered = 1; spin += Math.PI * 2; burstT = 0;
    for (let i = 0; i < B; i++) { bp[i * 3] = bp[i * 3 + 1] = bp[i * 3 + 2] = 0; bv[i].set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(2 + Math.random() * 2.5); }
    clearTimeout(pop.t); pop.t = setTimeout(() => { answered = 0; }, 2600);
  };
  list.addEventListener('toggle', e => { if (e.target.open) pop(); }, true);
  const m = { x: 0, y: 0, tx: 0, ty: 0 };
  canvas.closest('section').addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); m.tx = (e.clientX - (r.left + r.width / 2)) / innerWidth; m.ty = (e.clientY - (r.top + r.height / 2)) / innerHeight; }, { passive: true });
  let rotY = 0, last = 0, qs = 1, ts = 0.001;
  loop(canvas, t => {
    fit(renderer, camera, canvas);
    const dt = Math.min(0.05, t - last); last = t;
    m.x += (m.tx - m.x) * 0.06; m.y += (m.ty - m.y) * 0.06;
    rotY += (spin - rotY) * 0.08;
    rig.rotation.y = m.x * 1.4 + Math.sin(t * 0.6) * 0.15;
    rig.rotation.x = m.y * 0.8;
    q.rotation.y = rotY + Math.sin(t * 0.9) * 0.3;
    q.position.y = 0.05 + Math.sin(t * 1.3) * 0.1;
    qs += ((answered ? 0.001 : 1) - qs) * 0.14; ts += ((answered ? 1 : 0.001) - ts) * 0.14;
    q.scale.setScalar(Math.max(0.001, qs)); tk.scale.setScalar(Math.max(0.001, ts)); tk.rotation.y = rotY;
    minis.forEach((mm, i) => { const u = mm.userData, a = u.a + t * 0.35 * (i % 2 ? -1 : 1); mm.position.set(Math.cos(a) * u.r, u.y + Math.sin(t + i) * 0.15, Math.sin(a) * u.r * 0.6); mm.rotation.y = -a; });
    burstT += dt;
    if (burstT < 1.4) { for (let i = 0; i < B; i++) { bp[i * 3] += bv[i].x * dt; bp[i * 3 + 1] += bv[i].y * dt; bp[i * 3 + 2] += bv[i].z * dt; bv[i].multiplyScalar(0.97); } bg.attributes.position.needsUpdate = true; burst.material.opacity = 1 - burstT / 1.4; } else burst.material.opacity = 0;
    renderer.render(scene, camera);
  });
}

/* ---------------- How it works: a 3D journey through the four steps ---------------- */
function how(canvas) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 3, 0.1, 100);
  const neon = cssColor('var(--neon)'), dark = isDark();
  lights(scene, neon);
  const G = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.2, metalness: 0.08, clearcoat: 1, clearcoatRoughness: 0.12, emissive: c, emissiveIntensity: dark ? 0.15 : 0.04 });
  const world = new THREE.Group(); scene.add(world);
  const P = [new THREE.Vector3(-6.3, 0, 0.6), new THREE.Vector3(-2.1, 0, -0.7), new THREE.Vector3(2.1, 0, 0.7), new THREE.Vector3(6.3, 0, -0.6)];
  const path = new THREE.CatmullRomCurve3([new THREE.Vector3(-8.5, 0, 1.4), ...P, new THREE.Vector3(8.5, 0, -1.2)]);
  world.add(new THREE.Mesh(new THREE.TubeGeometry(path, 200, 0.045, 10, false), new THREE.MeshBasicMaterial({ color: neon, transparent: true, opacity: 0.85 })));
  const glowTube = new THREE.Mesh(new THREE.TubeGeometry(path, 200, 0.16, 10, false), new THREE.MeshBasicMaterial({ color: neon, transparent: true, opacity: 0.12, depthWrite: false }));
  world.add(glowTube);
  // energy dots running along the track
  const runners = Array.from({ length: 14 }, (_, i) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x62d6ff : 0xffffff })); d.userData.o = i / 14; world.add(d); return d; });
  // stations
  const cols = [0x25c76a, 0x62d6ff, 0xffcf5c, 0xff7a59];
  const stations = P.map((p, i) => {
    const g = new THREE.Group(); g.position.copy(p); world.add(g);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.22, 64), G(dark ? 0x17302a : 0xf4fbf7)); pad.position.y = -0.11; g.add(pad);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.04, 8, 96), new THREE.MeshBasicMaterial({ color: cols[i], transparent: true })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.01; g.add(ring);
    const halo = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.75, 64), new THREE.MeshBasicMaterial({ color: cols[i], transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); halo.rotation.x = -Math.PI / 2; halo.position.y = 0.02; g.add(halo);
    const obj = new THREE.Group(); obj.position.y = 0.2; g.add(obj);
    g.userData = { ring, halo, obj, act: 0, i, pad };
    return g;
  });
  // 1: phone with a link bubble
  { const o = stations[0].userData.obj; const ph = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.4, 0.12), G(0x173a2b)); ph.position.y = 0.75; const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.2), new THREE.MeshBasicMaterial({ color: 0x5cf2a4 })); sc.position.set(0, 0.75, 0.065); o.add(ph, sc); const b = new THREE.Mesh(bubbleGeometry(0.9, 0.6, 0.2, 0.12), G(0xffffff)); b.position.set(0.7, 1.55, 0.2); b.scale.setScalar(0.8); o.add(b); o.userData.b = b; }
  // 2: three teammates
  { const o = stations[1].userData.obj; o.userData.p = [[-0.6, 0xffd1df], [0, 0x9fe2bf], [0.6, 0xcdeaff]].map(([x, c], k) => { const f = new THREE.Group(); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), G(c)); hd.position.y = 0.95; const bd = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.35, 6, 16), G(c)); bd.position.y = 0.45; f.add(hd, bd); f.position.x = x; f.position.z = k === 1 ? 0.25 : 0; o.add(f); return f; }); }
  // 3: contact cards stacking up
  { const o = stations[2].userData.obj; o.userData.c = [0, 1, 2, 3, 4].map(k => { const c = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.07, 0.7), G([0xffffff, 0xfff0c2, 0xd9f0e4, 0xcdeaff, 0xffd1df][k])); c.userData.k = k; o.add(c); return c; }); }
  // 4: rocket for "start selling"
  { const o = stations[3].userData.obj; const r = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.1, 32), G(0xffffff)); body.position.y = 0.75; const nose = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.5, 32), G(0xff7a59)); nose.position.y = 1.55; const win = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshBasicMaterial({ color: 0x62d6ff })); win.position.set(0, 0.95, 0.27); r.add(body, nose, win);
    [0, 1, 2].forEach(k => { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.35, 0.3), G(0x25c76a)); const a = k * Math.PI * 2 / 3; fin.position.set(Math.sin(a) * 0.3, 0.3, Math.cos(a) * 0.3); fin.rotation.y = a; r.add(fin); });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 24), new THREE.MeshBasicMaterial({ color: 0xffcf5c, transparent: true, opacity: 0.9 })); flame.rotation.x = Math.PI; flame.position.y = -0.05; r.add(flame); o.add(r); o.userData.r = r; o.userData.f = flame; }
  // the traveller: a glowing ChatNest bubble moving to the active step
  const trav = new THREE.Mesh(bubbleGeometry(0.9, 0.65, 0.22, 0.16), G(0x25c76a)); trav.scale.setScalar(0.7); world.add(trav);
  const tlight = new THREE.PointLight(neon, 8, 4); trav.add(tlight);
  const uOf = i => [0.17, 0.39, 0.61, 0.83][i];
  let active = window.__howStep || 0, u = uOf(active);
  addEventListener('howstep', e => { active = e.detail; });
  // click a station to jump to that step
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pick = e => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(stations, true)[0]; if (!hit) return -1; let o = hit.object; while (o && !stations.includes(o)) o = o.parent; return o ? o.userData.i : -1; };
  canvas.addEventListener('click', e => { const i = pick(e); if (i >= 0 && window.__howSet) window.__howSet(i); });
  let hov = -1; canvas.addEventListener('pointermove', e => { hov = pick(e); canvas.style.cursor = hov >= 0 ? 'pointer' : 'default'; });
  canvas.addEventListener('pointerleave', () => { hov = -1; });
  const look = new THREE.Vector3();
  loop(canvas, t => {
    fit(renderer, camera, canvas);
    // frame all four stations at any width
    const wide = camera.aspect;
    const dist = Math.max(10.5, 31.5 / Math.max(0.5, wide));
    camera.position.set(Math.sin(t * 0.15) * 1.2, dist * 0.42, dist * 0.78); camera.lookAt(look.set(0, 0.6, 0));
    u += (uOf(active) - u) * 0.05;
    const p = path.getPointAt(u), tan = path.getTangentAt(u);
    trav.position.set(p.x, 0.55 + Math.sin(t * 3) * 0.12, p.z); trav.rotation.y = Math.atan2(tan.x, tan.z) - Math.PI / 2;
    runners.forEach(d => { const k = (d.userData.o + t * 0.08) % 1; d.position.copy(path.getPointAt(k)); });
    stations.forEach((s, i) => {
      const ud = s.userData, on = i === active ? 1 : 0, h = i === hov ? 1 : 0;
      ud.act += (on - ud.act) * 0.08;
      ud.halo.material.opacity = 0.35 * ud.act + 0.15 * h;
      ud.halo.scale.setScalar(1 + 0.08 * Math.sin(t * 4) * ud.act);
      ud.obj.scale.setScalar(0.85 + 0.25 * ud.act + 0.08 * h);
      ud.obj.rotation.y = Math.sin(t * 0.8 + i) * 0.4 + ud.act * t * 0.6;
      ud.obj.position.y = 0.2 + ud.act * (0.15 + Math.sin(t * 2.5) * 0.06);
      ud.ring.material.opacity = 0.45 + 0.55 * ud.act;
    });
    const o1 = stations[0].userData.obj.userData; o1.b.position.y = 1.55 + Math.sin(t * 2) * 0.1;
    stations[1].userData.obj.userData.p.forEach((f, k) => { f.position.y = Math.max(0, Math.sin(t * 4 + k * 1.3)) * 0.18 * (0.3 + stations[1].userData.act); });
    stations[2].userData.obj.userData.c.forEach(c => { const k = c.userData.k, ph = ((t * 0.5 + k * 0.2) % 1), a = stations[2].userData.act; c.position.set(0, 0.06 + k * 0.1 + (1 - Math.min(1, ph * 3)) * 0.8 * a, 0); c.rotation.y = (1 - Math.min(1, ph * 3)) * 1.2 * a + k * 0.08; });
    const o4 = stations[3].userData.obj.userData, a4 = stations[3].userData.act;
    o4.r.position.y = a4 * (0.3 + Math.sin(t * 3) * 0.08); o4.f.scale.set(1, 0.6 + a4 * (0.8 + Math.sin(t * 30) * 0.2), 1); o4.f.material.opacity = 0.3 + 0.6 * a4;
    renderer.render(scene, camera);
  });
}

/* ---------------- All features: 3D ticks rising behind the lists ---------------- */
function allFeatures(canvas) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 18);
  const neon = cssColor('var(--neon)'), dark = isDark();
  lights(scene, neon);
  const tickGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.6, 0.05, 0), new THREE.Vector3(-0.18, -0.38, 0), new THREE.Vector3(0.68, 0.55, 0)], false, 'catmullrom', 0.01), 40, 0.13, 14, false);
  const bubGeo = bubbleGeometry(1.1, 0.8, 0.26, 0.2);
  const cols = [0x25c76a, 0x5cf2a4, 0x62d6ff, 0xffcf5c, 0x9fe2bf];
  let sd = 5; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const items = Array.from({ length: 34 }, (_, i) => {
    const isBub = i % 4 === 0;
    const m = new THREE.Mesh(isBub ? bubGeo : tickGeo, new THREE.MeshPhysicalMaterial({ color: cols[i % cols.length], roughness: 0.2, clearcoat: 1, transparent: true, opacity: dark ? 0.75 : 0.55, emissive: cols[i % cols.length], emissiveIntensity: dark ? 0.2 : 0.05 }));
    m.userData = { nx: rnd() * 2 - 1, ph: rnd(), z: -7 - rnd() * 10, sp: 0.03 + rnd() * 0.04, s: 0.45 + rnd() * 0.55, rs: (rnd() - 0.5) * 1.6, px: 0, py: 0 };
    m.scale.setScalar(m.userData.s); scene.add(m); return m;
  });
  const ptr = { x: 9, y: 9, on: false };
  canvas.parentElement.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.y = -((e.clientY - r.top) / r.height) * 2 + 1; ptr.on = true; }, { passive: true });
  canvas.parentElement.addEventListener('pointerleave', () => { ptr.on = false; });
  const th = () => Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  loop(canvas, t => {
    fit(renderer, camera, canvas);
    const T = th();
    items.forEach(m => {
      const u = m.userData, d = camera.position.z - u.z, hh = T * d, hw = hh * camera.aspect;
      const k = (u.ph + t * u.sp) % 1;
      let x = u.nx * hw * 0.95 + Math.sin(t * 0.6 + u.ph * 9) * 0.4, y = -hh * 1.1 + k * hh * 2.2;
      if (ptr.on) { const dx = x / hw - ptr.x, dy = y / hh - ptr.y, dist = Math.hypot(dx * camera.aspect, dy); const push = Math.max(0, 0.35 - dist) * 6; u.px += (dx * push * hw * 0.3 - u.px) * 0.1; u.py += (dy * push * hh * 0.3 - u.py) * 0.1; } else { u.px *= 0.92; u.py *= 0.92; }
      m.position.set(x + u.px, y + u.py, u.z);
      m.rotation.set(Math.sin(t * 0.5 + u.ph * 7) * 0.5, t * u.rs, Math.sin(t * 0.4 + u.ph * 3) * 0.3);
      const fade = Math.min(1, k * 6, (1 - k) * 6);
      m.material.opacity = (dark ? 0.5 : 0.35) * fade;
    });
    renderer.render(scene, camera);
  });
}

/* ---------------- Video: 3D play button, film strips, projector light ---------------- */
function videoStage(canvas, video, frame) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 0, 18);
  const neon = cssColor('var(--neon)'), dark = isDark();
  lights(scene, neon);
  const G = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.18, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.1, emissive: c, emissiveIntensity: dark ? 0.2 : 0.06, ...o });
  // play / pause button in a ring
  const btn = new THREE.Group(); scene.add(btn);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.35, 64), G(0x25c76a)); disc.rotation.x = Math.PI / 2; btn.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.06, 12, 96), new THREE.MeshBasicMaterial({ color: neon, transparent: true, opacity: 0.8 })); btn.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.025, 8, 96), new THREE.MeshBasicMaterial({ color: 0x62d6ff, transparent: true, opacity: 0.6 })); btn.add(ring2);
  const tri = new THREE.Shape(); tri.moveTo(-0.32, -0.5); tri.lineTo(0.55, 0); tri.lineTo(-0.32, 0.5); tri.closePath();
  const triG = new THREE.ExtrudeGeometry(tri, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 4 }); triG.center();
  const play = new THREE.Mesh(triG, G(0xffffff)); play.position.z = 0.32; btn.add(play);
  const bars = [-0.22, 0.22].map(x => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.95, 0.25), G(0xffffff)); b.position.set(x, 0, 0.32); b.scale.setScalar(0.001); btn.add(b); return b; });
  // curved film strips
  const filmTex = canvasTex(1024, 128, (g, w, h) => {
    g.fillStyle = '#0d1a16'; g.fillRect(0, 0, w, h);
    for (let x = 6; x < w; x += 32) { g.fillStyle = '#e6f6ee'; g.fillRect(x, 8, 16, 12); g.fillRect(x, h - 20, 16, 12); }
    const cs = ['#25c76a', '#62d6ff', '#ffcf5c', '#ff8fb0', '#9fe2bf', '#5cf2a4'];
    for (let i = 0; i < 8; i++) { const x = 10 + i * 127; const gr = g.createLinearGradient(x, 0, x + 110, h); gr.addColorStop(0, cs[i % 6]); gr.addColorStop(1, '#0d1a16'); g.fillStyle = gr; g.fillRect(x, 30, 108, 68);
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.moveTo(x + 46, 50); g.lineTo(x + 66, 64); g.lineTo(x + 46, 78); g.fill(); }
  });
  filmTex.wrapS = THREE.RepeatWrapping; filmTex.repeat.set(2, 1);
  const strips = [{ r: 7.5, y: 2.6, tilt: 0.35, sp: 0.06 }, { r: 8.5, y: -3.2, tilt: -0.28, sp: -0.045 }].map(o => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(o.r, o.r, 1.0, 96, 1, true, 0, Math.PI * 1.25), new THREE.MeshStandardMaterial({ map: filmTex.clone(), side: THREE.DoubleSide, roughness: 0.5, transparent: true, opacity: dark ? 0.9 : 0.8 }));
    m.material.map.needsUpdate = true; m.material.map.wrapS = THREE.RepeatWrapping; m.material.map.repeat.set(3, 1);
    m.position.set(0, o.y, -9); m.rotation.set(o.tilt, 0, o.tilt * 0.4); m.userData = o; scene.add(m); return m;
  });
  // projector light cone and dust
  const cone = new THREE.Mesh(new THREE.ConeGeometry(4.5, 12, 48, 1, true), new THREE.MeshBasicMaterial({ color: neon, transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(cone);
  const N = 260, pos = new Float32Array(N * 3); let sd = 21; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) { pos[i * 3] = (rnd() - 0.5) * 30; pos[i * 3 + 1] = (rnd() - 0.5) * 16; pos[i * 3 + 2] = -rnd() * 10; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.05, transparent: true, opacity: dark ? 0.6 : 0.35, depthWrite: false })); scene.add(dust);
  let playing = 0, pv = 0;
  if (video) {
    video.addEventListener('play', () => { playing = 1; frame?.classList.add('playing'); });
    ['pause', 'ended'].forEach(ev => video.addEventListener(ev, () => { playing = 0; frame?.classList.remove('playing'); }));
  }
  const m = { x: 0, tx: 0 };
  addEventListener('pointermove', e => { m.tx = e.clientX / innerWidth - 0.5; }, { passive: true });
  loop(canvas, t => {
    fit(renderer, camera, canvas);
    const T = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), hh = T * 18, hw = hh * camera.aspect;
    m.x += (m.tx - m.x) * 0.05; pv += (playing - pv) * 0.1;
    // the button sits in the top-right corner beside the heading
    const narrow = camera.aspect < 1;
    btn.position.set(hw * (narrow ? 0.62 : 0.74), hh * (narrow ? -0.8 : 0.6), 0);
    btn.scale.setScalar(narrow ? 0.45 : 0.8);
    btn.rotation.y = Math.sin(t * 0.8) * 0.5 + m.x * 0.6 + pv * t * 1.5;
    btn.rotation.x = Math.sin(t * 0.6) * 0.15;
    btn.position.y += Math.sin(t * 1.4) * 0.15;
    play.scale.setScalar(Math.max(0.001, 1 - pv)); bars.forEach(b => b.scale.setScalar(Math.max(0.001, pv)));
    ring.rotation.z = t * (0.4 + pv * 2); ring2.rotation.z = -t * (0.25 + pv * 1.5);
    ring.scale.setScalar(1 + pv * 0.12 * Math.sin(t * 6));
    strips.forEach((s, i) => { s.rotation.y = t * s.userData.sp * (1 + pv * 5) + m.x * 0.3; s.position.y = (i ? -1 : 1) * hh * 0.22; s.visible = !narrow; s.material.opacity = dark ? 0.85 : 0.6; });
    cone.position.set(btn.position.x * 0.5, btn.position.y * 0.5, -6); cone.lookAt(0, -hh * 0.3, 0); cone.rotateX(Math.PI / 2);
    cone.material.opacity = 0.04 + pv * 0.08;
    dust.rotation.y = t * 0.02; dust.position.y = Math.sin(t * 0.3) * 0.3;
    renderer.render(scene, camera);
  });
}

/* The ChatNest mark as a 3D model: bubble with a tail, three eggs, woven nest */
function chatLogo(G, dark) {
  const logo = new THREE.Group();
  const sh = new THREE.Shape(); sh.absarc(0, 0, 1.6, Math.PI * 1.32, Math.PI * 1.32 + Math.PI * 2 - 0.5, false); sh.lineTo(-1.75, -1.85); sh.closePath();
  const bg = new THREE.ExtrudeGeometry(sh, { depth: 0.45, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 8, curveSegments: 48 }); bg.center();
  const bubble = new THREE.Mesh(bg, G(0x25c76a, { emissive: 0x25c76a, emissiveIntensity: dark ? 0.2 : 0.05 })); logo.add(bubble);
  const eggs = [[-0.55, 0.32, 0xffffff], [0, 0.42, 0xffffff], [0.55, 0.32, 0xff7a59]].map(([x, y, c]) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.26, 32, 24), G(c)); e.scale.set(1, 1.28, 0.9); e.position.set(x, y, 0.42); e.userData.y = y; logo.add(e); return e; });
  const arc = []; for (let i = 0; i <= 30; i++) { const a = THREE.MathUtils.lerp(Math.PI * 1.12, Math.PI * 1.88, i / 30); arc.push(new THREE.Vector3(Math.cos(a) * 0.95, 0.15 + Math.sin(a) * 0.75, 0.42)); }
  logo.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 60, 0.11, 12, false), G(0x063b30)));
  for (let k = 0; k < 4; k++) { const a = THREE.MathUtils.lerp(Math.PI * 1.22, Math.PI * 1.78, k / 3); const st = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.22, 4, 8), G(0x063b30)); st.position.set(Math.cos(a) * 1.0, 0.15 + Math.sin(a) * 0.8 - 0.12, 0.45); st.rotation.z = a + Math.PI / 2 + 0.5; logo.add(st); }
  return { logo, eggs };
}

/* ---------------- Footer: the ChatNest logo in 3D over a glowing horizon ---------------- */
function footer(canvas) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 3, 0.1, 200);
  const neon = cssColor('var(--neon)'), dark = isDark();
  lights(scene, neon);
  const G = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.16, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08, ...o });
  // horizon grid
  const grid = new THREE.GridHelper(80, 60, neon, neon); grid.material.transparent = true; grid.material.opacity = dark ? 0.35 : 0.25; grid.position.y = -2.2; scene.add(grid);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(6, 64), new THREE.MeshBasicMaterial({ color: dark ? 0x1d6b4c : 0xbfeed6, transparent: true, opacity: dark ? 0.8 : 0.55, toneMapped: false })); sun.position.set(0, 1.5, -30); scene.add(sun);
  // logo: round bubble with a tail, three eggs, woven nest
  const { logo, eggs } = chatLogo(G, dark); scene.add(logo);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.03, 8, 120), new THREE.MeshBasicMaterial({ color: neon, transparent: true, opacity: 0.6 })); logo.add(halo);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.6, 48), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: dark ? 0.35 : 0.12, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = -2.18; scene.add(shadow);
  // stars / sparks
  const N = 200, pos = new Float32Array(N * 3); let sd = 31; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) { pos[i * 3] = (rnd() - 0.5) * 50; pos[i * 3 + 1] = rnd() * 14 - 1; pos[i * 3 + 2] = -5 - rnd() * 30; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: neon, size: 0.08, transparent: true, opacity: dark ? 0.8 : 0.5 })));
  // interaction: the logo watches the mouse; clicking it hops and scrolls to the top
  const m = { x: 0, y: 0, tx: 0, ty: 0 }; let hop = 9, hover = 0, hv = 0;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  canvas.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); m.tx = (e.clientX - r.left) / r.width - 0.5; m.ty = (e.clientY - r.top) / r.height - 0.5; ndc.set(m.tx * 2, -m.ty * 2); ray.setFromCamera(ndc, camera); hover = ray.intersectObject(logo, true).length ? 1 : 0; canvas.style.cursor = hover ? 'pointer' : 'default'; });
  canvas.addEventListener('pointerleave', () => { m.tx = m.ty = 0; hover = 0; });
  canvas.addEventListener('click', () => { if (!hover) return; hop = 0; setTimeout(() => scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }), 450); });
  let last = 0;
  loop(canvas, t => {
    fit(renderer, camera, canvas);
    const dt = Math.min(0.05, t - last); last = t;
    const narrow = camera.aspect < 1.4;
    camera.position.set(0, 1.2, narrow ? 15 : 11); camera.lookAt(0, 0, 0);
    m.x += (m.tx - m.x) * 0.06; m.y += (m.ty - m.y) * 0.06; hv += (hover - hv) * 0.1;
    const lx = narrow ? 0 : Math.tan(THREE.MathUtils.degToRad(18)) * 11 * camera.aspect * 0.45;
    hop += dt;
    const jump = hop < 0.9 ? Math.sin((hop / 0.9) * Math.PI) * 1.6 : 0;
    logo.position.set(lx, (narrow ? -0.6 : 0.2) + Math.sin(t * 1.4) * 0.15 + jump, 0);
    logo.rotation.y = m.x * 1.2 + Math.sin(t * 0.6) * 0.25 + (hop < 0.9 ? (hop / 0.9) * Math.PI * 2 : 0);
    logo.rotation.x = m.y * 0.5;
    logo.scale.setScalar((narrow ? 0.85 : 1) * (1 + hv * 0.08));
    eggs.forEach((e, i) => { e.position.y = e.userData.y + Math.max(0, Math.sin(t * 3 - i * 0.6)) * 0.08 * (1 + hv * 2); });
    halo.rotation.z = t * 0.3; halo.rotation.x = Math.sin(t * 0.5) * 0.3;
    shadow.position.x = lx; sun.position.x = lx * 2.6; shadow.scale.setScalar(1 - jump * 0.25); shadow.material.opacity = (dark ? 0.35 : 0.12) * (1 - jump * 0.4);
    grid.position.z = (t * 1.5) % (80 / 60);
    renderer.render(scene, camera);
  });
}

/* ---------------- Navigation: a tiny live 3D logo ---------------- */
function navLogo(canvas, link) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 9.2);
  const neon = cssColor('var(--neon)'), dark = isDark();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x0b2a1f, 1.4));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(3, 4, 6); scene.add(key);
  const G = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, ...o });
  const { logo, eggs } = chatLogo(G, dark); scene.add(logo);
  let hover = 0, hv = 0, spin = 0, sv = 0;
  link.addEventListener('pointerenter', () => { hover = 1; spin += Math.PI * 2; });
  link.addEventListener('pointerleave', () => { hover = 0; });
  document.documentElement.classList.add('navlogo3d');
  loop(canvas, t => {
    fit(renderer, camera, canvas);
    hv += (hover - hv) * 0.12; sv += (spin - sv) * 0.07;
    logo.rotation.y = Math.sin(t * 0.9) * 0.45 + sv; logo.rotation.x = Math.sin(t * 0.7) * 0.12;
    logo.position.y = Math.sin(t * 1.6) * 0.1;
    logo.scale.setScalar(1 + hv * 0.08);
    eggs.forEach((e, i) => { e.position.y = e.userData.y + Math.max(0, Math.sin(t * 3.2 - i * 0.6)) * (0.05 + hv * 0.14); });
    renderer.render(scene, camera);
  });
}

const h = document.getElementById('hero3d');
const o = document.getElementById('orbit3d');
const pc = document.getElementById('price3d'), bc = document.getElementById('bill3d');
const fi = document.getElementById('feat3d'), fw = document.getElementById('wave3d'), fs = document.getElementById('features');
const cc = document.getElementById('contact3d'), fq = document.getElementById('faq3d'), hw = document.getElementById('how3d'), al = document.getElementById('all3d'), vd = document.getElementById('vid3d'), ft = document.getElementById('foot3d'), nv = document.getElementById('nav3d');
if (SMALL) { [fw, al, pc, vd].forEach(c => c && (c.style.display = 'none')); }
try { if (nv && !SMALL) navLogo(nv, nv.closest('a')); if (ft) footer(ft); if (vd && !SMALL) videoStage(vd, document.getElementById('promo'), document.querySelector('.vid')); if (al && !SMALL) allFeatures(al); if (hw) how(hw); if (fq) faq(fq, document.getElementById('faqList')); if (cc) contact(cc, document.getElementById('cForm')); if (h) hero(h); if (o) orbit(o); if (pc && !SMALL) pricing(pc); if (bc) bill(bc); if (fw && !SMALL) featureWave(fw); if (fi && fs) featureIcons(fi, fs); window.__3d = true; }
catch (e) { console.error('3D disabled:', e); document.documentElement.classList.add('no3d'); }
