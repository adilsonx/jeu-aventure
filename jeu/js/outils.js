'use strict';
/* Outils partagés : maths, bruit, géométries colorées, collisions. */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const pas01 = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const amorti = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
const ecartAngle = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const tournerVers = (a, b, l, dt) => a + ecartAngle(a, b) * (1 - Math.exp(-l * dt));
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

function graine(s) {
  return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const alea = graine(20261);           // hasard fixe : le monde est toujours le même
const hasard = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const choix = t => t[Math.random() * t.length | 0];

function hach(x, y) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function bruit(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return lerp(lerp(hach(xi, yi), hach(xi + 1, yi), u), lerp(hach(xi, yi + 1), hach(xi + 1, yi + 1), u), v);
}
function fbm(x, y, n = 4) { let s = 0, a = .5, t = 0; for (let i = 0; i < n; i++) { s += a * bruit(x, y); t += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return s / t; }

/* --- Géométries : formes simples avec teinte par sommet et UV en mètres (projection par la normale) --- */
const _col = new THREE.Color(), _col2 = new THREE.Color(), _m4 = new THREE.Matrix4(), _eu = new THREE.Euler(), _q = new THREE.Quaternion();
function forme(geo, couleur, p = [0, 0, 0], r = [0, 0, 0], e = [1, 1, 1], opt = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.scale(...e);
  if (opt.plat) g.computeVertexNormals();
  const pos = g.attributes.position, nor = g.attributes.normal, n = pos.count, c = new Float32Array(n * 3), uv = new Float32Array(n * 2), k = 1 / (opt.maille || 1), d = opt.decale || 0;
  _col.set(couleur); _col2.set(opt.haut || couleur);
  g.computeBoundingBox(); const y0 = g.boundingBox.min.y, dy = (g.boundingBox.max.y - y0) || 1;
  for (let i = 0; i < n; i++) {
    const t = opt.haut ? (pos.getY(i) - y0) / dy : 0, x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
    c[i * 3] = lerp(_col.r, _col2.r, t); c[i * 3 + 1] = lerp(_col.g, _col2.g, t); c[i * 3 + 2] = lerp(_col.b, _col2.b, t);
    let u = x, v = y; if (ny > nx && ny > nz) v = z; else if (nx > nz) u = z;
    if (opt.couche) { const w = u; u = v; v = w; }
    uv[i * 2] = u * k + d; uv[i * 2 + 1] = v * k + d;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.applyMatrix4(_m4.compose(v3(...p), _q.setFromEuler(_eu.set(r[0], r[1], r[2], r[3] || 'XYZ')), v3(1, 1, 1)));
  return g;
}
function fusion(liste) {
  let n = 0; for (const g of liste) n += g.attributes.position.count;
  const out = new THREE.BufferGeometry();
  for (const [k, s] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) {
    const a = new Float32Array(n * s); let o = 0;
    for (const g of liste) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; }
    out.setAttribute(k, new THREE.BufferAttribute(a, s));
  }
  for (const g of liste) g.dispose();
  return out;
}
const G = {
  boite: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 16), tronc: new THREE.CylinderGeometry(.55, 1, 1, 9, 3),
  cone: new THREE.ConeGeometry(1, 1, 14), sphere: new THREE.SphereGeometry(1, 18, 12), ico: new THREE.IcosahedronGeometry(1, 2), tore: new THREE.TorusGeometry(1, .08, 8, 24)
};
/* Un lot rassemble des formes par matière : une seule maille par matière au final. */
class Lot {
  constructor() { this.m = {}; }
  add(mat, g) { (this.m[mat] ??= []).push(g); return this; }
  bloc(mat, w, h, d, c, x, y, z, r, o) { return this.add(mat, forme(G.boite, c, [x, y, z], r || [0, 0, 0], [w, h, d], { maille: TAILLES[mat], decale: hach(x * 90 | 0, z * 90 | 0), ...o })); }
  f(mat, geo, c, p, e, r, o) { return this.add(mat, forme(geo, c, p, r || [0, 0, 0], typeof e === 'number' ? [e, e, e] : e, { maille: TAILLES[mat], ...o })); }
  fin(parent, ombre = true) { const g = new THREE.Group(); for (const k in this.m) { const m = new THREE.Mesh(fusion(this.m[k]), MAT[k]); m.castShadow = ombre && k !== 'vitre'; m.receiveShadow = true; m.name = k; g.add(m); } if (parent) parent.add(g); return g; }
}

/* --- Matières : textures et reliefs calculés au chargement, tous raccordables --- */
function bruitP(x, y, p) {
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const m = a => ((a % p) + p) % p, h = (a, b) => hach(m(a) + p * 31, m(b) + p * 57);
  return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
}
const fbmP = (x, y, p, n = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < n; i++) { s += a * bruitP(x * p, y * p, p); t += a; a *= .5; p *= 2; } return s / t; };
/* f(u,v) renvoie [r,g,b (0..1), relief (0..1), rugosité] */
function matiere(taille, f, force, base = {}) {
  const n = taille, A = new Uint8ClampedArray(n * n * 4), N = new Uint8ClampedArray(n * n * 4), R = new Uint8ClampedArray(n * n * 4), H = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i, c = f(i / n, j / n); A[o * 4] = c[0] * 255; A[o * 4 + 1] = c[1] * 255; A[o * 4 + 2] = c[2] * 255; A[o * 4 + 3] = 255; H[o] = c[3]; R[o * 4 + 1] = (c[4] ?? .85) * 255; R[o * 4 + 3] = 255; }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const o = j * n + i, dx = (H[j * n + (i + 1) % n] - H[j * n + (i + n - 1) % n]) * force, dy = (H[((j + 1) % n) * n + i] - H[((j + n - 1) % n) * n + i]) * force, l = Math.hypot(dx, dy, 1);
    N[o * 4] = (-dx / l * .5 + .5) * 255; N[o * 4 + 1] = (dy / l * .5 + .5) * 255; N[o * 4 + 2] = (1 / l * .5 + .5) * 255; N[o * 4 + 3] = 255;
  }
  const T = (d, s) => { const t = new THREE.CanvasTexture(toile(n, n, x => x.putImageData(new ImageData(d, n, n), 0, 0))); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (s) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return new THREE.MeshStandardMaterial({ map: T(A, 1), normalMap: T(N), roughnessMap: T(R), roughness: 1, metalness: 0, vertexColors: true, ...base });
}
function toile(w, h, dessin) { const c = document.createElement('canvas'); c.width = w; c.height = h; dessin(c.getContext('2d'), w, h); return c; }
const TAILLES = { platre: 3, bois: 1.6, tuile: 2, pierre: 2.6, tissu: .5, paille: 1.2, ecorce: 1.4, uni: 1, metal: 1, vitre: 1, lueur: 1 };
const MAT = {};
function creerMatieres() {
  const gris = (g, k = 1) => [g * k, g * k, g * k];
  MAT.platre = matiere(256, (u, v) => { const a = fbmP(u, v, 4, 5), b = fbmP(u + .3, v, 16, 3), t = pas01(.62, .75, a) * .12; const g = .86 + b * .14 - t; return [g, g * .985, g * .95, a * .5 + b * .5, .93]; }, 3);
  MAT.bois = matiere(512, (u, v) => {
    const p = Math.floor(u * 6), l = u * 6 - p, o = hach(p, 5), y = (v + o) % 1, grain = fbmP((u * 6 + o * 3) % 1, v * .12 % 1, 32, 3), veine = fbmP(u, v, 8, 4), fente = Math.min(pas01(0, .05, l), pas01(1, .95, l)), about = pas01(0, .008, Math.abs(y - .5));
    const g = (.62 + o * .22 + (grain - .5) * .42 + (veine - .5) * .2) * lerp(.35, 1, fente) * lerp(.45, 1, about); return [g, g * .93, g * .84, fente * .7 * about + grain * .3, .8];
  }, 5);
  MAT.tuile = matiere(512, (u, v) => {
    const R = 8, r = Math.floor(v * R), y = v * R - r, x = u * 8 + (r % 2) * .5, c = Math.floor(x), l = x - c, o = hach(c % 8, r), bord = Math.pow(Math.abs(l - .5) * 2, 6), g = (.72 + o * .3 + (fbmP(u, v, 32, 3) - .5) * .3) * lerp(1, .4, bord) * lerp(1, .5, pas01(.12, 0, y));
    return [g, g * .96, g * .94, (1 - Math.pow(Math.abs(l - .5) * 2, 2)) * .5 + y * .5 - bord * .3, .85];
  }, 7);
  MAT.pierre = matiere(512, (u, v) => {
    const R = 7, dv = v + (fbmP(u, v, 6, 2) - .5) * .02, r = ((Math.floor(dv * R) % R) + R) % R, y = dv * R - Math.floor(dv * R), n = 4, x = u * n + hach(r, 3) + (fbmP(v, u, 6, 2) - .5) * .06, c = ((Math.floor(x) % n) + n) % n, l = x - Math.floor(x), o = hach(c, r + 9);
    const m = Math.min(pas01(0, .06, l), pas01(1, .94, l), pas01(0, .1, y), pas01(1, .9, y)), q = fbmP(u, v, 20, 4), g = lerp(.42, .62 + o * .32 + (q - .5) * .4, m); return [g, g * .97, g * .92, m * .7 + q * .35, .92];
  }, 6);
  MAT.tissu = matiere(128, (u, v) => { const a = Math.sin(u * TAU * 16) * Math.sin(v * TAU * 16) * .5 + .5, g = .78 + a * .16 + fbmP(u, v, 8, 2) * .1; return [...gris(g), a, .95]; }, 1.4);
  MAT.paille = matiere(256, (u, v) => { const a = fbmP(u, v * .12 % 1, 64, 2), b = fbmP(u * .2 % 1, v, 48, 2), g = .5 + a * .4 + b * .25; return [g, g * .9, g * .62, a, .97]; }, 4);
  MAT.ecorce = matiere(256, (u, v) => { const a = Math.abs(fbmP(u, v * .3 % 1, 20, 4) - .5) * 2, b = fbmP(u, v, 6, 3), g = .42 + a * .7 + (b - .5) * .3; return [g, g * .95, g * .88, a, .95]; }, 7);
  MAT.uni = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 });
  MAT.metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .85 });
  MAT.vitre = new THREE.MeshStandardMaterial({ color: 0x8fb4c4, roughness: .08, metalness: .5, transparent: true, opacity: .55, emissive: 0xffb45e, emissiveIntensity: 0 });
  MAT.lueur = new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffa648, emissiveIntensity: .6 });
  for (const k of ['bois', 'platre', 'pierre', 'tuile']) MAT[k].normalScale.set(.9, .9);
}

