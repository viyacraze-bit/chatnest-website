// "ChatNest in motion": a 3D phone on a turntable playing animated ChatNest
// screens, with the ChatNest bubble as a little character. Three.js is bundled
// in vendor/, nothing loads from outside.
import * as THREE from '../vendor/three-0.170.0.module.min.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SMALL = innerWidth < 700;
const DPR = Math.min(devicePixelRatio || 1, SMALL ? 1.5 : 1.75);
const canvas = document.getElementById('show3d');
const stage = canvas?.closest('.showstage');
const FONT = '"Hanken Grotesk","Space Grotesk",system-ui,sans-serif';

// ---------- the chapters (each plays ~4.5 s) ----------
const CH = [
  { id: 'welcome', title: 'Sign in with your business number', text: 'Connect your WhatsApp Business number through the official Cloud API.' },
  { id: 'inbox', title: 'One shared inbox', text: 'Every customer chat from one number, for the whole team, with Sales and Service tabs.' },
  { id: 'chat', title: 'Reply in a tap', text: 'Quick replies fill in prices, payment links and delivery times.' },
  { id: 'notes', title: 'Private notes and @mentions', text: 'Pull a teammate into a chat. Customers never see it.' },
  { id: 'pipeline', title: 'Move leads to Won', text: 'Every enquiry becomes a deal you can track from New to Won.' },
  { id: 'bot', title: 'Chatbot, day and night', text: 'A welcome menu answers instantly and hands each chat to the right team.' },
  { id: 'remind', title: 'Never miss a follow-up', text: 'Reminders land on your phone at the right time.' }
];
const DUR = 4.6;

// ---------- screen drawing ----------
const W = SMALL ? 480 : 600, H = Math.round(W * 2.165);
const sc = document.createElement('canvas'); sc.width = W; sc.height = H;
const g = sc.getContext('2d');
const u = W / 600; // unit scale
const C = { bg: '#f4fbf7', bg2: '#e3f6ea', ink: '#122f23', mute: '#5b7a6c', green: '#25c76a', deep: '#0f7a4a', line: '#d8efe1', white: '#ffffff', coral: '#ff7a59', butter: '#fff1c4', blue: '#cdeeff' };
const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const txt = (s, x, y, size, weight = 400, col = C.ink, align = 'left') => { g.font = `${weight} ${size * u}px ${FONT}`; g.fillStyle = col; g.textAlign = align; g.fillText(s, x * u, y * u); };
const av = (x, y, r, col, ini) => { g.beginPath(); g.arc(x * u, y * u, r * u, 0, 7); g.fillStyle = col; g.fill(); txt(ini, x, y + r * 0.36, r * 0.8, 800, C.ink, 'center'); };
const bubble = (x, y, w, lines, me, a = 1, note = false) => {
  g.save(); g.globalAlpha = a; const lh = 30, h = 26 + lines.length * lh;
  rr(x * u, y * u, w * u, h * u, 22 * u); g.fillStyle = note ? C.butter : me ? '#d9f7e6' : C.white; g.fill();
  if (!me && !note) { g.strokeStyle = C.line; g.lineWidth = 2 * u; g.stroke(); }
  lines.forEach((l, i) => txt(l, x + 18, y + 38 + i * lh, 22, note && i === 0 ? 700 : 400, C.ink)); g.restore(); return h;
};
function statusBar(dark) {
  txt('9:41', 46, 52, 22, 700, dark ? '#fff' : C.ink);
  rr(215 * u, 24 * u, 170 * u, 46 * u, 23 * u); g.fillStyle = '#05090a'; g.fill(); // dynamic island
  g.fillStyle = dark ? '#fff' : C.ink; [0, 1, 2].forEach(i => g.fillRect((500 + i * 9) * u, (44 - i * 4) * u, 6 * u, (8 + i * 4) * u)); rr(535 * u, 36 * u, 30 * u, 16 * u, 4 * u); g.fill();
}
function header(title, sub) {
  g.fillStyle = C.bg2; g.fillRect(0, 0, W, 190 * u);
  statusBar(false);
  txt(title, 40, 140, 40, 800); if (sub) txt(sub, 40, 172, 20, 600, C.deep);
}
function composer(y, textIn = 'Type a reply…', col = C.mute) { rr(30 * u, y * u, 460 * u, 64 * u, 32 * u); g.fillStyle = C.white; g.fill(); g.strokeStyle = C.line; g.lineWidth = 2 * u; g.stroke(); txt(textIn, 58, y + 41, 21, 400, col); g.beginPath(); g.arc(530 * u, (y + 32) * u, 32 * u, 0, 7); g.fillStyle = C.green; g.fill(); txt('➤', 530, y + 42, 26, 700, '#fff', 'center'); }

