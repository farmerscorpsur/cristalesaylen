/* Exhibidor 3D de vidrios de Cristales Aylén.
   Uso: window.Vidrios(rack, {onHover(i), onDemo(i)}) -> {select(i), demo(i), destroy()} o null si no hay WebGL.
   Orden de piezas: 0 común, 1 laminado, 2 templado, 3 DVH, 4 espejo, 5 esmerilado, 6 abertura. */
import * as T from 'three';
import { NITIDA, BORROSA } from './foto.js';

const W = 1.35;
const H = [1.75, 2.0, 2.3, 2.1, 1.95, 1.8, 2.2];
const D = [0.035, 0.07, 0.085, 0.2, 0.045, 0.05, 0.2];
const GAP = matchMedia('(max-width:760px)').matches ? 0.46 : 0.6;
const N = H.length;
const rad = d => d * Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = t => t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

/* ---------- materiales ---------- */
/* En la pasada de reflejo (uR > 0) todo se desvanece con la profundidad bajo el piso. */
const uR = { value: 0 };
function fade(m, extra) {
  m.transparent = true;
  m.onBeforeCompile = s => {
    s.uniforms.uR = uR;
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vYw;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvYw = (modelMatrix * vec4(transformed, 1.0)).y;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uR;\nvarying float vYw;\nvoid main() {');
    if (extra) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + extra);
    s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif (uR > 0.0) gl_FragColor.a *= uR * smoothstep(-1.5, 0.0, vYw);');
  };
  m.customProgramCacheKey = () => 'f' + (extra || '');
  return m;
}
/* El alfa crece con el reflejo: el vidrio es casi invisible salvo donde brilla. */
function glass(color, opacity, rough = 0.04, gain = 1.1) {
  const m = new T.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, transparent: true, opacity, depthWrite: false, envMapIntensity: 1.5, ior: 1.52, specularIntensity: 1 });
  return fade(m, `float brillo = max(totalSpecular.r, max(totalSpecular.g, totalSpecular.b));
       gl_FragColor.a = clamp(diffuseColor.a + brillo * ${gain.toFixed(2)}, 0.0, 1.0);`);
}
function materials() {
  const edge = new T.MeshStandardMaterial({ color: 0x3f9d8a, emissive: 0x2a8f7c, emissiveIntensity: 0.75, roughness: 0.25, transparent: true, opacity: 0.92 });
  const R = {
    clear: glass(0xa9d4e8, 0.1), tint: glass(0xbfe0ea, 0.15), frost: glass(0xf2f8fb, 0.8, 0.75, 0.2),
    edge,
    pvb: new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xcfe6ef, emissiveIntensity: 0.7, roughness: 0.6 }),
    alu: new T.MeshStandardMaterial({ color: 0xc3ccd4, metalness: 0.85, roughness: 0.32, envMapIntensity: 1.4 }),
    dark: new T.MeshStandardMaterial({ color: 0x2b3640, roughness: 0.8 }),
    mirror: new T.MeshStandardMaterial({ color: 0xf3f8fb, metalness: 1, roughness: 0.03, envMapIntensity: 1.7 }),
    grain: new T.MeshStandardMaterial({ color: 0xbfe9e4, emissive: 0x6fb9b4, emissiveIntensity: 0.45, roughness: 0.15, transparent: true, opacity: 0.62 }),
    led: new T.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0, toneMapped: false })
  };
  ['edge', 'pvb', 'alu', 'dark', 'mirror', 'grain', 'led'].forEach(k => fade(R[k]));
  return R;
}
/* Estudio con paneles de luz: es lo que se refleja en los vidrios. */
function studio(renderer) {
  const s = new T.Scene();
  s.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: 0x0b2b49, side: T.BackSide })));
  const panel = (x, y, z, w, h, c, k) => {
    const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide }));
    p.position.set(x, y, z); p.lookAt(0, 1, 0); s.add(p);
  };
  panel(-9, 5, 6, 3, 11, 0xffffff, 7);
  panel(-5, 5, 10, 1, 11, 0xdff1fa, 6);
  panel(8, 4, 8, 2.2, 10, 0xe6f4fb, 5);
  panel(12, 3, -2, 5, 8, 0x7fb9dd, 3);
  panel(-12, 3, -3, 4, 8, 0x7fb9dd, 2.5);
  panel(0, 12, 0, 12, 5, 0xffffff, 3);
  /* ventana de cuatro paños sobre una pared clara: se ve reflejada en el vidrio elegido */
  const win = new T.Group(); win.position.set(-7.6, 2.6, 9.6); s.add(win); win.lookAt(0, 1.2, 0);
  const pan = (x, y, z, w, h, c, k) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); p.position.set(x, y, z); win.add(p); };
  pan(0, 0, 0, 13, 13, 0x6f9dbd, 0.75);
  [[-0.95, 1.1], [0.95, 1.1], [-0.95, -1.1], [0.95, -1.1]].forEach(([x, y]) => pan(x + 0.8, y + 0.5, 0.05, 1.75, 2.05, 0xeaf6fc, 4));
  const g = new T.PMREMGenerator(renderer);
  const rt = g.fromScene(s, 0.02); g.dispose();
  return rt.texture;
}

