'use strict';
/* Armes et pouvoirs : pistolet-mitrailleur, pioche, magie, invisibilité, contrôle des esprits, armement de l'hélicoptère. */
const ARMES = {
  arc: { nom: 'Arc', aide: 'R pour bander, encore R pour tirer' },
  pm: { nom: 'Pistolet-mitrailleur', aide: 'R pour tirer en continu, R pour arrêter', auto: 1, cad: .085 },
  pioche: { nom: 'Pioche', aide: 'R devant un filon pour miner', auto: 1 },
  feu: { nom: 'Boule de feu', aide: '18 mana, explose à l’impact', mana: 18, cad: .5 },
  eclair: { nom: 'Éclair', aide: '20 mana, saute d’une cible à l’autre', mana: 20, cad: .65 },
  laser: { nom: 'Rayon laser', aide: 'R pour allumer, R pour couper', auto: 1, manaS: 20 },
  trou: { nom: 'Trou noir', aide: '45 mana, aspire tout ce qui passe', mana: 45, cad: 1.2 },
  ombre: { nom: 'Invisibilité', aide: 'R pour disparaître ou réapparaître', mana: 5, cad: .4 },
  esprit: { nom: 'Contrôle', aide: '15 mana, vise un animal ou une personne', mana: 15, cad: .6 }
};
const ORDRE = Object.keys(ARMES), ARMES_H = { canon: { nom: 'Canon', aide: 'R pour tirer, R pour arrêter' }, roquettes: { nom: 'Roquettes', aide: 'R pour lancer' } }, ARMES_C = { obus: { nom: 'Canon de 120', aide: 'R pour tirer un obus' }, mitrailleuse: { nom: 'Mitrailleuse', aide: 'R pour tirer, R pour arrêter', auto: 1 } }; ARMES_H.canon.auto = 1;
const armement = v => v?.C.armee ? ARMES_H : v?.C.char ? ARMES_C : null;

/* --- Rubans lumineux : traçantes, éclairs, laser --- */
class Ruban {
  constructor(n, c) {
    this.n = n; const g = this.g = new THREE.BufferGeometry(), u = new Float32Array(n * 2), I = []; for (let i = 0; i < n; i++) { u[i * 2] = -1; u[i * 2 + 1] = 1; if (i < n - 1) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('u', new THREE.BufferAttribute(u, 1)); g.setIndex(I);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(c) }, o: { value: 1 } }, vertexShader: 'attribute float u; varying float k; void main(){ k=u; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 c; uniform float o; varying float k; void main(){ float a=abs(k), h=pow(1.-a,2.2), n=smoothstep(.34,.04,a); gl_FragColor=vec4(mix(c,vec3(1.),n)*(h+n)*o,1.); \n#include <colorspace_fragment>\n}' }));
    this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.visible = false; scene.add(this.m);
  }
  trace(P, l, o = 1) { const a = this.g.attributes.position; for (let i = 0; i < this.n; i++) { const p = P[Math.min(i, P.length - 1)]; _d1.subVectors(P[Math.min(i + 1, P.length - 1)], P[Math.max(0, Math.min(i, P.length - 1) - 1)]); _d2.subVectors(cam.position, p).cross(_d1).normalize().multiplyScalar(l / 2); a.setXYZ(i * 2, p.x - _d2.x, p.y - _d2.y, p.z - _d2.z); a.setXYZ(i * 2 + 1, p.x + _d2.x, p.y + _d2.y, p.z + _d2.z); } a.needsUpdate = true; this.m.material.uniforms.o.value = o; this.m.visible = true; }
}
const Traits = { l: [], libre: {}, ajoute(n, c, l, d, a, b, foudre = 0) { const r = (this.libre[n] ??= []).pop() || new Ruban(n, c); r.m.material.uniforms.c.value.set(c); this.l.push({ r, n, l, t: d, d, a: a.clone(), b: b.clone(), foudre, tj: 0 }); },
  maj(dt) { for (let i = this.l.length - 1; i >= 0; i--) { const q = this.l[i]; q.t -= dt; if (q.t <= 0) { q.r.m.visible = false; this.libre[q.n].push(q.r); this.l.splice(i, 1); continue; } if (q.foudre) { if ((q.tj -= dt) <= 0) { q.tj = .045; q.P = zigzag(q.a, q.b, q.n, q.foudre); } q.r.trace(q.P, q.l * hasard(.7, 1.2), q.t / q.d); } else q.r.trace([q.a, q.b], q.l, q.t / q.d); } } };
function zigzag(a, b, n, f) { const P = [], L = a.distanceTo(b), g = [0, 1, 2].map(() => hasard(10)); for (let i = 0; i < n; i++) { const t = i / (n - 1), e = Math.sin(t * Math.PI) ** .5 * L * f, q = a.clone().lerp(b, t); q.x += (fbm(t * 7 + g[0], g[1], 4) - .5) * e * 2; q.y += (fbm(t * 7 + g[1], g[2], 4) - .5) * e * 2; q.z += (fbm(t * 7 + g[2], g[0], 4) - .5) * e * 2; P.push(q); } return P; }
/* Lueur : emprunte la lampe mobile du décor pour ne pas ajouter de lumière au rendu. */
const Lueur = { t: 0, d: 1, p: v3(), c: 0, i: 0, pose(p, c, i, d) { this.p.copy(p); this.c = c; this.i = i; this.t = this.d = d; }, maj(dt) { if (this.t > 0) { this.t -= dt; lampeMobile.position.copy(this.p); lampeMobile.color.set(this.c); lampeMobile.intensity = this.i * Math.max(0, this.t / this.d); } else if (this.c) { lampeMobile.color.set(0xffb868); this.c = 0; } } };

