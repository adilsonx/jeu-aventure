'use strict';
/* La trame : huit missions, chacune pilotée par des évènements. */
const Missions = {
  i: 0, n: 0, e: 0,
  liste: [
    { titre: 'Premier gibier', but: 2, evt: 'gibier', texte: () => `Abats et dépouille des animaux (${Missions.n}/2). Approche accroupi avec C.`, cible: () => Faune.proie(), prime: 40 },
    { titre: 'Des mains agiles', but: 3, evt: 'fouille', texte: () => `Entre dans les maisons et fouille les meubles (${Missions.n}/3).`, cible: () => maisonPleine(), prime: 60 },
    { titre: 'Emprunt sans retour', texte: () => Missions.e ? 'Va jusqu’à Port-Sel avec un véhicule.' : 'Monte dans un véhicule garé.', cible: () => Missions.e ? lieu('port') : voitureLibre(), sur(t, d) { if (t === 'voiture') Missions.e = 1; if (t === 'lieu' && d === 'port' && Missions.e) Missions.finir(); }, prime: 80 },
    { titre: 'Semer la police', debut: () => { UI.dire('Quelqu’un t’a dénoncé !', true); Police.alerter(2, true); }, texte: () => 'Fais tomber les étoiles : cache-toi dans un buisson, une maison, ou fuis en voiture.', sur(t) { if (t === 'seme') Missions.finir(); }, prime: 100 },
    { titre: 'Le receleur', evt: 'vente', but: 1, texte: () => 'Vends ton butin au camp, à l’ouest de l’île.', cible: () => MARCHAND, prime: 50 },
    { titre: 'La meute', but: 3, evt: 'loup', texte: () => `Élimine les loups qui rôdent près des Pins (${Missions.n}/3).`, cible: () => Faune.proie('loup') || lieu('pins'), prime: 150 },
    { titre: 'Les trois éclats', but: 3, evt: 'eclat', debut: () => Missions.n = RELIQUES.filter(r => r.pris).length, texte: () => `Trouve les éclats anciens : ruines, phare et îlot du lac (${Missions.n}/3).`, cible: () => RELIQUES.find(r => !r.pris)?.g.position, prime: 250 },
    { titre: 'Le coup du manoir', texte: () => Missions.e ? 'Rapporte la couronne au receleur sans te faire arrêter !' : 'Vole la couronne dans le coffre-fort du manoir Corvin.', cible: () => Missions.e ? MARCHAND : lieu('manoir'), sur(t) { if (t === 'couronne') { Missions.e = 1; Police.alerter(5, true); } if (t === 'arrete' && Missions.e) { Missions.e = 0; const c = COFFRES.find(q => q.special); c.pris = false; c.cible = 0; UI.dire('La couronne est retournée au manoir.'); } if (t === 'marchand' && Missions.e) Missions.finir(); }, prime: 1200 }
  ],
  cour() { return this.liste[this.i]; },
  evt(t, d) { const m = this.cour(); if (!m) return; if (m.evt === t) { this.n++; if (this.n >= m.but) this.finir(); } m.sur?.(t, d); },
  finir() { const m = this.cour(); J.argent += m.prime; UI.dire(`Mission réussie : ${m.titre}, +${m.prime} pièces`); Son.victoire(); this.i++; this.n = this.e = 0; const s = this.cour(); if (s) setTimeout(() => { if (this.cour() === s) this.lancer(); }, 2500); else finDePartie(); },
  lancer() { const m = this.cour(); if (!m) return; UI.lieu(m.titre); m.debut?.(); if (m.but && this.n >= m.but) this.finir(); }
};
const plusProche = l => { let b = null, m = 1e9; for (const o of l) { const d = dist2(o, J.p); if (d < m) { m = d; b = o; } } return b; };
const maisonPleine = () => plusProche(MAISONS.filter(M => M.type === 'maison' && M.coffres.some(c => !c.pris)));
const voitureLibre = () => plusProche(VOITURES.filter(v => !v.police && !v.occupe));
