'use strict';
/* Personnages : modèles Quaternius (CC0) habillés, animés, avec bras pilotés pour l'arc et le volant. */
const MODELES = {}, CLIPS = {}, POING = {}, TEX = {};
const chargeur = new THREE.GLTFLoader(), chargeTex = new THREE.TextureLoader();
async function tex(nom, couleur = true) { if (TEX[nom]) return TEX[nom]; const t = await chargeTex.loadAsync('modeles/' + nom + '.jpg'); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (couleur) t.colorSpace = THREE.SRGBColorSpace; return TEX[nom] = t; }
function uniforme(t, C = [74, 112, 205]) { // recolore la tenue de villageois : bleu nuit pour la police, olive pour l'armée
  const im = t.image, c = toile(im.width, im.height, (x, w, h) => { x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, w, h), a = d.data; for (let i = 0; i < a.length; i += 4) { const l = (a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11) / 255, k = l > .38 ? .3 + (l - .38) * .9 : .1 + l * .55; a[i] = k * C[0]; a[i + 1] = k * C[1]; a[i + 2] = k * C[2]; } x.putImageData(d, 0, 0); });
  const n = new THREE.CanvasTexture(c); n.flipY = false; n.colorSpace = THREE.SRGBColorSpace; n.wrapS = n.wrapT = THREE.RepeatWrapping; return n;
}
const TENUES = {};
async function chargerPersos(suivi) {
  const f = [...['heros', 'homme', 'femme', 'animations'].map(n => chargeur.loadAsync('modeles/' + n + '.glb').then(g => { MODELES[n] = g; suivi(); })), ...['ranger', 'ranger3', 'paysan', 'paysan2', 'paysan3', 'peau-h', 'peau-h2', 'peau-f', 'peau-f2', 'oeil', 'cheveux1', 'cheveux2'].map(n => tex(n).then(suivi)), ...['ranger-n', 'paysan-n', 'ranger-orm', 'paysan-orm', 'peau-h-n', 'peau-f-n', 'cheveux1-n', 'cheveux2-n'].map(n => tex(n, false).then(suivi))];
  await Promise.all(f);
  for (const a of MODELES.animations.animations) CLIPS[a.name] = a;
  for (const t of CLIPS.Pistol_Aim_Neutral.tracks) { const m = t.name.match(/^((index|middle|ring|pinky|thumb)_\w+)\.quaternion$/); if (m) POING[m[1]] = new THREE.Quaternion().fromArray(t.values).normalize(); }
  const S = o => new THREE.MeshStandardMaterial(o), ten = (m, n) => S({ map: m, normalMap: TEX[n + '-n'], roughnessMap: TEX[n + '-orm'], metalnessMap: TEX[n + '-orm'], roughness: 1, metalness: 1, side: THREE.DoubleSide });
  Object.assign(TENUES, { ranger: ten(TEX.ranger, 'ranger'), ranger3: ten(TEX.ranger3, 'ranger'), paysan: ten(TEX.paysan, 'paysan'), paysan2: ten(TEX.paysan2, 'paysan'), paysan3: ten(TEX.paysan3, 'paysan'), police: ten(uniforme(TEX.paysan), 'paysan'), soldat: ten(uniforme(TEX.paysan, [126, 134, 84]), 'paysan') });
  for (const [k, g] of [['h', 'peau-h'], ['f', 'peau-f']]) for (const v of ['', '2']) TENUES['peau' + k + v] = S({ map: TEX[g + v], normalMap: TEX[g + '-n'], roughness: .62 });
  TENUES.yeux = S({ map: TEX.oeil, roughness: .15 });
  for (const [n, c] of [['brun', 0x6a4a34], ['noir', 0x3a302c], ['blond', 0xd8b070], ['roux', 0xc4683a], ['gris', 0xc8c4bc]]) for (const i of [1, 2]) TENUES[n + i] = S({ color: c, map: TEX['cheveux' + i], normalMap: TEX[`cheveux${i}-n`], roughness: .7, side: THREE.DoubleSide });
}
const FONDS = ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r'];
const _p1 = v3(), _p2 = v3(), _p3 = v3(), _p4 = v3(), _d1 = v3(), _d2 = v3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _qa = new THREE.Quaternion();

