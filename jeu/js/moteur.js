/* Amorce : charge three.js, puis les scripts du jeu dans l'ordre. */
const barre = document.getElementById('avance'), etat = document.getElementById('etat');
globalThis.progres = (p, texte) => { barre.style.width = Math.round(p * 100) + '%'; if (texte) etat.textContent = texte; };
try {
  progres(.03, 'Chargement du moteur 3D');
  const THREE0 = await import('three');
  const [{ GLTFLoader }, SkeletonUtils] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/utils/SkeletonUtils.js')]);
  globalThis.THREE = { ...THREE0, GLTFLoader, clonerSquelette: SkeletonUtils.clone };
  for (const f of ['outils', 'monde', 'maisons', 'persos', 'vehicules', 'engins', 'navires', 'terres', 'sons', 'interface', 'missions', 'faune', 'police', 'jeu', 'armes', 'mines']) {
    await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'js/' + f + '.js'; s.onload = ok; s.onerror = () => ko(new Error('Fichier manquant : ' + f)); document.body.append(s); });
  }
  const pret = d => demarrer(d || {});
  if (window.claude?.hot?.ready) window.claude.hot.ready(pret); else pret(window.claude?.hot?.data);
} catch (e) {
  console.error(e); etat.textContent = 'Le jeu n’a pas pu démarrer : ' + e.message + '. Recharge la page pour réessayer.';
}