const SCREENS = {
  welcome(p, t) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0e5a40'); gr.addColorStop(1, '#25c76a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    statusBar(true);
    txt('Hello,', 44, 200, 64, 300, '#fff'); txt("I'm ChatNest.", 44, 272, 64, 800, '#fff');
    txt('Your WhatsApp CRM for the whole team.', 44, 320, 23, 400, '#d8fbe8');
    const b = ease(p * 2.2);
    g.save(); g.globalAlpha = b;
    rr(40 * u, (H / u - 330) * u, 520 * u, 86 * u, 43 * u); g.fillStyle = '#fff'; g.fill(); txt('Continue with WhatsApp Business', 300, H / u - 278, 24, 700, C.ink, 'center');
    rr(40 * u, (H / u - 226) * u, 520 * u, 86 * u, 43 * u); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3 * u; g.stroke(); txt('Start 7-day free trial', 300, H / u - 174, 24, 700, '#fff', 'center');
    txt('Built on the official WhatsApp Cloud API', 300, H / u - 96, 18, 400, '#d8fbe8', 'center');
    g.restore();
  },
  inbox(p, t) {
    g.fillStyle = C.bg; g.fillRect(0, 0, W, H); header('ChatNest', 'Shared inbox');
    const tabs = ['All', 'Sales', 'Service']; tabs.forEach((s, i) => { rr((40 + i * 130) * u, 210 * u, 118 * u, 46 * u, 23 * u); g.fillStyle = i === 1 ? C.green : C.white; g.fill(); txt(s, 99 + i * 130, 241, 20, 700, i === 1 ? '#fff' : C.ink, 'center'); });
    const rows = [['Priya K.', 'Is the blue kurta back in size M?', '#ffd1df', 'Hot lead'], ['Arun R.', 'Sent the payment ✓', '#cdeaff', 'Customer'], ['Meena S.', 'Can you deliver Friday?', '#d9f0e4', 'Lead'], ['John D.', 'Need a bulk quote for 40', '#fde8c8', 'Wholesale'], ['Sneha V.', 'What are your prices?', '#e6dcff', 'Lead'], ['Karthik M.', 'Can you do 7,000 for three?', '#d0f4f4', 'Negotiation']];
    rows.forEach(([n, m, c, tag], i) => {
      const a = ease(p * 3 - i * 0.28), y = 290 + i * 128 + (1 - a) * 40;
      g.save(); g.globalAlpha = a;
      av(86, y + 52, 38, c, n.split(' ').map(s => s[0]).join(''));
      txt(n, 144, y + 42, 25, 700); txt(m, 144, y + 78, 21, 400, C.mute);
      g.font = `700 ${17 * u}px ${FONT}`; const tw = g.measureText(tag).width / u + 26; rr((560 - tw) * u, (y + 22) * u, tw * u, 32 * u, 16 * u); g.fillStyle = tag === 'Hot lead' ? '#ffe0e9' : '#dff4e7'; g.fill(); txt(tag, 560 - tw / 2, y + 44, 17, 700, tag === 'Hot lead' ? '#b0305a' : C.deep, 'center');
      if (i < 3) { g.beginPath(); g.arc(540 * u, (y + 82) * u, 14 * u, 0, 7); g.fillStyle = C.green; g.fill(); txt(String(i + 1), 540, y + 88, 15, 800, '#fff', 'center'); }
      g.fillStyle = C.line; g.fillRect(144 * u, (y + 118) * u, 420 * u, 2 * u);
      g.restore();
    });
  },
  chat(p, t) {
    g.fillStyle = C.bg; g.fillRect(0, 0, W, H); header('Priya K.', 'Assigned to Kavin · Hot lead');
    let y = 230;
    const msgs = [[0, ['Hi! Is the blue kurta', 'back in size M?']], [1, ['Yes, it came in today.', 'Shall I reserve one?']], [0, ['Please do, and send', 'the payment link 🙏']]];
    msgs.forEach(([me, l], i) => { const a = ease(p * 3.2 - i * 0.55); if (a <= 0) return; const w = 360; y += bubble(me ? 600 - 36 - w : 36, y + (1 - a) * 20, w, l, me, a) + 18; });
    // quick reply chip being tapped, then sent
    const k = p * 3.2 - 1.9;
    const chips = ['Price list', 'Payment link', 'Delivery time'];
    chips.forEach((c, i) => { const x = 36 + i * 178; rr(x * u, (H / u - 200) * u, 166 * u, 52 * u, 26 * u); const on = i === 1 && k > 0 && k < 0.6; g.fillStyle = on ? C.green : C.white; g.fill(); g.strokeStyle = C.line; g.stroke(); txt(c, x + 83, H / u - 167, 19, 700, on ? '#fff' : C.ink, 'center'); });
    if (k > 0.5) { const a = ease((k - 0.5) * 2); bubble(204, y + (1 - a) * 20, 360, ['Pay here: pay.example/', 'checkout ✓✓'], 1, a); }
    composer(H / u - 120);
  },
  notes(p, t) {
    g.fillStyle = C.bg; g.fillRect(0, 0, W, H); header('Priya K.', 'Team notes are private');
    let y = 240;
    y += bubble(36, y, 380, ['Can I get 5% off on', 'the green one?'], 0) + 24;
    const a = ease(p * 2.5 - 0.3);
    g.save(); g.globalAlpha = a; const h = bubble(36, y + (1 - a) * 24, 528, ['Kavin · private note', '@Divya can we give her', '5% off? She is a repeat buyer.'], 0, 1, true);
    rr(52 * u, (y + 56 + (1 - a) * 24) * u, 92 * u, 32 * u, 8 * u); g.fillStyle = 'rgba(37,199,106,.18)'; g.fill(); g.restore();
    y += h + 30;
    const typed = '@Di'.slice(0, Math.floor(Math.max(0, p * 3 - 1.2) * 3));
    if (p > 0.45) { const b = ease((p - 0.45) * 4); g.save(); g.globalAlpha = b; rr(36 * u, (H / u - 260) * u, 260 * u, 110 * u, 20 * u); g.fillStyle = C.white; g.fill(); g.strokeStyle = C.line; g.stroke(); av(84, H / u - 205, 26, '#ffd1df', 'D'); txt('Divya', 124, H / u - 197, 24, 700); g.restore(); }
    rr(30 * u, (H / u - 130) * u, 460 * u, 64 * u, 32 * u); g.fillStyle = '#fff8e1'; g.fill(); g.strokeStyle = '#ffcf5c'; g.lineWidth = 3 * u; g.stroke(); txt(typed ? 'Hey ' + typed : 'Note for your team…', 58, H / u - 89, 21, 400, typed ? C.ink : C.mute);
    g.beginPath(); g.arc(530 * u, (H / u - 98) * u, 32 * u, 0, 7); g.fillStyle = '#ffcf5c'; g.fill(); txt('@', 530, H / u - 88, 26, 800, C.ink, 'center');
  },
  pipeline(p, t) {
    g.fillStyle = C.bg; g.fillRect(0, 0, W, H); header('Pipeline', 'Drag deals between stages');
    const cols = ['New', 'Contacted', 'Won'];
    cols.forEach((c, i) => { const x = 24 + i * 188; rr(x * u, 220 * u, 176 * u, (H / u - 300) * u, 22 * u); g.fillStyle = i === 2 ? '#e3f9ec' : '#eef6f2'; g.fill(); txt(c, x + 16, 262, 22, 800, i === 2 ? C.deep : C.ink); });
    const card = (x, y, n, v, hot) => { rr(x * u, y * u, 152 * u, 118 * u, 16 * u); g.fillStyle = C.white; g.fill(); g.strokeStyle = hot ? C.green : C.line; g.lineWidth = (hot ? 4 : 2) * u; g.stroke(); txt(n, x + 14, y + 38, 20, 700); txt(v, x + 14, y + 80, 28, 300); };
    card(36, 290, 'Sneha V.', '₹1,500'); card(224, 290, 'Meena S.', '₹1,800'); card(412, 290, 'Arun R.', '₹5,600');
    card(36, 430, 'Rahul M.', '₹3,200');
    // John D. travels New -> Contacted -> Won
    const k = ease(p * 1.6 - 0.2), k2 = ease(p * 1.6 - 0.9);
    const x = 36 + 188 * k + 188 * k2, y = 570 - 140 * (k2 > 0 ? k2 : 0);
    g.save(); g.shadowColor = 'rgba(15,122,74,.35)'; g.shadowBlur = 30 * u; g.shadowOffsetY = 12 * u; card(x, y - Math.sin(Math.PI * Math.min(1, p * 3.2 % 1.6)) * 0, 'John D.', '₹36,000', true); g.restore();
    if (k2 > 0.95) { txt('Won ✓', 488, 760, 22, 800, C.deep, 'center'); }
  },
  bot(p, t) {
    g.fillStyle = C.bg; g.fillRect(0, 0, W, H); header('New customer', 'Chatbot · replies 24×7');
    let y = 240; y += bubble(36, y, 200, ['Hi'], 0) + 24;
    const a = ease(p * 3 - 0.4); if (a > 0) { y += bubble(164, y + (1 - a) * 20, 400, ['Welcome to the shop! 👋', 'How can we help?'], 1, a) + 20; }
    const opts = ['🛍  Place a new order', '🔧  Service request', '💬  Talk to a person'];
    opts.forEach((o, i) => { const b = ease(p * 3 - 0.9 - i * 0.25); if (b <= 0) return; const on = i === 0 && p > 0.62; rr(164 * u, (y + (1 - b) * 16) * u, 400 * u, 62 * u, 31 * u); g.fillStyle = on ? C.green : C.white; g.fill(); g.strokeStyle = C.green; g.lineWidth = 3 * u; g.stroke(); txt(o, 364, y + 40 + (1 - b) * 16, 21, 700, on ? '#fff' : C.deep, 'center'); y += 76; });
    if (p > 0.72) { const c = ease((p - 0.72) * 5); g.save(); g.globalAlpha = c; rr(90 * u, (y + 20) * u, 420 * u, 60 * u, 30 * u); g.fillStyle = '#dff4e7'; g.fill(); txt('Handed to the Sales team ✓', 300, y + 58, 20, 700, C.deep, 'center'); g.restore(); }
  },
  remind(p, t) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#15342a'); gr.addColorStop(1, '#0b1914'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    statusBar(true);
    txt('Tuesday 14 October', 300, 190, 24, 600, '#cdeedb', 'center'); txt('10:58', 300, 330, 130, 300, '#fff', 'center');
    const a = ease(p * 2.4 - 0.3);
    g.save(); g.globalAlpha = a; const y = 420 + (1 - a) * -60;
    rr(30 * u, y * u, 540 * u, 170 * u, 30 * u); g.fillStyle = 'rgba(255,255,255,.92)'; g.fill();
    g.beginPath(); g.arc(84 * u, (y + 56) * u, 28 * u, 0, 7); g.fillStyle = C.green; g.fill(); txt('✓', 84, y + 66, 26, 800, '#fff', 'center');
    txt('ChatNest · now', 128, y + 48, 18, 700, C.mute); txt('Follow up: call back Priya K.', 128, y + 88, 24, 800); txt('Reminder · today 11:00 · ₹2,400 deal', 128, y + 124, 19, 400, C.mute);
    g.restore();
    if (p > 0.5) { const b = ease((p - 0.5) * 3); g.save(); g.globalAlpha = b; rr(30 * u, (610 + (1 - b) * -40) * u, 540 * u, 130 * u, 30 * u); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); txt('ChatNest · New lead', 80, 660 + (1 - b) * -40, 20, 700, C.mute); txt('Sneha V. from Instagram', 80, 700 + (1 - b) * -40, 24, 800); g.restore(); }
  }
};
function drawScreen(i, p, t) {
  g.save(); g.clearRect(0, 0, W, H);
  rr(0, 0, W, H, 70 * u); g.clip();
  SCREENS[CH[i].id](p, t);
  g.restore();
}

