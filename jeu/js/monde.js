'use strict';
/* L'île de Valbrume : relief, routes, sol peint, eau, ciel, forêt. */
const TAILLE = 1280, DEMI = TAILLE / 2, SEG = 512, PAS = TAILLE / SEG, NV = SEG + 1;
const relief = new Float32Array(NV * NV);
const LAC = { id: 'lac', nom: 'Lac aux Brumes', x: -55, z: -50, r: 34, niv: 7.6 };
const LIEUX = [
  { id: 'village', nom: 'Valbrume', x: 30, z: 50, r: 70, h: 9 },
  { id: 'ferme', nom: 'Les Granges', x: -140, z: 115, r: 38, h: 10 },
  { id: 'port', nom: 'Port-Sel', x: 200, z: 148, r: 34, h: 3 },
  { id: 'manoir', nom: 'Manoir Corvin', x: 190, z: -60, r: 34, h: 20 },
  { id: 'camp', nom: 'Camp du receleur', x: -188, z: -20, r: 17, h: 14 },
  { id: 'pins', nom: 'Les Pins', x: 70, z: -132, r: 26, h: 17 },
  { id: 'ruines', nom: 'Ruines du Col', x: -70, z: -200, r: 21, h: 44 },
  { id: 'phare', nom: 'Phare des Brisants', x: -218, z: 176, r: 17, h: 9 },
  // terres nouvelles : f = étendue du raccord avec le relief
  { id: 'quais', nom: 'Quais de Valbrume', x: 50, z: 163, r: 62, h: 5, f: 1.3 },
  { id: 'cite', nom: 'La Cité', x: 50, z: 430, r: 92, h: 8, f: 1.25 },
  { id: 'hautecime', nom: 'Château de Hautecime', x: 90, z: -462, r: 50, h: 52, f: 1.4 },
  { id: 'brumes', nom: 'Château des Brumes', x: -440, z: 45, r: 56, h: 5, f: 1.35 },
  { id: 'caserne', nom: 'Camp militaire du Levant', x: 450, z: 5, r: 74, h: 7, f: 1.3 },
  { id: 'marina', nom: 'Marina des Cygnes', x: -120, z: 332, r: 27, h: 3, f: 1.5 },
  { id: 'pic', nom: 'Pic du Corbeau', x: -150, z: -490, r: 13, h: 104, f: 2.2 }
];
const lieu = id => LIEUX.find(l => l.id === id) || LAC;
const ROUTES = [
  { l: 6.4, p: [[30, 50], [90, 62], [140, 105], [178, 140], [200, 148]] },
  { l: 6.4, p: [[30, 50], [80, 10], [135, -30], [168, -50], [180, -60]] },
  { l: 6.4, p: [[30, 50], [-30, 75], [-90, 95], [-140, 115]] },
  { l: 5, p: [[-140, 115], [-180, 140], [-208, 166]] },
  { l: 5, p: [[-140, 115], [-165, 60], [-178, 0], [-180, -14]] },
  { l: 6, p: [[80, 10], [70, -60], [70, -120]] },
  { l: 2.4, sentier: true, p: [[-188, -20], [-165, -90], [-115, -150], [-72, -190]] },
  // nouvelles routes ; celles qui croisent un fleuve y passent en ligne droite, sur un pont
  { l: 6.4, neuf: 1, p: [[50, 54], [50, 75], [50, 100], [50, 135], [50, 165], [50, 190], [50, 215], [50, 235], [50, 260], [50, 290], [50, 320], [50, 345], [50, 370], [50, 400], [50, 430], [50, 460], [50, 490], [50, 512]] },
  { l: 6, neuf: 1, rue: 1, p: [[-10, 135], [20, 135], [50, 135], [80, 135], [110, 135]] }, { l: 6, neuf: 1, rue: 1, p: [[-10, 190], [20, 190], [50, 190], [80, 190], [110, 190]] },
  { l: 6, neuf: 1, rue: 1, p: [[-10, 135], [-10, 162], [-10, 190]] }, { l: 6, neuf: 1, p: [[110, 190], [110, 162], [110, 135], [116, 116], [131, 101]] },
  { l: 6, neuf: 1, rue: 1, p: [[-10, 370], [20, 370], [50, 370], [80, 370], [110, 370]] }, { l: 6, neuf: 1, rue: 1, p: [[-10, 430], [20, 430], [50, 430], [80, 430], [110, 430]] }, { l: 6, neuf: 1, rue: 1, p: [[-10, 490], [20, 490], [50, 490], [80, 490], [110, 490]] },
  { l: 6, neuf: 1, rue: 1, p: [[-10, 370], [-10, 400], [-10, 430], [-10, 460], [-10, 490]] }, { l: 6, neuf: 1, rue: 1, p: [[110, 370], [110, 400], [110, 430], [110, 460], [110, 490]] },
  { l: 5.4, neuf: 1, p: [[-10, 400], [-45, 396], [-86, 372], [-116, 340]] },
  { l: 6, neuf: 1, p: [[70, -120], [64, -138], [64, -160], [70, -185], [85, -212], [85, -235], [85, -262], [85, -300], [85, -330], [85, -352], [70, -378], [25, -392], [-25, -405], [-52, -432], [-30, -462], [10, -464], [40, -462], [56, -462]] },
  { l: 6.4, neuf: 1, p: [[135, -30], [172, -16], [212, 2], [236, 5], [262, 5], [300, 5], [335, 5], [355, 5], [385, 5], [420, 5], [455, 5], [500, 5]] },
  { l: 6, neuf: 1, p: [[-165, 60], [-198, 52], [-228, 45], [-256, 45], [-300, 45], [-335, 45], [-355, 45], [-372, 45], [-384, 45]] },
  { l: 2.4, neuf: 1, sentier: true, p: [[-52, -432], [-90, -440], [-118, -462], [-138, -482]] }
];
/* Quatre terres entourent l'île d'origine : un fleuve circulaire et quatre bras les séparent. */
const FLEUVES = [[.803, .596, 1.2], [-.778, .628, .4], [.75, -.661, 2.4], [-.71, -.704, 4]], BASTION = { x: -440, z: 45 };
const PONTS = []; globalThis.routesAnciennes = () => ROUTES.filter(r => !r.neuf);
const eau = (x, z) => Math.hypot(x - LAC.x, z - LAC.z) < 38.5 ? LAC.niv : 0;

function hauteur(x, z) {
  const gx = clamp((x + DEMI) / PAS, 0, SEG - .001), gz = clamp((z + DEMI) / PAS, 0, SEG - .001), i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, k = j * NV + i;
  const a = relief[k], b = relief[k + 1], c = relief[k + NV], d = relief[k + NV + 1];
  return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
}
function normaleSol(x, z, out = v3()) { const e = 1.2; return out.set(hauteur(x - e, z) - hauteur(x + e, z), 2 * e, hauteur(x, z - e) - hauteur(x, z + e)).normalize(); }