/* --- Objets tenus --- */
function modelePM() {
  const L = new Atelier(), N1 = 0x1b1c1f, N2 = 0x2c2e32; L.bx('fonte', N2, .042, .062, .26, 0, .055, .07, [0, 0, 0], .01); L.bx('fonte', N1, .036, .02, .24, 0, .094, .07, [0, 0, 0], .006); for (let i = 0; i < 9; i++) L.bx('fonte', N2, .024, .01, .012, 0, .107, -.03 + i * .026, [0, 0, 0], .002); L.cyl('fonte', N1, .021, .19, 0, .06, .285, 'z'); for (let i = 0; i < 5; i++) for (const a of [0, 1.57, 3.14, 4.71]) L.boule('plast', 0x050505, Math.cos(a) * .02, .06 + Math.sin(a) * .02, .215 + i * .034, .006, .006, .01); L.cyl('fonte', 0x3a3c40, .012, .06, 0, .06, .4, 'z'); L.cyl('fonte', N1, .017, .035, 0, .06, .43, 'z');
  L.prof('plast', N1, [[.035, .03], [-.03, .03], [-.055, -.085], [-.05, -.1], [.0, -.1], [.012, -.085]], .032, 0, .008); L.prof('fonte', N2, [[.125, .03], [.075, .03], [.07, -.06], [.085, -.17], [.135, -.16], [.122, -.06]], .026, 0, .004); L.tube('fonte', N1, .004, [0, .025, .068], [0, -.012, .06], [0, -.018, .035], [0, 0, .02]); L.prof('plast', N1, [[.255, .04], [.215, .04], [.21, -.06], [.225, -.075], [.25, -.07], [.26, -.02]], .03, 0, .01); L.tubes('fonte', 0x3a3c40, .006, [.017, .07, -.06], [.017, .062, -.24]); L.bx('plast', N1, .046, .1, .018, 0, .035, -.25, [.05, 0, 0], .008); L.bx('fonte', N1, .006, .026, .008, 0, .112, .36, [0, 0, 0], .002); L.tube('fonte', 0x55585d, .005, [.022, .07, .06], [.04, .07, .06]); L.f('lueur', G.sphere, 0xff3a20, [0, .121, -.02], [.004, .004, .004]); return L.fin();
}
function modelePioche() { const L = new Atelier(); L.tube('bois', 0x9a6b3e, .017, [0, -.22, 0], [0, .1, .006], [0, .62, 0]); L.cyl('tissu', 0x3a2618, .021, .16, 0, -.12, 0, 'y'); coque(L, 'fonte', 0x6a6f75, [[.36, .5, .004, .006, .006], [.24, .57, .012, .014, .014], [.08, .61, .02, .022, .022], [0, .615, .028, .034, .034], [-.08, .61, .02, .02, .022], [-.22, .575, .03, .009, .01], [-.31, .53, .036, .003, .004]], { n: 14, m: 30, e: 3 }); L.cyl('metal', 0xb0a078, .024, .03, 0, .575, 0, 'y'); return L.fin(); }

/* Frappe commune à toutes les armes. « autre » : le coup vient d'une créature contrôlée, le héros n'est pas accusé. */
function frapper(q, dg, p, { mult = 1, autre, feu } = {}) {
  if (!q) return; if (q === Police) { Police.hv = (Police.hv ?? 3) - dg / 45; if (Police.hv <= 0 && !(Police.hRepos > 0)) { Police.hRepos = 45; UI.dire('L’hélicoptère se retire.'); } }
  else if (q.alarme) { if (q.alarme.ok) { q.alarme.ok = false; q.alarme.v.material.emissiveIntensity = 0; UI.dire('Alarme brisée'); } }
  else if (q instanceof Animal) { q.blesser(dg * mult); for (let i = 0; i < 2; i++) etincelle(p, 0xb03020); }
  else if (q instanceof Voiture) { q.subir(dg * .5); etincelle(p); etincelle(p); }
  else if (q instanceof Agent) { q.res = (q.res ?? 48) - dg * mult; q.m.fin > 0 || q.m.geste('Hit_Chest', .25, 1.4); if (q.res <= 0) { q.res = 48; q.assommer(100, autre); } }
  else q.assommer(dg, autre); if (!autre) { J.touche = .15; if (!feu) Son.touche(); }
}
/* Vise pour toi : la créature la plus proche de l'axe du regard. */
function assiste(d, max, angle, humains = true) {
  let b = null, m = angle; const o = _p1.copy(cam.position); const c = (q, p, h) => { if (q === J.esprit?.o) return; const v = v3(p.x, p.y + h, p.z), e = v.clone().sub(o), l = e.length(); if (dist2(p, J.p) > max) return; const a = e.divideScalar(l).angleTo(d) - .5 / l; if (a < m && visible(v3(J.p.x, J.p.y + 1.5, J.p.z), v)) { m = a; b = { q, p: v }; } };
  for (const a of Faune.l) if (!a.mort && dist2(a.p, J.p) < max) c(a, a.p, a.k.h * .55); if (humains) { for (const a of Police.agents) if (a.actif && !a.bord && !(a.assomme > 0)) c(a, a.p, 1.1); for (const h of Habitants.l) if (!(h.ko > 0)) c(h, h.p, 1.1); } return b;
}