// ---------- 3D scene ----------
function cssColor(expr) { const el = document.createElement('i'); el.style.color = expr; el.style.display = 'none'; document.body.appendChild(el); const c = getComputedStyle(el).color; el.remove(); const m = c.match(/[\d.]+/g) || [0, 0, 0]; return new THREE.Color(+m[0] / 255, +m[1] / 255, +m[2] / 255); }
function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stage.classList.add('no3dshow'); });
  renderer.setPixelRatio(DPR); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const bgL = cssColor('var(--bg)').getHSL({ h: 0, s: 0, l: 0 }).l; const dark = bgL < 0.4;
  const neon = cssColor('var(--neon)');
  scene.add(new THREE.HemisphereLight(0xffffff, dark ? 0x0b1a14 : 0xc7d9cf, dark ? 0.9 : 1.2));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(4, 9, 7); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -6; key.shadow.camera.right = 6; key.shadow.camera.top = 8; key.shadow.camera.bottom = -4; key.shadow.radius = 8; scene.add(key);
  const rim = new THREE.PointLight(neon, 30, 20); rim.position.set(-5, 4, -3); scene.add(rim);
  const fill = new THREE.PointLight(0x62d6ff, 14, 20); fill.position.set(5, 2, 4); scene.add(fill);

  // round table / turntable
  const table = new THREE.Group(); scene.add(table);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.32, 96), new THREE.MeshPhysicalMaterial({ color: dark ? 0x1d2a2e : 0x4c5357, roughness: 0.35, metalness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.25 }));
  top.position.y = -0.16; top.receiveShadow = true; table.add(top);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.03, 8, 160), new THREE.MeshBasicMaterial({ color: neon, transparent: true, opacity: 0.8 })); edge.rotation.x = Math.PI / 2; edge.position.y = 0.0; table.add(edge);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.4, 3.5, 48), new THREE.MeshStandardMaterial({ color: dark ? 0x141d20 : 0x3c4246, roughness: 0.5 })); stem.position.y = -2.1; table.add(stem);

  // phone: rounded body, metal band, glass screen with the live canvas
  const phone = new THREE.Group(); scene.add(phone);
  const PW = 2.9, PH = 6.1, R = 0.48;
  const shp = new THREE.Shape(); const x0 = -PW / 2, y0 = -PH / 2;
  shp.moveTo(x0 + R, y0); shp.lineTo(x0 + PW - R, y0); shp.quadraticCurveTo(x0 + PW, y0, x0 + PW, y0 + R); shp.lineTo(x0 + PW, y0 + PH - R); shp.quadraticCurveTo(x0 + PW, y0 + PH, x0 + PW - R, y0 + PH); shp.lineTo(x0 + R, y0 + PH); shp.quadraticCurveTo(x0, y0 + PH, x0, y0 + PH - R); shp.lineTo(x0, y0 + R); shp.quadraticCurveTo(x0, y0, x0 + R, y0);
  const bodyG = new THREE.ExtrudeGeometry(shp, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 6, curveSegments: 24 }); bodyG.center();
  const body = new THREE.Mesh(bodyG, new THREE.MeshPhysicalMaterial({ color: 0x2b3236, metalness: 0.9, roughness: 0.28, clearcoat: 1 }));
  body.castShadow = true; phone.add(body);
  const tex = new THREE.CanvasTexture(sc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(PW * 0.93, PW * 0.93 * H / W), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  screen.position.z = 0.201; phone.add(screen);
  const glare = new THREE.Mesh(new THREE.PlaneGeometry(PW * 0.93, PH * 0.95), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { s: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'uniform float s; varying vec2 v; void main(){ float d=abs(v.x+v.y*0.5-s); gl_FragColor=vec4(1.0,1.0,1.0,smoothstep(0.18,0.0,d)*0.18); }' }));
  glare.position.z = 0.205; phone.add(glare);
  [1.1, 1.75].forEach(y => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.08), body.material); b.position.set(-PW / 2 - 0.08, y, 0); phone.add(b); });
  phone.position.y = PH / 2 + 0.06;
  // contact shadow
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); return c; })()), transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.01; scene.add(sh);

  // the ChatNest bubble character
  const mascot = new THREE.Group(); scene.add(mascot);
  const M = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, ...o });
  const ms = new THREE.Shape(); ms.absarc(0, 0, 1.6, Math.PI * 1.32, Math.PI * 1.32 + Math.PI * 2 - 0.5, false); ms.lineTo(-1.75, -1.85); ms.closePath();
  const mg = new THREE.ExtrudeGeometry(ms, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.15, bevelSegments: 8, curveSegments: 48 }); mg.center();
  const mbody = new THREE.Mesh(mg, M(0x25c76a, { emissive: 0x25c76a, emissiveIntensity: dark ? 0.15 : 0.03 })); mbody.castShadow = true; mascot.add(mbody);
  const eyes = [[-0.55, 0.32, 0xffffff], [0, 0.44, 0xffffff], [0.55, 0.32, 0xff7a59]].map(([x, y, c]) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.27, 32, 24), M(c)); e.scale.set(1, 1.28, 0.9); e.position.set(x, y, 0.45); e.userData.y = y; mascot.add(e); return e; });
  const arc = []; for (let i = 0; i <= 30; i++) { const a = THREE.MathUtils.lerp(Math.PI * 1.12, Math.PI * 1.88, i / 30); arc.push(new THREE.Vector3(Math.cos(a) * 0.95, 0.12 + Math.sin(a) * 0.75, 0.46)); }
  mascot.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 60, 0.11, 12, false), M(0x063b30)));
  mascot.scale.setScalar(0.46);
  // speech bubble that pops up when you point at the character
  const sayC = document.createElement('canvas'); sayC.width = 512; sayC.height = 200;
  const sayT = new THREE.CanvasTexture(sayC); sayT.colorSpace = THREE.SRGBColorSpace;
  const say = new THREE.Sprite(new THREE.SpriteMaterial({ map: sayT, transparent: true, depthTest: false, toneMapped: false }));
  say.renderOrder = 10; say.scale.set(2.6, 1.02, 1); say.material.opacity = 0; scene.add(say);
  const LINES = ['Hi! 👋', 'I keep your chats!', 'Tap a step below', 'Try the live demo', 'Hehe, that tickles!'];
  let lineI = 0;
  const drawSay = str => { const x = sayC.getContext('2d'); x.clearRect(0, 0, 512, 200); x.fillStyle = '#ffffff'; x.strokeStyle = '#25c76a'; x.lineWidth = 8;
    x.beginPath(); const r = 60; x.moveTo(20 + r, 14); x.arcTo(492, 14, 492, 150, r); x.arcTo(492, 150, 20, 150, r); x.lineTo(150, 150); x.lineTo(110, 192); x.lineTo(116, 150); x.arcTo(20, 150, 20, 14, r); x.arcTo(20, 14, 492, 14, r); x.closePath(); x.fill(); x.stroke();
    x.font = `800 56px ${FONT}`; x.fillStyle = '#122f23'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(str, 256, 84); sayT.needsUpdate = true; };
  drawSay(LINES[0]);
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9);
  let mHover = 0, mhv = 0, wasHover = false, hopT = 9, spinT = 9, sayT0 = -9, gaze = { x: 0, y: 0 };

  // camera and mascot choreography per chapter
  const SHOT = [
    { cam: [0.0, 4.6, 14.5], look: [0, 3.2, 0], ry: 0.0, mas: [2.75, 1.0, 0.6], mr: -0.5 },
    { cam: [-3.5, 4.2, 12.5], look: [0, 3.3, 0], ry: 0.32, mas: [2.6, 0.9, 0.5], mr: -0.6 },
    { cam: [2.8, 3.9, 12.6], look: [0, 3.3, 0], ry: -0.28, mas: [-2.65, 1.0, 0.5], mr: 0.6 },
    { cam: [0.0, 4.7, 12.8], look: [0, 3.3, 0], ry: 0.12, mas: [2.45, 6.0, -0.5], mr: -0.7 },
    { cam: [-2.8, 5.6, 12.0], look: [0, 3.1, 0], ry: 0.38, mas: [2.7, 0.9, 0.6], mr: -0.6 },
    { cam: [3.2, 4.0, 12.5], look: [0, 3.2, 0], ry: -0.34, mas: [-2.75, 1.0, 0.6], mr: 0.5 },
    { cam: [0.0, 4.3, 13.5], look: [0, 3.2, 0], ry: 0.0, mas: [-2.45, 6.2, -0.5], mr: 0.7 }
  ];
  const V = (a) => new THREE.Vector3(...a);
  const camPos = V(SHOT[0].cam), camLook = V(SHOT[0].look), masPos = V(SHOT[0].mas);
  let chapter = 0, chT = 0, auto = true, dragRy = 0, dragV = 0, dragging = false, px = 0, last = performance.now();
  const chips = [...stage.querySelectorAll('[data-ch]')];
  const cap = stage.querySelector('.showcap');
  const bar = stage.querySelector('.showbar i');
  const setChapter = i => { chapter = (i + CH.length) % CH.length; chT = 0; chips.forEach((c, k) => c.classList.toggle('on', k === chapter)); cap.querySelector('b').textContent = CH[chapter].title; cap.querySelector('span').textContent = CH[chapter].text; cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in'); };
  chips.forEach((c, k) => c.addEventListener('click', () => { auto = true; setChapter(k); }));
  stage.querySelector('.showprev')?.addEventListener('click', () => setChapter(chapter - 1));
  stage.querySelector('.shownext')?.addEventListener('click', () => setChapter(chapter + 1));
  const hitMascot = () => { ray.setFromCamera(ndc, camera); return ray.intersectObject(mascot, true).length > 0; };
  canvas.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); mHover = hitMascot() ? 1 : 0; canvas.style.cursor = mHover ? 'pointer' : (dragging ? 'grabbing' : 'grab');
    if (mHover && !wasHover) { hopT = 0; sayT0 = performance.now() / 1000; drawSay(LINES[lineI]); lineI = (lineI + 1) % LINES.length; }
    wasHover = !!mHover; });
  canvas.addEventListener('pointerleave', () => { ndc.set(9, 9); mHover = 0; wasHover = false; });
  canvas.addEventListener('click', () => { if (!hitMascot() && !mHover) return; spinT = 0; hopT = 0; drawSay(LINES[lineI]); lineI = (lineI + 1) % LINES.length; sayT0 = performance.now() / 1000; });
  canvas.addEventListener('pointerdown', e => { if (hitMascot() || mHover) return; dragging = true; px = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('pointermove', e => { if (!dragging) return; dragV = (e.clientX - px) * 0.008; dragRy += dragV; px = e.clientX; });
  setChapter(0);

  const fit = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; if (canvas.width !== Math.round(w * DPR) || canvas.height !== Math.round(h * DPR)) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } };
  let on = false, raf = 0, t0 = performance.now();
  const frame = now => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = (now - t0) / 1000;
    fit();
    if (auto && !calm) { chT += dt; if (chT > DUR) setChapter(chapter + 1); }
    const p = calm ? 0.95 : Math.min(1, chT / DUR);
    if (bar) bar.style.transform = `scaleX(${p})`;
    drawScreen(chapter, calm ? 1 : Math.min(1, chT / (DUR * 0.85)), t); tex.needsUpdate = true;
    const s = SHOT[chapter];
    const narrow = camera.aspect < 0.9;
    const zoom = narrow ? 1.45 : camera.aspect < 1.3 ? 1.15 : 1;
    camPos.lerp(V(s.cam).multiplyScalar(1).setZ(s.cam[2] * zoom).setX(s.cam[0] * (narrow ? 0.5 : 1)), 0.03);
    camLook.lerp(V(s.look), 0.04);
    camera.position.copy(camPos); camera.position.x += Math.sin(t * 0.25) * 0.4; camera.lookAt(camLook);
    if (!dragging) { dragV *= 0.93; dragRy += dragV; dragRy *= 0.985; }
    const targetRy = s.ry + Math.sin(t * 0.5) * 0.06;
    phone.rotation.y += (targetRy + dragRy - phone.rotation.y) * 0.06;
    phone.rotation.x = -0.04 + Math.sin(t * 0.7) * 0.015;
    table.rotation.y = phone.rotation.y * 0.6;
    glare.material.uniforms.s.value = ((t * 0.18) % 1.6) - 0.3;
    // mascot flies to its spot for each chapter, bobs and peeks
    const mp = V(s.mas); if (narrow) mp.x *= 0.78;
    masPos.lerp(mp, 0.045);
    mhv += (mHover - mhv) * 0.15; hopT += dt; spinT += dt;
    // look at the pointer while it is over the stage
    const over = Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1;
    gaze.x += ((over ? ndc.x : 0) - gaze.x) * 0.08; gaze.y += ((over ? ndc.y : 0) - gaze.y) * 0.08;
    const hop = hopT < 0.6 ? Math.sin((hopT / 0.6) * Math.PI) : 0;
    const squash = hopT < 0.6 ? 1 + 0.18 * Math.sin((hopT / 0.6) * Math.PI * 2) : 1;
    const spin = spinT < 0.8 ? ease(spinT / 0.8) * Math.PI * 2 : 0;
    mascot.position.copy(masPos); mascot.position.y += Math.sin(t * 2.1) * 0.12 + hop * 0.9;
    mascot.rotation.y = s.mr + Math.sin(t * 1.3) * 0.25 * (1 - mhv) + gaze.x * 0.9 + spin;
    mascot.rotation.x = -gaze.y * 0.45;
    mascot.rotation.z = Math.sin(t * (2.4 + mhv * 10)) * (0.08 + mhv * 0.12);
    const base = narrow ? 0.36 : 0.46; mascot.scale.set(base * (1 + mhv * 0.15) / Math.sqrt(squash), base * (1 + mhv * 0.15) * squash, base * (1 + mhv * 0.15));
    eyes.forEach((e, k) => { const blink = !mHover && Math.sin(t * 1.7 + k) > 0.985 ? 0.15 : 1; e.scale.set(1 + mhv * 0.25, 1.28 * blink * (1 + mhv * 0.3), 0.9); e.position.y = e.userData.y + Math.max(0, Math.sin(t * (3 + mhv * 6) - k * 0.6)) * (0.06 + mhv * 0.12); e.position.x = [-0.55, 0, 0.55][k] + gaze.x * 0.12; });
    const sa = (performance.now() / 1000 - sayT0), vis = mHover || sa < 2.2 ? 1 : 0;
    say.material.opacity += (vis - say.material.opacity) * 0.2;
    say.position.set(mascot.position.x + 0.9, mascot.position.y + 1.35 + (1 - say.material.opacity) * -0.3, mascot.position.z + 0.3);
    say.scale.set(2.6 * (0.7 + 0.3 * say.material.opacity), 1.02 * (0.7 + 0.3 * say.material.opacity), 1);
    renderer.render(scene, camera);
    if (on) raf = requestAnimationFrame(frame);
  };
  const go = () => { if (!on && !document.hidden) { on = true; last = performance.now(); raf = requestAnimationFrame(frame); } };
  const stop = () => { on = false; cancelAnimationFrame(raf); };
  if (calm) { frame(performance.now()); return; }
  new IntersectionObserver(es => (es[0].isIntersecting ? go() : stop()), { threshold: 0.05 }).observe(stage);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : go()));
}
if (canvas) {
  document.fonts?.ready.then(start).catch(start);
}