/* Hauteur des terres extérieures ; b est le même bruit que celui de l'ancienne côte, ce qui garde au fleuve une largeur régulière. */
function terreNeuve(x, z, b) {
  const r = Math.hypot(x, z); if (r < 230) return -9; const rive = pas01(1.02, 1.2, r / 300 + b), cote = pas01(1.0, .87, Math.pow(x ** 4 + z ** 4, .25) / 596 + b * .5 + (fbm(x * .02 + 31, z * .02, 3) - .5) * .12); let T = rive * cote;
  for (const [ax, az, ph] of FLEUVES) { const t = x * ax + z * az; if (t > 0) { const w = 19 + Math.max(0, t - 330) * .07; T *= pas01(w, w + 27, Math.abs(x * az - z * ax + Math.sin(t * .021 + ph) * 15)); } }
  if (T <= 0) return -9; const nord = pas01(-300, -430, z) * pas01(1.25, .7, Math.abs(x) / -z), ouest = pas01(-250, -360, x) * pas01(1.2, .7, Math.abs(z) / -x), n = fbm(x * .013 + 7, z * .013 + 2) - .5, crete = 1 - Math.abs(fbm(x * .017 + 9, z * .017 + 4, 5) - .5) * 2, g = (a, c, s) => Math.exp(-((x - a) ** 2 + (z - c) ** 2) / (2 * s * s)); let h = -9 + T * 15 + T * n * (12 + 14 * Math.max(nord, ouest));
  h += T * T * (nord * (14 + crete * 16 + g(-150, -500, 62) * (46 + crete * 46) + g(-20, -545, 50) * (40 + crete * 52) + g(215, -505, 52) * (34 + crete * 44) + g(90, -462, 74) * 30) + ouest * ((g(-470, -110, 58) + g(-510, 170, 52)) * (18 + crete * 26))); return T > .85 ? Math.max(h, lerp(-9, 2.4, pas01(.8, 1, T))) : h;
}
function creerRelief() {
  for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) {
    const x = i * PAS - DEMI, z = j * PAS - DEMI, b = (fbm(x * .009 + 50, z * .009 + 3) - .5) * .4, d = Math.hypot(x, z) / 300 + b, terre = pas01(1.03, .74, d);
    let h = -9; if (terre > 0) {
      h += terre * 15 + terre * (fbm(x * .013 + 7, z * .013 + 2) - .5) * 24;
      const m = Math.exp(-((x + 70) ** 2 + (z + 215) ** 2) / (2 * 62 ** 2)), crete = 1 - Math.abs(fbm(x * .02 + 9, z * .02 + 4, 5) - .5) * 2;
      h += terre * m * (34 + crete * 42) + terre * 15 * Math.exp(-((x - 205) ** 2 + (z + 80) ** 2) / (2 * 55 ** 2));
    }
    h = Math.max(h, terreNeuve(x, z, b));
    for (const l of LIEUX) { const q = Math.hypot(x - l.x, z - l.z); if (q < l.r * (l.f || 1.8)) h = lerp(h, l.h, pas01(l.r * (l.f || 1.7), l.r * .98, q)); }
    const q = Math.hypot(x - LAC.x, z - LAC.z);
    if (q < LAC.r * 2.3) { h = lerp(h, 8.6, pas01(LAC.r * 2.2, LAC.r * 1.15, q)); h -= 6.5 * pas01(LAC.r * 1.12, LAC.r * .45, q); h += 8 * pas01(9, 3, q); }
    { // douves du château des Brumes et canal vers le fleuve
      const dx = x - BASTION.x, dz = z - BASTION.z, s = Math.max(Math.abs(dx), Math.abs(dz)); if (s < 62) h = lerp(h, -4.5, pas01(35, 38.5, s) * pas01(54, 50, s)); if (x > -430 && x < -270) h = Math.min(h, lerp(h, -4.5, pas01(12, 6, Math.abs(z - 94))));
    }
    relief[j * NV + i] = h;
  }
  // routes : profil lissé, puis terrain ramené au niveau de la chaussée
  for (const r of ROUTES) {
    const c = new THREE.CatmullRomCurve3(r.p.map(p => v3(p[0], 0, p[1])), false, 'centripetal'), n = Math.ceil(c.getLength() / 4);
    r.pts = c.getSpacedPoints(n); r.pts.forEach(p => { const h = hauteur(p.x, p.z); p.eau = !!r.neuf && h < 1; p.y = p.eau ? 7.6 : Math.max(2, h); });
    for (let k = 0; k < (r.sentier ? 12 : 60); k++) for (let i = 1; i < n; i++) r.pts[i].y = (r.pts[i - 1].y + r.pts[i].y * 2 + r.pts[i + 1].y) / 4;
    const dmin = new Map(), bord = r.l / 2 + (r.sentier ? 1 : 2.4), large = bord + (r.sentier ? 5 : 11);
    for (let s = 0; s < n; s++) {
      const a = r.pts[s], b = r.pts[s + 1], dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz; if (a.eau && b.eau) continue;
      for (let j = Math.floor((Math.min(a.z, b.z) - large + DEMI) / PAS); j <= (Math.max(a.z, b.z) + large + DEMI) / PAS; j++) for (let i = Math.floor((Math.min(a.x, b.x) - large + DEMI) / PAS); i <= (Math.max(a.x, b.x) + large + DEMI) / PAS; i++) {
        if (i < 0 || j < 0 || i >= NV || j >= NV) continue;
        const x = i * PAS - DEMI, z = j * PAS - DEMI, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / L, 0, 1), d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t), k = j * NV + i, v = dmin.get(k);
        if (d < large && (!v || d < v[0])) dmin.set(k, [d, lerp(a.y, b.y, t)]);
      }
    }
    for (const [k, [d, h]] of dmin) relief[k] = lerp(relief[k], h, pas01(large, bord, d));
    for (let i = 0; i <= n; i++) if (r.pts[i].eau) { let j = i; while (j < n && r.pts[j + 1].eau) j++; PONTS.push({ r, i0: Math.max(0, i - 3), i1: Math.min(n, j + 3) }); i = j; }
  }
  for (const r of ROUTES) for (const p of r.pts) { const k = Math.floor(p.x / 16) * 4096 + Math.floor(p.z / 16); let l = casesR.get(k); if (!l) casesR.set(k, l = []); l.push(p.x, p.z, r.l / 2, r.sentier ? 1 : 0, r.neuf ? 1 : 0); }
}
/* Points de route rangés par cases de 16 m. Au-delà de 40 m, la distance exacte n'intéresse personne. */
const casesR = new Map(); let sansNeuf = false;
function distRoute(x, z, sentiers = true) { let m = 40; const I = Math.floor(x / 16), K = Math.floor(z / 16); for (let e = 0; e <= 3 && m > (e - 1) * 16; e++) for (let i = -e; i <= e; i++) for (let j = -e; j <= e; j += (Math.abs(i) === e || !e) ? 1 : 2 * e) { const l = casesR.get((I + i) * 4096 + K + j); if (l) for (let k = 0; k < l.length; k += 5) { if ((l[k + 3] && !sentiers) || (l[k + 4] && sansNeuf)) continue; const d = Math.hypot(l[k] - x, l[k + 1] - z) - l[k + 2]; if (d < m) m = d; } } return m; }