class Perso {
  constructor({ modele, tenue, peau, cheveux, coiffure, accessoires }) {
    this.racine = new THREE.Group(); const c = THREE.clonerSquelette(MODELES[modele].scene); this.corps = c; this.racine.add(c);
    this.os = {}; const f = modele === 'femme', num = f ? 2 : 1;
    c.traverse(o => {
      if (o.isBone) this.os[o.name] = o; if (!o.isSkinnedMesh) return; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const n = o.name;
      o.material = n === 'tete' ? TENUES[peau] : n === 'yeux' ? TENUES.yeux : n === 'sourcils' || n.startsWith('cheveux') ? TENUES[cheveux + num] : n === 'bras' && (tenue === 'police' || tenue === 'soldat') ? TENUES.paysan : TENUES[tenue];
      if (n.startsWith('cheveux')) o.visible = n.includes(coiffure || '~');
    });
    this.mixer = new THREE.AnimationMixer(c); this.act = {}; this.cour = null; this.w = 0; this.racine.updateMatrixWorld(true);
    if (accessoires) accessoires(this); this.jouer('Idle_Loop', 0); this.mixer.update(Math.random() * 2);
  }
  fixer(os, objet) { this.racine.add(objet); objet.updateMatrixWorld(true); this.os[os].attach(objet); return objet; }
  jouer(nom, fondu = .18, { une = false, vitesse = 1, garder = true, depuis = 0 } = {}) {
    const a = this.act[nom] ??= this.mixer.clipAction(CLIPS[nom]); a.timeScale = vitesse; if (this.cour === a && !une) return a;
    a.reset(); a.time = depuis; a.setLoop(une ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = garder; a.setEffectiveWeight(1).play(); if (this.cour && this.cour !== a) { if (fondu) this.cour.crossFadeTo(a, fondu, false); else this.cour.stop(); } this.cour = a; this.nom = nom; return a;
  }
  geste(nom, duree, vitesse = 1) { this.jouer(nom, .14, { une: true, vitesse }); this.fin = duree ?? CLIPS[nom].duration / vitesse; }
  marche(v, { accroupi, nage, air } = {}) {
    if (this.fin > 0) return;
    if (nage) return this.jouer(v > .4 ? 'Swim_Fwd_Loop' : 'Swim_Idle_Loop', .3); if (air) return this.jouer('Jump_Loop', .12);
    if (accroupi) return this.jouer(v > .3 ? 'Crouch_Fwd_Loop' : 'Crouch_Idle_Loop', .2, { vitesse: v > .3 ? v / 1.35 : 1 });
    if (v < .25) this.jouer('Idle_Loop', .25); else if (v < 2.4) this.jouer('Walk_Loop', .2, { vitesse: v / 1.35 }); else if (v < 5.6) this.jouer('Jog_Fwd_Loop', .2, { vitesse: v / 3.9 }); else this.jouer('Sprint_Loop', .2, { vitesse: v / 6.6 });
  }
  maj(dt) { if (this.fin > 0) this.fin -= dt; if (this.garde) { for (const k in this.garde) this.os[k].quaternion.copy(this.garde[k]); this.garde = null; } this.mixer.update(dt); }
  /* Mémorise la pose animée avant de la retoucher : le mixeur ne réécrit pas les os dont la valeur n'a pas changé. */
  memorise() { this.garde = {}; for (const k of [...FONDS, 'thigh_l', 'calf_l', 'thigh_r', 'calf_r']) this.garde[k] = this.os[k].quaternion.clone(); for (const k in POING) if (this.os[k]) this.garde[k] = this.os[k].quaternion.clone(); }
  pos(os, o) { const b = this.os[os]; b.updateWorldMatrix(true, false); return o.setFromMatrixPosition(b.matrixWorld); }
  tourne(os, q) { const b = this.os[os]; b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(_q1); b.quaternion.premultiply(_q2.copy(_q1).invert().multiply(q).multiply(_q1)); }
  /* Cinématique inverse à deux os : amène la main sur la cible, coude vers le pôle. */
  main(c, cible, pole) { this.membre('upperarm_' + c, 'lowerarm_' + c, 'hand_' + c, cible, pole); }
  /* Assis dans la voiture `g` : bassin sur le siège, dos incliné, jambes tendues vers l'avant. */
  assis(g, [x, y, z], passager) {
    const E = .86, i = -.12, py = .54 * E, pz = -.31 * E, r = this.racine; r.scale.setScalar(E); r.rotation.set(i, 0, 0); r.position.set(x, y - (Math.cos(i) * py - Math.sin(i) * pz), z - (Math.sin(i) * py + Math.cos(i) * pz)); this.memorise(); g.updateMatrixWorld(true);
    const q = g.getWorldQuaternion(new THREE.Quaternion()), M = (a, b, c) => g.localToWorld(v3(a, b, c)), haut = v3(0, 1, .25).applyQuaternion(q);
    for (const [c, s] of [['l', 1], ['r', -1]]) { this.membre('thigh_' + c, 'calf_' + c, 'foot_' + c, M(x + s * .13, y - .04, z + .68), haut); if (passager) this.main(c, M(x + s * .13, y + .2, z + .3), v3(s * .6, -.6, -.3).applyQuaternion(q)); }
  }
  /* À moto : bassin sur la selle, buste penché, pieds sur les repose-pieds, mains aux poignées. */
  enselle(g, P, mg, md) {
    const E = .92, i = P.i * .5, [x, y, z] = P.s, py = .54 * E, pz = -.31 * E, r = this.racine; r.scale.setScalar(E); r.rotation.set(i, 0, 0); r.position.set(x, y + .06 - (Math.cos(i) * py - Math.sin(i) * pz), z - (Math.sin(i) * py + Math.cos(i) * pz)); this.memorise(); g.updateMatrixWorld(true);
    const q = g.getWorldQuaternion(new THREE.Quaternion()), dr = v3(1, 0, 0).applyQuaternion(q), M = (a, b, c) => g.localToWorld(v3(a, b, c)), dos = P.dos + P.i * .5 + .12; for (const n of ['spine_01', 'spine_02', 'spine_03']) this.tourne(n, _qa.setFromAxisAngle(dr, dos / 3)); for (const n of ['neck_01', 'Head']) this.tourne(n, _qa.setFromAxisAngle(dr, -(dos + i) * .42));
    for (const [c, s, h] of [['l', 1, mg], ['r', -1, md]]) { this.membre('thigh_' + c, 'calf_' + c, 'foot_' + c, M(s * P.pied[0], P.pied[1] + .08, P.pied[2] - .04), v3(s * .4, .55, .8).applyQuaternion(q)); if (h) { this.main(c, h.getWorldPosition(v3()), v3(s * .8, -.5, -.35).applyQuaternion(q)); this.poing(c, 1); } }
  }
  /* Pistolets, pioche : orientation d'un objet tenu dans la main droite, déduite de la pose de tir. */
  static prise() { if (Perso._pr) return Perso._pr; const p = new Perso({ modele: 'heros', tenue: 'ranger', peau: 'peauh2', cheveux: 'brun' }); p.jouer('Pistol_Aim_Neutral', 0); p.mixer.update(.01); p.racine.updateMatrixWorld(true); const q = p.os.hand_r.getWorldQuaternion(new THREE.Quaternion()).invert(); return Perso._pr = { q, o: v3(0, -.02, .085).applyQuaternion(q) }; }
  debout() { this.racine.scale.setScalar(1); this.racine.rotation.set(0, 0, 0); }
  membre(o1, o2, o3, cible, pole) {
    const A = this.pos(o1, _p1), B = this.pos(o2, _p2), C = this.pos(o3, _p3), a = A.distanceTo(B), b = B.distanceTo(C); _d1.subVectors(cible, A); const l = clamp(_d1.length(), .05, a + b - .004); _d1.normalize();
    const k = (a * a + l * l - b * b) / (2 * a * l), h = Math.sqrt(Math.max(0, 1 - k * k)) * a; _d2.copy(pole).addScaledVector(_d1, -pole.dot(_d1)).normalize(); const E = _p4.copy(A).addScaledVector(_d1, k * a).addScaledVector(_d2, h);
    this.tourne(o1, _q3.setFromUnitVectors(B.sub(A).normalize(), _d2.subVectors(E, A).normalize()));
    this.pos(o2, _p2); this.pos(o3, _p3); this.tourne(o2, _q3.setFromUnitVectors(_p3.sub(_p2).normalize(), _d2.copy(cible).sub(_p2).normalize()));
  }
  poing(c, w = 1) { for (const k in POING) if (k.endsWith('_' + c)) this.os[k]?.quaternion.slerp(POING[k], w); }
}

/* Accessoires fixés au squelette (placés en pose de repos, puis attachés à l'os). */
function carquois(p) {
  const L = new Lot(); L.f('tissu', G.cyl, 0x5a3520, [0, 0, 0], [.066, .5, .066], null, { haut: 0x744a2c }); for (const h of [-.22, .24]) L.f('metal', G.cyl, 0xb08a4a, [0, h, 0], [.07, .025, .07]);
  for (let i = 0; i < 6; i++) { const a = i * 1.05, x = Math.cos(a) * .035, z = Math.sin(a) * .035; L.f('uni', G.cyl, 0xc9b088, [x, .3, z], [.005, .24, .005]); for (const r of [0, 2.1, 4.2]) L.bloc('uni', .03, .09, .003, i % 2 ? 0xc2482c : 0xeee6d4, x, .37, z, [0, r + a, 0]); }
  const g = L.fin(); g.position.set(-.1, 1.36, -.2); g.rotation.set(-.12, 0, .5); p.fixer('spine_03', g);
}
const plaqueTex = (t, w, h, fond, c, px) => { const x = new THREE.CanvasTexture(toile(w, h, k => { if (fond) { k.fillStyle = fond; k.fillRect(0, 0, w, h); } k.fillStyle = c; k.font = `900 ${px}px Arial`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(t, w / 2, h / 2 + px * .05); })); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x; };
function kepi(p) {
  const L = new Lot(), N = 0x14203e; L.f('tissu', G.cyl, N, [0, 0, 0], [.112, .07, .126]); L.f('tissu', G.cyl, N, [0, .055, 0], [.142, .05, .152], [-.08, 0, 0]); L.f('uni', G.cyl, 0x0a0c12, [0, -.03, .07], [.1, .014, .1], [.22, 0, 0]); L.f('metal', G.sphere, 0xe6c35a, [0, .02, .128], [.022, .026, .01]); L.f('metal', G.cyl, 0xcfd6de, [0, -.02, 0], [.115, .012, .129]);
  const g = L.fin(); g.position.set(0, 1.775, -.01); p.fixer('Head', g);
}
function gilet(p) {
  const L = new Lot(); L.f('metal', G.sphere, 0xe6c35a, [.085, 1.36, .135], [.026, .034, .012]); L.bloc('uni', .11, .03, .02, 0xe8ecf2, -.085, 1.37, .135); L.bloc('uni', .05, .13, .05, 0x111317, -.17, .98, .06); L.bloc('uni', .06, .1, .05, 0x111317, .17, .98, .06); L.f('uni', G.tore, 0x0d0f14, [0, .985, .0], [.155, .125, .4], [Math.PI / 2, 0, 0]); p.fixer('pelvis', L.fin());
  gilet.t ??= new THREE.MeshStandardMaterial({ map: plaqueTex('POLICE', 256, 72, null, '#eef3fa', 58), transparent: true, alphaTest: .3, polygonOffset: true, polygonOffsetFactor: -4 }); const m = new THREE.Mesh(new THREE.PlaneGeometry(.27, .075), gilet.t); m.position.set(0, 1.36, -.152); m.rotation.y = Math.PI; p.fixer('spine_03', m);
}
const policier = () => { const f = Math.random() < .4; return new Perso({ modele: f ? 'femme' : 'homme', tenue: 'police', peau: (f ? 'peauf' : 'peauh') + (Math.random() < .5 ? '2' : ''), cheveux: choix(['brun', 'noir', 'blond']), coiffure: f ? 'Buns' : 'Buzzed', accessoires: p => { kepi(p); gilet(p); } }); };
function casque(p) {
  const L = new Lot(), O = 0x565c40; L.f('tissu', new THREE.SphereGeometry(1, 22, 12, 0, TAU, 0, 1.75), O, [0, 0, 0], [.128, .118, .142]); L.f('tissu', G.cyl, 0x4a5038, [0, -.012, .004], [.139, .016, .155]); for (const s of [-1, 1]) L.bloc('uni', .012, .13, .02, 0x2a2c22, s * .1, -.09, .03, [.2, 0, s * .1]); const g = L.fin(); g.position.set(0, 1.755, -.012); p.fixer('Head', g);
  const V = new Lot(); V.bloc('tissu', .33, .34, .06, 0x4e5439, 0, 1.27, .125); V.bloc('tissu', .33, .36, .06, 0x4e5439, 0, 1.28, -.135); for (const x of [-.1, 0, .1]) V.bloc('tissu', .085, .11, .05, 0x434930, x, 1.17, .165); V.bloc('tissu', .24, .24, .12, 0x434930, 0, 1.28, -.2); const v = V.fin(); p.fixer('spine_03', v); const F = modelePM(); F.position.set(-.05, 1.22, .22); F.rotation.set(.5, Math.PI / 2, 0, 'YXZ'); p.fixer('spine_03', F);
}
const soldat = () => new Perso({ modele: 'homme', tenue: 'soldat', peau: 'peauh' + (Math.random() < .5 ? '2' : ''), cheveux: choix(['brun', 'noir', 'blond']), coiffure: 'Buzzed', accessoires: casque });
const villageois = i => { const f = i % 2; return new Perso({ modele: f ? 'femme' : 'homme', tenue: ['paysan', 'paysan2', 'paysan3'][i % 3], peau: (f ? 'peauf' : 'peauh') + (i % 4 > 1 ? '2' : ''), cheveux: ['brun', 'noir', 'blond', 'roux', 'gris'][i % 5], coiffure: f ? (i % 3 ? 'Long' : 'Buns') : (i % 3 ? 'SimpleParted' : 'Buzzed') }); };

/* --- Arcs --- */
const ARCS = {
  frene: { nom: 'Arc de frêne', desc: 'Léger et rapide', degats: 42, bande: .55, vitesse: 52, c: 0xa87a4a, c2: 0x5a3a24, prix: 0 },
  if: { nom: 'Grand arc d’if', desc: 'Lent, très puissant, longue portée', degats: 90, bande: .95, vitesse: 78, c: 0x7a3f2a, c2: 0xc9a24a, prix: 260 },
  triple: { nom: 'Arc trident', desc: 'Trois flèches à la fois', degats: 40, bande: .75, vitesse: 54, c: 0x3f6b6a, c2: 0xd8c9a0, prix: 520, n: 3 },
  braise: { nom: 'Arc de braise', desc: 'Flèches explosives', degats: 80, bande: .85, vitesse: 60, c: 0x2a2024, c2: 0xff7a2a, prix: 950, feu: true }
};
class Arc3D {
  constructor(id) {
    const a = ARCS[id], g = this.g = new THREE.Group(), H = id === 'if' ? .86 : .7, br = s => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0, 0, .02), v3(0, s * H * .3, .035), v3(0, s * H * .7, -.07), v3(0, s * H * .94, -.16), v3(0, s * H, -.13)]), 24, 1, 8, false);
    const L = new Lot(); for (const s of [-1, 1]) { const t = br(s), p = t.attributes.position, n = 9; for (let i = 0; i < p.count; i++) { const r = Math.floor(i / n) / 24, c = t.parameters.path.getPointAt(Math.min(1, r)), e = lerp(.017, .007, r); p.setXYZ(i, c.x + (p.getX(i) - c.x) * e * 1.25, c.y + (p.getY(i) - c.y) * e, c.z + (p.getZ(i) - c.z) * e); } t.computeVertexNormals(); L.add('bois', forme(t, a.c, [0, 0, 0], [0, 0, 0], [1, 1, 1], { maille: .3 })); L.f(id === 'braise' ? 'lueur' : 'metal', G.cyl, a.c2, [0, s * .1, .025], [.02, .022, .02]); L.f(id === 'braise' ? 'lueur' : 'metal', G.cyl, a.c2, [0, s * H * .62, -.045], [.014, .03, .014]); }
    L.f('tissu', G.cyl, a.c2 === 0xff7a2a ? 0x6a2a1a : 0x4a3020, [0, 0, .022], [.021, .17, .021]); L.fin(g);
    this.y = H * .985; this.z = -.135; const mc = new THREE.MeshStandardMaterial({ color: 0xeee6d4, roughness: .6 }), cg = new THREE.CylinderGeometry(.0028, .0028, 1, 5); this.c = [1, -1].map(() => { const m = new THREE.Mesh(cg, mc); g.add(m); return m; });
    this.fl = fleche3D(a.feu); g.add(this.fl); this.tendre(0, false);
  }
  tendre(t, fl) { const z = this.z - t * .44; this.c.forEach((m, i) => { const y = i ? -this.y : this.y, l = Math.hypot(y, z - this.z); m.position.set(0, y / 2, (z + this.z) / 2); m.scale.y = l; m.rotation.x = Math.atan2(this.z - z, y); }); this.fl.visible = fl; this.fl.position.set(0, .012, z + .42); this.corde = z; }
}
let _gf, _gb; function fleche3D(feu) { // pointe vers +Z, centrée
  if (!_gf) { const L = f => { const l = new Lot(); l.f('uni', G.cyl, 0xc9b088, [0, 0, 0], [.0055, .8, .0055], [Math.PI / 2, 0, 0]); l.f(f ? 'lueur' : 'metal', G.cone, f ? 0xff7a2a : 0x9aa3ab, [0, 0, .44], f ? [.022, .1, .022] : [.014, .09, .014], [Math.PI / 2, 0, 0]); for (const r of [0, 2.09, 4.19]) l.bloc('uni', .002, .032, .12, f ? 0xff9a4a : 0xc2482c, Math.sin(r) * .018, Math.cos(r) * .018, -.33, [0, 0, -r]); return l.fin(); }; _gf = L(false); _gb = L(true); }
  return (feu ? _gb : _gf).clone();
}
