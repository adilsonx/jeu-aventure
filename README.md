# Les flèches de Valbrume

Jeu d'aventure 3D à la troisième personne, jouable dans le navigateur : un archer explore une île avec deux villes, deux châteaux, des souterrains, un camp militaire, et des véhicules qui roulent, volent ou flottent.

## Lancer le jeu

Il faut Python 3 et une connexion internet (three.js est chargé depuis un CDN).

```bash
python3 -m http.server 8431 --directory jeu
```

Puis ouvrir http://localhost:8431/index.html. Le chargement peut prendre une trentaine de secondes. Ouvrir `index.html` directement, sans serveur, ne marche pas.

## Touches (clavier AZERTY)

| Touche | Action |
|---|---|
| Z Q S D | Se déplacer, conduire, naviguer, piloter |
| Trackpad | Regarder, viser, tourner la tourelle du tank |
| R | Tirer, lancer un sort, miner |
| A, ou 1 à 9 | Changer d'arme ou de pouvoir |
| E | Ouvrir, fouiller, monter à bord, passages secrets |
| Espace | Sauter, frein à main, monter en vol |
| C | S'accroupir, descendre en vol |
| Maj | Sprinter |
| F | Manger |
| M | Carte |
| Échap | Pause |

## Organisation

- `jeu/index.html`, `jeu/css/` : page et interface
- `jeu/js/` : code du jeu, chargé dans l'ordre par `moteur.js`
- `jeu/modeles/` : personnages, animaux, voiture et textures
- `outils-build/` : scripts qui ont servi à préparer les modèles (pas nécessaires pour jouer ; pour les relancer, il faut retélécharger les packs d'origine et changer les chemins en tête de fichier)

## Crédits

- Personnages et leurs animations : Quaternius (CC0)
- Animaux, bâtiments, bateaux, tanks et autres engins : créés pour ce jeu
- Voiture : « Car Concept », Khronos Group, d'après Unity Fan, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), modifiée
- Moteur 3D : [three.js](https://threejs.org/) (MIT)
