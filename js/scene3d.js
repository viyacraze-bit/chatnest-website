// Real-time 3D for the ChatNest website: floating glass chat bubbles behind
// the hero, and a draggable "everything orbits one inbox" model.
// Three.js is loaded from the site itself (vendor/), so no CDN is needed.
import * as THREE from '../vendor/three-0.170.0.module.min.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DPR = Math.min(devicePixelRatio || 1, 1.75);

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
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  r.setPixelRatio(DPR);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  return r;
}

// Runs a loop only while the canvas is on screen and the tab is visible.
function loop(canvas, frame) {
  let on = false, raf = 0, t0 = performance.now();
  const tick = now => { frame((now - t0) / 1000); if (on) raf = requestAnimationFrame(tick); };
  const start = () => { if (!on && !document.hidden) { on = true; raf = requestAnimationFrame(tick); } };
  const stop = () => { on = false; cancelAnimationFrame(raf); };
  if (calm) { frame(1.2); return; }
  new IntersectionObserver(es => (es[0].isIntersecting ? start() : stop()), { threshold: 0.01 }).observe(canvas);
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

  loop(canvas, t => {
    fit(renderer, camera, canvas);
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
      const s = 1 + u.hover * 0.25;
      c.scale.set(2.4 * s, 0.6 * s, 1);
    });
    canvas.style.cursor = rot.drag ? 'grabbing' : hit ? 'pointer' : 'grab';
    renderer.render(scene, camera);
  });
}

const h = document.getElementById('hero3d');
const o = document.getElementById('orbit3d');
try { if (h) hero(h); if (o) orbit(o); window.__3d = true; }
catch (e) { console.error('3D disabled:', e); document.documentElement.classList.add('no3d'); }