const Projs = [], Trous = [];
const Armes = {
  cd: 0, tV: 0, file: null,
  init() {
    this.pm = modelePM(); this.pm.visible = false; scene.add(this.pm); const d1 = modelePM(); d1.position.set(.06, 1.28, -.2); d1.rotation.set(Math.PI / 2 - .5, 0, 0); d1.rotation.set(-1.1, Math.PI / 2, 0, 'YXZ'); heros.fixer('spine_03', d1); const d2 = modelePioche(); d2.position.set(.02, 1.2, -.2); d2.rotation.set(0, Math.PI / 2, .55, 'ZYX'); heros.fixer('spine_03', d2); this.dos = { pm: d1, pioche: d2 };
    const pr = Perso.prise(), h = heros.os.hand_r, o = this.pioche = modelePioche(); heros.racine.updateMatrixWorld(true); h.getWorldQuaternion(o.quaternion); o.position.copy(pr.o).applyQuaternion(o.quaternion).add(h.getWorldPosition(v3())); o.quaternion.multiply(pr.q); scene.add(o); o.updateMatrixWorld(true); h.attach(o); o.visible = false; this.rayon = new Ruban(2, 0xff3a1a);
    this.fantome = new THREE.MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x1a5a70, transparent: true, roughness: .15, metalness: .2 }); this.fantome.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a=mix(.05,.8,pow(1.-abs(dot(normal,normalize(vViewPosition))),2.4));'); };
    this.dosMaj();
  },
  dosMaj() { for (const k in this.dos) this.dos[k].visible = J.arme === k; },
  choisir(id) {
    const AV = armement(J.voiture); if (AV) { const k = Object.keys(AV); J.armeH = k.includes(id) ? id : k[(k.indexOf(J.armeH) + 1) % 2]; E.tir = E.garde = false; Son.note(520, .06, .06); return; } if (J.esprit) return; if (id === J.arme) { if (id === 'arc') { const l = Object.keys(ARCS).filter(k => J.arcs.has(k)); if (l.length > 1) changerArc(l[(l.indexOf(J.arc) + 1) % l.length]); } else if (id === 'ombre') E.coup = true; return; }
    J.arme = id; E.tir = E.garde = E.coup = false; J.bande = 0; J.poidsArc = J.poidsBras = 0; this.tV = 0; this.file = null; this.pm.visible = false; arcMain.g.visible = false; Son.note(620, .06, .06, 'triangle', 760); this.dosMaj(); UI.dire(ARMES[id].nom + ' : ' + ARMES[id].aide);
  },
  suivant(s = 1) { if (armement(J.voiture)) return this.choisir(); const i = ORDRE.indexOf(J.arme); this.choisir(ORDRE[(i + s + ORDRE.length) % ORDRE.length]); },
  coupe() { this.rayon.m.visible = false; Son.laser(false); },
  bouche(o = v3()) { return J.arme === 'pm' ? this.pm.localToWorld(o.set(0, .06, .46)) : heros.pos('hand_r', o).addScaledVector(dirCam(_d1), .16); },
  /* Renvoie vrai si le héros vise. */
  maj(dt) {
    this.cd -= dt; this.tV -= dt; const id = J.arme, A = ARMES[id], v = J.voiture, coup = E.coup; E.coup = false; if (id !== 'laser' || !E.tir) this.coupe(); if (id === 'arc') return false;
    const peut = !J.nage && !(J.roule > 0) && !tAction && (!v || (v.C.ouvert && id !== 'pioche' && id !== 'esprit')); if (!peut) { if (coup && v) UI.dire(v.C.ouvert ? 'Descends pour t’en servir.' : 'Impossible depuis ce véhicule.'); E.tir = E.garde = false; this.coupe(); this.file = null; return false; }
    if (id === 'pioche') { this.piocher(dt); return false; }
    if (id === 'pm') { if (E.tir) { this.tV = .5; if (!J.balles) { E.tir = E.garde = false; UI.dire('Plus de balles : le receleur en vend.'); } else if (this.cd <= 0 && J.poidsBras > .75) { this.cd = A.cad; this.balle(); } } }
    else if (id === 'laser') { if (E.tir) { this.tV = .4; J.mana -= A.manaS * dt; if (J.mana <= 0) { J.mana = 0; E.tir = E.garde = false; this.coupe(); UI.dire('Plus de mana.'); } else if (J.poidsBras > .7) this.laser(dt); } }
    else { if (coup && this.cd <= 0) { if (id === 'ombre' && J.invis) { invisible(false); this.cd = A.cad; } else if (J.mana < A.mana) UI.dire('Pas assez de mana.'); else { this.cd = A.cad; this.tV = .95; this.file = { id, t: .2 }; } } if (this.file && (this.file.t -= dt) <= 0) { const q = this.file.id; this.file = null; if (this[q]() !== false) { J.mana -= A.mana; J.recul2 = 1; } } }
    return E.vise || this.tV > 0;
  },
  mana(dt) { if (J.invis) { J.mana -= 5 * dt; if (J.mana <= 0) { J.mana = 0; invisible(false); } } else if (!J.esprit && !(J.arme === 'laser' && E.tir)) J.mana = Math.min(100, J.mana + (J.amel.has('amulette') ? 13 : 7) * dt); },
  balle() {
    J.balles--; const o = this.bouche(), d = pointVise().sub(o).normalize(), s = J.v > 3 ? .022 : .011; d.x += hasard(-s, s); d.y += hasard(-s, s); d.z += hasard(-s, s); d.normalize(); const r = rayon(o, d, 130), c = cibles(o, d, r), f = o.clone().addScaledVector(d, c.t); Traits.ajoute(2, 0xffc060, .045, .06, o.clone().addScaledVector(d, .4), f); Son.rafale(); J.pitch = Math.min(1.1, J.pitch + .0035); J.recul2 = .45; secousse(.045); grain(o, [d.x * 2, d.y * 2, d.z * 2], { c: 0xffd890, d: .05, s0: .24, s1: .3, a: 1 }); Lueur.pose(o, 0xffb060, 14, .06); grain(this.pm.localToWorld(v3(.03, .08, .04)), [-Math.cos(J.a) * 1.6, 1.6, Math.sin(J.a) * 1.6], { c: 0xd8a850, d: .5, s0: .03, s1: .03, g: 9, a: 1 });
    if (c.qui) frapper(c.qui, 14, f, { mult: c.mult }); else if (r < 129) { etincelle(f); poussiere(f, 0xb8a684, 1, .35); } this.bruit();
  },
  bruit() { if (!(temps < this.tB)) { this.tB = temps + 7; Police.delit(1, J.p, 'Coups de feu', 38); for (const h of Habitants.l) if (!h.peur && dist2(h.p, J.p) < 24) h.peur = 5; for (const a of Faune.l) if (!a.mort && !a.k.agr && a.etat === 'calme' && dist2(a.p, J.p) < 45) { a.etat = 'fuite'; a.tt = 5; } } },
  laser(dt) {
    const o = this.bouche(), d = pointVise().sub(o).normalize(), r = rayon(o, d, 130), c = cibles(o, d, r), f = o.clone().addScaledVector(d, c.t); this.rayon.trace([o, f], .15 + Math.sin(temps * 60) * .025, 1); Son.laser(true); etincelle(f, 0xff7040); if (Math.random() < .5) grain(f, [0, .6, 0], { c: 0x4a4440, d: .9, s0: .1, s1: .6, a: .35 }); grain(f, [0, 0, 0], { c: 0xff5020, d: .08, s0: .5, s1: .3, a: .9 }); Lueur.pose(f, 0xff4a20, 22, .1); if ((this.tL = (this.tL || 0) - dt) <= 0 && c.qui) { this.tL = .1; frapper(c.qui, 11, f, { mult: 1, feu: 1 }); } this.bruit();
  },
  feu() { const o = this.bouche(), d = pointVise().sub(o).normalize(); projectile('feu', o, d, 36); Son.feu(); },
  eclair() {
    const o = this.bouche(), d = dirCam(v3()), a = assiste(d, 48, .13), b = a ? a.p : pointVise(); Traits.ajoute(26, 0x7ab8ff, .3, .32, o, b, .055); Traits.ajoute(26, 0xb8dcff, .1, .26, o, b, .09); Son.tonnerre(); secousse(.3); Lueur.pose(b, 0x9accff, 60, .3); for (let i = 0; i < 14; i++) etincelle(b, 0xaad4ff); if (!a) { const c = cibles(o, b.clone().sub(o).normalize(), o.distanceTo(b) + 1); if (c.qui) frapper(c.qui, 80, b); return; }
    const vus = new Set([a.q]); let p = b; frapper(a.q, 85, b); for (let k = 0; k < 4; k++) { let n = null, m = 10; const t = (q, x, h) => { if (vus.has(q)) return; const e = v3(x.x, x.y + h, x.z), l = e.distanceTo(p); if (l < m) { m = l; n = { q, p: e }; } }; for (const x of Faune.l) if (!x.mort) t(x, x.p, x.k.h * .5); for (const x of Police.agents) if (x.actif && !x.bord && !(x.assomme > 0)) t(x, x.p, 1.1); if (!n) break; vus.add(n.q); Traits.ajoute(26, 0x7ab8ff, .18, .3, p, n.p, .08); frapper(n.q, 70, n.p); p = n.p; }
  },
  trou() { const o = this.bouche(), b = pointVise(), d = b.clone().sub(o), l = Math.min(34, d.length()); d.normalize(); const c = o.clone().addScaledVector(d, Math.max(5, l - 1.2)); c.y = Math.max(c.y, solSous(c.x, c.z, c.y) + 2.6); Trous.push(new TrouNoir(o, c)); Son.trou(); },
  ombre() { invisible(true); },
  esprit() { const a = assiste(dirCam(v3()), 40, .16); if (!a) { UI.dire('Vise un animal ou une personne, puis R.'); return false; } const o = this.bouche(); Traits.ajoute(26, 0xc060ff, .16, .5, o, a.p, .06); Esprit.prendre(a.q); },
  piocher(dt) {
    if (this.coupP > 0) { this.coupP -= dt; if (this.coupP <= 0) this.impactPioche(); } this.pioche.visible = heros.fin > 0 && this.enP; this.dos.pioche.visible = !this.pioche.visible; if (!this.pioche.visible) this.enP = false; if (!E.tir || this.cd > 0 || heros.fin > 0 || !J.sol) return;
    const f = filonDevant(3); if (f) J.a = Math.atan2(f.x - J.p.x, f.z - J.p.z); else J.a = J.yaw; const D = CLIPS.Sword_Attack.duration, V = D / .8; heros.geste('Sword_Attack', .78, V); this.enP = true; this.cd = .86; this.coupP = .34; Son.souffle(.2, .1, 'bandpass', 700, 1600);
  },
  impactPioche() {
    const f = filonDevant(3); if (f) return f.frappe(); const o = v3(J.p.x, J.p.y + 1.1, J.p.z), d = v3(Math.sin(J.a), 0, Math.cos(J.a)); let b = null, m = 2.4; const t = (q, p, r = 0) => { const l = dist2(p, J.p) - r; if (l < m && Math.abs(p.y - J.p.y) < 1.8 && ((p.x - J.p.x) * d.x + (p.z - J.p.z) * d.z) > 0) { m = l; b = q; } }; for (const a of Faune.l) if (!a.mort) t(a, a.p, a.k.ray); for (const a of Police.agents) if (a.actif && !a.bord && !(a.assomme > 0)) t(a, a.p); for (const h of Habitants.l) if (!(h.ko > 0)) t(h, h.p); for (const v of VOITURES) if (!v.epave) t(v, v, v.C.ray); if (b) { frapper(b, 60, o.addScaledVector(d, 1.1)); secousse(.15); Son.pioche(); return; } const r = rayon(o, d, 1.7, 0); if (r < 1.7) { Son.pioche(); for (let i = 0; i < 5; i++) etincelle(o.clone().addScaledVector(d, r)); }
  },
  /* Bras armé : posé par-dessus l'animation, comme l'arc. */
  pose(dt, assis) {
    const id = J.arme, vise = J.vise && id !== 'arc' && id !== 'pioche'; J.poidsBras = amorti(J.poidsBras || 0, vise ? 1 : 0, 13, dt); J.recul2 = Math.max(0, (J.recul2 || 0) - dt * (id === 'pm' ? 7 : 3)); const w = J.poidsBras, pm = id === 'pm'; this.pm.visible = pm && w > .3; if (pm) this.dos.pm.visible = !this.pm.visible; if (w < .02 || id === 'arc') return;
    if (!assis) heros.memorise(); const os = heros.os, S = FONDS.map(n => os[n].quaternion.clone()), d = dirCam(D1).clone(), droite = v3(-Math.cos(J.yaw), 0, Math.sin(J.yaw)), deux = id === 'trou' || id === 'esprit'; if (!assis) { const tw = pm ? -.3 : deux ? 0 : .5; for (const n of ['spine_01', 'spine_02', 'spine_03']) { heros.tourne(n, _qt.setFromAxisAngle(HAUT, tw / 3)); heros.tourne(n, _qt.setFromAxisAngle(droite, J.pitch * .22)); } heros.tourne('neck_01', _qt.setFromAxisAngle(HAUT, -tw)); } heros.racine.updateMatrixWorld(true);
    const arme = this.file ? 0 : 1, ext = pm ? .33 - J.recul2 * .05 : lerp(.24, .5, arme) , ep = heros.pos('upperarm_r', v3()), mr = ep.clone().addScaledVector(d, ext).addScaledVector(droite, pm ? -.05 : deux ? -.02 : .05); mr.y += pm ? -.03 : J.recul2 * .06; heros.main('r', mr, droite.clone().multiplyScalar(.7).add(v3(0, -.8, 0)));
    if (deux && !assis) { const el = heros.pos('upperarm_l', v3()); el.addScaledVector(d, ext * .96).addScaledVector(droite, .06); heros.main('l', el, droite.clone().multiplyScalar(-.7).add(v3(0, -.8, 0))); }
    if (pm) { const h = heros.pos('hand_r', v3()), ax = v3().crossVectors(HAUT, d).normalize(), up = v3().crossVectors(d, ax); _m4.makeBasis(ax, up, d); this.pm.quaternion.setFromRotationMatrix(_m4); this.pm.position.copy(h).addScaledVector(d, .075).addScaledVector(up, .0); this.pm.updateMatrixWorld(true); if (!assis) heros.main('l', this.pm.localToWorld(v3(0, -.01, .16)), droite.clone().multiplyScalar(-.5).add(v3(0, -.9, 0))); heros.poing('r', 1); if (!assis) heros.poing('l', .9); }
    FONDS.forEach((n, i) => { if (assis && !/_r$/.test(n)) { os[n].quaternion.copy(S[i]); return; } _qt.copy(os[n].quaternion); os[n].quaternion.copy(S[i]).slerp(_qt, w); }); heros.racine.updateMatrixWorld(true);
    if (!pm && w > .5) { const m = this.bouche(), C = { feu: 0xff8a30, eclair: 0x8ac4ff, laser: 0xff4a20, trou: 0x9a50ff, ombre: 0x9fe8ff, esprit: 0xc060ff }[id]; for (let i = 0; i < 2; i++) grain(m, [hasard(-.5, .5), hasard(-.2, .7), hasard(-.5, .5)], { c: C, d: .28, s0: .16, s1: .02, a: .9 }); }
  },
  /* Char : la tourelle suit le regard, l'obus part dans l'axe du canon. */
  blinde(dt, v) {
    this.cd -= dt; const p = v.p.pres, t = p.tourelle, c = p.canon, b = pointVise(300), l = v.g.worldToLocal(b.clone()).sub(t.position), e = ecartAngle(t.rotation.y, Math.atan2(l.x, l.z)), w = 1.5 * dt; t.rotation.y += clamp(e, -w, w); const h = l.y - c.position.y, tg = clamp(-Math.atan2(h, Math.hypot(l.x, l.z)), -.42, .16); c.rotation.x = amorti(c.rotation.x, tg, 6, dt); p.mitr.rotation.x = c.rotation.x; v.rc = amorti(v.rc || 0, 0, 5, dt); c.position.z = 1.2 - v.rc * .45; t.updateMatrixWorld(true); const coup = E.coup; E.coup = false;
    if (J.armeH === 'obus') { E.tir = E.garde = false; if (coup) { if (this.cd > 0) return UI.dire('Rechargement de l’obus.'); this.cd = 1.9; const o = c.localToWorld(v3(0, 0, 4.4)), d = v3(0, 0, 1).transformDirection(c.matrixWorld), q = b.clone().sub(o).normalize(); if (q.angleTo(d) < .12) d.copy(q); projectile('obus', o, d, 120); v.recul = v.rc = 1; Son.canon(); secousse(.55); Lueur.pose(o, 0xffb060, 80, .16); for (let i = 0; i < 22; i++) { const s = hasard(3, 12); grain(o, [d.x * s + hasard(-1.6, 1.6), d.y * s + hasard(-1, 1.6), d.z * s + hasard(-1.6, 1.6)], { c: i % 3 ? 0xb8b0a4 : 0xffc060, d: i % 3 ? hasard(.7, 1.6) : .14, s0: .4, s1: i % 3 ? 2.2 : 1, a: i % 3 ? .4 : 1 }); } poussiere(v3(o.x, hauteur(o.x, o.z) + .2, o.z), 0xb8a684, 6, 2.2); this.bruit(); } }
    else if (E.tir && this.cd <= 0) { this.cd = .085; const o = p.mitr.localToWorld(v3(0, .02, 1)), d = b.sub(o).normalize(); d.x += hasard(-.01, .01); d.y += hasard(-.008, .008); d.z += hasard(-.01, .01); d.normalize(); const r = rayon(o, d, 220), q = cibles(o, d, r), f = o.clone().addScaledVector(d, q.t); Traits.ajoute(2, 0xffb040, .07, .06, o, f); Son.rafale(true); secousse(.05); Lueur.pose(o, 0xffb060, 16, .06); grain(o, [0, 0, 0], { c: 0xffd890, d: .05, s0: .4, s1: .4, a: 1 }); if (q.qui) frapper(q.qui, 24, f); else if (r < 219) { poussiere(f, 0xb8a684, 2, .6); etincelle(f); } this.bruit(); }
  },
  /* Canon de nez et roquettes */
  helico(dt, v) {
    this.cd -= dt; J.roq = Math.min(14, (J.roq ?? 14) + dt * .5); const b = pointVise(300), t = v.p.pres.tourelle, l = v.g.worldToLocal(b.clone()).sub(t.position); t.rotation.order = 'YXZ'; t.rotation.y = tournerVers(t.rotation.y, clamp(Math.atan2(l.x, l.z), -1.7, 1.7), 9, dt); t.rotation.x = amorti(t.rotation.x, clamp(Math.atan2(-l.y, Math.hypot(l.x, l.z)), -.25, 1.2), 9, dt); const coup = E.coup; E.coup = false;
    if (J.armeH === 'canon') { if (E.tir && this.cd <= 0) { this.cd = .1; const o = t.localToWorld(v3(0, -.1, 1.3)), d = b.sub(o).normalize(); d.x += hasard(-.008, .008); d.y += hasard(-.008, .008); d.normalize(); const r = rayon(o, d, 300), c = cibles(o, d, r), f = o.clone().addScaledVector(d, c.t); Traits.ajoute(2, 0xffb040, .11, .07, o, f); Son.rafale(true); secousse(.06); Lueur.pose(o, 0xffb060, 20, .06); grain(o, [0, 0, 0], { c: 0xffd890, d: .06, s0: .7, s1: .5, a: 1 }); if (c.qui) frapper(c.qui, 34, f); else if (r < 299) { poussiere(f, 0xb8a684, 3, .8); etincelle(f); } this.bruit(); } }
    else { E.tir = E.garde = false; if (coup && this.cd <= 0) { if (J.roq < 1) return UI.dire('Les paniers se rechargent.'); this.cd = .28; J.roq--; this.cote = -(this.cote || 1); const o = v.local(this.cote * 1.05, 1.12, .7), d = b.sub(o).normalize(); projectile('roquette', o, d, 62); Son.fusee(); secousse(.12); } }
  }
};
/* --- Boules de feu et roquettes --- */
let _boule, _roq; function projectile(type, o, d, v) {
  if (!_boule) { _boule = new THREE.Group(); _boule.add(new THREE.Mesh(new THREE.IcosahedronGeometry(.17, 3), new THREE.MeshBasicMaterial({ color: 0xfff2c0 })), new THREE.Mesh(new THREE.IcosahedronGeometry(.34, 3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 n,w; void main(){ n=normalMatrix*normal; vec4 p=modelViewMatrix*vec4(position,1.); w=-p.xyz; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 n,w; void main(){ float k=pow(max(0.,dot(normalize(n),normalize(w))),1.6); gl_FragColor=vec4(vec3(1.,.42,.08)*k*1.6,1.); }' }))); const L = new Atelier(); L.tour('plast', 0x4a4e44, [[0, .42], [.02, .39], [.045, .28], [.045, -.35], [.03, -.38]], 0, 0, 0, 'z', 14); for (let i = 0; i < 4; i++) L.bx('plast', 0x2a2c28, .005, .09, .1, Math.cos(i * 1.57) * .07, Math.sin(i * 1.57) * .07, -.32, [0, 0, i * 1.57 + 1.57], .001); _roq = L.fin(); }
  const m = (type === 'feu' ? _boule : _roq).clone(); m.position.copy(o); m.quaternion.setFromUnitVectors(_d1.set(0, 0, 1), d); scene.add(m); Projs.push({ type, m, p: o.clone(), v: d.clone().multiplyScalar(v), t: 0 });
}
function majProjs(dt) {
  for (let i = Projs.length - 1; i >= 0; i--) { const f = Projs[i]; f.t += dt; if (f.type === 'feu') f.v.y -= 1.2 * dt; const l = f.v.length() * dt, d = f.v.clone().normalize(), r = rayon(f.p, d, l, .5), c = cibles(f.p, d, r); f.p.addScaledVector(d, Math.min(l, c.t)); f.m.position.copy(f.p); for (let k = 0; k < 3; k++) { const q = f.p.clone().addScaledVector(d, -k * l / 3); if (f.type === 'feu') grain(q, [hasard(-.8, .8), hasard(-.2, 1.2), hasard(-.8, .8)], { c: choix([0xffd070, 0xff8a30, 0xe85018]), d: hasard(.2, .5), s0: .5, s1: .05, a: .9 }); else grain(q, [hasard(-.3, .3), .3, hasard(-.3, .3)], { c: k ? 0xc8c4bc : 0xffb050, d: k ? .9 : .15, s0: .16, s1: k ? .8 : .1, a: k ? .3 : 1 }); } if (f.type === 'feu') Lueur.pose(f.p, 0xff8a30, 24, .12);
    if (c.qui || r < l || f.t > 5 || f.p.y < eau(f.p.x, f.p.z)) { if (f.t < 5) { if (c.qui) frapper(c.qui, f.type === 'feu' ? 60 : f.type === 'obus' ? 320 : 140, f.p, { feu: 1 }); exploser(f.p.clone(), f.type === 'obus' ? 1.7 : 1); Lueur.pose(f.p, 0xff9040, 70, .35); } scene.remove(f.m); Projs.splice(i, 1); } }
}
/* --- Trou noir : horizon, anneau de photons, disque d'accrétion --- */
class TrouNoir {
  constructor(o, c) {
    this.p = o.clone(); this.c = c; this.t = 0; const g = this.g = new THREE.Group(), U = this.u = { t: { value: 0 }, o: { value: 1 } }; g.add(new THREE.Mesh(new THREE.SphereGeometry(.8, 40, 28), new THREE.MeshBasicMaterial({ color: 0 })));
    const add = { transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U }; this.h = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShaderMaterial({ ...add, vertexShader: 'varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float t,o; varying vec2 q; void main(){ float r=length(q)*3.; if(r<.78) discard; float a=exp(-abs(r-.86)*16.)*1.8, h=exp(-(r-.8)*1.9)*.55*smoothstep(3.,1.6,r); float b=smoothstep(2.7,.8,r)*.62; vec3 c=vec3(1.,.82,.6)*a+vec3(.42,.16,.9)*h*1.6+vec3(.03,.01,.07)*b; gl_FragColor=vec4(c/max(.35,max(b,a)),clamp(max(b,a),0.,1.)*o); }' })); g.add(this.h);
    this.d = new THREE.Mesh(new THREE.RingGeometry(1.0, 3, 96, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...add, vertexShader: 'varying vec3 q; void main(){ q=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float t,o; varying vec3 q; float n(vec2 p){ return sin(p.x)*sin(p.y)*.5+.5; } void main(){ float r=length(q.xz), a=atan(q.z,q.x)+t*5./r; float s=n(vec2(a*3.+r*5.,r*9.))*.6+n(vec2(a*7.-r*3.,r*17.))*.4; float k=smoothstep(3.,1.2,r)*smoothstep(1.,1.15,r); vec3 c=mix(vec3(.55,.2,1.),vec3(1.,.72,.38),smoothstep(2.4,1.1,r)); gl_FragColor=vec4(c*(.6+s*1.1),clamp(k*(.1+s*1.5),0.,1.)*o); }' })); this.d.rotation.set(.35, 0, .2); g.add(this.d); for (const m of g.children) m.renderOrder = 5; g.scale.setScalar(.05); scene.add(g);
  }
  maj(dt) {
    this.t += dt; const t = this.t, D = 6; this.u.t.value = t; this.p.lerp(this.c, 1 - Math.exp(-5 * dt)); const e = 1.35 * (t < .8 ? pas01(0, .8, t) * 1.1 : t > D - .35 ? Math.max(.02, (D - t) / .35) * 1.4 : 1 + Math.sin(t * 9) * .03); this.g.scale.setScalar(Math.max(.03, e)); this.g.position.copy(this.p); this.h.quaternion.copy(cam.quaternion); secousse(clamp(.32 - this.p.distanceTo(J.p) / 60, 0, .3)); Lueur.pose(this.p, 0x9a60ff, 26, .15);
    for (let i = 0; i < 3; i++) { const a = hasard(TAU), r = hasard(3, 7), x = Math.cos(a), z = Math.sin(a); grain(v3(this.p.x + x * r, this.p.y + hasard(-1.8, 1.5), this.p.z + z * r), [-x * r * 1.5 - z * 3, 0, -z * r * 1.5 + x * 3], { c: choix([0xb080ff, 0xffb870, 0xc8b090]), d: .6, s0: .16, s1: .02, a: .9 }); }
    const fin = t >= D, tire = (o, p, f) => { const dx = this.p.x - p.x, dz = this.p.z - p.z, d = Math.hypot(dx, dz); if (d > 17) return -1; const v = Math.min(d / dt * .5, f * 95 / (d + 2)); p.x += dx / (d || 1) * v * dt; p.z += dz / (d || 1) * v * dt; o.lv = amorti(o.lv || 0, clamp(1 - d / 6, 0, 1) * Math.max(0, this.p.y - p.y - .7), 4, dt); return d; };
    if (t > .5) {
      for (const a of Faune.l) { if (a.pris) continue; const d = tire(a, a.p, 1); if (d < 0) continue; if (a.mort) a.p.y = hauteur(a.p.x, a.p.z); a.g.position.set(a.p.x, a.p.y + a.lv, a.p.z); if (d < 5) a.g.rotation.z = Math.sin(t * 5 + d) * .7 * a.lv; if (fin && d < 5) a.blesser(220); }
      for (const a of Police.agents) if (a.actif && !a.bord) { const d = tire(a, a.p, 1); if (d < 0) continue; if (d < 7 && !(a.assomme > 1)) { if (!(a.assomme > 0)) a.m.jouer('Jump_Loop', .2); a.assomme = .5; } a.m.racine.position.set(a.p.x, a.p.y + a.lv, a.p.z); a.m.racine.rotation.y += dt * 5 * (a.lv > .1); if (fin && d < 5) a.assommer(150); }
      for (const h of Habitants.l) { const d = tire(h, h.p, 1); if (d < 0) continue; if (d < 7 && !(h.ko > 1)) { if (!(h.ko > 0)) h.m.jouer('Jump_Loop', .2); h.ko = .5; } h.m.racine.position.set(h.p.x, h.p.y + h.lv, h.p.z); h.m.racine.rotation.y += dt * 5 * (h.lv > .1); if (fin && d < 5) h.assommer(); }
      for (const v of VOITURES) if (v !== J.voiture && !v.seqJ) { const d = tire(v, v, v.C.moto ? .5 : .28); if (d < 0) continue; if (!v.occupe || v.epave) v.poser(0, true); v.g.position.set(v.x, v.y + v.lv * .8, v.z); if (v.lv > .05) { v.g.rotateY(Math.sin(t * 1.3) * .4 * v.lv); v.g.rotateZ(Math.sin(t * 3) * .12 * v.lv); } if (fin) { v.lv = 0; v.poser(0, true); if (d < 5) v.subir(130); } }
      if (!J.voiture && !J.seq && dist2(this.p, J.p) < 5) { const d = dist2(this.p, J.p) || 1; J.p.x += (this.p.x - J.p.x) / d * 1.6 * dt; J.p.z += (this.p.z - J.p.z) / d * 1.6 * dt; }
    }
    if (fin) { for (const v of VOITURES) if (v.lv && v !== J.voiture) { v.lv = 0; v.poser(0, true); } scene.remove(this.g); this.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); for (let i = 0; i < 40; i++) grain(this.p, [hasard(-12, 12), hasard(-3, 9), hasard(-12, 12)], { c: choix([0xb080ff, 0xffffff, 0x6a40ff]), d: hasard(.4, .9), s0: .35, s1: .02, a: 1 }); exploser(this.p.clone()); Lueur.pose(this.p, 0xb080ff, 90, .5); return true; }
  }
}
/* --- Invisibilité --- */
function invisible(on) {
  if (!!J.invis === on) return; J.invis = on; heros.racine.traverse(o => { if (!o.isMesh) return; if (on) { o.userData.mat = o.material; o.material = Armes.fantome; o.castShadow = false; } else if (o.userData.mat) { o.material = o.userData.mat; o.castShadow = true; } }); Son.ombre(on); UI.dire(on ? 'Invisible : ni la police, ni les animaux ne te voient à pied.' : 'Tu es de nouveau visible.'); for (let i = 0; i < 24; i++) grain(v3(J.p.x + hasard(-.4, .4), J.p.y + hasard(0, 1.8), J.p.z + hasard(-.4, .4)), [hasard(-1, 1), hasard(0, 1.4), hasard(-1, 1)], { c: 0x9fe8ff, d: .8, s0: .14, s1: .01, a: .9 });
}
/* --- Contrôle d'un animal ou d'une personne --- */
const Esprit = {
  prendre(o) { this.type = o instanceof Animal ? 'animal' : o instanceof Agent ? 'agent' : 'habitant'; J.esprit = { o }; this.vy = 0; this.cd = .4; this.cible = null; E.tir = E.garde = E.coup = E.vise = false; J.vise = false; J.vel.set(0, 0, 0); J.accroupi = false; o.esq = 0; o.v = 0; if (o.peur) o.peur = 0; if (o.appel) o.appel = 0; J.yaw = o.a; J.pitch = -.15; heros.fin = 0; heros.jouer('Spell_Simple_Idle_Loop', .3); Son.esprit(true); UI.dire(`Tu contrôles : ${this.type === 'animal' ? o.k.nom.toLowerCase() : this.type === 'agent' ? 'un policier' : 'un habitant'}. R attaque, E rompt le lien.`); $('voile').classList.add('esprit'); },
  lacher(t) { const o = J.esprit?.o; if (!o) return; J.esprit = null; J.yaw = J.a; J.pitch = -.12; E.tir = E.garde = E.coup = false; $('voile').classList.remove('esprit'); Son.esprit(false); if (t) UI.dire(t); heros.jouer('Idle_Loop', .3); if (this.type === 'animal') { o.etat = 'calme'; o.tt = 3; o.but = null; } else { o.pause = 3; o.but = null; if (o.m.fin > 0) o.m.fin = 0; if (this.type === 'agent') o.assomme = 0; } },
  maj(dt, ax, az) {
    const o = J.esprit.o, H = this.type !== 'animal'; J.mana -= 2.2 * dt; this.cd -= dt; if (o.mort || o.ko > 0 || o.assomme > 0 || (this.type === 'agent' && !o.actif)) return this.lacher('Le lien est rompu.'); if (J.mana <= 0) { J.mana = 0; return this.lacher('Plus de mana : le lien se rompt.'); } if (dist2(o.p, J.p) > 135) return this.lacher('Trop loin : le lien se rompt.');
    const l = Math.min(1, Math.hypot(ax, az)), s = Math.sin(J.yaw), c = Math.cos(J.yaw), a = Math.atan2(s * az - c * ax, c * az + s * ax), vite = T.ShiftLeft || T.ShiftRight || E.sprint; J.v = o.v;
    if (H) { o.esq = 0; const but = l > .1 && !(o.m.fin > 0) ? v3(o.p.x + Math.sin(a) * 5, 0, o.p.z + Math.cos(a) * 5) : null; marcher(o, but, vite ? 6.6 : 3.4, dt, .34); o.m.marche(o.v); o.m.maj(dt); o.m.racine.visible = true; for (const M of MAISONS) if (!M.ouvert && Math.hypot((M.px + M.ix) / 2 - o.p.x, (M.pz + M.iz) / 2 - o.p.z) < 1.5) ouvrirPorte(M, true); }
    else { const k = o.k; o.v = amorti(o.v, l > .1 ? (vite ? k.v * 1.15 : k.v * .5) * l : 0, 3.6, dt); if (l > .1) o.a = tournerVers(o.a, a, o.v > 5 ? 4.2 : 6, dt); const n = v3(o.p.x + Math.sin(o.a) * o.v * dt, o.p.y, o.p.z + Math.cos(o.a) * o.v * dt); repousser(n, k.ray * .8, 1.2, .5); n.x = clamp(n.x, -DEMI + 8, DEMI - 8); n.z = clamp(n.z, -DEMI + 8, DEMI - 8); if (solSous(n.x, n.z, o.p.y + .2) > eau(n.x, n.z) - .55) { o.p.x = n.x; o.p.z = n.z; } else o.v *= .5; const sol = solSous(o.p.x, o.p.z, o.p.y + .2); if (T.Space && o.p.y - sol < .1) this.vy = 6.2; this.vy -= 17 * dt; o.p.y += this.vy * dt; if (o.p.y <= sol || (this.vy < 0 && o.p.y - sol < .25)) { o.p.y = sol; this.vy = 0; }
      o.g.visible = true; o.g.position.copy(o.p); const q = normaleSol(o.p.x, o.p.z, _d1); o.g.rotation.set(clamp(Math.asin(clamp(q.x * Math.sin(o.a) + q.z * Math.cos(o.a), -1, 1)), -.5, .5) - clamp(this.vy * .05, -.3, .3), o.a, 0, 'YXZ'); if (o.occ > 0) o.occ -= dt; else if (o.v > 3.4) o.anim('Gallop', { vit: o.v / k.ref }); else if (o.v > .25) o.anim('Walk', { vit: o.v / k.pas }); else o.anim('Idle'); o.mixer.update(dt); }
    if ((E.coup || E.tir) && this.cd <= 0) this.attaque(o); E.coup = false;
  },
  attaque(o) {
    this.cd = this.type === 'agent' ? .55 : .9; o.a = this.type === 'animal' ? o.a : J.yaw; const d = v3(Math.sin(o.a), 0, Math.cos(o.a)); if (this.type === 'agent') { o.m.geste('Pistol_Shoot', .45); const p = v3(o.p.x + d.x * .6, o.p.y + 1.4, o.p.z + d.z * .6), e = pointVise().sub(p).normalize(), r = rayon(p, e, 60), c = cibles(p, e, r), f = p.clone().addScaledVector(e, c.t); Traits.ajoute(2, 0x7ac8ff, .1, .14, p, f); Son.souffle(.15, .25, 'highpass', 3000); for (let i = 0; i < 6; i++) etincelle(f, 0x9ad0ff); if (c.qui) frapper(c.qui, 60, f, { autre: true }); return; }
    if (this.type === 'animal') { o.anim('Attack', { une: true }); o.occ = .7; Son.cri(o.k.ray > .5); } else o.m.geste('Punch_Cross', .5, 1.5);
    setTimeout(() => { if (J.esprit?.o !== o) return; let b = null, m = this.type === 'animal' ? 2.3 + o.k.ray * 1.6 : 1.9; const t = (q, p, r = 0) => { if (q === o) return; const l = dist2(p, o.p) - r; if (l < m && ((p.x - o.p.x) * d.x + (p.z - o.p.z) * d.z) > -.3 && Math.abs(p.y - o.p.y) < 1.8) { m = l; b = [q, p]; } }; for (const x of Faune.l) if (!x.mort) t(x, x.p, x.k.ray); for (const x of Police.agents) if (x.actif && !x.bord && !(x.assomme > 0)) t(x, x.p); for (const x of Habitants.l) if (!(x.ko > 0)) t(x, x.p); if (b) { frapper(b[0], this.type === 'animal' ? (o.k.mord || 8) * 5 : 50, v3(b[1].x, b[1].y + 1, b[1].z), { autre: true }); Son.impact(0); secousse(.15); } }, 260);
  }
};
function majMagie(dt) { Traits.maj(dt); majProjs(dt); for (let i = Trous.length - 1; i >= 0; i--) if (Trous[i].maj(dt)) Trous.splice(i, 1); Armes.mana(dt); }

/* --- Destruction et remise en état des véhicules --- */
function detruire(v) {
  v.etat = 0; v.epave = 1; const p = v3(v.x, v.y + .6, v.z), j = v === J.voiture; if (J.seq?.v === v && !j) { heros.debout(); scene.add(heros.racine); J.seq = null; heros.fin = 0; } if (j) sortirVoiture(true); v.occupe = true; v.sirene = false; v.v = 0; v.cols = [v.m1.color.getHex(), v.m2.color.getHex()]; v.m1.color.set(0x161412); v.m2.color.set(0x100e0c); v.feu.emissiveIntensity = 0;
  if (v.equipe) v.equipe.forEach((a, i) => { if (a.bord === v) { a.descendre(v, i); a.assommer(160, true); } }); exploser(p); if (j) blesserJoueur(v.C.vol && v.haut > 3 ? 60 : 25, v);
}
function majEpaves(dt) {
  for (let i = VOITURES.length - 1; i >= 0; i--) { const v = VOITURES[i]; if (!v.epave) continue; v.epave += dt; const d = dist2(v, J.p); if (v.epave < 26 && d < 90 && Math.random() < dt * 14) { const q = v.local(hasard(-.4, .4), .9, hasard(-.8, .8)); grain(q, [hasard(-.3, .3), hasard(1, 2), hasard(-.3, .3)], { c: 0x2a2826, d: 2.2, s0: .4, s1: 2, a: .4 }); grain(q, [0, 1.4, 0], { c: 0xff8a30, d: .4, s0: .5, s1: .05, a: .9 }); } if (v.C.vol && v.y > v.solVol() + .05) v.poser(dt);
    if (v.epave > 45 && d > 70) { if (v.police) { scene.remove(v.g); VOITURES.splice(i, 1); } else { v.epave = 0; v.etat = 100; v.occupe = v.mienne = false; [v.x, v.z, v.a] = v.depart; v.m1.color.setHex(v.cols[0]); v.m2.color.setHex(v.cols[1]); v.poser(0, true); } } }
}