/* Graphe routier pour la police */
const NOEUDS = [];
function creerGraphe() {
  for (const r of ROUTES) if (!r.sentier) { let av = -1; for (const p of r.pts) { let k = NOEUDS.findIndex(n => Math.hypot(n.x - p.x, n.z - p.z) < 2.6); if (k < 0) k = NOEUDS.push({ x: p.x, z: p.z, v: [], eau: p.eau, r }) - 1; if (av >= 0 && av !== k) { if (!NOEUDS[av].v.includes(k)) NOEUDS[av].v.push(k); if (!NOEUDS[k].v.includes(av)) NOEUDS[k].v.push(av); } av = k; } }
  NOEUDS.forEach((a, i) => NOEUDS.forEach((b, j) => { if (j > i && a.r !== b.r && Math.abs(a.x - b.x) < 5 && Math.hypot(a.x - b.x, a.z - b.z) < 4.6 && !a.v.includes(j)) { a.v.push(j); b.v.push(i); } })); // carrefours
}
const noeudProche = p => { let b = 0, m = 1e9; NOEUDS.forEach((n, i) => { const d = Math.hypot(n.x - p.x, n.z - p.z); if (d < m) { m = d; b = i; } }); return b; };
function chemin(a, b) { // parcours en largeur : les nœuds sont espacés régulièrement
  const de = new Int32Array(NOEUDS.length).fill(-1), f = [a]; de[a] = a;
  for (let i = 0; i < f.length; i++) { if (f[i] === b) break; for (const v of NOEUDS[f[i]].v) if (de[v] < 0) { de[v] = f[i]; f.push(v); } }
  if (de[b] < 0) return [a]; const c = [b]; while (c[0] !== a) c.unshift(de[c[0]]); return c;
}