/* ---------- rotura ---------- */
function clip(poly, mx, my, nx, ny) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = (a[0] - mx) * nx + (a[1] - my) * ny, db = (b[0] - mx) * nx + (b[1] - my) * ny;
    if (da <= 0) out.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
function voronoi(pts, w, h) {
  return pts.map((p, i) => {
    let c = [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]];
    for (let j = 0; j < pts.length && c.length; j++) {
      if (j === i) continue;
      const q = pts[j];
      c = clip(c, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, q[0] - p[0], q[1] - p[1]);
    }
    return c;
  }).filter(c => c.length > 2);
}
function seeds(kind, w, h, hit, small) {
  const pts = [];
  if (kind === 'grano') {
    const nx = small ? 11 : 17, ny = Math.round(nx * h / w), sx = w / nx, sy = h / ny;
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++)
      pts.push([-w / 2 + (x + 0.5 + (Math.random() - 0.5) * 0.8) * sx, (y + 0.5 + (Math.random() - 0.5) * 0.8) * sy]);
  } else {
    [[0.1, 4], [0.32, 7], [0.7, 9], [1.2, 9], [1.8, 8]].forEach(([r, n], k) => {
      for (let i = 0; i < n; i++) {
        const a = (i + k * 0.5 + Math.random() * 0.5) / n * Math.PI * 2, q = r * (0.85 + Math.random() * 0.3);
        const x = hit.x + Math.cos(a) * q, y = hit.y + Math.sin(a) * q;
        if (Math.abs(x) < w / 2 && y > 0 && y < h) pts.push([x, y]);
      }
    });
  }
  return pts;
}
/* Telaraña de rajaduras del laminado, dibujada en una textura. */
function crackTexture(w, h, hit) {
  const c = document.createElement('canvas'), k = 420; c.width = w * k; c.height = h * k;
  const g = c.getContext('2d'), ox = (hit.x + w / 2) * k, oy = (h - hit.y) * k;
  g.strokeStyle = '#fff'; g.lineCap = 'round';
  const rays = [];
  for (let i = 0; i < 17; i++) {
    const a0 = (i + Math.random() * 0.6) / 17 * Math.PI * 2, pts = [[ox, oy]];
    let a = a0, r = 0; const max = (0.55 + Math.random() * 0.7) * k * w;
    while (r < max) { r += 22 + Math.random() * 26; a += (Math.random() - 0.5) * 0.11; pts.push([ox + Math.cos(a) * r, oy + Math.sin(a) * r]); }
    rays.push(pts);
    pts.forEach((p, j) => { if (!j) return; g.globalAlpha = 0.95 - j / pts.length * 0.5; g.lineWidth = Math.max(1, 3.4 - j * 0.16); g.beginPath(); g.moveTo(...pts[j - 1]); g.lineTo(...p); g.stroke(); });
  }
  for (let ring = 1; ring < 9; ring++) rays.forEach((p, i) => {
    const q = rays[(i + 1) % rays.length], j = Math.round(ring * 1.25);
    if (!p[j] || !q[j] || Math.random() < 0.16) return;
    g.globalAlpha = 0.75 - ring * 0.05; g.lineWidth = 1.7; g.beginPath(); g.moveTo(...p[j]); g.lineTo(...q[j]); g.stroke();
  });
  g.globalAlpha = 1;
  const f = g.createRadialGradient(ox, oy, 0, ox, oy, 46); f.addColorStop(0, '#fffffff0'); f.addColorStop(1, '#ffffff00');
  g.fillStyle = f; g.fillRect(ox - 50, oy - 50, 100, 100);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

/* ---------- piezas ---------- */
function build(M) {
  const box = (w, h, d, face, side) => {
    const g = new T.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
    return new T.Mesh(g, [side, side, side, side, face, face]);
  };
  const bar = (w, h, d, x, y, z, m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
  const frame = (w, h, b, d, m) => {
    const g = new T.Group();
    g.add(bar(b, h, d, -w / 2 + b / 2, h / 2, 0, m), bar(b, h, d, w / 2 - b / 2, h / 2, 0, m), bar(w - 2 * b, b, d, 0, b / 2, 0, m), bar(w - 2 * b, b, d, 0, h - b / 2, 0, m));
    return g;
  };
  return H.map((h, i) => {
    const root = new T.Group(), body = new T.Group(), extra = {}; root.add(body);
    if (i === 0) body.add(box(W, h, D[0], M.clear, M.edge));
    if (i === 1) {
      const a = box(W, h, 0.028, M.tint, M.edge), b = box(W, h, 0.028, M.tint, M.edge); a.position.z = 0.021; b.position.z = -0.021;
      body.add(a, b, frame(W - 0.004, h - 0.002, 0.012, 0.014, M.pvb));
    }
    if (i === 2) body.add(box(W, h, D[2], M.clear, M.edge));
    if (i === 3) {
      const a = box(W, h, 0.035, M.clear, M.edge), b = box(W, h, 0.035, M.clear, M.edge); a.position.z = 0.082; b.position.z = -0.082;
      const f = frame(W - 0.05, h - 0.05, 0.05, 0.128, M.alu); f.position.y = 0.025; body.add(f, a, b);
    }
    if (i === 4) {
      const g = new T.BoxGeometry(W, h, D[4]); g.translate(0, h / 2, 0);
      body.add(new T.Mesh(g, [M.edge, M.edge, M.edge, M.edge, M.mirror, M.dark]));
      const f = frame(W - 0.16, h - 0.16, 0.035, 0.006, M.led); f.position.set(0, 0.08, D[4] / 2 + 0.003); body.add(f);
      extra.glow = halo(W * 2.3, h * 1.75); extra.glow.position.set(0, h / 2, -0.08); body.add(extra.glow);
    }
    if (i === 5) {
      extra.frost = box(W, h, D[5], M.frost, M.edge); body.add(extra.frost);
      const load = src => { const t = new T.Texture(), im = new Image(); t.colorSpace = T.SRGBColorSpace; im.onload = () => { t.image = im; t.needsUpdate = true; }; im.src = src; return t; };
      const pl = (src, z) => { const p = new T.Mesh(new T.PlaneGeometry(W, h), fade(new T.MeshBasicMaterial({ map: load(src), opacity: 0, depthWrite: false, toneMapped: false }))); p.position.set(0, h / 2, z); p.visible = false; body.add(p); return p; };
      extra.sharp = pl(NITIDA, D[5] / 2 + 0.004); extra.blur = pl(BORROSA, D[5] / 2 + 0.006);
    }
    if (i === 6) {
      body.add(frame(W, h, 0.075, D[6], M.alu));
      extra.sash = [-1, 1].map(s => {
        const g = new T.Group(), w = W / 2 - 0.03, hh = h - 0.16, gl = box(w - 0.09, hh - 0.1, 0.02, M.clear, M.edge);
        gl.position.y = 0.05; g.add(frame(w, hh, 0.055, 0.055, M.alu), gl);
        g.position.set(s * (W / 4 - 0.022), 0.08, s * 0.036); body.add(g); return g;
      });
    }
    if (i !== 6) {
      const t = streak(), st = new T.Mesh(new T.PlaneGeometry(W - 0.02, h - 0.02), fade(new T.MeshBasicMaterial({ map: t, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: i === 4 ? 0.8 : i === 5 ? 0.25 : 0.42 })));
      st.position.set(0, h / 2, (i === 3 ? 0.1 : D[i] / 2) + 0.009); st.renderOrder = 2; body.add(st); extra.streak = t;
    }
    const sh = halo(W * 1.25, 0.75, '0,8,20', 0.75, false); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.004; root.add(sh);
    return { root, body, extra, h, x: 0, z: 0, ry: rad(-64), lift: 0, intro: 0, shards: null, led: 0, ledTo: 0, open: 0, openTo: 0, shake: 0 };
  });
}
function streak() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const r = g.createLinearGradient(0, 40, 256, 216);
  [[0, 0], [0.3, 0], [0.34, 0.75], [0.44, 0.9], [0.47, 0.05], [0.51, 0.05], [0.53, 0.5], [0.57, 0.5], [0.6, 0], [1, 0]].forEach(([p, a]) => r.addColorStop(p, `rgba(215,238,250,${a})`));
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.repeat.set(0.8, 0.8); return t;
}
function halo(w, h, rgb = '190,230,255', a = 0.9, add = true) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  r.addColorStop(0, `rgba(${rgb},${a})`); r.addColorStop(0.45, `rgba(${rgb},${a * 0.45})`); r.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new T.Mesh(new T.PlaneGeometry(w, h), fade(new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), opacity: add ? 0 : 1, depthWrite: false, toneMapped: false, blending: add ? T.AdditiveBlending : T.NormalBlending })));
}

