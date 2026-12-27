'use strict';
/* Animaux sauvages : broutent, fuient, chargent ou chassent en meute. */
const ESPECES = {
  cerf: { nom: 'Cerf', f: 'Stag', h: 1.75, vie: 85, v: 10.5, vue: 25, prix: 55, viande: 3, ray: .62, ref: 8, pas: 1.3 },
  biche: { nom: 'Biche', f: 'Deer', h: 1.35, vie: 60, v: 10.5, vue: 25, prix: 38, viande: 2, ray: .52, ref: 8, pas: 1.2 },
  renard: { nom: 'Renard', f: 'Fox', h: .62, vie: 30, v: 9.5, vue: 18, prix: 45, viande: 1, ray: .36, ref: 6, pas: .9 },
  loup: { nom: 'Loup', f: 'Wolf', h: .98, vie: 70, v: 7.4, vue: 25, prix: 50, viande: 1, ray: .46, agr: 1, mord: 11, ref: 7, pas: 1.1 },
  taureau: { nom: 'Taureau', f: 'Bull', h: 1.6, vie: 170, v: 8, vue: 7, prix: 80, viande: 5, ray: .82, charge: 1, mord: 20, ref: 6.5, pas: 1.1 },
  cheval: { nom: 'Cheval sauvage', f: 'Horse', h: 1.75, vie: 110, v: 12, vue: 22, prix: 60, viande: 3, ray: .66, ref: 9, pas: 1.4 }
};
const ZONES = [['biche', 5, -95, 45, 45], ['cerf', 3, -110, 20, 50], ['renard', 3, -40, 110, 60], ['biche', 4, 120, 90, 55], ['cerf', 2, 130, -10, 45], ['renard', 2, 90, -60, 55], ['loup', 5, 40, -165, 42], ['loup', 3, -120, -110, 40], ['taureau', 3, -96, 138, 9], ['cheval', 4, -40, 170, 45], ['biche', 3, -130, -60, 45], ['loup', 5, -40, -400, 55], ['cerf', 4, 10, -350, 50], ['renard', 2, 160, -430, 45], ['cheval', 5, 440, -130, 60], ['biche', 4, 420, 140, 60], ['taureau', 3, 350, 60, 30], ['cerf', 3, -420, -60, 55], ['loup', 3, -470, 170, 50], ['renard', 2, -380, 130, 45], ['biche', 4, -60, 480, 50], ['cerf', 3, 190, 440, 55]];
const Faune = {
  l: [], mod: {},
  async charger(suivi) { await Promise.all(Object.entries(ESPECES).map(async ([k, e]) => { try { this.mod[k] = await chargeur.loadAsync('modeles/' + e.f + '.glb'); } catch (x) { console.warn('Animal absent', e.f); } suivi(); })); },
  creer(scene) { this.scene = scene; for (const [k, n, x, z, r] of ZONES) for (let i = 0; i < n; i++) if (this.mod[k]) this.l.push(new Animal(k, x, z, r, scene)); },
  maj(dt, t, cam) { for (const a of this.l) a.maj(dt, t, cam); },
  proie(k) { return plusProche(this.l.filter(a => !a.pris && (k ? a.esp === k && !a.mort : !a.k.agr)).map(a => a.p)); }
};
class Animal {
  constructor(esp, zx, zz, zr, scene) {
    this.esp = esp; this.k = ESPECES[esp]; this.zone = [zx, zz, zr]; const s = Faune.mod[esp]; this.g = new THREE.Group(); const c = this.c = THREE.clonerSquelette(s.scene); this.g.add(c);
    this.e = Faune.mod[esp].ech ??= s.asset?.extras?.sculpte ? 1 : (() => { const b = new THREE.Box3().setFromObject(c, true); return this.k.h / (b.max.y - b.min.y); })(); c.scale.multiplyScalar(this.e); c.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
    this.mixer = new THREE.AnimationMixer(c); this.cl = {}; for (const a of s.animations) { const n = a.name.split('|').pop(); this.cl[n] ??= a; } this.p = v3(); scene.add(this.g); this.naitre();
  }
  naitre() { const [x, z, r] = this.zone; for (let i = 0; i < 30; i++) { this.p.set(x + hasard(-r, r), 0, z + hasard(-r, r)); this.p.y = hauteur(this.p.x, this.p.z); if (this.p.y > eau(this.p.x, this.p.z) + .6 && !proches(this.p.x, this.p.z, 1.2).length && normaleSol(this.p.x, this.p.z).y > .75) break; } this.vie = this.k.vie; this.mort = this.pris = false; this.etat = 'calme'; this.a = hasard(TAU); this.v = 0; this.tt = hasard(4); this.but = null; this.g.visible = true; this.mixer.stopAllAction(); this.cour = null; this.anim('Idle'); this.fl = 0; this.tMort = 0; this.pique = 0; }
  anim(n, o = {}) { const a = this.cl[n] || this.cl[n === 'Eating' ? 'Idle' : 'Walk']; if (!a) return; const A = this.mixer.clipAction(a); A.timeScale = o.vit || 1; if (this.cour === A && !o.une) return; A.reset().setLoop(o.une ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); A.clampWhenFinished = true; A.play(); if (this.cour && this.cour !== A) this.cour.crossFadeTo(A, .2, false); this.cour = A; }
  blesser(d, fl) { if (this.mort) return; this.vie -= d; if (fl) this.fl++; if (this.vie <= 0) { this.mort = true; this.v = 0; this.anim('Death', { une: true }); Son.cri(this.k.ray > .5); if (this.esp === 'loup') Missions.evt('loup'); stats.gibier++; UI.dire(`${this.k.nom} à terre. Approche pour dépouiller la bête.`); } else { this.etat = this.k.agr || this.k.charge ? 'attaque' : 'fuite'; this.tt = 9; if (!(temps < this.tc)) { this.tc = temps + .7; Son.cri(false); } } }
  maj(dt, t, cam) {
    if (J.esprit?.o === this) return;
    const d = dist2(this.p, J.p), k = this.k; if (this.mort) { this.tMort += dt; if (d < 60) this.mixer.update(dt); if (this.pris) { this.g.visible = false; if (this.tMort > 70 && d > 90) this.naitre(); } else if (this.tMort > 160 && d > 60) this.naitre(); return; }
    this.g.visible = d < 170; if (d > 190) return; const nuit = ciel.nuit > .5, furtif = (J.accroupi ? .45 : 1) * (J.amel.has('cape') ? .75 : 1) * (J.voiture ? 1.5 : 1) * (J.v > 6 ? 1.25 : 1) * (J.invis && !J.voiture ? .06 : 1); this.tt -= dt; let cible = 0, vers = this.a;
    const loin = Math.hypot(this.p.x - this.zone[0], this.p.z - this.zone[1]), actif = !J.mort && !J.dedans && !(J.invis && !J.voiture);
    if (this.etat === 'calme') { if (k.agr && actif && !J.voiture && d < k.vue * furtif * (nuit ? 1.4 : 1)) { this.etat = 'attaque'; this.tt = 14; if (Math.random() < .5) Son.cri(true); } else if (k.charge && actif && d < k.vue * furtif) { this.etat = 'attaque'; this.tt = 7; } else if (!k.agr && !k.charge && d < k.vue * furtif && !J.mort) { this.etat = 'fuite'; this.tt = hasard(4, 7); }
      if (this.tt < 0) { this.tt = hasard(3, 8); this.but = Math.random() < .55 ? { x: this.zone[0] + hasard(-1, 1) * this.zone[2], z: this.zone[1] + hasard(-1, 1) * this.zone[2] } : null; this.broute = Math.random() < .7; } if (this.but) { if (dist2(this.but, this.p) < 1.5) this.but = null; else { vers = Math.atan2(this.but.x - this.p.x, this.but.z - this.p.z); cible = k.pas; } } }
    else if (this.etat === 'fuite') { vers = Math.atan2(this.p.x - J.p.x, this.p.z - J.p.z) + Math.sin(t * .8 + this.zone[0] + this.e * 90) * .6; cible = k.v; if (this.tt < 0 && d > 32) { this.etat = 'calme'; this.but = null; this.tt = 2; } }
    else { vers = Math.atan2(J.p.x - this.p.x, J.p.z - this.p.z); cible = d < 1.5 + k.ray ? 0 : k.v * (this.pique > 0 ? .35 : 1); this.pique -= dt; if (d < 1.9 + k.ray && this.pique <= 0 && actif && !J.voiture && Math.abs(J.p.y - this.p.y) < 1.6) { this.pique = 1.25; this.anim('Attack', { une: true }); this.occ = .75; setTimeout(() => { if (!this.mort && dist2(this.p, J.p) < 2.5 + k.ray) blesserJoueur(k.mord, this.p); }, 300); } if (this.tt < 0 || !actif || loin > this.zone[2] + 70 || (J.voiture && d > 12)) { this.etat = 'calme'; this.tt = 1; this.but = { x: this.zone[0], z: this.zone[1] }; } }
    this.v = amorti(this.v, cible, 3.5, dt); if (this.v > .1) { if (this.esq > 0) { this.esq -= dt; vers += this.sens * 1.3; } this.a = tournerVers(this.a, vers, this.v > 4 ? 5 : 3, dt); const nx = this.p.x + Math.sin(this.a) * this.v * dt, nz = this.p.z + Math.cos(this.a) * this.v * dt, h = hauteur(nx, nz); if (h < eau(nx, nz) + .1 || Math.abs(nx) > DEMI - 8 || Math.abs(nz) > DEMI - 8) { this.a += 2.4 * dt * 3; this.esq = .8; this.sens = 1; } else { this.p.x = nx; this.p.z = nz; const q = { x: nx, y: this.p.y, z: nz }; if (repousser(q, k.ray, 1.2, .5)) { if (!(this.esq > 0)) { this.sens = Math.random() < .5 ? 1 : -1; this.esq = .7; } this.p.x = q.x; this.p.z = q.z; } } }
    this.p.y = amorti(this.p.y, solSous(this.p.x, this.p.z, this.p.y + .2), 14, dt); this.g.position.copy(this.p); const n = normaleSol(this.p.x, this.p.z, _d1); this.g.rotation.set(0, this.a, 0); this.g.rotation.x = clamp(Math.asin(clamp(n.x * Math.sin(this.a) + n.z * Math.cos(this.a), -1, 1)), -.5, .5); this.g.rotation.order = 'YXZ';
    if (this.occ > 0) this.occ -= dt; else if (this.v > 3.4) this.anim('Gallop', { vit: this.v / k.ref }); else if (this.v > .25) this.anim('Walk', { vit: this.v / k.pas }); else this.anim(this.broute && this.etat === 'calme' && !k.agr ? 'Eating' : 'Idle'); if (d < 110) this.mixer.update(dt);
    if (J.voiture && Math.abs(J.voiture.v) > 5 && d < J.voiture.C.ray + .75 + k.ray && Math.abs(J.voiture.y - this.p.y) < 1.4) { this.blesser(Math.abs(J.voiture.v) * 7); J.voiture.v *= .75; Son.choc(8); }
  }
  spheres() { const h = this.k.h, s = Math.sin(this.a), c = Math.cos(this.a), y = this.p.y; return [[this.p.x, y + h * .5, this.p.z, this.k.ray * 1.02, 1], [this.p.x - s * h * .3, y + h * .48, this.p.z - c * h * .3, this.k.ray * .85, 1], [this.p.x + s * h * .55, y + h * .78, this.p.z + c * h * .55, h * .17, 2.2]]; }
}