/* --- Sol --- */
let carteSol, solTex; const HAIES = []; const SOL = matchMedia('(pointer:coarse)').matches ? 2048 : 4096; const vent = { value: 0 }, autoPres = { value: v3(1e5, 0, 1e5) }, PADS = { value: Array.from({ length: 10 }, () => v3(1e5, 1e5, 1)) }; // zones sans herbe : x, z, rayon
function creerSol(scene) {
  const n = 1536, base = toile(n, n, ctx => {
    const im = ctx.createImageData(n, n), d = im.data, H = [[86, 104, 44], [112, 122, 52], [146, 138, 70], [198, 178, 128], [116, 110, 102], [236, 240, 244], [104, 84, 58]];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (i + .5) / n * TAILLE - DEMI, z = (j + .5) / n * TAILLE - DEMI, h = hauteur(x, z), p = Math.hypot(hauteur(x + 1.5, z) - hauteur(x - 1.5, z), hauteur(x, z + 1.5) - hauteur(x, z - 1.5)) / 3;
      const a = fbm(x * .03, z * .03, 3), b = bruit(x * .35, z * .35), w = eau(x, z), g2 = fbm(x * .02 + 40, z * .02, 3), c = H[0].map((v, k) => { let q = lerp(v, H[1][k], pas01(.35, .6, a)); q = lerp(q, H[2][k], pas01(.55, .75, g2) * .75); q = lerp(q, H[3][k], w ? pas01(8.7, 7.8, h) * .7 : pas01(3, 1.7, h + (b - .5))); q = lerp(q, H[4][k], pas01(.55, .85, p + (b - .5) * .25)); q = lerp(q, H[5][k], pas01(50, 58, h + (a - .5) * 14) * pas01(1.4, .9, p)); return q * (.88 + b * .24); });
      const o = (j * n + i) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
    }
    ctx.putImageData(im, 0, 0);
  });
  const U = v => (v + DEMI) / TAILLE * SOL, E = SOL / TAILLE;
  carteSol = toile(SOL, SOL, ctx => {
    ctx.imageSmoothingQuality = 'high'; ctx.drawImage(base, 0, 0, SOL, SOL);
    const tache = (x, z, r, c, a) => { const g = ctx.createRadialGradient(U(x), U(z), 0, U(x), U(z), r * E); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(.6, `rgba(${c},${a * .8})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(U(x) - r * E, U(z) - r * E, 2 * r * E, 2 * r * E); };
    tache(30, 50, 34, '128,112,84', .8); tache(-188, -20, 15, '110,90,62', .85); tache(200, 148, 30, '140,124,96', .7); tache(190, -60, 26, '138,128,104', .6); tache(-140, 115, 24, '122,100,64', .7); tache(-70, -200, 18, '132,126,114', .8); tache(-218, 176, 14, '134,122,98', .7); tache(70, -132, 15, '104,88,60', .7);
    { // pavés de la ville, terre battue des châteaux et du camp
      const pave = (x0, x1, z0, z1, c, a) => { ctx.save(); ctx.shadowColor = `rgba(${c},${a})`; ctx.shadowBlur = 5 * E; ctx.fillStyle = `rgba(${c},${a})`; ctx.fillRect(U(x0), U(z0), (x1 - x0) * E, (z1 - z0) * E); ctx.restore(); };
      pave(-32, 132, 114, 211, '150,140,122', .95); pave(-22, 122, 211, 229, '158,150,136', .95); pave(-34, 134, 347, 513, '150,140,122', .95); for (const [X, Z] of [[20, 162], [80, 162], [20, 400], [20, 460], [80, 460]]) pave(X - 9, X + 9, Z - (Z === 162 ? 7 : 9), Z + (Z === 162 ? 7 : 9), '98,116,50', 1);
      for (const L of ['hautecime', 'brumes'].map(lieu)) pave(L.x - 35, L.x + 35, L.z - 35, L.z + 35, '136,124,102', .95); pave(386, 514, -50, 60, '132,120,92', .9); pave(396, 505, -46, -8, '128,126,120', .9); tache(-120, 332, 22, '140,124,96', .7); tache(-150, -490, 12, '132,126,114', .8);
      ctx.fillStyle = 'rgba(70,62,50,.16)'; for (const [x0, x1, z0, z1] of [[-32, 132, 114, 229], [-34, 134, 347, 513]]) for (let z = z0, i = 0; z < z1; z += .8, i++) for (let x = x0 + (i % 2) * .5; x < x1; x += 1) if (hach(x * 10 | 0, i) > .45) ctx.fillRect(U(x), U(z), .82 * E, .62 * E);
    }
    // champs de la ferme
    for (const [x, z, w, h, c1, c2, r] of [[-172, 98, 26, 30, '#b89a4a', '#a5863a', .1], [-118, 142, 34, 22, '#6d5636', '#5b4629', -.15], [-104, 122, 22, 18, '#7f9140', '#6b7c33', -.15]]) {
      ctx.save(); ctx.translate(U(x), U(z)); ctx.rotate(r); ctx.fillStyle = c1; ctx.fillRect(-w / 2 * E, -h / 2 * E, w * E, h * E); ctx.fillStyle = c2; for (let i = -w / 2; i < w / 2; i += 1.2) ctx.fillRect(i * E, -h / 2 * E, .6 * E, h * E); ctx.restore();
    }
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const [dl, st] of [[3.2, 'rgba(104,88,60,.35)'], [1.4, 'rgba(120,102,72,.7)'], [0, 0]]) for (const r of ROUTES) { ctx.beginPath(); r.pts.forEach((p, i) => ctx[i && !(p.eau && r.pts[i - 1].eau) ? 'lineTo' : 'moveTo'](U(p.x), U(p.z))); ctx.lineWidth = (r.l + dl) * E; ctx.strokeStyle = st || (r.sentier ? '#8d7852' : '#8b8478'); ctx.stroke(); }
    for (const r of ROUTES) if (!r.sentier) for (const c of [-.24, .24]) { ctx.beginPath(); r.pts.forEach((p, i) => { const q = r.pts[Math.min(i + 1, r.pts.length - 1)], a = r.pts[Math.max(0, i - 1)], L = Math.hypot(q.x - a.x, q.z - a.z) || 1; ctx[i && !(p.eau && a.eau) ? 'lineTo' : 'moveTo'](U(p.x - (q.z - a.z) / L * c * r.l), U(p.z + (q.x - a.x) / L * c * r.l)); }); ctx.lineWidth = .9 * E; ctx.strokeStyle = 'rgba(70,62,52,.3)'; ctx.stroke(); }
    for (let k = 0; k < 7000; k++) { const r = ROUTES[alea() * ROUTES.length | 0], p = r.pts[alea() * r.pts.length | 0], x = p.x + (alea() - .5) * r.l, z = p.z + (alea() - .5) * r.l; ctx.fillStyle = alea() < .5 ? 'rgba(60,52,42,.25)' : 'rgba(190,178,156,.25)'; ctx.beginPath(); ctx.arc(U(x), U(z), .5 + alea() * 1.6, 0, 7); ctx.fill(); }
  });
  const g = new THREE.BufferGeometry(), P = new Float32Array(NV * NV * 3), V = new Float32Array(NV * NV * 2), I = new Uint32Array(SEG * SEG * 6), PAN = 64, NP = SEG / PAN;
  for (let j = 0, k = 0; j < NV; j++) for (let i = 0; i < NV; i++, k++) { P[k * 3] = i * PAS - DEMI; P[k * 3 + 1] = relief[k]; P[k * 3 + 2] = j * PAS - DEMI; V[k * 2] = i / SEG; V[k * 2 + 1] = 1 - j / SEG; }
  { let o = 0; for (let J2 = 0; J2 < NP; J2++) for (let I2 = 0; I2 < NP; I2++) for (let j = J2 * PAN; j < (J2 + 1) * PAN; j++) for (let i = I2 * PAN; i < (I2 + 1) * PAN; i++) { const a = j * NV + i, b = a + 1, c = a + NV, d = c + 1; I[o] = a; I[o + 1] = c; I[o + 2] = b; I[o + 3] = b; I[o + 4] = c; I[o + 5] = d; o += 6; } }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(V, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals();
  const t = solTex = new THREE.CanvasTexture(carteSol); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const det = matiere(512, (u, v) => { const a = fbmP(u, v, 8, 5), b = fbmP(u + .4, v + .2, 40, 3), c = Math.abs(fbmP(v, u, 14, 4) - .5) * 2; return [.5 * a + .5 * b, c, b, b * .6 + a * .4, .9]; }, 5);
  det.map.colorSpace = THREE.NoColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: .95 });
  m.onBeforeCompile = s => {
    s.uniforms.uDet = { value: det.map }; s.uniforms.uDetN = { value: det.normalMap };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMonde; varying vec3 vNm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMonde=position; vNm=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uDet,uDetN; varying vec3 vMonde; varying vec3 vNm;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 d1=texture2D(uDet,vMonde.xz*.42).rgb, d2=texture2D(uDet,vMonde.xz*.061).rgb, d3=texture2D(uDet,vec2(vMonde.x+vMonde.z,vMonde.y*1.6)*.11).rgb;
        float roc=smoothstep(.86,.72,normalize(vNm).y);
        diffuseColor.rgb*=mix(.62+d1.r*.52+d2.r*.28, .5+d3.g*.75+d3.b*.35, roc);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 nt=texture2D(uDetN,vMonde.xz*.42).xyz*2.-1.; float f=1.-smoothstep(12.,70.,length(vViewPosition)); vec3 w=(viewMatrix*vec4(nt.x,0.,-nt.y,0.)).xyz; normal=normalize(normal+w*.75*f); }`);
  };
  for (let p = 0; p < NP * NP; p++) { // un pan de 160 m par maille : ceux qui sont hors champ ne coûtent rien
    const q = new THREE.BufferGeometry(), nb = PAN * PAN * 6; for (const k of ['position', 'normal', 'uv']) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(I.subarray(p * nb, (p + 1) * nb), 1)); const x = (p % NP + .5) * PAN * PAS - DEMI, z = ((p / NP | 0) + .5) * PAN * PAS - DEMI; let a = 1e9, b = -1e9; for (let j = 0; j <= PAN; j += 2) for (let i = 0; i <= PAN; i += 2) { const h = relief[((p / NP | 0) * PAN + j) * NV + (p % NP) * PAN + i]; if (h < a) a = h; if (h > b) b = h; }
    q.boundingSphere = new THREE.Sphere(v3(x, (a + b) / 2, z), Math.hypot(PAN * PAS * .71, (b - a) / 2 + 3)); const sol = new THREE.Mesh(q, m); sol.receiveShadow = true; scene.add(sol);
  }
}