/* --- Collisions : boîtes alignées et cylindres rangés dans une grille --- */
const CASE = 8, grille = new Map(); let tampon = 0; const _pres = [];
function ranger(c) {
  c.t = 0;
  const x0 = c.r ? c.x - c.r : c.x0, x1 = c.r ? c.x + c.r : c.x1, z0 = c.r ? c.z - c.r : c.z0, z1 = c.r ? c.z + c.r : c.z1;
  for (let i = Math.floor(x0 / CASE); i <= Math.floor(x1 / CASE); i++) for (let j = Math.floor(z0 / CASE); j <= Math.floor(z1 / CASE); j++) {
    const k = i * 4096 + j; let l = grille.get(k); if (!l) grille.set(k, l = []); l.push(c);
  }
  return c;
}
function proches(x, z, r, out = _pres) {
  out.length = 0; tampon++;
  for (let i = Math.floor((x - r) / CASE); i <= Math.floor((x + r) / CASE); i++) for (let j = Math.floor((z - r) / CASE); j <= Math.floor((z + r) / CASE); j++) {
    const l = grille.get(i * 4096 + j); if (l) for (const c of l) if (c.t !== tampon && !c.off) { c.t = tampon; out.push(c); }
  }
  return out;
}
/* Repousse un cylindre (p, rayon r, hauteur h) hors des obstacles. Renvoie vrai s'il a touché. */
function repousser(p, r, h, marche = .45) {
  let touche = false;
  for (let k = 0; k < 2; k++) for (const c of proches(p.x, p.z, r + .2)) {
    if (c.f || c.vue || c.y1 <= p.y + marche || c.y0 >= p.y + h) continue;
    if (c.r) {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || .001, m = r + c.r;
      if (d < m) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; touche = true; }
    } else {
      const nx = clamp(p.x, c.x0, c.x1), nz = clamp(p.z, c.z0, c.z1), dx = p.x - nx, dz = p.z - nz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue; touche = true;
      if (d2 > 1e-7) { const d = Math.sqrt(d2); p.x = nx + dx / d * r; p.z = nz + dz / d * r; }
      else {
        const a = p.x - c.x0, b = c.x1 - p.x, e = p.z - c.z0, f = c.z1 - p.z, m = Math.min(a, b, e, f);
        if (m === a) p.x = c.x0 - r; else if (m === b) p.x = c.x1 + r; else if (m === e) p.z = c.z0 - r; else p.z = c.z1 + r;
      }
    }
  }
  return touche;
}
/* Sol praticable : terrain ou dessus d'une boîte assez basse. */
function solSous(x, z, y, marche = .45) {
  let h = hauteur(x, z);
  for (const c of proches(x, z, .1)) if (!c.r && !c.vue && x > c.x0 - .15 && x < c.x1 + .15 && z > c.z0 - .15 && z < c.z1 + .15) { const t = c.f ? c.f(x, z) : c.y1; if (t <= y + marche && t > h) h = t; } // c.f : tablier de pont en pente
  return h;
}
/* Distance jusqu'au premier obstacle fixe le long d'un rayon (d normalisé), ou max. */
const _rp = [];
function rayon(o, d, max, terrain = 1, sansArbres = false) {
  let best = max;
  const vus = new Set();
  for (let s = 0; s <= max + 3 && s <= best + 5; s += 6) {
    for (const c of proches(o.x + d.x * s, o.z + d.z * s, 4.5, _rp)) {
      if (c.f || vus.has(c)) continue; vus.add(c);
      if (c.r) {
        if (sansArbres) continue;
        const ox = o.x - c.x, oz = o.z - c.z, a = d.x * d.x + d.z * d.z; if (a < 1e-6) continue;
        const b = ox * d.x + oz * d.z, q = ox * ox + oz * oz - c.r * c.r, D = b * b - a * q; if (D < 0) continue;
        const t = (-b - Math.sqrt(D)) / a, y = o.y + d.y * t;
        if (t > 0 && t < best && y > c.y0 && y < c.y1) best = t;
      } else {
        let t0 = 0, t1 = best, ok = true;
        for (const [k, a, b] of [['x', c.x0, c.x1], ['y', c.y0, c.y1], ['z', c.z0, c.z1]]) {
          if (Math.abs(d[k]) < 1e-7) { if (o[k] < a || o[k] > b) { ok = false; break; } continue; }
          let u = (a - o[k]) / d[k], v = (b - o[k]) / d[k]; if (u > v) { const w = u; u = v; v = w; }
          if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) { ok = false; break; }
        }
        if (ok && t0 < best) best = t0;
      }
    }
  }
  if (terrain) for (let s = terrain; s < best; s += terrain) if (o.y + d.y * s < hauteur(o.x + d.x * s, o.z + d.z * s)) {
    let a = s - terrain, b = s; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (o.y + d.y * m < hauteur(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; }
    best = b; break;
  }
  return best;
}
const _vd = new THREE.Vector3();
function visible(a, b) { _vd.subVectors(b, a); const l = _vd.length(); if (l < .5) return true; _vd.divideScalar(l); return rayon(a, _vd, l, 3, true) >= l - .3; }