/* ---------- escena ---------- */
window.Vidrios = function (rack, cb = {}) {
  const host = rack.closest('.hx') || rack;
  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  const small = matchMedia('(max-width:760px)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let dpr = Math.min(devicePixelRatio || 1, small ? 1.75 : 2), reflect = true;
  renderer.setPixelRatio(dpr); renderer.autoClear = false;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const cv = renderer.domElement; cv.className = 'glcv'; cv.setAttribute('aria-hidden', 'true'); host.prepend(cv);

  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 0.1, 60), group = new T.Group();
  scene.environment = studio(renderer); scene.add(group);
  const key = new T.DirectionalLight(0xffffff, 2.2); key.position.set(-4, 6, 6); scene.add(key, new T.AmbientLight(0x9fc4de, 0.5));
  const M = materials(), P = build(M); P.forEach(p => group.add(p.root));

  const waves = makeWaves(); waves.visible = false; group.add(waves);

  let cur = 2, W0 = 1, H0 = 1, box = null, demo = null, t0 = performance.now(), last = t0, raf = 0, seen = true, dead = false, px = 0, py = 0, mx = 0, my = 0, slow = 0, pend = null;

  function layout() {
    const a = host.getBoundingClientRect(), r = rack.querySelector('.rview').getBoundingClientRect();
    W0 = a.width; H0 = a.height; if (!W0 || !r.width) return;
    box = { l: r.left - a.left, t: r.top - a.top, w: r.width, h: r.height };
    renderer.setSize(W0, H0, false);
    const need = (N - 1) * GAP + (small ? 1.25 : 1.55), tan = Math.tan(rad(26) / 2);
    /* distancia para que la fila entre en el recuadro .rview, a lo ancho y a lo alto */
    const dist = Math.max(need / (2 * tan) * (H0 / box.w), 3.0 / (2 * tan) * (H0 / box.h));
    cam.aspect = W0 / H0; cam.position.set(0, 1.9, dist); cam.lookAt(0, 1.12, 0);
    cam.setViewOffset(W0, H0, W0 / 2 - (box.l + box.w / 2), H0 / 2 - (box.t + box.h / 2), W0, H0);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  const v = new T.Vector3(), ray = new T.Raycaster();
  const restX = i => (i - (N - 1) / 2) * GAP;
  function indexAt(cx, cy) {
    const a = host.getBoundingClientRect(), x = cx - a.left, y = cy - a.top;
    if (!box || y < box.t - 20 || y > box.t + box.h || x < box.l - 30 || x > box.l + box.w + 30) return -1;
    let best = -1, bd = 1e9;
    for (let i = 0; i < N; i++) {
      v.set(P[i].x, 1, P[i].z); v.project(cam);
      const d = Math.abs((v.x + 1) / 2 * W0 - x) * (i === cur ? 0.62 : 1); if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  function hitPoint(e) {
    const p = P[cur], def = { x: 0.12, y: p.h * 0.6 };
    if (!e) return def;
    const a = host.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((e.clientX - a.left) / W0 * 2 - 1, 1 - (e.clientY - a.top) / H0 * 2), cam);
    const pl = new T.Plane().setFromNormalAndCoplanarPoint(new T.Vector3(0, 0, 1).applyQuaternion(p.root.getWorldQuaternion(new T.Quaternion())), p.root.getWorldPosition(new T.Vector3()));
    const q = ray.ray.intersectPlane(pl, new T.Vector3()); if (!q) return def;
    p.root.worldToLocal(q);
    return { x: clamp(q.x, -W / 2 + 0.1, W / 2 - 0.1), y: clamp(q.y, 0.15, p.h - 0.1) };
  }

  /* ---------- demostraciones ---------- */
  function endDemo() {
    if (!demo) return; const p = P[demo.i];
    if (p.shards) { p.root.remove(p.shards.g); p.shards.list.forEach(s => s.m.geometry.dispose()); p.shards = null; }
    p.body.visible = true;
    if (demo.crack) { p.body.remove(demo.crack); demo.crack.material.map.dispose(); demo.crack.material.dispose(); demo.crack.geometry.dispose(); }
    if (demo.i === 5) { p.extra.sharp.visible = p.extra.blur.visible = false; }
    waves.visible = false; demo = null;
  }
  function shatter(i, kind, hit) {
    const p = P[i], g = new T.Group(), list = [], d = D[i];
    voronoi(seeds(kind, W, p.h, hit, small), W, p.h).forEach(c => {
      const cx = c.reduce((s, q) => s + q[0], 0) / c.length, cy = c.reduce((s, q) => s + q[1], 0) / c.length;
      const geo = new T.ExtrudeGeometry(new T.Shape(c.map(q => new T.Vector2(q[0] - cx, q[1] - cy))), { depth: d, bevelEnabled: false }); geo.translate(0, 0, -d / 2);
      const m = new T.Mesh(geo, kind === 'grano' ? [M.grain, M.grain] : [M.tint, M.edge]); m.position.set(cx, cy, 0); g.add(m);
      const dx = cx - hit.x, dy = cy - hit.y, r = Math.hypot(dx, dy) || 0.01, big = kind === 'punta', f = big ? 1.1 : 0.55;
      list.push({ m, o: [cx, cy], wait: big ? r * 0.05 : r * 0.13 + Math.random() * 0.05, p: [cx, cy, 0], r: [0, 0, 0],
        v: [dx / r * f * Math.random() * (1.4 - Math.min(r, 1)) , dy / r * f * 0.5 * Math.random(), (0.35 + Math.random() * (big ? 1.5 : 0.9)) * (Math.random() < 0.25 ? -0.6 : 1)],
        w: [0, 0, 0].map(() => (Math.random() - 0.5) * (big ? 5 : 9)), floor: big ? 0.05 : 0.03 + Math.random() * 0.05 });
    });
    p.root.add(g); p.body.visible = false; p.shards = { g, list };
  }
  function runDemo(i, e) {
    if (i !== cur) select(i);
    endDemo(); const hit = hitPoint(e), p = P[i];
    demo = { i, t: 0 };
    if (i === 0) { shatter(0, 'punta', hit); demo.len = 3.4; }
    if (i === 2) { shatter(2, 'grano', hit); demo.len = 3.4; }
    if (i === 1) {
      const m = new T.Mesh(new T.PlaneGeometry(W, p.h), new T.MeshBasicMaterial({ map: crackTexture(W, p.h, hit), transparent: true, depthWrite: false }));
      m.position.set(0, p.h / 2, D[1] / 2 + 0.006); p.body.add(m); demo.crack = m; demo.len = 4.2; p.shake = 1;
    }
    if (i === 3) { waves.visible = true; demo.len = 6; }
    if (i === 4) { p.ledTo = p.ledTo ? 0 : 1; demo.len = 0.1; }
    if (i === 5) { p.extra.sharp.visible = p.extra.blur.visible = true; demo.len = 5; }
    if (i === 6) { p.openTo = p.openTo ? 0 : 1; demo.len = 0.1; }
    cb.onDemo && cb.onDemo(i, i === 4 ? !!p.ledTo : i === 6 ? !!p.openTo : true);
    kick();
  }
  function stepDemo(dt) {
    if (!demo) return; demo.t += dt; if (pend !== null && demo.t >= 1.2) { const i = pend; pend = null; if (i !== cur && cb.onHover) { cb.onHover(i); return; } } const t = demo.t, p = P[demo.i], back = demo.len - 0.85;
    if (p.shards) {
      const k = ease((t - back) / 0.8);
      p.shards.list.forEach(s => {
        if (t < back) {
          if (t < s.wait) return;
          s.v[1] -= 7.5 * dt;
          for (let a = 0; a < 3; a++) { s.p[a] += s.v[a] * dt; s.r[a] += s.w[a] * dt; }
          if (s.p[1] < s.floor) { s.p[1] = s.floor; s.v[1] *= -0.22; s.v[0] *= 0.6; s.v[2] *= 0.6; s.w = s.w.map(q => q * 0.4); if (Math.abs(s.v[1]) < 0.35) { s.v[1] = 0; s.r[0] = damp(s.r[0], Math.round((s.r[0] - 1.57) / 3.1416) * 3.1416 + 1.57, 14, dt); } }
          s.m.position.set(...s.p); s.m.rotation.set(...s.r);
        } else {
          s.m.position.set(s.p[0] + (s.o[0] - s.p[0]) * k, s.p[1] + (s.o[1] - s.p[1]) * k, s.p[2] * (1 - k));
          s.m.rotation.set(s.r[0] * (1 - k), s.r[1] * (1 - k), s.r[2] * (1 - k));
        }
      });
    }
    if (demo.crack) demo.crack.material.opacity = Math.min(1, t / 0.05) * (1 - ease((t - back) / 0.8));
    if (demo.i === 5) {
      const out = 1 - ease((t - back) / 0.8);
      p.extra.sharp.material.opacity = ease(t / 0.5) * out; p.extra.blur.material.opacity = ease((t - 1.5) / 1.3) * out;
    }
    if (demo.i === 3) updateWaves(t, Math.min(1, t / 0.5) * (1 - ease((t - back) / 0.8)));
    if (t >= demo.len) endDemo();
  }
  function makeWaves() {
    const g = new T.Group();
    for (let k = 0; k < 9; k++) {
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(180 * 3), 3)); geo.setAttribute('color', new T.BufferAttribute(new Float32Array(180 * 3), 3));
      const l = new T.Line(geo, new T.LineBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); l.frustumCulled = false; g.add(l);
    }
    return g;
  }
  function updateWaves(t, a) {
    const p = P[3]; waves.position.copy(p.root.position); waves.rotation.copy(p.root.rotation);
    waves.children.forEach((l, k) => {
      const pos = l.geometry.attributes.position, col = l.geometry.attributes.color, y0 = 0.35 + k * (p.h - 0.7) / 8;
      for (let i = 0; i < 180; i++) {
        const z = -1.9 + i / 179 * 3.4, inside = z > -0.08, amp = inside ? 0.012 : 0.12 * Math.min(1, (z + 1.9) * 1.6);
        const fade = inside ? 0.34 * clamp(1 - z / 1.5, 0, 1) : clamp((z + 1.9) * 1.4, 0, 1);
        pos.setXYZ(i, (k % 3 - 1) * 0.3, y0 + Math.sin(z * 13 - t * 15 + k * 0.9) * amp, z);
        col.setXYZ(i, 0.75 * fade * a, 0.92 * fade * a, fade * a);
      }
      pos.needsUpdate = col.needsUpdate = true;
    });
  }

  /* ---------- bucle ---------- */
  function select(i) { if (i === cur) return; if (demo && demo.i !== i) endDemo(); cur = i; P[4].ledTo = P[6].openTo = 0; kick(); }
  function step(dt, now) {
    const age = (now - t0) / 1000; mx = damp(mx, px, 5, dt); my = damp(my, py, 5, dt);
    group.rotation.y = rad(8) + mx * 0.13 + (calm ? 0 : Math.sin(now / 2600) * 0.018); group.rotation.x = my * 0.045;
    P.forEach((p, i) => {
      const on = i === cur, side = Math.sign(i - cur), dvh = on && demo && demo.i === 3;
      const tx = on ? restX(i) * 0.72 : restX(i) + side * 0.3, tz = on ? 1.15 : -Math.abs(i - cur) * 0.06, tr = on ? (dvh ? rad(-58) : rad(-20)) : rad(-64);
      p.x = damp(p.x, tx, 7, dt); p.z = damp(p.z, tz, 7, dt); p.ry = damp(p.ry, tr, 7, dt);
      p.intro = calm ? 1 : ease((age - 0.12 - i * 0.09) / 0.95);
      p.shake = damp(p.shake, 0, 6, dt);
      p.root.position.set(p.x + (1 - p.intro) * 2.4, 0, p.z); p.root.rotation.set(-(1 - p.intro) * 1.25 + Math.sin(now / 18) * p.shake * 0.03, p.ry, 0);
      p.root.visible = p.intro > 0.01;
      if (p.extra.streak) p.extra.streak.offset.x = 0.1 + (p.ry + rad(20)) * 0.45 - mx * 0.5 + (calm ? 0 : Math.sin(now / 2600 + i) * 0.05);
      if (i === 4) { p.led = damp(p.led, p.ledTo, 6, dt); p.extra.glow.material.opacity = p.led * 0.85; M.led.opacity = p.led; }
      if (i === 6) { p.open = damp(p.open, p.openTo, 4, dt); p.extra.sash[0].position.x = -(W / 4 - 0.022) + p.open * (W / 2 - 0.06); }
    });
    stepDemo(dt);
  }
  function draw() {
    renderer.clear();
    if (reflect) { uR.value = 0.3; group.scale.y = -1; renderer.render(scene, cam); group.scale.y = 1; uR.value = 0; renderer.clearDepth(); }
    renderer.render(scene, cam);
  }
  function loop(now) {
    raf = 0; if (dead) return;
    if (!host.isConnected) return destroy();
    if (!seen || document.hidden) return;
    const real = (now - last) / 1000, dt = Math.min(0.04, Math.max(0, real)); last = now; step(dt, now); draw();
    /* si el equipo no llega, baja calidad en vez de trabarse */
    if (real < 0.5) { slow = slow * 0.95 + (real > 0.03 ? 0.05 : 0); if (slow > 0.6 && now - t0 > 2500) { slow = 0; if (dpr > 1) { dpr = Math.max(1, dpr - 0.5); renderer.setPixelRatio(dpr); layout(); } else reflect = false; } }
    raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(loop); } }

  /* ---------- entrada ---------- */
  const onMove = e => {
    if (e.pointerType !== 'mouse') return;
    const a = host.getBoundingClientRect(); px = (e.clientX - a.left) / a.width - 0.5; py = (e.clientY - a.top) / a.height - 0.5;
    if (e.target.closest('a,button,.gcard')) { host.style.cursor = ''; return; }
    const i = indexAt(e.clientX, e.clientY); host.style.cursor = i < 0 ? '' : 'pointer';
    /* mientras se rompe no cambia de vidrio: se retoma apenas termina el golpe */
    if (demo && demo.t < 1.2) { pend = i >= 0 ? i : null; return; }
    if (i >= 0 && cb.onHover) cb.onHover(i);
  };
  let down = null;
  const onDown = e => { down = [e.clientX, e.clientY]; };
  const onUp = e => {
    if (!down || e.target.closest('a,button,.gcard')) { down = null; return; }
    const dx = e.clientX - down[0], dy = e.clientY - down[1]; down = null;
    const i = indexAt(e.clientX, e.clientY); if (i < 0) return;
    if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy)) { cb.onHover && cb.onHover((cur + (dx < 0 ? 1 : N - 1)) % N, true); return; }
    if (Math.hypot(dx, dy) > 12) return;
    if (i === cur) { cb.onHover && cb.onHover(i, true); runDemo(i, e); } else cb.onHover && cb.onHover(i, true);
  };
  host.addEventListener('pointermove', onMove); host.addEventListener('pointerdown', onDown); host.addEventListener('pointerup', onUp);
  const ro = new ResizeObserver(() => { layout(); kick(); }); ro.observe(host); ro.observe(rack);
  const io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; if (seen) kick(); }); io.observe(host);
  const onVis = () => { if (!document.hidden) kick(); }; document.addEventListener('visibilitychange', onVis);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!dead) { rack.classList.remove('gl'); destroy(); } });

  function destroy() {
    if (dead) return; dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', onVis);
    host.removeEventListener('pointermove', onMove); host.removeEventListener('pointerdown', onDown); host.removeEventListener('pointerup', onUp);
    scene.traverse(o => { o.geometry && o.geometry.dispose(); }); renderer.dispose(); cv.remove();
  }
  P.forEach((p, i) => { p.x = restX(i); });
  layout(); kick();
  return { select, demo: i => runDemo(i), destroy, _step: (s, n = 1) => { for (let k = 0; k < n; k++) { last += s * 1000; step(s, last); } draw(); }, _pause: () => { dead = true; } };
};