/* --- Eau --- */
const uEau = { t: { value: 0 }, soleil: { value: v3(0, 1, 0) }, cSoleil: { value: new THREE.Color() }, cCiel: { value: new THREE.Color() }, cHaut: { value: new THREE.Color() }, cBrume: { value: new THREE.Color() }, brume: { value: new THREE.Vector2(130, 640) }, prof: { value: null }, jour: { value: 1 } };
function creerEau(scene) {
  const d = new Uint8Array(NV * NV); for (let i = 0; i < d.length; i++) d[i] = clamp((relief[i] + 10) / 20, 0, 1) * 255;
  const t = new THREE.DataTexture(d, NV, NV, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; uEau.prof.value = t;
  const mat = niv => new THREE.ShaderMaterial({
    transparent: true, uniforms: { ...uEau, niv: { value: niv } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `uniform float t,niv,jour; uniform vec3 soleil,cSoleil,cCiel,cHaut,cBrume; uniform vec2 brume; uniform sampler2D prof; varying vec3 w;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float o(vec2 p){return n(p*.18+t*.25)*1.2+n(p*.55-t*.4)*.5+n(p*1.7+vec2(t*.7,-t*.5))*.18;}
      void main(){ float D=length(cameraPosition-w); vec2 e=vec2(.25,0.); float a=o(w.xz); float k=mix(.55,.12,smoothstep(20.,200.,D)); vec3 N=normalize(vec3((a-o(w.xz+e.xy))/e.x*k,1.,(a-o(w.xz+e.yx))/e.x*k));
        vec3 V=normalize(cameraPosition-w); float F=.03+.97*pow(1.-max(dot(N,V),0.),5.); vec2 uv=(w.xz+${DEMI}.)/${TAILLE}.; float p=9.; if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.) p=niv-(texture2D(prof,uv).r*20.-10.);
        vec3 fond=mix(vec3(.10,.36,.36),vec3(.012,.09,.15),smoothstep(0.,6.,p))*(.12+.88*jour); vec3 R=reflect(-V,N); vec3 ciel=mix(cCiel,cHaut,pow(max(R.y,0.),.5));
        vec3 c=mix(fond,ciel,F); c+=cSoleil*pow(max(dot(R,soleil),0.),260.)*2.5; float m=smoothstep(.75+.25*sin(t*.9+w.x*.12+w.z*.1),0.,p)*smoothstep(.35,.6,n(w.xz*1.4+t*.3)+.2); c=mix(c,vec3(.92)*(.15+.85*jour),m*.8);
        c=mix(c,cBrume,smoothstep(brume.x,brume.y,D)); gl_FragColor=vec4(c,clamp(smoothstep(-.05,1.1,p)*.93+m,0.,1.)); 
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mer = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), mat(0)); mer.renderOrder = 1;
  const lac = new THREE.Mesh(new THREE.CircleGeometry(38.5, 48).rotateX(-Math.PI / 2), mat(LAC.niv)); lac.position.set(LAC.x, LAC.niv, LAC.z); lac.renderOrder = 1; scene.add(mer, lac);
}

/* --- Ciel, soleil, heures --- */
const ciel = {};
const HEURES = [ // heure, zénith, horizon, couleur soleil, force soleil, force ambiance
  [0, 0x060c1c, 0x142238, 0x8fb2e8, .55, .5], [5, 0x0d1830, 0x33405c, 0x8fb2e8, .45, .5], [6.6, 0x35588a, 0xf0a56c, 0xffb070, 1.6, .7], [9, 0x3a78bd, 0xbfd6e2, 0xffeed4, 3.4, 1], [15, 0x3572b8, 0xc3d9e4, 0xfff0d8, 3.5, 1], [18.4, 0x3f649c, 0xf3b878, 0xffb866, 3, .9], [20, 0x263a68, 0xe07a50, 0xff8a50, 1.3, .65], [21.3, 0x0b1428, 0x26324e, 0x8fb2e8, .45, .5], [24, 0x060c1c, 0x142238, 0x8fb2e8, .55, .5]];
function creerCiel(scene, rendu) {
  ciel.u = { haut: { value: new THREE.Color() }, bas: { value: new THREE.Color() }, sol: { value: new THREE.Color() }, soleil: { value: v3() }, cs: { value: new THREE.Color() }, nuit: { value: 0 }, t: uEau.t };
  const dome = () => new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: ciel.u, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 haut,bas,soleil,cs; uniform float nuit,t; varying vec3 d; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.1+3.7;a*=.5;}return s;}
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(bas,haut,pow(y,.45)); float s=max(dot(v,soleil),0.); c+=cs*(pow(s,900.)*6.+pow(s,60.)*.35+pow(s,6.)*.12)*(1.-nuit*.55);
        vec2 p=v.xz/(v.y+.12); float k=fb(p*.9+t*.006), k2=fb(p*.9+soleil.xz*.12+t*.006); float a=smoothstep(.48,.78,k)*smoothstep(.02,.22,v.y); vec3 nu=mix(mix(haut,bas,.6)*.95,cs*.32+bas*.75,clamp(.55+(k-k2)*3.,0.,1.)); c=mix(c,nu,a*.85);
        if(nuit>.01){vec2 g=floor(p*90.);float e=step(.9965,h(g));c+=vec3(e*(1.-a)*nuit*.8*smoothstep(.05,.3,v.y));}
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  ciel.dome = dome(); ciel.dome.renderOrder = -1; ciel.dome.frustumCulled = false; scene.add(ciel.dome);
  ciel.soleil = new THREE.DirectionalLight(0xffffff, 3); ciel.soleil.castShadow = true; const s = ciel.soleil.shadow; s.mapSize.set(2048, 2048); Object.assign(s.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 320 }); s.bias = -.0004; s.normalBias = .05;
  ciel.amb = new THREE.HemisphereLight(0xffffff, 0x5a5040, 1); scene.add(ciel.soleil, ciel.soleil.target, ciel.amb);
  scene.fog = new THREE.Fog(0xffffff, 130, 640);
  ciel.pm = new THREE.PMREMGenerator(rendu); ciel.sEnv = new THREE.Scene(); ciel.sEnv.add(dome()); const plat = new THREE.Mesh(new THREE.CircleGeometry(900, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x4a4a38 })); plat.position.y = -12; ciel.plat = plat; ciel.sEnv.add(plat); ciel.hEnv = -9;
}
const _a = new THREE.Color(), _b = new THREE.Color();
function reglerCiel(heure, cible, scene) {
  let i = 0; while (HEURES[i + 1][0] <= heure && i < HEURES.length - 2) i++;
  const A = HEURES[i], B = HEURES[i + 1], t = clamp((heure - A[0]) / (B[0] - A[0]), 0, 1), c = (k, o) => o.copy(_a.set(A[k])).lerp(_b.set(B[k]), t), jourA = (heure - 5.6) / 15.2 * Math.PI, jour = heure > 5.6 && heure < 20.8;
  c(1, ciel.u.haut.value); c(2, ciel.u.bas.value); c(3, ciel.soleil.color);
  const dir = ciel.u.soleil.value; if (jour) dir.set(Math.cos(jourA), Math.max(.13, Math.sin(jourA) * .95), .42); else dir.set(-.4, .75, -.45); dir.normalize();
  const nuit = 1 - pas01(5.2, 7, heure) * pas01(21, 19.6, heure); ciel.nuit = nuit; ciel.u.nuit.value = nuit; ciel.u.cs.value.copy(ciel.soleil.color);
  ciel.soleil.intensity = lerp(A[4], B[4], t); ciel.amb.intensity = lerp(A[5], B[5], t) * .9; ciel.amb.intensity += nuit * 1.5; ciel.amb.color.copy(ciel.u.haut.value).lerp(ciel.u.bas.value, .6).lerp(_a.set(0x8fa6d8), nuit * .75);
  const p = 96 / 2048; ciel.soleil.target.position.set(Math.round(cible.x / p) * p, cible.y, Math.round(cible.z / p) * p); ciel.soleil.position.copy(ciel.soleil.target.position).addScaledVector(dir, 150);
  scene.fog.color.copy(ciel.u.bas.value).lerp(ciel.u.haut.value, .15); uEau.soleil.value.copy(dir); uEau.cSoleil.value.copy(ciel.soleil.color).multiplyScalar(jour ? 1 : .35); uEau.cCiel.value.copy(ciel.u.bas.value); uEau.cHaut.value.copy(ciel.u.haut.value); uEau.cBrume.value.copy(scene.fog.color); uEau.jour.value = 1 - nuit * .88;
  if (Math.abs(ciel.hEnv - heure) > .35) { ciel.hEnv = heure; ciel.plat.material.color.set(0x4a4a38).multiplyScalar(1 - nuit * .85); const v = ciel.env; ciel.env = ciel.pm.fromScene(ciel.sEnv, 0, 1, 2000); scene.environment = ciel.env.texture; v?.dispose(); }
  MAT.vitre.emissiveIntensity = nuit * 1.3; MAT.lueur.emissiveIntensity = .3 + nuit * 3;
}

/* --- Végétation : troncs modelés, feuillage en cartes texturées avec normales arrondies --- */
const BUISSONS = [];
function feuillageMat(dessin, ampl = .05) {
  const t = new THREE.CanvasTexture(toile(256, 256, dessin)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: .42, side: THREE.DoubleSide, vertexColors: true, roughness: .9 });
  m.onBeforeCompile = s => {
    s.uniforms.uV = vent; s.uniforms.uAuto = autoPres; s.uniforms.uPads = PADS; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uV; uniform vec3 uAuto; uniform vec3 uPads[10];')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n{ vec3 q=vec3(0.); \n#ifdef USE_INSTANCING\n q=instanceMatrix[3].xyz;\n#endif\n float f=uV*1.7+q.x*.4+q.z*.3; transformed.x+=(sin(f)+sin(f*2.3+position.y*2.))*${ampl.toFixed(3)}*max(position.y,0.); transformed.z+=cos(f*1.3+position.x)*${(ampl * .6).toFixed(3)}*max(position.y,0.); ${ampl > .08 ? 'transformed*=smoothstep(1.7,2.5,distance(q.xz,uAuto.xz)); transformed*=smoothstep(.9,3.2,distance(q.xz,cameraPosition.xz)); for(int i=0;i<10;i++) transformed*=smoothstep(uPads[i].z,uPads[i].z+.8,distance(q.xz,uPads[i].xy));' : ''} }`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=1.12;');
  };
  return m;
}
function carte(cx, cy, cz, w, h, ry, rx, centre, col, rz = 0) {
  const g = new THREE.PlaneGeometry(w, h).toNonIndexed(); g.applyMatrix4(_m4.compose(v3(cx, cy, cz), _q.setFromEuler(_eu.set(rx, ry, rz, 'YXZ')), v3(1, 1, 1))); _eu.order = 'XYZ';
  const p = g.attributes.position, N = g.attributes.normal, c = new Float32Array(p.count * 3); _col.set(col);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) - centre[0], y = p.getY(i) - centre[1], z = p.getZ(i) - centre[2], l = Math.hypot(x, y, z) || 1; N.setXYZ(i, x / l, y / l + .25, z / l); const o = .62 + .38 * clamp(l / centre[3], 0, 1); c[i * 3] = _col.r * o; c[i * 3 + 1] = _col.g * o; c[i * 3 + 2] = _col.b * o; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
function creerVegetation(scene) {
  const feuille = (x, a, b, l, g, c) => { x.save(); x.translate(a, b); x.rotate(g); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .5, -l * .42, l, 0); x.quadraticCurveTo(l * .5, l * .42, 0, 0); x.fill(); x.strokeStyle = 'rgba(255,255,200,.16)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 0); x.lineTo(l * .9, 0); x.stroke(); x.restore(); };
  const R = graine(9), feuillu = feuillageMat((x, w, h) => { for (let k = 0; k < 190; k++) { const a = R() * TAU, d = Math.sqrt(R()) * 98, t = 150 + R() * 100 | 0; feuille(x, 128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 20 + R() * 16, R() * TAU, `rgb(${t * .8 | 0},${t},${t * .5 | 0})`); } }, .012);
  const aiguille = feuillageMat((x, w, h) => { x.lineCap = 'round'; for (let s = 0; s < 7; s++) { const y0 = 34 + s * 31, L = 118 - Math.abs(s - 5) * 6; for (const c of [-1, 1]) for (let k = 0; k < 46; k++) { const u = k / 46, X = 128 + c * u * L * (.35 + s * .1), Y = y0 + u * 26 + R() * 4, t = 120 + R() * 110 | 0; x.strokeStyle = `rgb(${t * .72 | 0},${t},${t * .66 | 0})`; x.lineWidth = 3; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + c * (7 + R() * 9), Y + 9 + R() * 14); x.stroke(); } } }, .008);
  const herbe = feuillageMat((x) => { for (let k = 0; k < 54; k++) { const b = 20 + R() * 216, h = 110 + R() * 135, c = (R() - .5) * 70, t = 140 + R() * 95 | 0, g = x.createLinearGradient(0, 256, 0, 256 - h); g.addColorStop(0, `rgb(${t * .45 | 0},${t * .52 | 0},${t * .24 | 0})`); g.addColorStop(1, `rgb(${t * .95 | 0},${t},${t * .5 | 0})`); x.fillStyle = g; x.beginPath(); x.moveTo(b - 4, 256); x.quadraticCurveTo(b, 256 - h * .6, b + c, 256 - h); x.quadraticCurveTo(b + 5, 256 - h * .5, b + 5, 256); x.fill(); } }, .1);
  const chene = (s, tr, c1, c2, blanc, loin) => {
    const r = graine(s), T = [], F = [], H = tr; T.push(forme(G.tronc, blanc ? 0xd8d2c4 : 0x7a644c, [0, H / 2, 0], [0, 0, 0], [blanc ? .17 : .34, H, blanc ? .17 : .34], { maille: 1.4 })); T.push(forme(G.cone, blanc ? 0xbdb5a4 : 0x6b5742, [0, .3, 0], [0, 0, 0], [blanc ? .28 : .6, .9, blanc ? .28 : .6], { maille: 1.4 }));
    const boules = []; for (let k = 0; k < (blanc ? 5 : 6); k++) { const a = k * 2.4 + r(), d = blanc ? .55 + r() * .5 : 1 + r() * .75, y = H * (blanc ? .62 : .78) + k * (blanc ? .72 : .42); boules.push([Math.cos(a) * d, y, Math.sin(a) * d, blanc ? .95 : 1.35 + r() * .4]); const L = Math.hypot(d, y - H * .55); if (!loin) T.push(forme(G.tronc, blanc ? 0xcfc8b8 : 0x6b5742, [Math.cos(a) * d / 2, (H * .55 + y) / 2, Math.sin(a) * d / 2], [Math.sin(a) * Math.atan2(d, y - H * .55), 0, -Math.cos(a) * Math.atan2(d, y - H * .55)], [.1, L, .1], { maille: 1.4 })); }
    boules.push([0, H + (blanc ? 2 : 1.5), 0, blanc ? 1 : 1.6]); const cy = H + .7;
    for (const [x, y, z, q] of boules) for (let k = 0; k < (loin ? 3 : 12); k++) { const u = r() * 2 - 1, a = r() * TAU, s2 = Math.sqrt(1 - u * u), d = q * (.55 + r() * .4), w = q * (1.05 + r() * .4) * (loin ? 1.7 : 1); F.push(carte(x + Math.cos(a) * s2 * d, y + u * d * .85, z + Math.sin(a) * s2 * d, w, w, a + (r() - .5), u * .8, [0, cy, 0, 3], r() < .5 ? c1 : c2, r() * TAU)); }
    return [fusion(T), fusion(F)];
  };
  const pin = (s, loin) => { const r = graine(s), T = [forme(G.tronc, 0x6a5038, [0, 3.6, 0], [0, 0, 0], [.27, 7.2, .27], { maille: 1.4 })], F = []; for (let k = 0; k < 11; k += loin ? 2 : 1) { const y = 1.7 + k * .62, w = (2.5 * (1 - k / 12.5) + .35) * (loin ? 1.15 : 1), n = loin ? 3 : k > 8 ? 4 : 7; for (let i = 0; i < n; i++) { const a = i / n * TAU + k * .9 + r() * .3; F.push(carte(Math.sin(a) * w * .5, y, Math.cos(a) * w * .5, w * (loin ? 1.9 : 1.05), w * 1.15, a, -1.02 - r() * .2, [0, y - .8, 0, w], k % 2 ? 0x5e8a58 : 0x4b7550)); } } F.push(carte(0, 8.6, 0, .9, 1.9, 0, 0, [0, 8, 0, 1], 0x6b9862), carte(0, 8.6, 0, .9, 1.9, 1.57, 0, [0, 8, 0, 1], 0x6b9862)); return [fusion(T), fusion(F)]; };
  const buis = (() => { const r = graine(4), F = []; for (let k = 0; k < 26; k++) { const a = r() * TAU, u = r(), d = .75 * Math.sqrt(r()); F.push(carte(Math.cos(a) * d, .35 + u * .75, Math.sin(a) * d, 1, 1, a, u * -.7, [0, .2, 0, 1.2], r() < .5 ? 0x86a04c : 0x6f8c42, r() * TAU)); } return fusion(F); })();
  const ESP = [{ g: l => pin(1, l), f: aiguille, r: .3 }, { g: l => chene(2, 3.4, 0x8da848, 0x75963e, false, l), f: feuillu, r: .4 }, { g: l => chene(3, 4.4, 0xb0b04a, 0x9aa442, true, l), f: feuillu, r: .24 }, { g: l => chene(8, 3, 0xb98a3a, 0xa8743a, false, l), f: feuillu, r: .4 }]; for (const e of ESP) { e.p = e.g(false); e.l = e.g(true); }
  const lots = new Map(), mets = (e, x, z, s, ry, rx = 0) => { const k = e + ':' + Math.floor((x + DEMI) / 80) + ':' + Math.floor((z + DEMI) / 80); let l = lots.get(k); if (!l) lots.set(k, l = []); l.push(new THREE.Matrix4().compose(v3(x, hauteur(x, z) - .12, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)), v3(s, s * (.9 + alea() * .25), s))); return l; };
  const plante = (e, x, z, s) => { const lot = mets(e, x, z, s, alea() * TAU), h = hauteur(x, z); ranger({ x, z, r: ESP[e].r * s, y0: h - 1, y1: h + 6 * s, arbre: true, lot, rang: lot.length - 1 }); };
  let n = 0;
  for (let k = 0; k < 30000 && n < 4300; k++) {
    const x = (alea() - .5) * 1220, z = (alea() - .5) * 1220, h = hauteur(x, z); if (h < (eau(x, z) ? 9 : 2.7) || h > 56) continue;
    const foret = fbm(x * .014 + 3, z * .014 + 8, 3) + (x < -60 ? .07 : 0) + (z < -90 ? .07 : 0); if (alea() > pas01(.44, .62, foret) * .95 + .03) continue;
    if (distRoute(x, z) < 3.4 || LIEUX.some(l => Math.hypot(l.x - x, l.z - z) < l.r * (l.id === 'camp' ? .95 : .92)) || normaleSol(x, z).y < .8) continue;
    if (Math.hypot(x + 172, z - 98) < 21 || Math.hypot(x + 110, z - 134) < 27) continue; if (proches(x, z, 1.7).length) continue;
    const e = h > 24 || (foret > .6 && alea() < .7) ? 0 : alea() < .3 ? 2 : alea() < .16 ? 3 : 1, s = .85 + alea() * .65; plante(e, x, z, s); n++;
  }
  for (const [e, x, z, s] of ARBRES) plante(e, x, z, s);
  for (let k = 0, b = 0; k < 14000 && b < 900; k++) { const x = (alea() - .5) * 1200, z = (alea() - .5) * 1200, h = hauteur(x, z); if (h < (eau(x, z) ? 9 : 3) || h > 46 || distRoute(x, z) < 1.4 || normaleSol(x, z).y < .82 || LIEUX.some(l => l.f && l.r > 40 && Math.hypot(l.x - x, l.z - z) < l.r) || proches(x, z, 1.6).length) continue; const s = 1.05 + alea() * .5; mets('b', x, z, s, alea() * TAU); BUISSONS.push({ x, z, r: 1.35 * s }); b++; }
  for (const [x, z, q] of HAIES) mets('b', x, z, q, alea() * TAU);
  const rocher = (() => { const g = new THREE.IcosahedronGeometry(1, 3).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = .68 + fbm(x * 1.3 + 5 + z * .7, y * 1.3 + 9 - z * .9, 4) * .62; p.setXYZ(i, x * f, y * f * .78, z * f); } g.computeVertexNormals(); return forme(g, 0xa8a196, [0, 0, 0], [0, 0, 0], [1, 1, 1], { maille: 1.4, haut: 0xc2bcae }); })();
  for (let k = 0, b = 0; k < 11000 && b < 760; k++) { const x = (alea() - .5) * 1220, z = (alea() - .5) * 1220, h = hauteur(x, z), pt = normaleSol(x, z).y; if (h < -1.5 || distRoute(x, z) < 3 || LIEUX.some(l => Math.hypot(l.x - x, l.z - z) < l.r * .9) || (pt > .85 && alea() < .72) || proches(x, z, 2).length) continue; const s = .5 + alea() ** 3 * 3; mets('r', x, z, s, alea() * TAU, alea() * .5); if (s > .7) ranger({ x, z, r: s * .82, y0: h - 2, y1: h + s * .68 }); b++; }
  const roche = MAT.ecorce.clone(); roche.color.set(0xd8d8d8);
  const VEG = []; for (const [k, l] of lots) { // de près : arbres complets avec ombres ; de loin : feuillage allégé ; très loin : rien
    const e = k.split(':')[0], arbre = e !== 'b' && e !== 'r', V = { p: [], l: [], loin: arbre ? 430 : e === 'r' ? 380 : 230 }, C = v3(), fais = (g, m, ombre) => { const I = new THREE.InstancedMesh(g, m, l.length); l.forEach((q, i) => I.setMatrixAt(i, q)); I.castShadow = ombre; I.receiveShadow = true; I.computeBoundingSphere(); I.visible = false; scene.add(I); return I; };
    if (arbre) { V.p = [fais(ESP[e].p[0], MAT.ecorce, true), fais(ESP[e].p[1], ESP[e].f, true)]; V.l = [fais(ESP[e].l[0], MAT.ecorce, false), fais(ESP[e].l[1], ESP[e].f, false)]; } else V.p = V.l = [fais(e === 'b' ? buis : rocher, e === 'b' ? feuillu : roche, true)];
    V.s = V.p[0].boundingSphere; l.mailles = [...new Set([...V.p, ...V.l])]; VEG.push(V);
  }
  // herbe : touffes recyclées autour du joueur
  const T = fusionPlans([0, 1.05, 2.1]), N = 7000, H = new THREE.InstancedMesh(T, herbe, N); H.receiveShadow = true; H.frustumCulled = false; scene.add(H);
  const px = new Float32Array(N).fill(1e6), pz = new Float32Array(N).fill(1e6), rnd = Float32Array.from({ length: N }, () => alea()), Q = new THREE.Quaternion(), P = v3(), S = v3(), M = new THREE.Matrix4() , SR = 2048, px0 = (SOL === SR ? carteSol : toile(SR, SR, c => { c.imageSmoothingQuality = 'high'; c.drawImage(carteSol, 0, 0, SR, SR); })).getContext('2d').getImageData(0, 0, SR, SR).data; let ox = 1e9, oz = 1e9;
  for (let i = 0; i < N; i++) { px[i] = (alea() - .5) * 92; pz[i] = (alea() - .5) * 92; } let prem = true; const coul = new THREE.Color();
  return function herbeAutour(p) {
    if (Math.hypot(p.x - ox, p.z - oz) < 2.5) return; ox = p.x; oz = p.z; const L = 92; for (const V of VEG) { const d = Math.hypot(V.s.center.x - p.x, V.s.center.z - p.z) - V.s.radius, pr = d < 62, lo = !pr && d < V.loin; if (V.p === V.l) V.p[0].visible = pr || lo; else { for (const I of V.p) I.visible = pr; for (const I of V.l) I.visible = lo; } }
    for (let i = 0; i < N; i++) {
      const x = p.x + ((((px[i] - p.x) % L) + L * 1.5) % L) - L / 2, z = p.z + ((((pz[i] - p.z) % L) + L * 1.5) % L) - L / 2; if (!prem && Math.abs(x - px[i]) < .01 && Math.abs(z - pz[i]) < .01) continue; px[i] = x; pz[i] = z;
      const u = clamp((x + DEMI) / TAILLE * SR | 0, 0, SR - 1), v = clamp((z + DEMI) / TAILLE * SR | 0, 0, SR - 1), o = (v * SR + u) * 4, r = px0[o], g = px0[o + 1], b = px0[o + 2], ok = g > r * 1.0 && g - b > 28 && g < 165 && Math.abs(x) < DEMI && Math.abs(z) < DEMI;
      const s = ok ? .55 + rnd[i] * .65 : 0; M.compose(P.set(x, hauteur(x, z) - .04, z), Q.setFromAxisAngle(HAUT, rnd[i] * 40), S.set(s, s * (.65 + rnd[(i + 7) % N] * .75), s)); H.setMatrixAt(i, M); H.setColorAt(i, coul.setRGB(r / 150, g / 145, b / 110));
    }
    prem = false; H.instanceMatrix.needsUpdate = true; H.instanceColor.needsUpdate = true;
  };
}
const HAUT = new THREE.Vector3(0, 1, 0), ARBRES = [];
/* Un char ou un obus couche l'arbre pour de bon. */
function abattre(c, a) {
  if (c.off || !c.arbre) return; c.off = true; const M = new THREE.Matrix4(), P = v3(), Q = new THREE.Quaternion(), S = v3(); c.lot[c.rang].decompose(P, Q, S); Q.premultiply(new THREE.Quaternion().setFromAxisAngle(v3(Math.cos(a), 0, -Math.sin(a)), 1.45)); M.compose(P.setY(P.y + .25), Q, S); c.lot[c.rang].copy(M); for (const I of c.lot.mailles) { I.setMatrixAt(c.rang, M); I.instanceMatrix.needsUpdate = true; } poussiere(v3(c.x, c.y0 + 1.5, c.z), 0x8a7a55, 6, 1.6); Son.souffle(.5, .3, 'lowpass', 500, 120);
}
function fusionPlans(angles) { return fusion(angles.map(a => { const g = new THREE.PlaneGeometry(.95, .62).translate(0, .31, 0).rotateY(a).toNonIndexed(), n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n.count * 3).fill(1), 3)); return g; })); }
