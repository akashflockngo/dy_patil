/* =====================================================================
   D Y Patil University Pune — cinematic campus film (Three.js r149)
   One WebGL stage, four sets, seven scroll-driven chapters:
   0 Arrival · 1 Gates open · 2 Campus · 3 Classroom · 4 Library
   5 Stadium · 6 Convocation (night)
   ===================================================================== */
(function () {
  'use strict';
  const T = window.THREE;
  if (!T) { window.CampusFilm = null; return; }
  if (T.ColorManagement) T.ColorManagement.legacyMode = false;

  const isMobile = matchMedia('(max-width: 860px)').matches;
  const N = 7;

  /* ------------------------------------------------------------ helpers */
  const rand = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, t) => { t = clamp((t - a) / (b - a)); return t * t * (3 - 2 * t); };
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

  let renderer, scene, camera, sky, skyU, stars, cloudMat, hemi, sun, points = [];
  const SETS = {};
  const nightMats = [];   // building window materials (emissive at night)
  const lampMats = [];    // lamp bulbs
  const matCache = {};
  const npcs = { campus: [], classroom: [], library: [], sports: [] };
  const labels = [];
  let hero, gate = {}, grads = [], caps = [], gradGroup, banner, fountains = [], fw, dust, flyBooks = [], specialBook, ball, players = [], runners = [], prof;
  let fadeEl, labelsEl, onLabel = () => {};
  let curSet = null, targetP = 0, P = 0, time = 0, active = true, mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  let currentChapter = 0, chapterListeners = [];

  function M(color, o) { return new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.85, metalness: 0 }, o || {})); }
  function mat(color) { return matCache[color] || (matCache[color] = M(color)); }
  function mesh(geo, m, x, y, z, parent, cast = true) {
    const o = new T.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0);
    o.castShadow = cast; o.receiveShadow = true; if (parent) parent.add(o); return o;
  }
  function box(w, h, d, m, x, y, z, parent, cast) { return mesh(new T.BoxGeometry(w, h, d), m, x, y, z, parent, cast); }
  function cyl(rt, rb, h, m, x, y, z, parent, seg = 16) { return mesh(new T.CylinderGeometry(rt, rb, h, seg), m, x, y, z, parent); }
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t;
  }
  function fitFont(x, text, weight, size, family, maxW) {
    do { x.font = `${weight} ${size}px ${family}`; size -= 2; } while (x.measureText(text).width > maxW && size > 10);
  }
  function textTex(lines, o) {
    o = Object.assign({ w: 1024, h: 256, bg: '#0b1a3d', fg: '#f2b632', fg2: '#ffffff', border: '#f2b632', size: 96, sub: 40 }, o || {});
    return canvasTex(o.w, o.h, (x, W, H) => {
      if (o.bg) { x.fillStyle = o.bg; x.fillRect(0, 0, W, H); }
      if (o.border) { x.strokeStyle = o.border; x.lineWidth = 6; x.strokeRect(16, 16, W - 32, H - 32); }
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = o.fg;
      if (lines.length === 1) { fitFont(x, lines[0], 700, o.size, 'Cinzel, Georgia, serif', W * 0.88); x.fillText(lines[0], W / 2, H / 2 + 4); }
      else {
        fitFont(x, lines[0], 700, o.size, 'Cinzel, Georgia, serif', W * 0.88); x.fillText(lines[0], W / 2, H * 0.42);
        x.fillStyle = o.fg2; fitFont(x, lines[1], 500, o.sub, 'Inter, Arial, sans-serif', W * 0.85); x.fillText(lines[1], W / 2, H * 0.76);
      }
    });
  }
  function dotTexture() {
    return canvasTex(64, 64, (x) => {
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    });
  }

  /* ------------------------------------------------------------ facades */
  function facade(cols, rows, s) {
    const W = 512, H = 512, cw = W / cols, rh = H / rows;
    const rects = [];
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++)
      rects.push([c * cw + cw * 0.15, r * rh + rh * 0.2, cw * 0.7, rh * 0.58, Math.random() < 0.72]);
    const map = canvasTex(W, H, (x) => {
      x.fillStyle = s.wall; x.fillRect(0, 0, W, H);
      x.fillStyle = s.band; for (let r = 0; r < rows; r++) x.fillRect(0, r * rh + rh - 6, W, 6);
      rects.forEach(([px, py, pw, ph]) => {
        x.fillStyle = s.frame; x.fillRect(px - 3, py - 3, pw + 6, ph + 6);
        const g = x.createLinearGradient(px, py, px + pw, py + ph);
        g.addColorStop(0, s.glass); g.addColorStop(0.55, s.glass2); g.addColorStop(1, s.glass);
        x.fillStyle = g; x.fillRect(px, py, pw, ph);
        x.fillStyle = s.frame; x.fillRect(px + pw / 2 - 1.5, py, 3, ph);
      });
    });
    const emap = canvasTex(W, H, (x) => {
      x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
      rects.forEach(([px, py, pw, ph, lit]) => { if (lit) { x.fillStyle = pick(['#ffcf7d', '#ffe2a8', '#fff0cf', '#ffd890']); x.fillRect(px, py, pw, ph); } });
    });
    return { map, emap };
  }
  const STYLE_STONE = { wall: '#efe4cf', band: '#d3c09b', frame: '#5c4c3a', glass: '#2f5b8c', glass2: '#9cc6ea', trim: '#c4ae84' };
  const STYLE_BRICK = { wall: '#c78267', band: '#a9654f', frame: '#3f3129', glass: '#2c4f73', glass2: '#94b8d8', trim: '#8f5b48' };
  const STYLE_MODERN = { wall: '#dfe4ea', band: '#b9c2cc', frame: '#2d3440', glass: '#1f4b78', glass2: '#7fb2df', trim: '#9aa5b2' };

  function building(o) {
    const g = new T.Group(); g.position.set(o.x, 0, o.z); g.rotation.y = o.ry || 0; o.parent.add(g);
    const s = o.style || STYLE_STONE;
    const fr = facade(Math.max(2, Math.round(o.w / 3.4)), o.floors, s);
    const sd = facade(Math.max(2, Math.round(o.d / 3.4)), o.floors, s);
    const mk = (f) => { const m = new T.MeshStandardMaterial({ map: f.map, emissiveMap: f.emap, emissive: new T.Color('#ffffff'), emissiveIntensity: 0, roughness: 0.75 }); nightMats.push(m); return m; };
    const front = mk(fr), side = mk(sd), roof = mat('#8f8a7e');
    const body = new T.Mesh(new T.BoxGeometry(o.w, o.h, o.d), [side, side, roof, roof, front, front]);
    body.position.y = o.h / 2 + 0.6; body.castShadow = body.receiveShadow = true; g.add(body);
    box(o.w + 0.6, 0.7, o.d + 0.6, mat(s.trim), 0, o.h + 0.95, 0, g);
    box(o.w + 0.9, 0.6, o.d + 0.9, mat('#7d7466'), 0, 0.3, 0, g);
    return g;
  }

  /* ------------------------------------------------------------ people */
  const GEO = {};
  function initGeo() {
    GEO.torso = new T.CapsuleGeometry(0.22, 0.4, 4, 10);
    GEO.head = new T.SphereGeometry(0.2, 16, 12);
    GEO.hair = new T.SphereGeometry(0.215, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
    GEO.leg = new T.CapsuleGeometry(0.085, 0.7, 4, 8);
    GEO.arm = new T.CapsuleGeometry(0.065, 0.52, 4, 8);
    GEO.hand = new T.SphereGeometry(0.075, 8, 6);
    GEO.bag = new T.BoxGeometry(0.38, 0.44, 0.18);
    GEO.stole = new T.BoxGeometry(0.09, 0.62, 0.03);
    GEO.capTop = new T.BoxGeometry(0.56, 0.04, 0.56);
    GEO.capBase = new T.CylinderGeometry(0.17, 0.19, 0.13, 12);
    GEO.tassel = new T.BoxGeometry(0.03, 0.22, 0.03);
  }
  const SKINS = ['#8d5a3b', '#a8714c', '#c58c62', '#d9a27b', '#7a4a2e'];
  const HAIRS = ['#120c08', '#1f140d', '#2d1c12', '#3a2416'];
  const SHIRTS = ['#e8e6df', '#1f5fbf', '#c0392b', '#2e8b57', '#f2b632', '#6a4c93', '#ff7f50', '#20b2aa', '#ffffff', '#34495e', '#d35470', '#4a90d9'];
  const PANTS = ['#1d2435', '#2b3a55', '#3b2f2f', '#4b4b4b', '#23395b', '#1c1c1c', '#5a4632'];

  function person(o) {
    o = o || {};
    const root = new T.Group(), rig = new T.Group(); root.add(rig);
    const mShirt = mat(o.shirt || pick(SHIRTS)), mPants = mat(o.pants || pick(PANTS));
    const mSkin = mat(o.skin || pick(SKINS)), mHair = mat(o.hair || pick(HAIRS));
    const torso = mesh(GEO.torso, mShirt, 0, 1.38, 0, rig);
    const head = new T.Group(); head.position.set(0, 1.92, 0); rig.add(head);
    mesh(GEO.head, mSkin, 0, 0.06, 0, head); mesh(GEO.hair, mHair, 0, 0.09, -0.012, head);
    const limb = (gx, gy, geo, m, off) => { const g = new T.Group(); g.position.set(gx, gy, 0); rig.add(g); const me = mesh(geo, m, 0, off, 0, g); return [g, me]; };
    const [legL, legLm] = limb(-0.12, 0.98, GEO.leg, mPants, -0.48);
    const [legR, legRm] = limb(0.12, 0.98, GEO.leg, mPants, -0.48);
    const [armL, armLm] = limb(-0.3, 1.68, GEO.arm, mShirt, -0.32);
    const [armR, armRm] = limb(0.3, 1.68, GEO.arm, mShirt, -0.32);
    mesh(GEO.hand, mSkin, 0, -0.64, 0, armL); mesh(GEO.hand, mSkin, 0, -0.64, 0, armR);
    armL.rotation.z = -0.08; armR.rotation.z = 0.08;
    let bag = null; if (o.bag) bag = mesh(GEO.bag, mat(o.bag), 0, 1.42, -0.25, rig);
    const stoles = [];
    if (o.stole) { stoles.push(mesh(GEO.stole, mat('#f2b632'), -0.1, 1.45, 0.2, rig), mesh(GEO.stole, mat('#f2b632'), 0.1, 1.45, 0.2, rig)); }
    const p = { root, rig, head, legL, legR, armL, armR, bag, stoles, amp: 0, cloth: { torso, armLm, armRm, legLm, legRm }, base: { mShirt, mPants } };
    if (o.scale) root.scale.setScalar(o.scale);
    return p;
  }
  function setGown(p, on) {
    const g = mat('#10131d');
    const c = p.cloth;
    c.torso.material = c.armLm.material = c.armRm.material = on ? g : p.base.mShirt;
    c.legLm.material = c.legRm.material = on ? g : p.base.mPants;
    if (p.bag) p.bag.visible = !on;
    p.stoles.forEach((s) => (s.visible = on));
  }
  function walkPose(p, phase, amp, run) {
    const s = Math.sin(phase);
    p.legL.rotation.x = s * amp; p.legR.rotation.x = -s * amp;
    p.armL.rotation.x = -s * amp * 0.9 - (run ? 0.5 : 0); p.armR.rotation.x = s * amp * 0.9 - (run ? 0.5 : 0);
    p.rig.position.y = Math.abs(Math.cos(phase)) * amp * 0.09;
    p.rig.rotation.x = run ? 0.16 * clamp(amp / 0.9) : 0;
    p.head.rotation.x = 0;
  }
  function sitPose(p, k) {
    p.legL.rotation.x = p.legR.rotation.x = -1.45 * k;
    p.rig.position.y = -0.5 * k; p.rig.rotation.x = 0;
  }
  function faceTo(p, ry, f = 0.18) {
    let d = ry - p.root.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    p.root.rotation.y += d * f;
  }

  /* ------------------------------------------------------------ props */
  const treeData = [];
  function tree(x, z, s) { treeData.push([x, z, s || rand(0.8, 1.35)]); }
  function buildTrees(parent) {
    const n = treeData.length;
    const trunk = new T.InstancedMesh(new T.CylinderGeometry(0.22, 0.32, 3, 6), mat('#5a3d27'), n);
    const fa = new T.InstancedMesh(new T.IcosahedronGeometry(1.9, 0), new T.MeshStandardMaterial({ color: '#3f7d34', flatShading: true, roughness: 0.9 }), n);
    const fb = new T.InstancedMesh(new T.IcosahedronGeometry(1.4, 0), new T.MeshStandardMaterial({ color: '#5a9a3c', flatShading: true, roughness: 0.9 }), n);
    const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), sc = new T.Vector3(), ps = new T.Vector3();
    treeData.forEach(([x, z, s], i) => {
      e.set(0, rand(0, 6), 0); q.setFromEuler(e);
      m.compose(ps.set(x, 1.5 * s, z), q, sc.set(s, s, s)); trunk.setMatrixAt(i, m);
      m.compose(ps.set(x, 4.2 * s, z), q, sc.set(s * rand(0.9, 1.2), s * rand(1, 1.3), s * rand(0.9, 1.2))); fa.setMatrixAt(i, m);
      m.compose(ps.set(x + 0.3 * s, 5.6 * s, z - 0.2 * s), q, sc.set(s, s, s)); fb.setMatrixAt(i, m);
    });
    [trunk, fa, fb].forEach((im) => { im.castShadow = true; im.receiveShadow = true; parent.add(im); });
  }
  function lamp(x, z, parent, h = 5) {
    const g = new T.Group(); g.position.set(x, 0, z); parent.add(g);
    cyl(0.08, 0.12, h, mat('#2a2f3a'), 0, h / 2, 0, g, 8);
    box(0.9, 0.08, 0.08, mat('#2a2f3a'), 0.4, h - 0.1, 0, g);
    const bm = new T.MeshStandardMaterial({ color: '#fff3d6', emissive: new T.Color('#ffd28a'), emissiveIntensity: 0.4 });
    lampMats.push(bm);
    mesh(new T.SphereGeometry(0.22, 12, 8), bm, 0.8, h - 0.3, 0, g, false);
    return g;
  }
  function bench(x, z, ry, parent) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
    box(2, 0.1, 0.6, mat('#7a5533'), 0, 0.5, 0, g); box(2, 0.5, 0.08, mat('#7a5533'), 0, 0.85, -0.28, g);
    box(0.1, 0.5, 0.5, mat('#2a2f3a'), -0.85, 0.25, 0, g); box(0.1, 0.5, 0.5, mat('#2a2f3a'), 0.85, 0.25, 0, g);
  }
  function desk(x, z, parent) {
    const g = new T.Group(); g.position.set(x, 0, z); parent.add(g);
    box(1.5, 0.07, 0.7, mat('#a0703f'), 0, 0.78, 0, g);
    box(0.06, 0.75, 0.6, mat('#3a3f4a'), -0.68, 0.38, 0, g); box(0.06, 0.75, 0.6, mat('#3a3f4a'), 0.68, 0.38, 0, g);
    // chair
    box(0.55, 0.06, 0.5, mat('#28324a'), 0, 0.46, 0.85, g); box(0.55, 0.55, 0.06, mat('#28324a'), 0, 0.76, 1.1, g);
    box(0.06, 0.45, 0.06, mat('#3a3f4a'), 0, 0.22, 0.85, g);
    // book / laptop
    if (Math.random() < 0.6) box(0.4, 0.03, 0.3, mat(pick(['#f2f2f2', '#c9d7ee', '#ffe9b0'])), rand(-0.3, 0.3), 0.83, 0.05, g);
    else { box(0.42, 0.02, 0.3, mat('#9aa3b2'), 0.1, 0.83, 0.05, g); const s = box(0.42, 0.28, 0.02, new T.MeshStandardMaterial({ color: '#111', emissive: '#6fa8ff', emissiveIntensity: 0.6 }), 0.1, 0.97, -0.1, g); s.rotation.x = -0.2; }
    return g;
  }
  function walker(set, a, b, speed, opts) {
    const p = person(Object.assign({ bag: Math.random() < 0.5 ? pick(['#b3261e', '#1b3c73', '#2f2f2f', '#7b5a2a']) : null }, opts));
    SETS[set].add(p.root);
    const n = { p, a, b, speed: speed || rand(1.1, 1.6), u: Math.random(), dir: Math.random() < 0.5 ? 1 : -1, phase: rand(0, 6) };
    npcs[set].push(n); return n;
  }
  function updateWalkers(list, dt) {
    list.forEach((n) => {
      const len = Math.hypot(n.b[0] - n.a[0], n.b[1] - n.a[1]);
      n.u += (n.dir * n.speed * dt) / len;
      if (n.u > 1) { n.u = 1; n.dir = -1; } if (n.u < 0) { n.u = 0; n.dir = 1; }
      const x = lerp(n.a[0], n.b[0], n.u), z = lerp(n.a[1], n.b[1], n.u);
      n.p.root.position.set(x, 0, z);
      faceTo(n.p, Math.atan2((n.b[0] - n.a[0]) * n.dir, (n.b[1] - n.a[1]) * n.dir), 0.12);
      n.phase += n.speed * dt * 3.2;
      walkPose(n.p, n.phase, 0.55);
    });
  }

  /* ============================================================ SKY */
  function buildSky() {
    skyU = { top: { value: new T.Color('#2b5fa8') }, bottom: { value: new T.Color('#f6d6a8') } };
    sky = new T.Group(); scene.add(sky);
    sky.add(new T.Mesh(new T.SphereGeometry(600, 32, 16), new T.ShaderMaterial({
      uniforms: skyU, side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y*1.6+0.12,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, pow(h,0.75)),1.0);\n#include <encodings_fragment>\n}'
    })));
    // stars
    const sg = new T.BufferGeometry(), sp = [];
    for (let i = 0; i < 1500; i++) {
      const th = rand(0, Math.PI * 2), ph = Math.acos(rand(0.05, 1)), r = 520;
      sp.push(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th));
    }
    sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    stars = new T.Points(sg, new T.PointsMaterial({ size: 2.2, sizeAttenuation: false, color: '#ffffff', transparent: true, opacity: 0, fog: false, depthWrite: false }));
    sky.add(stars);
    // clouds
    cloudMat = new T.MeshLambertMaterial({ color: '#ffffff', emissive: new T.Color('#c9d4e6'), emissiveIntensity: 0.75, transparent: true, opacity: 0.95, fog: false });
    for (let i = 0; i < 14; i++) {
      const c = new T.Group(), a = rand(0, Math.PI * 2), r = rand(260, 380);
      c.position.set(Math.cos(a) * r, rand(70, 130), Math.sin(a) * r);
      for (let k = 0; k < 6; k++) { const m = new T.Mesh(new T.IcosahedronGeometry(rand(8, 16), 2), cloudMat); m.position.set(rand(-18, 18), rand(-3, 4), rand(-8, 8)); m.scale.y = 0.55; c.add(m); }
      c.userData.speed = rand(0.01, 0.03); c.userData.a = a; c.userData.r = r; sky.add(c);
    }
  }

  /* ============================================================ CAMPUS (gate + grounds) */
  function buildCampus() {
    const S = SETS.campus;
    // ground
    const grassTex = canvasTex(256, 256, (x) => {
      x.fillStyle = '#5d8c3d'; x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 3000; i++) { x.fillStyle = pick(['#527f35', '#6a9a46', '#4d7a31', '#73a24d']); x.fillRect(rand(0, 256), rand(0, 256), 2, rand(2, 5)); }
    });
    grassTex.wrapS = grassTex.wrapT = T.RepeatWrapping; grassTex.repeat.set(90, 90);
    const ground = mesh(new T.PlaneGeometry(800, 800), new T.MeshStandardMaterial({ map: grassTex, roughness: 1 }), 0, 0, -60, S, false);
    ground.rotation.x = -Math.PI / 2;
    // hills on the horizon
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, r = rand(300, 360);
      const h = mesh(new T.ConeGeometry(rand(60, 110), rand(40, 80), 7), new T.MeshStandardMaterial({ color: pick(['#4f6f45', '#5b7b4c', '#465f40']), flatShading: true, roughness: 1 }), Math.cos(a) * r, 0, Math.sin(a) * r - 60, S, false);
      h.position.y = h.geometry.parameters.height / 2 - 6;
    }
    const asphalt = mat('#3b3e45'), stoneP = mat('#cfc4ae'), kerb = mat('#e6e1d6');
    box(14, 0.06, 100, asphalt, 0, 0.03, 50, S, false);
    for (let z = 4; z < 100; z += 6) box(0.25, 0.07, 2.6, mat('#f4f1e8'), 0, 0.04, z, S, false);
    box(2.4, 0.15, 100, kerb, -8.2, 0.07, 50, S, false); box(2.4, 0.15, 100, kerb, 8.2, 0.07, 50, S, false);
    // inner paths & plaza
    box(9, 0.08, 72, stoneP, 0, 0.04, -36, S, false);
    box(84, 0.08, 6, stoneP, 0, 0.045, -32, S, false);
    const plaza = cyl(17, 17, 0.09, mat('#d9cfba'), 0, 0.05, -32, S, 48); plaza.castShadow = false;
    box(30, 0.1, 9, stoneP, 0, 0.05, -70, S, false);

    /* ---------- GATE ---------- */
    const G = new T.Group(); S.add(G);
    const stone = M('#d8c6a2', { roughness: 0.9 }), navy = M('#0d1d42', { roughness: 0.6 });
    const iron = M('#1a2030', { metalness: 0.75, roughness: 0.35 }), gold = M('#c9a227', { metalness: 0.85, roughness: 0.3 });
    [-8.1, 8.1].forEach((x) => {
      box(2.6, 13, 2.6, stone, x, 6.5, 0, G);
      box(3.1, 0.5, 3.1, navy, x, 13.25, 0, G);
      box(2.9, 0.4, 2.9, stone, x, 0.2, 0, G);
      for (let y = 2; y < 12; y += 2) box(2.66, 0.12, 2.66, mat('#c2ad86'), x, y, 0, G, false);
      const lm = new T.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffc35a', emissiveIntensity: 0.8 }); lampMats.push(lm);
      mesh(new T.SphereGeometry(0.45, 16, 12), lm, x, 14, 0, G, false);
      cyl(0.5, 0.6, 0.3, gold, x, 13.6, 0, G);
    });
    box(13.6, 2.6, 1.5, navy, 0, 10.5, 0, G);
    box(14.2, 0.3, 1.7, gold, 0, 11.9, 0, G); box(14.2, 0.3, 1.7, gold, 0, 9.1, 0, G);
    const signTex = textTex(['D Y PATIL UNIVERSITY', 'PUNE  ·  AMBI  ·  KNOWLEDGE IS SUPREME'], { w: 1400, h: 260, bg: '#0d1d42', size: 110, sub: 42 });
    const sm = new T.MeshStandardMaterial({ map: signTex, emissive: '#ffffff', emissiveMap: signTex, emissiveIntensity: 0.35, roughness: 0.5 });
    lampMats.push(sm);
    const s1 = mesh(new T.PlaneGeometry(13, 2.4), sm, 0, 10.5, 0.77, G, false);
    const s2 = s1.clone(); s2.position.z = -0.77; s2.rotation.y = Math.PI; G.add(s2);
    // crest on top
    const crest = mesh(new T.CylinderGeometry(1.3, 1.3, 0.3, 32), gold, 0, 13, 0, G); crest.rotation.x = Math.PI / 2;
    mesh(new T.ConeGeometry(0.9, 1.2, 3), navy, 0, 13, 0.2, G);
    // door leaves
    function leaf(sign) {
      const pivot = new T.Group(); pivot.position.set(-6.8 * sign, 0, 0); G.add(pivot);
      const inner = new T.Group(); inner.scale.x = sign; pivot.add(inner);
      box(6.8, 0.24, 0.18, iron, 3.4, 7, 0, inner); box(6.8, 0.24, 0.18, iron, 3.4, 0.45, 0, inner); box(6.8, 0.16, 0.14, gold, 3.4, 3.6, 0, inner);
      box(0.24, 7, 0.2, iron, 0.12, 3.6, 0, inner); box(0.24, 7, 0.2, iron, 6.68, 3.6, 0, inner);
      const barG = new T.CylinderGeometry(0.045, 0.045, 6.6, 6), tipG = new T.ConeGeometry(0.1, 0.35, 6);
      for (let i = 1; i <= 13; i++) { mesh(barG, iron, i * 0.485, 3.7, 0, inner); mesh(tipG, gold, i * 0.485, 7.3, 0, inner); }
      const ring = mesh(new T.TorusGeometry(1.05, 0.08, 8, 32), gold, 3.4, 3.6, 0, inner);
      const ring2 = mesh(new T.TorusGeometry(0.6, 0.06, 8, 24), gold, 3.4, 3.6, 0, inner);
      ring.rotation.y = ring2.rotation.y = 0;
      return pivot;
    }
    gate.left = leaf(1); gate.right = leaf(-1);
    // compound walls
    [-1, 1].forEach((sg) => {
      box(56, 3.2, 0.8, stone, sg * (9.4 + 28), 1.6, 0, S);
      box(56, 0.25, 1.1, navy, sg * (9.4 + 28), 3.3, 0, S, false);
      for (let k = 0; k < 9; k++) box(1.2, 3.8, 1.2, stone, sg * (12 + k * 6.4), 1.9, 0, S);
      // guard booth
    });
    const booth = new T.Group(); booth.position.set(14, 0, 5); S.add(booth);
    box(3.4, 3, 3, M('#efe4cf'), 0, 1.5, 0, booth); box(4, 0.3, 3.6, navy, 0, 3.15, 0, booth);
    box(2.2, 1, 0.05, new T.MeshStandardMaterial({ color: '#8fb9e0', emissive: '#ffd28a', emissiveIntensity: 0.2 }), 0, 1.9, 1.52, booth);
    // admissions billboard
    const bb = new T.Group(); bb.position.set(-17, 0, 12); bb.rotation.y = 0.35; S.add(bb);
    cyl(0.15, 0.15, 5, iron, -2.6, 2.5, 0, bb, 8); cyl(0.15, 0.15, 5, iron, 2.6, 2.5, 0, bb, 8);
    const bbt = textTex(['ADMISSION OPEN', '2026 – 27  ·  Architecture · Design · Engineering · Law · Management · Pharmacy · Hospitality'], { w: 1024, h: 400, bg: '#f2b632', fg: '#0d1d42', fg2: '#0d1d42', border: '#0d1d42', size: 120, sub: 30 });
    mesh(new T.BoxGeometry(6.4, 2.5, 0.2), [mat('#0d1d42'), mat('#0d1d42'), mat('#0d1d42'), mat('#0d1d42'), new T.MeshStandardMaterial({ map: bbt, emissive: '#ffffff', emissiveMap: bbt, emissiveIntensity: 0.15 }), mat('#0d1d42')], 0, 4.2, 0, bb);
    // hedges
    const hedge = new T.MeshStandardMaterial({ color: '#3d6e2f', flatShading: true });
    for (let z = -4; z > -62; z -= 3) { [-5.2, 5.2].forEach((x) => { if (z > -28 || z < -37) mesh(new T.IcosahedronGeometry(0.75, 0), hedge, x, 0.55, z, S); }); }
    for (let x = -60; x <= 60; x += 2.6) if (Math.abs(x) > 11) mesh(new T.IcosahedronGeometry(0.8, 0), hedge, x, 0.6, -1.5, S);
    // flower beds
    const flowers = ['#e94e77', '#f2b632', '#ff7f50', '#ffffff', '#c86dd7'];
    const bed = mesh(new T.RingGeometry(14.6, 16.6, 64), mat('#3f6e2c'), 0, 0.1, -32, S, false); bed.rotation.x = -Math.PI / 2;
    const flG = new T.SphereGeometry(0.16, 6, 4);
    for (let i = 0; i < 260; i++) {
      const a = rand(0, Math.PI * 2), r = rand(14.8, 16.4), x = Math.cos(a) * r, z = -32 + Math.sin(a) * r;
      if (Math.abs(x) < 4.8 || Math.abs(z + 32) < 3.4) continue;
      mesh(flG, mat(pick(flowers)), x, 0.22, z, S, false);
    }

    /* ---------- BUILDINGS ---------- */
    building({ parent: S, x: 0, z: -86, w: 48, h: 20, d: 20, floors: 5, style: STYLE_STONE });
    // central tower
    const tw = building({ parent: S, x: 0, z: -84, w: 13, h: 27, d: 21, floors: 7, style: STYLE_MODERN });
    const ct = textTex(['MAIN ACADEMIC BLOCK', 'D Y PATIL UNIVERSITY, PUNE'], { w: 1024, h: 220, size: 84, sub: 38 });
    const ctm = new T.MeshStandardMaterial({ map: ct, emissive: '#ffffff', emissiveMap: ct, emissiveIntensity: 0.3 }); lampMats.push(ctm);
    mesh(new T.PlaneGeometry(12, 2.6), ctm, 0, 25.4, -73.4, S, false);
    // portico
    const por = new T.Group(); por.position.set(0, 0, -73); S.add(por);
    for (let i = -3; i <= 3; i++) cyl(0.45, 0.5, 8, M('#f4ecdc'), i * 2.1, 4.6, 2.2, por, 16);
    box(15.5, 1, 5.2, M('#f4ecdc'), 0, 9, 1, por); box(16, 0.3, 5.6, mat('#c9a227'), 0, 9.6, 1, por);
    for (let k = 0; k < 4; k++) box(18 - k * 0.6, 0.3, 2.6 + (3 - k) * 0.9, mat('#e8dfcc'), 0, 0.15 + k * 0.3, 3.2 + (3 - k) * 0.45, por);
    // convocation banner (night only)
    const bt = textTex(['CONVOCATION', 'Cheers to the new graduates of D Y Patil University'], { w: 1024, h: 300, bg: '#7a1020', fg: '#ffd472', size: 110, sub: 36 });
    banner = mesh(new T.PlaneGeometry(13, 3.8), new T.MeshStandardMaterial({ map: bt, emissive: '#ffffff', emissiveMap: bt, emissiveIntensity: 0.55, side: T.DoubleSide }), 0, 14.5, -73.3, S, false);
    banner.visible = false;
    // wings
    building({ parent: S, x: -39, z: -58, w: 36, h: 15, d: 15, floors: 4, ry: Math.PI / 2, style: STYLE_STONE });
    building({ parent: S, x: 39, z: -58, w: 36, h: 15, d: 15, floors: 4, ry: -Math.PI / 2, style: STYLE_MODERN });
    // library block
    building({ parent: S, x: -48, z: -16, w: 22, h: 11, d: 16, floors: 3, ry: Math.PI / 2, style: STYLE_MODERN });
    // hostels
    building({ parent: S, x: 50, z: -8, w: 26, h: 17, d: 11, floors: 6, ry: -Math.PI / 2, style: STYLE_BRICK });
    building({ parent: S, x: 66, z: -32, w: 26, h: 17, d: 11, floors: 6, ry: -Math.PI / 2, style: STYLE_BRICK });
    // sports café
    const cafe = new T.Group(); cafe.position.set(24, 0, -20); cafe.rotation.y = -0.5; S.add(cafe);
    box(9, 4, 6, M('#f4ecdc'), 0, 2, 0, cafe); box(10, 0.3, 7.5, mat('#c0392b'), 0, 4.2, 0.6, cafe);
    box(7, 2, 0.05, new T.MeshStandardMaterial({ color: '#2f5b8c', emissive: '#ffcf7d', emissiveIntensity: 0.3 }), 0, 1.7, 3.03, cafe);
    const cf = textTex(['SPORTS CAFÉ'], { w: 512, h: 128, size: 70 });
    mesh(new T.PlaneGeometry(5, 1.2), new T.MeshStandardMaterial({ map: cf, emissive: '#fff', emissiveMap: cf, emissiveIntensity: 0.4 }), 0, 5, 3.4, cafe, false);
    for (let i = -1; i <= 1; i++) { const um = cyl(0.03, 0.03, 2.4, mat('#555'), i * 2.8, 1.2, 6, cafe, 6); const u = mesh(new T.ConeGeometry(1.2, 0.6, 8), mat(pick(['#f2b632', '#ffffff', '#c0392b'])), i * 2.8, 2.5, 6, cafe); cyl(0.6, 0.6, 0.05, mat('#7a5533'), i * 2.8, 0.75, 6, cafe, 12); }
    // stadium preview on campus
    const st = new T.Group(); st.position.set(82, 0, -104); S.add(st);
    const fld = mesh(new T.CircleGeometry(1, 48), mat('#4c8a3a'), 0, 0.12, 0, st, false); fld.rotation.x = -Math.PI / 2; fld.scale.set(22, 15, 1);
    const ring = mesh(new T.RingGeometry(0.88, 1, 64), mat('#b5523b'), 0, 0.14, 0, st, false); ring.rotation.x = -Math.PI / 2; ring.scale.set(26, 19, 1);
    const stands = new T.Mesh(new T.CylinderGeometry(1, 1.12, 1, 48, 1, true), M('#c8ccd4', { side: T.DoubleSide })); stands.scale.set(30, 6, 22); stands.position.y = 3; st.add(stands); stands.castShadow = true;
    for (const [x, z] of [[-26, -20], [26, -20], [-26, 20], [26, 20]]) { cyl(0.3, 0.4, 18, mat('#888'), x, 9, z, st, 6); box(3, 1.4, 0.6, new T.MeshStandardMaterial({ color: '#fff', emissive: '#fff', emissiveIntensity: 0.9 }), x, 18, z, st, false); }

    // fountains
    [-11, 11].forEach((x) => {
      const f = new T.Group(); f.position.set(x, 0, -32); S.add(f);
      cyl(3.2, 3.4, 0.8, M('#e8dfcc'), 0, 0.4, 0, f, 32);
      const water = cyl(2.9, 2.9, 0.1, M('#4fa3d9', { roughness: 0.1, metalness: 0.2, emissive: '#0d3d66', emissiveIntensity: 0.3 }), 0, 0.75, 0, f, 32); water.castShadow = false;
      cyl(0.35, 0.5, 2.4, M('#e8dfcc'), 0, 1.2, 0, f, 12);
      cyl(1.1, 0.4, 0.3, M('#e8dfcc'), 0, 2.4, 0, f, 16);
      const n = 260, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3));
      const pts = new T.Points(g, new T.PointsMaterial({ color: '#cfeaff', size: 0.12, transparent: true, opacity: 0.85, depthWrite: false }));
      pts.position.y = 2.5; f.add(pts);
      fountains.push({ pts, seeds: Array.from({ length: n }, () => [rand(0, Math.PI * 2), rand(0, 1), rand(1.6, 2.4)]) });
    });

    // lamps, benches, trees
    for (let z = -6; z > -66; z -= 10) { lamp(-5.8, z, S); lamp(5.8, z, S); }
    for (let z = 8; z < 90; z += 14) { lamp(-9.8, z, S, 6); lamp(9.8, z, S, 6); }
    [[-8, -22, Math.PI / 2], [8, -22, -Math.PI / 2], [-8, -46, Math.PI / 2], [8, -46, -Math.PI / 2], [-18, -36, 0], [18, -36, 0]].forEach(([x, z, r]) => bench(x, z, r, S));
    for (let z = 6; z < 110; z += 7) { tree(-13 - rand(0, 3), z); tree(13 + rand(0, 3), z); }
    const blocks = [[-30, 30, -100, -70], [-48, -30, -78, -38], [30, 48, -78, -38], [-58, -38, -28, -4], [42, 72, -46, 6], [17, 31, -27, -13], [55, 110, -130, -78], [-15, 15, -80, 3], [-45, 45, -36, -28]];
    let tries = 0;
    while (treeData.length < 150 && tries++ < 3000) {
      const x = rand(-110, 110), z = rand(-140, -6);
      if (blocks.some(([x0, x1, z0, z1]) => x > x0 - 2 && x < x1 + 2 && z > z0 - 2 && z < z1 + 2)) continue;
      if (Math.hypot(x, z + 32) < 19) continue;
      tree(x, z);
    }
    for (let x = -60; x <= 60; x += 7) if (Math.abs(x) > 16) tree(x, 5 + rand(0, 2), rand(0.7, 1));
    buildTrees(S);

    // walkers
    const W = [[[-3, -6], [-3, -62]], [[3, -62], [3, -8]], [[-40, -31], [-14, -31]], [[14, -33], [40, -33]], [[-40, -33], [-14, -33]], [[44, -10], [44, -40]], [[-2.5, -20], [-2.5, -55]], [[2.5, -14], [2.5, -50]], [[-30, -60], [-30, -30]], [[30, -60], [30, -30]], [[-8, -70], [8, -70]], [[18, -24], [32, -36]], [[-44, -4], [-44, -30]], [[3.2, -40], [3.2, -66]]];
    W.forEach(([a, b]) => walker('campus', a, b));

    // graduates (convocation)
    gradGroup = new T.Group(); S.add(gradGroup); gradGroup.visible = false;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) {
      const p = person({ shirt: '#10131d', pants: '#10131d', stole: true });
      const x = -9 + c * 2 + (r % 2) * 0.6 + rand(-0.2, 0.2), z = -46 - r * 3;
      p.root.position.set(x, 0, z); p.root.rotation.y = rand(-0.15, 0.15); gradGroup.add(p.root);
      grads.push({ p, d: rand(0, 0.1), arm: rand(2.6, 3.0) });
    }
    const capMat = mat('#0c0e15'), tasselMat = mat('#f2b632');
    const mkCap = () => { const g = new T.Group(); mesh(GEO.capTop, capMat, 0, 0.07, 0, g); mesh(GEO.capBase, capMat, 0, 0, 0, g); mesh(GEO.tassel, tasselMat, 0.24, -0.04, 0.24, g); gradGroup.add(g); return g; };
    grads.forEach((g) => caps.push({ m: mkCap(), from: g.p.root.position, d: g.d, v: rand(10, 17), spin: rand(4, 10), drift: [rand(-3, 3), rand(-3, 3)] }));
    caps.push({ m: mkCap(), from: null, d: 0, v: 13, spin: 7, drift: [0.5, 1], hero: true });

    // fireworks
    const FWN = 8, FWP = 150;
    const fg = new T.BufferGeometry();
    fg.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(FWN * FWP * 3), 3));
    fg.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(FWN * FWP * 3), 3));
    const fpts = new T.Points(fg, new T.PointsMaterial({ size: 1.1, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, map: dotTexture(), fog: false }));
    fpts.frustumCulled = false; S.add(fpts); fpts.visible = false;
    const palette = ['#ffd472', '#ff5e7a', '#6fd3ff', '#9cff8a', '#ffffff', '#ff9d3b', '#c98bff'];
    fw = { pts: fpts, FWN, FWP, bursts: Array.from({ length: FWN }, (_, i) => ({ age: -i * 0.45, life: 2.4, c: new T.Vector3(), col: new T.Color(), dirs: Array.from({ length: FWP }, () => new T.Vector3().randomDirection().multiplyScalar(rand(0.7, 1))) })), palette };
  }

  /* ============================================================ CLASSROOM */
  function buildClassroom() {
    const S = SETS.classroom;
    const W = 24, D = 21, H = 7, z0 = -9, z1 = 12;
    const wall = M('#efe6d4'), floorTex = canvasTex(256, 256, (x) => {
      for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#a8763f' : '#9b6c39'; x.fillRect(0, i * 32, 256, 32); x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(0, i * 32 + 31, 256, 1); }
    });
    floorTex.wrapS = floorTex.wrapT = T.RepeatWrapping; floorTex.repeat.set(4, 4);
    box(W, 0.2, D, M('#a8763f', { map: floorTex, roughness: 0.6 }), 0, -0.1, (z0 + z1) / 2, S, false);
    box(W, 0.2, D, M('#f6f2ea'), 0, H + 0.1, (z0 + z1) / 2, S, false);
    box(W, H, 0.3, wall, 0, H / 2, z0 - 0.15, S);
    box(W, H, 0.3, wall, 0, H / 2, z1 + 0.15, S);
    // right wall with door gap (z 6.5..9)
    box(0.3, H, 15.5, wall, W / 2 + 0.15, H / 2, -1.25, S);
    box(0.3, H, 3, wall, W / 2 + 0.15, H / 2, 10.5, S);
    box(0.3, H - 3, 2.5, wall, W / 2 + 0.15, 3 + (H - 3) / 2, 7.75, S);
    const doorLeaf = box(0.1, 3, 1.2, mat('#7a5533'), W / 2 + 0.2, 1.5, 9.2, S); doorLeaf.rotation.y = -1.2;
    // left wall with windows
    box(0.3, H, D, wall, -W / 2 - 0.15, H / 2, (z0 + z1) / 2, S);
    for (let z = -6; z <= 9; z += 5) {
      box(0.1, 2.6, 3.4, new T.MeshStandardMaterial({ color: '#bfe0ff', emissive: '#d8ecff', emissiveIntensity: 0.9 }), -W / 2 + 0.05, 3.6, z, S, false);
      box(0.15, 0.12, 3.6, mat('#ffffff'), -W / 2 + 0.1, 2.25, z, S, false);
      box(0.15, 2.7, 0.1, mat('#ffffff'), -W / 2 + 0.1, 3.6, z, S, false);
    }
    // skirting & stripe
    box(W, 0.6, 0.05, mat('#2b3a62'), 0, 1.3, z1 - 0.02, S, false);
    // board
    const bt = canvasTex(1536, 512, (x, w, h) => {
      x.fillStyle = '#1f3b2d'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 1500; i++) { x.fillStyle = 'rgba(255,255,255,0.03)'; x.fillRect(rand(0, w), rand(0, h), rand(10, 60), 2); }
      x.fillStyle = '#f3f1e7'; x.textAlign = 'left';
      x.font = '700 58px Cinzel, serif'; x.fillText('School of Engineering & Technology', 60, 90);
      x.font = '400 40px Inter, sans-serif'; x.fillText('Lecture 07 — Neural Networks: learning from data', 60, 155);
      x.font = 'italic 52px Georgia, serif'; x.fillStyle = '#ffe9a0'; x.fillText('y = σ ( W·x + b )', 60, 260);
      x.fillStyle = '#f3f1e7'; x.font = '400 34px Inter, sans-serif';
      ['• Input → hidden → output', '• Loss: cross-entropy', '• Optimise with gradient descent'].forEach((s, i) => x.fillText(s, 60, 340 + i * 50));
      // network diagram
      const L = [[3, 1060], [4, 1230], [2, 1400]];
      const pos = L.map(([n, cx]) => Array.from({ length: n }, (_, i) => [cx, 130 + (i + 0.5) * (300 / n)]));
      x.strokeStyle = 'rgba(243,241,231,.6)'; x.lineWidth = 2;
      for (let a = 0; a < 2; a++) pos[a].forEach((p) => pos[a + 1].forEach((q) => { x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); }));
      pos.flat().forEach(([px, py]) => { x.beginPath(); x.arc(px, py, 22, 0, Math.PI * 2); x.fillStyle = '#1f3b2d'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#ffe9a0'; x.stroke(); });
    });
    box(13, 3.8, 0.12, mat('#5a4632'), 0, 3.7, z0 + 0.06, S);
    mesh(new T.PlaneGeometry(12.4, 3.4), new T.MeshStandardMaterial({ map: bt, roughness: 0.9, emissive: '#ffffff', emissiveMap: bt, emissiveIntensity: 0.12 }), 0, 3.7, z0 + 0.14, S, false);
    // podium & teacher desk
    box(3, 1, 1, mat('#7a5533'), -6.5, 0.5, -6.6, S); box(0.8, 1.2, 0.6, mat('#5a4632'), 5.5, 0.6, -7, S);
    // ceiling lights
    for (let x = -6; x <= 6; x += 6) for (let z = -4; z <= 8; z += 6) box(2.4, 0.08, 0.6, new T.MeshStandardMaterial({ color: '#fff', emissive: '#fffaf0', emissiveIntensity: 1.2 }), x, H - 0.05, z, S, false);
    // clock
    const ck = mesh(new T.CylinderGeometry(0.45, 0.45, 0.06, 24), mat('#ffffff'), 9, 5.6, z0 + 0.1, S); ck.rotation.x = Math.PI / 2;
    // desks + students
    const rows = [-3, 0.6, 4.2], cols = [-8, -4.4, 4.4, 8];
    rows.forEach((z) => cols.forEach((x) => {
      desk(x, z - 0.85, S);
      if (x === 4.4 && z === 4.2) return; // hero's seat
      const p = person({ bag: null }); p.root.position.set(x, 0, z); p.root.rotation.y = Math.PI; S.add(p.root);
      sitPose(p, 1); p.armL.rotation.x = p.armR.rotation.x = -1.1;
      npcs.classroom.push({ p, seed: rand(0, 10), sit: true });
    }));
    // professor
    prof = person({ shirt: '#f4f4f4', pants: '#2b3a55', hair: '#5a5a5a' });
    prof.root.position.set(0, 0, -7); S.add(prof.root);
  }

  /* ============================================================ LIBRARY */
  function buildLibrary() {
    const S = SETS.library;
    const H = 12;
    const ft = canvasTex(256, 256, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = pick(['#5b3a22', '#664229', '#53341f', '#6e4a2f']); x.fillRect(j * 64 + (i % 2) * 32, i * 16, 64, 16); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(j * 64 + (i % 2) * 32, i * 16 + 15, 64, 1); } });
    ft.wrapS = ft.wrapT = T.RepeatWrapping; ft.repeat.set(10, 10);
    box(42, 0.2, 42, M('#5b3a22', { map: ft, roughness: 0.55 }), 0, -0.1, 0, S, false);
    const wallM = M('#2c3550');
    box(42, 0.3, 42, M('#3a3226'), 0, H + 0.15, 0, S, false);
    box(42, H, 0.4, wallM, 0, H / 2, -20.2, S); box(42, H, 0.4, wallM, 0, H / 2, 20.2, S);
    box(0.4, H, 42, wallM, -20.2, H / 2, 0, S); box(0.4, H, 42, wallM, 20.2, H / 2, 0, S);
    // arched windows on back wall
    for (let x = -15; x <= 15; x += 7.5) {
      box(3.2, 7, 0.1, new T.MeshStandardMaterial({ color: '#b6d4ff', emissive: '#9cc3ff', emissiveIntensity: 0.8 }), x, 5.6, -19.95, S, false);
      const arch = mesh(new T.CircleGeometry(1.6, 24, 0, Math.PI), new T.MeshStandardMaterial({ color: '#b6d4ff', emissive: '#9cc3ff', emissiveIntensity: 0.8 }), x, 9.1, -19.94, S, false);
      box(0.12, 8.6, 0.15, mat('#c9a227'), x, 5.6 + 0.8, -19.9, S, false);
    }
    // gallery rail
    box(40, 0.4, 2.5, M('#4a3222'), 0, 7.2, -18.8, S); box(40, 1, 0.08, mat('#c9a227'), 0, 7.9, -17.6, S, false);
    // shelves with instanced books
    const shelfM = M('#4a2f1d', { roughness: 0.7 });
    const bookData = [];
    const rowsZ = [-15, -9, -3, 3, 9];
    rowsZ.forEach((z) => [-1, 1].forEach((side) => {
      const cx = side * 11.6, len = 15;
      box(len, 0.15, 1.3, shelfM, cx, 6.1, z, S);
      box(len, 6, 0.08, shelfM, cx, 3, z, S);
      box(0.15, 6.2, 1.3, shelfM, cx - len / 2, 3.1, z, S); box(0.15, 6.2, 1.3, shelfM, cx + len / 2, 3.1, z, S);
      for (let l = 0; l < 6; l++) {
        const y = 0.1 + l * 1;
        box(len, 0.07, 1.3, shelfM, cx, y, z, S, false);
        [-1, 1].forEach((f) => {
          let x = cx - len / 2 + 0.15;
          while (x < cx + len / 2 - 0.2) {
            const w = rand(0.09, 0.2), h = rand(0.55, 0.82);
            if (Math.random() < 0.95) bookData.push([x + w / 2, y + 0.04 + h / 2, z + f * 0.33, w * 0.92, h, rand(0.42, 0.55), Math.random() < 0.06 ? rand(-0.25, 0.25) : 0]);
            x += w;
          }
        });
      }
    }));
    const books = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.7 }), bookData.length);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s = new T.Vector3(), col = new T.Color();
    const bc = ['#8c1c13', '#1b3c73', '#2e6b3a', '#c9a227', '#5a2d82', '#a0522d', '#0f5257', '#c2492e', '#e8dfcc', '#283044', '#7a1f3d', '#355c7d'];
    bookData.forEach(([x, y, z, w, h, d, r], i) => {
      e.set(0, 0, r); q.setFromEuler(e); m4.compose(v.set(x, y, z), q, s.set(w, h, d)); books.setMatrixAt(i, m4);
      books.setColorAt(i, col.set(pick(bc)));
    });
    books.castShadow = true; books.receiveShadow = true; S.add(books);
    // reading tables & lamps & readers
    [-9, 9].forEach((x) => {
      box(8, 0.12, 2.2, M('#6e4a2f', { roughness: 0.45 }), x, 0.9, 15, S);
      box(0.15, 0.85, 1.8, mat('#3e2a1b'), x - 3.6, 0.43, 15, S); box(0.15, 0.85, 1.8, mat('#3e2a1b'), x + 3.6, 0.43, 15, S);
      for (let k = -1; k <= 1; k += 2) {
        cyl(0.05, 0.08, 0.5, mat('#c9a227'), x + k * 2, 1.2, 15, S, 8);
        const sh = mesh(new T.CylinderGeometry(0.2, 0.4, 0.3, 16, 1, true), new T.MeshStandardMaterial({ color: '#1f6b3a', emissive: '#ffcf7d', emissiveIntensity: 0.5, side: T.DoubleSide }), x + k * 2, 1.5, 15, S, false);
      }
      [-2.8, -0.9, 0.9, 2.8].forEach((dx, i) => {
        const side = i % 2 ? 1 : -1;
        if (Math.random() < 0.25) return;
        const p = person({}); p.root.position.set(x + dx, 0, 15 + side * 1.6); p.root.rotation.y = side > 0 ? Math.PI : 0; S.add(p.root);
        sitPose(p, 1); p.armL.rotation.x = p.armR.rotation.x = -1.1; p.head.rotation.x = 0.35;
        box(0.55, 0.04, 0.4, mat('#f4efe2'), x + dx, 0.98, 15 + side * 0.55, S, false);
        npcs.library.push({ p, seed: rand(0, 10) });
        // chair
        box(0.6, 0.08, 0.55, mat('#3e2a1b'), x + dx, 0.46, 15 + side * 1.6, S);
      });
    });
    // e-terminal kiosk
    const k = new T.Group(); k.position.set(3.6, 0, 15.5); k.rotation.y = -0.6; S.add(k);
    box(0.7, 1.1, 0.5, mat('#2b3242'), 0, 0.55, 0, k);
    const kt = canvasTex(512, 360, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d1d42'); g.addColorStop(1, '#16295a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#f2b632'; x.font = '700 34px Cinzel, serif'; x.fillText('DYPU Library', 28, 56);
      x.fillStyle = '#fff'; x.font = '400 24px Inter, sans-serif'; x.fillText('Smart e-Terminal · Search catalogue', 28, 96);
      x.fillStyle = '#ffffff22'; x.fillRect(28, 124, 456, 50); x.fillStyle = '#cfd6ea'; x.fillText('🔍  Title, author or subject…', 44, 158);
      ['Books & Journals', 'E-resources & Databases', 'New Arrivals'].forEach((s, i) => { x.fillStyle = '#ffffff14'; x.fillRect(28, 196 + i * 50, 456, 40); x.fillStyle = '#fff'; x.fillText(s, 44, 224 + i * 50); });
    });
    const scr = mesh(new T.PlaneGeometry(1.1, 0.78), new T.MeshStandardMaterial({ map: kt, emissive: '#ffffff', emissiveMap: kt, emissiveIntensity: 0.9 }), 0, 1.45, 0.05, k, false);
    scr.rotation.x = -0.35;
    // chandeliers
    for (const [x, z] of [[0, -8], [0, 6], [-11, 14], [11, 14]]) {
      cyl(0.03, 0.03, 2.5, mat('#c9a227'), x, H - 1.25, z, S, 6);
      const ring = mesh(new T.TorusGeometry(1, 0.05, 6, 24), mat('#c9a227'), x, H - 2.6, z, S, false); ring.rotation.x = Math.PI / 2;
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; mesh(new T.SphereGeometry(0.12, 8, 6), new T.MeshStandardMaterial({ color: '#fff', emissive: '#ffd28a', emissiveIntensity: 2 }), x + Math.cos(a), H - 2.45, z + Math.sin(a), S, false); }
    }
    // floating books
    const coverMs = bc.map((c) => mat(c)), pageM = mat('#f7f1e3');
    const coverG = new T.BoxGeometry(0.5, 0.035, 0.72), pageG = new T.BoxGeometry(0.46, 0.05, 0.66);
    const mkBook = () => {
      const g = new T.Group(), cm = pick(coverMs);
      const L = new T.Group(), R = new T.Group(); g.add(L, R);
      mesh(coverG, cm, -0.25, 0, 0, L, false); mesh(pageG, pageM, -0.24, 0.04, 0, L, false);
      mesh(coverG, cm, 0.25, 0, 0, R, false); mesh(pageG, pageM, 0.24, 0.04, 0, R, false);
      g.userData = { L, R }; S.add(g); return g;
    };
    for (let i = 0; i < 26; i++) flyBooks.push({ g: mkBook(), a: i * 0.78, y: 1.8 + i * 0.36, r: rand(2, 2.8), sp: rand(0.25, 0.4), ph: rand(0, 6) });
    specialBook = mkBook(); specialBook.scale.setScalar(1.2);
    // dust motes
    const n = 700, dg = new T.BufferGeometry(), dp = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { dp[i * 3] = rand(-18, 18); dp[i * 3 + 1] = rand(0, 11); dp[i * 3 + 2] = rand(-18, 18); }
    dg.setAttribute('position', new T.BufferAttribute(dp, 3));
    dust = new T.Points(dg, new T.PointsMaterial({ color: '#ffe1a0', size: 0.08, transparent: true, opacity: 0.7, blending: T.AdditiveBlending, depthWrite: false, map: dotTexture() }));
    S.add(dust);
  }

  /* ============================================================ STADIUM */
  function buildSports() {
    const S = SETS.sports;
    const g = mesh(new T.PlaneGeometry(420, 420), M('#3f6b31', { roughness: 1 }), 0, 0, 0, S, false); g.rotation.x = -Math.PI / 2;
    // field
    const ft = canvasTex(1024, 664, (x, w, h) => {
      for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#3f8a3a' : '#4a9a43'; x.fillRect(i * w / 16, 0, w / 16 + 1, h); }
      const sx = w / 105, sz = h / 68; x.strokeStyle = '#f4f4f0'; x.lineWidth = 4;
      x.strokeRect(10, 10, w - 20, h - 20);
      x.beginPath(); x.moveTo(w / 2, 10); x.lineTo(w / 2, h - 10); x.stroke();
      x.beginPath(); x.arc(w / 2, h / 2, 9.15 * sx, 0, Math.PI * 2); x.stroke();
      [[10, 1], [w - 10, -1]].forEach(([gx, d]) => {
        x.strokeRect(Math.min(gx, gx + d * 16.5 * sx), h / 2 - 20.15 * sz, 16.5 * sx, 40.3 * sz);
        x.strokeRect(Math.min(gx, gx + d * 5.5 * sx), h / 2 - 9.15 * sz, 5.5 * sx, 18.3 * sz);
        x.beginPath(); x.arc(gx + d * 11 * sx, h / 2, 9.15 * sx, d > 0 ? -0.93 : Math.PI - 0.93, d > 0 ? 0.93 : Math.PI + 0.93); x.stroke();
      });
      x.fillStyle = '#f4f4f0'; x.beginPath(); x.arc(w / 2, h / 2, 5, 0, Math.PI * 2); x.fill();
    });
    const field = mesh(new T.PlaneGeometry(105, 68), new T.MeshStandardMaterial({ map: ft, roughness: 0.95 }), 0, 0.03, 0, S, false); field.rotation.x = -Math.PI / 2;
    const track = mesh(new T.RingGeometry(0.9, 1, 128), M('#b5523b', { roughness: 0.9 }), 0, 0.04, 0, S, false);
    track.rotation.x = -Math.PI / 2; track.scale.set(84, 60, 1);
    for (let i = 0; i <= 4; i++) { const r = 0.9 + i * 0.025; const ln = mesh(new T.RingGeometry(r, r + 0.003, 160), mat('#f4f4f0'), 0, 0.05, 0, S, false); ln.rotation.x = -Math.PI / 2; ln.scale.set(84, 60, 1); }
    // goals
    const white = mat('#f4f4f0');
    [-52.5, 52.5].forEach((x) => {
      cyl(0.08, 0.08, 2.44, white, x, 1.22, -3.66, S, 8); cyl(0.08, 0.08, 2.44, white, x, 1.22, 3.66, S, 8);
      const cb = cyl(0.08, 0.08, 7.32, white, x, 2.44, 0, S, 8); cb.rotation.x = Math.PI / 2;
      box(2, 2.44, 7.32, new T.MeshBasicMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: 0.35 }), x + Math.sign(x) * 1, 1.22, 0, S, false);
    });
    // stands + crowd
    const standM = M('#9aa3b2'), crowd = [];
    [-1, 1].forEach((sg) => {
      for (let k = 0; k < 8; k++) {
        const z = sg * (64 + k * 2.2);
        box(132, (k + 1) * 1, 2.2, standM, 0, (k + 1) * 0.5, z, S);
        for (let x = -64; x <= 64; x += 1.05) if (Math.random() < 0.72) crowd.push([x + rand(-0.15, 0.15), (k + 1) * 1 + 0.45, z]);
      }
      for (let x = -64; x <= 64; x += 16) cyl(0.25, 0.25, 15, mat('#5a6272'), x, 7.5, sg * 82, S, 6);
      box(136, 0.4, 22, M('#e8ecf2', { side: T.DoubleSide }), 0, 15.2, sg * 73, S);
    });
    const cBody = new T.InstancedMesh(new T.BoxGeometry(0.5, 0.75, 0.4), new T.MeshStandardMaterial({ roughness: 0.9 }), crowd.length);
    const cHead = new T.InstancedMesh(new T.BoxGeometry(0.3, 0.3, 0.3), new T.MeshStandardMaterial({ roughness: 0.9 }), crowd.length);
    const m4 = new T.Matrix4(), c = new T.Color();
    crowd.forEach(([x, y, z], i) => {
      m4.makeTranslation(x, y, z); cBody.setMatrixAt(i, m4); cBody.setColorAt(i, c.set(pick(SHIRTS)));
      m4.makeTranslation(x, y + 0.55, z); cHead.setMatrixAt(i, m4); cHead.setColorAt(i, c.set(pick(SKINS)));
    });
    cBody.castShadow = true; S.add(cBody, cHead);
    // stadium sign
    const st = textTex(['D Y PATIL UNIVERSITY', 'MULTI-SPORTS STADIUM · AMBI, PUNE'], { w: 1600, h: 240, size: 104, sub: 44 });
    mesh(new T.PlaneGeometry(40, 6), new T.MeshStandardMaterial({ map: st, emissive: '#ffffff', emissiveMap: st, emissiveIntensity: 0.5 }), 0, 18.4, -62.2, S, false);
    box(42, 7, 0.3, mat('#0d1d42'), 0, 18.4, -62.5, S);
    // floodlights
    const flood = new T.MeshStandardMaterial({ color: '#ffffff', emissive: '#fffbe8', emissiveIntensity: 2.2 });
    for (const [x, z] of [[-82, -66], [82, -66], [-82, 66], [82, 66]]) {
      cyl(0.6, 0.9, 32, mat('#6c7380'), x, 16, z, S, 8);
      const h = box(8, 4, 0.8, flood, x, 33, z, S, false); h.lookAt(0, 0, 0);
    }
    // basketball court beside
    const bc = mesh(new T.PlaneGeometry(28, 15), M('#2c5aa0'), 120, 0.03, 0, S, false); bc.rotation.x = -Math.PI / 2;
    [106, 134].forEach((x) => { cyl(0.12, 0.12, 3.5, mat('#ddd'), x, 1.75, 0, S, 8); box(0.1, 1.1, 1.8, mat('#fff'), x + (x < 120 ? 0.4 : -0.4), 3.4, 0, S); });
    // ball, players, runners
    ball = mesh(new T.SphereGeometry(0.34, 16, 12), mat('#ffffff'), 0, 0.34, 0, S);
    const homes = [[-40, 0], [-25, -14], [-25, 14], [-10, -6], [-10, 8], [40, 0], [25, -14], [25, 14], [10, -6], [10, 8]];
    homes.forEach(([x, z], i) => {
      const team = i < 5 ? '#c62828' : '#1e5bb8';
      const gk = i === 0 || i === 5;
      const p = person({ shirt: gk ? '#f2b632' : team, pants: '#f4f4f0' });
      p.root.position.set(x, 0, z); S.add(p.root);
      players.push({ p, home: [x, z], pos: new T.Vector3(x, 0, z), phase: rand(0, 6), jit: [rand(-6, 6), rand(-6, 6)] });
    });
    [0.935, 0.965, 0.985].forEach((lane, i) => {
      const p = person({ shirt: pick(['#f2b632', '#ffffff', '#2e8b57']), pants: '#1d2435' }); S.add(p.root);
      runners.push({ p, lane, sp: rand(5.5, 7.5), a: rand(0, 6), phase: 0 });
    });
  }

  /* ============================================================ CHAPTERS */
  const ENVS = {
    dawn:    { top: '#1f3f7a', bottom: '#ffb36b', fog: '#e3a878', near: 60, far: 360, sun: 2.0, sunC: '#ffc07a', hemi: 0.55, night: 0, sunDir: [-30, 22, -120], exp: 1.0 },
    day:     { top: '#2a6cc4', bottom: '#cfe6f7', fog: '#cde2f2', near: 80, far: 420, sun: 2.6, sunC: '#fff3dc', hemi: 0.75, night: 0, sunDir: [60, 90, 40], exp: 1.0 },
    class:   { top: '#2a6cc4', bottom: '#cfe6f7', fog: '#f0e8da', near: 200, far: 600, sun: 0, sunC: '#ffffff', hemi: 1.05, night: 0, sunDir: [60, 90, 40], exp: 1.05 },
    library: { top: '#1a2340', bottom: '#2a3350', fog: '#1b1a22', near: 30, far: 90, sun: 0, sunC: '#ffffff', hemi: 0.5, night: 0, sunDir: [60, 90, 40], exp: 1.15 },
    evening: { top: '#36589e', bottom: '#ffb46b', fog: '#e0a37a', near: 120, far: 520, sun: 2.1, sunC: '#ffbf80', hemi: 0.6, night: 0.2, sunDir: [-110, 45, 60], exp: 1.0 },
    night:   { top: '#030818', bottom: '#18264f', fog: '#0a1430', near: 60, far: 320, sun: 0.45, sunC: '#9fb6ff', hemi: 0.25, night: 1, sunDir: [-40, 80, 60], exp: 1.1 }
  };
  const PL = {
    none: [],
    class: [[[-5, 6.2, -2], '#fff3e0', 1.1, 22], [[5, 6.2, 5], '#fff3e0', 1.1, 22]],
    library: [[[0, 8, -6], '#ffbf5a', 2.4, 26], [[-9, 6, 14], '#ffd9a0', 1.4, 22], [[9, 6, 14], '#ffd9a0', 1.4, 22]],
    sports: [],
    night: [[[-11, 4.5, -32], '#ffcf8a', 2.2, 30], [[11, 4.5, -32], '#ffcf8a', 2.2, 30], [[0, 9, -62], '#ffe0b0', 2.6, 44]]
  };

  const heroLane = 0.95;
  const trackPos = (th, lane) => [84 * lane * Math.cos(th), 60 * lane * Math.sin(th)];
  const heroTheta = (t) => 0.3 * Math.PI + t * 0.6 * Math.PI;
  function chase(t) {
    const th = heroTheta(t), [x, z] = trackPos(th, heroLane);
    let tx = -84 * Math.sin(th), tz = 60 * Math.cos(th); const L = Math.hypot(tx, tz); tx /= L; tz /= L;
    let ox = Math.cos(th) / 84, oz = Math.sin(th) / 60; const O = Math.hypot(ox, oz); ox /= O; oz /= O;
    return { p: [x - tx * 7 - ox * 2.5, 3.2, z - tz * 7 - oz * 2.5], l: [x + tx * 2.5, 1.2, z + tz * 2.5] };
  }
  const mixCam = (a, b, u) => ({ p: a.p.map((v, i) => lerp(v, b.p[i], u)), l: a.l.map((v, i) => lerp(v, b.l[i], u)) });

  const CH = [
    { set: 'campus', env: 'dawn', pl: 'none', cam: [{ t: 0, p: [0, 3, 46], l: [0, 6.5, 0] }, { t: 1, p: [0, 3.6, 30], l: [0, 6.8, 0] }] },
    { set: 'campus', env: 'day', pl: 'none', cam: [{ t: 0, p: [0, 3.6, 30], l: [0, 6.8, 0] }, { t: 0.35, p: [4, 3.2, 22], l: [0, 4.5, 0] }, { t: 0.7, p: [1.5, 3, 9], l: [0, 2.5, -12] }, { t: 1, p: [0, 3.2, -2], l: [0, 2.2, -30] }] },
    { set: 'campus', env: 'day', pl: 'none', cam: [{ t: 0, p: [0, 3.2, -2], l: [0, 2.2, -30] }, { t: 0.35, p: [16, 14, -12], l: [0, 3, -40] }, { t: 0.7, p: [-24, 24, -28], l: [0, 6, -66] }, { t: 1, p: [-10, 7, -48], l: [0, 6, -74] }] },
    { set: 'classroom', env: 'class', pl: 'class', cam: [{ t: 0, p: [9.5, 4.2, 11], l: [7, 1.4, 7] }, { t: 0.35, p: [8, 3.4, 10.8], l: [4.4, 1.3, 7.5] }, { t: 0.65, p: [6.8, 2.6, 8.6], l: [4.4, 1.2, 4.6] }, { t: 1, p: [4.9, 2.5, 7.3], l: [0, 3, -9] }] },
    { set: 'library', env: 'library', pl: 'library', cam: [{ t: 0, p: [0, 2.6, 19.4], l: [0, 3, 0] }, { t: 0.5, p: [1.8, 3.2, 8], l: [0, 2.5, -2] }, { t: 0.8, p: [2.4, 3, 4.6], l: [0, 4, -6] }, { t: 1, p: [-3, 9.5, 7], l: [0, 5.5, -7] }] },
    { set: 'sports', env: 'evening', pl: 'sports', cam: (t) => {
      const aerial = { p: [150, 70, 18], l: [0, 0, 0] }, end = { p: [-18, 7, 42], l: [0, 1, 0] };
      if (t < 0.3) return mixCam(aerial, chase(t), ease(t / 0.3));
      if (t < 0.7) return chase(t);
      return mixCam(chase(t), end, ease((t - 0.7) / 0.3));
    } },
    { set: 'campus', env: 'night', pl: 'night', cam: [{ t: 0, p: [0, 3.5, -22], l: [0, 3, -48] }, { t: 0.4, p: [6, 5, -27], l: [0, 3.6, -48] }, { t: 1, p: [0, 26, -2], l: [0, 13, -62] }] }
  ];
  const LABELS = [
    { ch: 2, p: [0, 30, -84], t: 'Main Academic Block', s: 'Smart classrooms · Labs', go: 3 },
    { ch: 2, p: [-48, 14, -16], t: 'Central Library', s: 'Smart e-terminals', go: 4 },
    { ch: 2, p: [82, 12, -104], t: 'Multi-Sports Stadium', s: 'Sports complex', go: 5 },
    { ch: 2, p: [56, 20, -18], t: 'Hostels', s: 'Hill-view residences', href: '#life' },
    { ch: 2, p: [39, 18, -58], t: 'School of Engineering', s: '& Technology', href: '#schools' },
    { ch: 2, p: [-39, 18, -58], t: 'School of Management', s: 'BBA · BCA · MBA · MCA', href: '#schools' },
    { ch: 2, p: [24, 7, -20], t: 'Sports Café', s: 'One of a kind', href: '#life' },
    { ch: 3, p: [0, 6.3, -9], t: 'Smart Classroom', s: 'Innovative teaching award 2025', href: '#schools' },
    { ch: 4, p: [3.6, 2.4, 15.5], t: 'Smart e-Terminal', s: 'Locate titles & abstracts', href: '#life' },
    { ch: 5, p: [0, 23, -62], t: 'Multi-Sports Stadium', s: 'Football · Athletics · Cricket', href: '#life' }
  ];

  function cr(a, b, c, d, u) {
    const u2 = u * u, u3 = u2 * u;
    return [0, 1, 2].map((j) => 0.5 * (2 * b[j] + (-a[j] + c[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u2 + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * u3));
  }
  function camAt(C, t) {
    if (typeof C.cam === 'function') return C.cam(t);
    const K = C.cam; let i = 0;
    while (i < K.length - 2 && t > K[i + 1].t) i++;
    const k1 = K[i], k2 = K[i + 1], k0 = K[Math.max(0, i - 1)], k3 = K[Math.min(K.length - 1, i + 2)];
    const u = clamp((t - k1.t) / (k2.t - k1.t));
    return { p: cr(k0.p, k1.p, k2.p, k3.p, u), l: cr(k0.l, k1.l, k2.l, k3.l, u) };
  }
  function poly(pts, u) {
    const segs = []; let L = 0;
    for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); segs.push(l); L += l; }
    let d = clamp(u) * L;
    for (let i = 0; i < segs.length; i++) {
      if (d <= segs[i] || i === segs.length - 1) {
        const k = Math.min(1, d / segs[i]), a = pts[i], b = pts[i + 1];
        return { x: lerp(a[0], b[0], k), z: lerp(a[1], b[1], k), ry: Math.atan2(b[0] - a[0], b[1] - a[1]), s: clamp(u) * L };
      }
      d -= segs[i];
    }
  }

  /* ------------------------------------------------------------ env state */
  const env = { top: new T.Color(), bottom: new T.Color(), fog: new T.Color(), sunC: new T.Color(), near: 60, far: 300, sun: 1, hemi: 0.6, night: 0, exp: 1, sunDir: new T.Vector3() };
  const tmpC = new T.Color();
  function applyEnv(E, snap) {
    const k = snap ? 1 : 0.06;
    env.top.lerp(tmpC.set(E.top), k); env.bottom.lerp(tmpC.set(E.bottom), k); env.fog.lerp(tmpC.set(E.fog), k); env.sunC.lerp(tmpC.set(E.sunC), k);
    env.near = lerp(env.near, E.near, k); env.far = lerp(env.far, E.far, k); env.sun = lerp(env.sun, E.sun, k); env.hemi = lerp(env.hemi, E.hemi, k);
    env.night = lerp(env.night, E.night, k); env.exp = lerp(env.exp, E.exp, k);
    skyU.top.value.copy(env.top); skyU.bottom.value.copy(env.bottom);
    scene.fog.color.copy(env.fog); scene.fog.near = env.near; scene.fog.far = env.far;
    sun.intensity = env.sun; sun.color.copy(env.sunC); hemi.intensity = env.hemi;
    hemi.color.set('#dfefff').lerp(tmpC.set('#6a7fb8'), env.night);
    renderer.toneMappingExposure = env.exp;
    stars.material.opacity = env.night;
    cloudMat.opacity = 0.95 * (1 - env.night * 0.85); cloudMat.emissive.copy(env.bottom).lerp(tmpC.set('#ffffff'), 0.45).multiplyScalar(1 - env.night * 0.8);
    nightMats.forEach((m) => (m.emissiveIntensity = env.night * 1.3));
    lampMats.forEach((m) => (m.emissiveIntensity = 0.35 + env.night * 2.4));
  }
  function applyPL(key) {
    const list = PL[key] || [], off = SETS[CH[currentChapter].set].position;
    points.forEach((p, i) => {
      const d = list[i];
      if (!d) { p.intensity = 0; return; }
      p.position.set(d[0][0] + off.x, d[0][1], d[0][2] + off.z); p.color.set(d[1]); p.intensity = d[2]; p.distance = d[3];
    });
  }
  function switchSet(name) {
    Object.keys(SETS).forEach((k) => (SETS[k].visible = k === name));
    SETS[name].add(hero.root);
    curSet = name;
  }

  /* ------------------------------------------------------------ per-chapter actors */
  let lastHero = new T.Vector3(), heroAmpT = 0;
  function heroAt(ch, t) {
    const h = hero, r = h.root;
    r.visible = true; h.head.rotation.x = 0; h.rig.rotation.x = 0;
    let moving = false, phase = 0, run = false, sitK = 0;
    setGown(h, ch === 6);
    switch (ch) {
      case 0: r.position.set(0, 0, 13); r.rotation.y = Math.PI; break;
      case 1: { const z = lerp(13, -8, clamp((t - 0.3) / 0.7)); r.position.set(0, 0, z); r.rotation.y = Math.PI; phase = (13 - z) * 2.6; break; }
      case 2: { const z = lerp(-8, -66, clamp(t / 0.9)); r.position.set(0, 0, z); r.rotation.y = Math.PI; phase = (13 - z) * 2.6; break; }
      case 3: {
        const q = poly([[11.4, 7.8], [4.4, 7.8], [4.4, 5.05]], t / 0.55);
        r.position.set(q.x, 0, q.z); faceTo(h, q.ry, 0.25); phase = q.s * 2.6;
        sitK = smooth(0.58, 0.75, t);
        if (sitK > 0) { r.rotation.y = Math.PI; }
        break;
      }
      case 4: {
        const q = poly([[0, 17], [0, 1.5]], t / 0.55); r.position.set(q.x, 0, q.z); r.rotation.y = Math.PI; phase = q.s * 2.6;
        break;
      }
      case 5: {
        const th = heroTheta(t), [x, z] = trackPos(th, heroLane);
        r.position.set(x, 0, z); r.rotation.y = Math.atan2(-84 * Math.sin(th), 60 * Math.cos(th));
        phase = th * 80 * 1.1; run = true; break;
      }
      case 6: r.position.set(0, 0, -42.5); r.rotation.y = 0; break;
    }
    const dist = lastHero.distanceTo(r.position); lastHero.copy(r.position);
    moving = dist > 0.004 && dist < 5;
    heroAmpT = lerp(heroAmpT, moving ? (run ? 0.95 : 0.6) : 0, 0.15);
    walkPose(h, phase, heroAmpT, run);
    if (sitK > 0) { sitPose(h, sitK); h.armL.rotation.x = h.armR.rotation.x = -1.1 * sitK; h.root.position.z = lerp(5.05, 4.2, sitK); }
    if (ch === 4) {
      const look = smooth(0.55, 0.7, t), hold = smooth(0.7, 0.85, t);
      h.head.rotation.x = -0.45 * look * (1 - hold * 0.6);
      h.armL.rotation.x = h.armR.rotation.x = lerp(h.armL.rotation.x, -1.25, hold);
      h.armL.rotation.z = -0.08 + 0.35 * hold; h.armR.rotation.z = 0.08 - 0.35 * hold;
    } else { h.armL.rotation.z = -0.08; h.armR.rotation.z = 0.08; }
    if (ch === 6) {
      const up = smooth(0.26, 0.36, t);
      h.armL.rotation.x = h.armR.rotation.x = -2.9 * up; h.armL.rotation.z = -0.25 * up; h.armR.rotation.z = 0.25 * up;
    }
    if (ch === 0) { h.rig.position.y = Math.sin(time * 1.5) * 0.01; h.head.rotation.x = -0.12; }
  }

  function updateActors(ch, t, dt) {
    // gate
    const open = ch === 0 ? 0 : ch === 1 ? 1.55 * ease(smooth(0, 0.45, t)) : 1.55;
    gate.left.rotation.y = open; gate.right.rotation.y = -open;
    if (curSet === 'campus') {
      const night = ch === 6;
      gradGroup.visible = night; banner.visible = night; fw.pts.visible = night;
      npcs.campus.forEach((n) => (n.p.root.visible = !night));
      if (!night) updateWalkers(npcs.campus, dt);
      fountains.forEach((f) => {
        const a = f.pts.geometry.attributes.position;
        f.seeds.forEach(([ang, off, sp], i) => {
          const u = (time * 0.6 + off) % 1, r = u * sp;
          a.setXYZ(i, Math.cos(ang) * r, 3.2 * u - 3.6 * u * u * 1.2 + 0.1, Math.sin(ang) * r);
        });
        a.needsUpdate = true;
      });
      if (night) {
        const tt0 = clamp((t - 0.3) / 0.45);
        grads.forEach((g) => {
          const up = smooth(0.26 + g.d * 0.3, 0.36 + g.d * 0.3, t);
          g.p.armL.rotation.x = g.p.armR.rotation.x = -g.arm * up; g.p.armL.rotation.z = -0.25 * up; g.p.armR.rotation.z = 0.25 * up;
          walkPose(g.p, 0, 0); g.p.armL.rotation.x = g.p.armR.rotation.x = -g.arm * up;
          g.p.rig.position.y = up * Math.abs(Math.sin(time * 6 + g.d * 40)) * 0.12;
        });
        caps.forEach((c) => {
          const tt = clamp((t - 0.3 - c.d) / 0.45), e = easeOut(tt);
          const fx = c.hero ? 0 : c.from.x, fz = c.hero ? -42.5 : c.from.z;
          c.m.position.set(fx + c.drift[0] * e, 2.18 + c.v * e + Math.sin(time * 1.5 + c.spin) * 0.3 * e, fz + c.drift[1] * e);
          c.m.rotation.set(Math.sin(time + c.spin) * 0.5 * e, c.spin * e + time * 0.5 * e, Math.cos(time + c.spin) * 0.4 * e);
        });
        updateFireworks(dt, t);
      }
    }
    if (curSet === 'classroom') {
      npcs.classroom.forEach((n) => {
        n.p.head.rotation.y = Math.sin(time * 0.5 + n.seed) * 0.25;
        n.p.armR.rotation.x = -1.1 + Math.sin(time * 3 + n.seed) * 0.08;
      });
      const px = Math.sin(time * 0.35) * 4.5, prev = prof.root.position.x;
      prof.root.position.x = px; const v = (px - prev) / Math.max(dt, 1e-3);
      faceTo(prof, Math.abs(v) > 0.4 ? (v > 0 ? Math.PI / 2 : -Math.PI / 2) : 0, 0.08);
      prof.amp = lerp(prof.amp, Math.abs(v) > 0.4 ? 0.5 : 0, 0.1);
      walkPose(prof, time * 4, prof.amp);
      prof.armR.rotation.x = -1.3 - Math.sin(time * 2) * 0.2; prof.armR.rotation.z = 0.3;
    }
    if (curSet === 'library') {
      const act = ch === 4 ? 0.4 + smooth(0.3, 0.8, t) * 0.6 : 0.4;
      flyBooks.forEach((b) => {
        const a = b.a + time * b.sp;
        b.g.position.set(Math.cos(a) * b.r * act + 0, b.y * (0.6 + act * 0.4) + Math.sin(time + b.ph) * 0.2, -6 + Math.sin(a) * b.r * act);
        b.g.rotation.set(Math.sin(time * 0.7 + b.ph) * 0.3, -a, Math.cos(time * 0.5 + b.ph) * 0.2);
        const o = 0.35 + Math.sin(time * 4 + b.ph) * 0.3;
        b.g.userData.L.rotation.z = o; b.g.userData.R.rotation.z = -o;
      });
      // special book flies to the hero
      const k = ch === 4 ? smooth(0.66, 0.88, t) : 0;
      const hp = hero.root.position;
      const from = new T.Vector3(Math.cos(time * 0.3) * 2.5, 6, -6 + Math.sin(time * 0.3) * 2.5);
      const to = new T.Vector3(hp.x, 2.05, hp.z - 0.75);
      specialBook.position.lerpVectors(from, to, ease(k));
      specialBook.position.y += Math.sin(k * Math.PI) * 1.2;
      specialBook.rotation.set(lerp(Math.sin(time) * 0.4, -0.5, k), lerp(time * 0.6, Math.PI, k), 0);
      const o = lerp(0.3 + Math.sin(time * 3) * 0.25, 0.12, k);
      specialBook.userData.L.rotation.z = o; specialBook.userData.R.rotation.z = -o;
      const d = dust.geometry.attributes.position;
      for (let i = 0; i < d.count; i++) { let y = d.getY(i) + dt * 0.15; if (y > 11) y = 0; d.setY(i, y); }
      d.needsUpdate = true;
      npcs.library.forEach((n) => (n.p.head.rotation.x = 0.35 + Math.sin(time * 0.6 + n.seed) * 0.08));
    }
    if (curSet === 'sports') {
      const bx = 38 * Math.sin(time * 0.37), bz = 22 * Math.sin(time * 0.53 + 1);
      ball.position.set(bx, 0.34 + Math.abs(Math.sin(time * 3)) * 0.6, bz); ball.rotation.x += dt * 6;
      players.forEach((pl, i) => {
        const gk = i === 0 || i === 5;
        const tx = gk ? pl.home[0] : lerp(pl.home[0], bx, 0.55) + pl.jit[0] * 0.4;
        const tz = gk ? clamp(bz * 0.2, -3, 3) : lerp(pl.home[1], bz, 0.55) + pl.jit[1] * 0.4;
        const dx = tx - pl.pos.x, dz = tz - pl.pos.z, dd = Math.hypot(dx, dz);
        const sp = Math.min(dd, 7 * dt);
        if (dd > 0.01) { pl.pos.x += (dx / dd) * sp; pl.pos.z += (dz / dd) * sp; }
        pl.p.root.position.copy(pl.pos);
        const speed = sp / Math.max(dt, 1e-3);
        faceTo(pl.p, dd > 0.3 ? Math.atan2(dx, dz) : Math.atan2(bx - pl.pos.x, bz - pl.pos.z), 0.12);
        pl.phase += speed * dt * 2.2; pl.p.amp = lerp(pl.p.amp, clamp(speed / 6) * 0.95, 0.1);
        walkPose(pl.p, pl.phase, pl.p.amp, true);
      });
      runners.forEach((rn) => {
        rn.a += (rn.sp * dt) / (72 * rn.lane);
        const [x, z] = trackPos(rn.a, rn.lane);
        rn.p.root.position.set(x, 0, z); rn.p.root.rotation.y = Math.atan2(-84 * Math.sin(rn.a), 60 * Math.cos(rn.a));
        rn.phase += rn.sp * dt * 1.6; walkPose(rn.p, rn.phase, 0.95, true);
      });
    }
  }

  function updateFireworks(dt) {
    const pos = fw.pts.geometry.attributes.position, col = fw.pts.geometry.attributes.color;
    fw.bursts.forEach((b, bi) => {
      b.age += dt;
      if (b.age > b.life) {
        b.age = -rand(0, 0.8); b.life = rand(2, 2.8);
        b.c.set(rand(-45, 45), rand(30, 48), rand(-100, -70)); b.col.set(pick(fw.palette)); b.sp = rand(9, 14);
      }
      const a = Math.max(0, b.age), k = 1 - Math.exp(-a * 2.2), fade = b.age < 0 ? 0 : Math.pow(1 - a / b.life, 1.6);
      for (let i = 0; i < fw.FWP; i++) {
        const d = b.dirs[i], j = bi * fw.FWP + i;
        pos.setXYZ(j, b.c.x + d.x * (b.sp || 10) * k, b.c.y + d.y * (b.sp || 10) * k - a * a * 1.6, b.c.z + d.z * (b.sp || 10) * k);
        const tw = i % 3 === 0 ? 0.6 + 0.4 * Math.sin(time * 30 + i) : 1;
        col.setXYZ(j, b.col.r * fade * tw, b.col.g * fade * tw, b.col.b * fade * tw);
      }
    });
    pos.needsUpdate = true; col.needsUpdate = true;
  }

  /* ------------------------------------------------------------ labels */
  function buildLabels() {
    LABELS.forEach((L) => {
      const el = document.createElement('div'); el.className = 'label3d';
      el.innerHTML = `<div>${L.t}<small>${L.s}</small></div>`;
      el.style.opacity = 0;
      el.addEventListener('click', () => onLabel(L));
      labelsEl.appendChild(el); L.el = el; L.v = new T.Vector3();
    });
  }
  function updateLabels(ch, t) {
    const w = innerWidth, h = innerHeight;
    LABELS.forEach((L) => {
      const on = L.ch === ch && t > 0.18 && t < 0.95 && fadeEl.style.opacity < 0.2;
      if (!on) { if (L.el.style.opacity !== '0') { L.el.style.opacity = 0; L.el.style.pointerEvents = 'none'; } return; }
      const off = SETS[CH[ch].set].position;
      L.v.set(L.p[0] + off.x, L.p[1], L.p[2] + off.z).project(camera);
      const vis = L.v.z < 1 && Math.abs(L.v.x) < 0.9 && L.v.y < 1 - 220 / h && L.v.y > -0.85;
      L.el.style.opacity = vis ? 1 : 0; L.el.style.pointerEvents = vis ? 'auto' : 'none';
      L.el.style.transform = `translate(${((L.v.x + 1) / 2) * w}px, ${((1 - L.v.y) / 2) * h}px) translate(-12px,-50%)`;
    });
  }

  /* ------------------------------------------------------------ loop */
  const clock = new T.Clock();
  const camPos = new T.Vector3(), camLook = new T.Vector3(), tmpV = new T.Vector3(), right = new T.Vector3();
  function render() {
    requestAnimationFrame(render);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!active) return;
    time += dt;
    P += (targetP - P) * Math.min(1, dt * 4);
    if (Math.abs(targetP - P) < 1e-5) P = targetP;
    const f = P * N, ch = Math.min(N - 1, Math.floor(f)), t = clamp(f - ch);
    const C = CH[ch];
    let snap = false;
    if (ch !== currentChapter) { currentChapter = ch; chapterListeners.forEach((fn) => fn(ch)); }
    if (C.set !== curSet) { switchSet(C.set); snap = true; lastHero.set(1e4, 0, 0); }
    applyEnv(ENVS[C.env], snap);
    applyPL(C.pl);
    heroAt(ch, t);
    updateActors(ch, t, dt);
    // camera
    const off = SETS[C.set].position, k = camAt(C, t);
    camPos.set(k.p[0] + off.x, k.p[1], k.p[2] + off.z);
    camLook.set(k.l[0] + off.x, k.l[1], k.l[2] + off.z);
    mouse.sx += (mouse.x - mouse.sx) * 0.05; mouse.sy += (mouse.y - mouse.sy) * 0.05;
    tmpV.subVectors(camLook, camPos).normalize(); right.crossVectors(tmpV, camera.up).normalize();
    const par = C.set === 'sports' && t < 0.3 ? 3 : 0.7;
    camPos.addScaledVector(right, mouse.sx * par); camPos.y += mouse.sy * par * 0.5 + Math.sin(time * 0.6) * 0.04;
    camera.position.copy(camPos); camera.lookAt(camLook);
    sky.position.copy(camera.position);
    sky.children.forEach((c) => { if (c.userData.speed) { c.userData.a += c.userData.speed * dt * 0.2; c.position.x = Math.cos(c.userData.a) * c.userData.r; c.position.z = Math.sin(c.userData.a) * c.userData.r; } });
    // sun follows the action
    sun.target.position.copy(camLook);
    tmpV.set(...ENVS[C.env].sunDir).normalize().multiplyScalar(140);
    sun.position.copy(camLook).add(tmpV);
    // fade between sets
    let fade = 0;
    for (let b = 1; b < N; b++) if (CH[b].set !== CH[b - 1].set) { const d = Math.abs(f - b); if (d < 0.1) fade = Math.max(fade, 1 - d / 0.1); }
    fadeEl.style.opacity = ease(fade).toFixed(3);
    updateLabels(ch, t);
    renderer.render(scene, camera);
  }

  /* ------------------------------------------------------------ public */
  async function init(opts) {
    const report = opts.onProgress || (() => {});
    fadeEl = opts.fadeEl; labelsEl = opts.labelsEl; onLabel = opts.onLabel || onLabel;
    renderer = new T.WebGLRenderer({ canvas: opts.canvas, antialias: !isMobile, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.25 : 1.75));
    renderer.setSize(innerWidth, innerHeight);
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    scene = new T.Scene(); scene.fog = new T.Fog('#cde2f2', 80, 420);
    camera = new T.PerspectiveCamera(isMobile ? 62 : 50, innerWidth / innerHeight, 0.1, 1400);
    hemi = new T.HemisphereLight('#dfefff', '#4a5a3a', 0.7); scene.add(hemi);
    sun = new T.DirectionalLight('#fff3dc', 2.4); sun.castShadow = true;
    sun.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 320 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
    scene.add(sun, sun.target);
    for (let i = 0; i < 3; i++) { const p = new T.PointLight('#ffd9a0', 0, 30, 1.6); scene.add(p); points.push(p); }
    SETS.campus = new T.Group(); SETS.classroom = new T.Group(); SETS.library = new T.Group(); SETS.sports = new T.Group();
    SETS.classroom.position.x = 400; SETS.library.position.x = 800; SETS.sports.position.x = 1300;
    Object.values(SETS).forEach((s) => scene.add(s));
    initGeo();

    const steps = [
      ['Raising the sky…', buildSky], ['Opening the main gate…', buildCampus], ['Setting up classrooms…', buildClassroom],
      ['Stacking the library…', buildLibrary], ['Lighting the stadium…', buildSports],
      ['Welcoming students…', () => {
        hero = person({ shirt: '#1f5fbf', pants: '#1d2435', skin: '#b97b52', hair: '#140d08', bag: '#b3261e' });
        SETS.campus.add(hero.root); buildLabels();
      }],
      ['Polishing the lights…', () => { Object.values(SETS).forEach((s) => (s.visible = true)); renderer.compile(scene, camera); }]
    ];
    for (let i = 0; i < steps.length; i++) { report(i / steps.length, steps[i][0]); await nextFrame(); steps[i][1](); }
    switchSet('campus'); applyEnv(ENVS.dawn, true);
    report(1, 'Ready');
    addEventListener('resize', () => {
      camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight);
    });
    addEventListener('pointermove', (e) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = -((e.clientY / innerHeight) * 2 - 1); });
    render();
  }

  window.CampusFilm = {
    N, init,
    setProgress(p) { targetP = clamp(p); },
    setActive(a) { active = a; if (a) clock.getDelta(); },
    onChapter(fn) { chapterListeners.push(fn); },
    get chapter() { return currentChapter; }
  };
})();
