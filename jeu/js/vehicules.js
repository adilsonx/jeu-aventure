'use strict';
/* Voitures conduisibles (modèle Car Concept, CC BY 4.0) et leur physique. */
const VOITURES = [], MV = {}; let gVoit, gLoin;
const PEINTURES = [[0xb01818, 0x1c1c20], [0x1f5a9a, 0x15181c], [0xe8e2d2, 0x6a2a1c], [0xd08a1c, 0x1a1a1a], [0x2d6b4a, 0xd8cfb8], [0x5a5e66, 0x18191c]];
async function chargerVoiture(suivi) {
  [gVoit, gLoin] = await Promise.all(['voiture', 'voiture-loin'].map(n => chargeur.loadAsync('modeles/' + n + '.glb').then(g => { suivi(); return g.scene; })));
  const S = o => new THREE.MeshStandardMaterial(o); Object.assign(MV, { noir: S({ color: 0x111214, roughness: .6 }), mecanique: S({ color: 0x2a2c30, roughness: .5, metalness: .6 }), cuir: S({ color: 0x7a2c1c, roughness: .5 }), metal: S({ color: 0x9aa0a6, metalness: .9, roughness: .35 }), miroir: S({ color: 0xffffff, metalness: 1, roughness: .02 }), frein: S({ color: 0xb01818, roughness: .3, metalness: .5 }), disque: S({ color: 0x8a8f94, metalness: .9, roughness: .4 }), jante: S({ color: 0xc8ccd0, metalness: 1, roughness: .16 }), pneu: S({ color: 0x17181a, roughness: .82 }), cadran: S({ color: 0x0a0a0a, emissive: 0xff7a20, emissiveIntensity: .7 }), clignotant: S({ color: 0x3a1c04, emissive: 0xff8a10, emissiveIntensity: .5 }), phare: S({ color: 0xdfeaff, emissive: 0xcfe0ff, emissiveIntensity: 1.4 }), vitre: new THREE.MeshPhysicalMaterial({ color: 0x1c2a30, roughness: .03, metalness: .2, transparent: true, opacity: .36, side: THREE.DoubleSide, depthWrite: false }) });
}
class Voiture {
  constructor(scene, x, z, a, police = false, teinte = 0, type) {
    const g = this.g = new THREE.Group(); this.C = Voiture.C; this.nom = 'Voiture'; this.batir(g, police, teinte, type);
    if (police) this.equiper(g); this.police = police; this.x = x; this.z = z; this.y = hauteur(x, z); this.a = a; this.v = 0; this.lat = 0; this.vy = 0; this.br = 0; this.rot = 0; this.porte = { G: 0, D: 0 }; this.cp = { G: 0, D: 0 }; this.etat = 100; this.q = new THREE.Quaternion(); this.pos = g.position; this.mouv = 0; scene.add(g); VOITURES.push(this); this.poser(0, true);
  }
  batir(g, police, teinte) {
    const P = police ? [0xf2f4f7, 0x14254e] : PEINTURES[teinte % PEINTURES.length], mp = c => new THREE.MeshPhysicalMaterial({ color: c, metalness: .35, roughness: .32, clearcoat: 1, clearcoatRoughness: .04 });
    this.m1 = mp(P[0]); this.m2 = mp(P[1]); this.feu = new THREE.MeshStandardMaterial({ color: 0x3a0505, emissive: 0xff1408, emissiveIntensity: .5 }); this.p = {};
    const monte = src => { const c = src.clone(true); c.traverse(o => { if (o.isMesh) { const n = o.material.name; o.material = n === 'peinture1' ? this.m1 : n === 'peinture2' ? this.m2 : n === 'feu' ? this.feu : MV[n] || MV.noir; o.castShadow = n !== 'vitre'; o.receiveShadow = true; if (n === 'vitre') o.renderOrder = 2; } }); return c; };
    this.pres = monte(gVoit); this.loin = monte(gLoin); g.add(this.pres, this.loin); for (const v of ['pres', 'loin']) { this.p[v] = {}; this[v].traverse(o => { if (o.name) this.p[v][o.name] ??= o; }); for (const r of ['roueAvG', 'roueAvD']) if (this.p[v][r]) this.p[v][r].rotation.order = 'YXZ'; }
    if (this.p?.pres?.volant) this.p.pres.volant.position.z = .88;
  }
  equiper(g) {
    const L = new Lot(); L.bloc('uni', 1.15, .05, .26, 0x16181c, 0, 1.17, -.12); L.fin(g); const f = (c, x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.5, .11, .22), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .2, roughness: .2 })); m.position.set(x, 1.24, -.12); g.add(m); return m; }; this.gyro = [f(0x1a50ff, .29), f(0xff2020, -.29)];
    const t = new THREE.MeshStandardMaterial({ map: plaqueTex('POLICE', 512, 128, null, '#14254e', 112), transparent: true, alphaTest: .3, polygonOffset: true, polygonOffsetFactor: -6, side: THREE.FrontSide }); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.05, .24), t); m.position.set(s * 1.122, .68, .1); m.rotation.y = s * Math.PI / 2; g.add(m); }
  }
  /* cmd : gaz -1..1, dir -1..1 (gauche +), frein à main */
  conduire(dt, gaz, dir, main) {
    const route = distRoute(this.x, this.z, false) < .6, mouille = this.y < eau(this.x, this.z) - .15, vmax = this.vmax || (mouille ? 4 : route ? this.C.vr : this.C.vt), s = Math.sign(this.v) || 1;
    if (gaz * this.v < -.5) this.v += gaz * 26 * dt; else if (gaz > 0) this.v += gaz * this.C.ac * (1 - Math.max(0, this.v) / vmax) * dt; else if (gaz < 0) this.v += gaz * 8 * (1 + Math.min(0, this.v) / 9) * dt; this.v -= this.v * (route ? .12 : .4) * dt; if (Math.abs(this.v) > vmax) this.v = amorti(this.v, vmax * s, 1.6, dt); if (main) this.v = amorti(this.v, 0, 1.1, dt); if (!gaz && Math.abs(this.v) < .3) this.v = 0;
    this.br = amorti(this.br, dir * lerp(.6, .16, clamp(Math.abs(this.v) / 32, 0, 1)), 8, dt); const vir = this.v * Math.tan(this.br) / this.C.emp * (main ? 1.45 : 1); this.taux = clamp(vir, -2.1, 2.1); this.pousse = gaz; this.a += this.taux * dt; this.lat = amorti(this.lat, vir * Math.abs(this.v) * (main ? .13 : .035), main ? 2 : 5, dt); this.freine = gaz * this.v < -.5 || main;
    const f = [Math.sin(this.a), Math.cos(this.a)], ox = this.x, oz = this.z; this.x += (f[0] * this.v - f[1] * this.lat) * dt; this.z += (f[1] * this.v + f[0] * this.lat) * dt; this.x = clamp(this.x, -DEMI + 4, DEMI - 4); this.z = clamp(this.z, -DEMI + 4, DEMI - 4); let choc = 0;
    for (const d of this.C.centres) { const p = { x: this.x + f[0] * d, y: this.y, z: this.z + f[1] * d }, ax = p.x, az = p.z; for (const c of proches(p.x, p.z, 1.3)) if (c.fragile && Math.abs(this.v) > 7 && c.y1 > this.y + .4) c.off = true; if (repousser(p, this.C.rc, 1.1, .5)) { this.x += p.x - ax; this.z += p.z - az; const n = Math.hypot(p.x - ax, p.z - az) || 1, i = Math.abs(((p.x - ax) * f[0] + (p.z - az) * f[1]) / n); choc = Math.max(choc, i); } }
    for (const o of VOITURES) if (o !== this) { const dx = this.x - o.x, dz = this.z - o.z, d = Math.hypot(dx, dz), m = this.C.ray + o.C.ray; if (d < m && d > .01 && Math.abs(this.y - o.y) < 2) { const k = m - d; this.x += dx / d * k * .6; this.z += dz / d * k * .6; if (!o.occupe) { o.x -= dx / d * k * .4; o.z -= dz / d * k * .4; o.poser(0, true); } choc = Math.max(choc, .35); } }
    let imp = 0; if (choc > .1) { imp = Math.abs(this.v) * choc; this.v *= 1 - choc * .85; if (choc > .6 && imp > 4) this.v *= -.35; } this.dist = Math.hypot(this.x - ox, this.z - oz); this.poser(dt); return imp;
  }
  poser(dt, net) {
    const f = [Math.sin(this.a), Math.cos(this.a)], h = (l, c) => { const x = this.x + f[0] * l + f[1] * c, z = this.z + f[1] * l - f[0] * c; return Math.max(solSous(x, z, this.y + .3, .3), eau(x, z) - .7); }, E = this.C.emp / 2, V = this.C.voie, a = h(E, V), b = h(E, -V), c = h(-E, V), d = h(-E, -V), sol = (a + b + c + d) / 4;
    if (net || !dt) { this.y = sol; this.vy = 0; } else { this.vy -= 20 * dt; this.y += this.vy * dt; if (this.y <= sol) { this.vy = Math.max(0, (sol - this.y) / dt * .3); if (this.vy > this.C.saut) this.vy = this.C.saut; this.y = sol; } else if (this.y - sol < .25 && this.vy < 1) { this.y = amorti(this.y, sol, 14, dt); this.vy = 0; } }
    const F = _d1.set(f[0] * E * 2, (a + b - c - d) / 2, f[1] * E * 2).normalize(), G2 = _d2.set(f[1] * V * 2, this.C.moto ? 0 : (a + c - b - d) / 2, -f[0] * V * 2).normalize(), U = _p1.crossVectors(F, G2).normalize(); if (U.y < 0) U.negate(); _m4.makeBasis(G2.crossVectors(U, F), U, F); _q.setFromRotationMatrix(_m4); if (net) this.q.copy(_q); else this.q.slerp(_q, 1 - Math.exp(-10 * dt));
    this.g.position.set(this.x, this.y, this.z); this.g.quaternion.copy(this.q); if (dt) this.rot += this.v * dt / this.C.rr; this.animer(dt);
  }
  animer(dt) {
    if (dt) this.g.rotateZ(clamp(-this.lat * .008 - this.br * this.v * .0045, -.07, .07));
    for (const v of ['pres', 'loin']) for (const r of ['roueAvG', 'roueAvD', 'roueArG', 'roueArD']) { const o = this.p[v][r]; if (o) { o.rotation.x = this.rot; if (r[4] + r[5] === 'Av') o.rotation.y = this.br; } }
    if (this.p.pres.volant) this.p.pres.volant.rotation.z = -this.br * 1.6; this.feu.emissiveIntensity = this.freine ? 4 : .35 + ciel.nuit * 1.2;
  }
  maj(dt, cam, t) { const d = this.pos.distanceTo(cam); this.pres.visible = d < 26; this.loin.visible = d >= 26 && d < 330; this.g.visible = d < 330; for (const c of ['G', 'D']) { this.porte[c] = amorti(this.porte[c], this.cp[c], 9, dt); for (const v of ['pres', 'loin']) { const o = this.p[v]['porte' + c]; if (o) o.rotation.y = (c === 'G' ? 1 : -1) * -this.porte[c] * 1.05; } } if (this.gyro) { const on = this.sirene ? (Math.sin(t * 14) > 0) : null; this.gyro[0].material.emissiveIntensity = on === null ? .2 : on ? 7 : .1; this.gyro[1].material.emissiveIntensity = on === null ? .2 : on ? .1 : 7; } }
  /* Dégâts : à zéro, le véhicule explose et ses occupants sont éjectés. */
  subir(d) { if (this.etat <= 0) return; this.etat -= d * (this.C.frag || .55); if (this.etat <= 0) detruire(this); }
  assommer(d) { this.subir(d * .45); }
  local(x, y, z, o = v3()) { return o.set(x, y, z).applyQuaternion(this.g.quaternion).add(this.g.position); }
}
Voiture.C = { L: 2.17, l: 1.08, ray: 1.25, emp: 2.78, voie: .9, ac: 13, vr: 36, vt: 21, rr: .38, centres: [1.35, 0, -1.3], rc: .98, saut: 5 };
