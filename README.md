# Vision Plan 3D

Studio de 3,73 × 4,04 m en 3D : mobilier déplaçable, dimensions, couleurs, lumières et plans enregistrés.

Le code de l'interface est dans `src/` ; `studio-3d.html` en est l'assemblage (fichier généré, à ne pas modifier). On peut l'ouvrir directement dans un navigateur, ou l'utiliser comme application Windows.

## Installer l'application Windows

Télécharge **`Vision-Plan-3D-Setup-….exe`** sur la page [Releases](https://github.com/jfcorse/studio-3d/releases/latest) et lance-le (installation dans ton compte, sans droits administrateur). Il existe aussi une version `Studio-3D-portable-….exe`, sans installation, mais elle ne se met pas à jour toute seule.

Windows SmartScreen peut afficher « Windows a protégé votre ordinateur », parce que l'application n'est pas signée : clique sur **Informations complémentaires**, puis sur **Exécuter quand même**.

## Mises à jour

Rien à faire : chaque changement poussé sur la branche `main` (par exemple par Claude) déclenche la construction d'une nouvelle version sur GitHub (1.0.1, 1.0.2…), publiée dans les Releases en quelques minutes. L'application installée la trouve au démarrage (puis toutes les 4 heures), la télécharge et propose de redémarrer pour l'installer. Tes plans et ton agencement sont conservés.

- Menu **Aide > Rechercher les mises à jour…** pour vérifier tout de suite.
- Un push sur une autre branche construit seulement des `.exe` de test (onglet **Actions**, artefact **Vision-Plan-3D-Windows**), sans les publier.
- La mise à jour automatique a besoin que le dépôt soit **public**.

## Modifier le studio depuis l'application

L'écran est organisé comme un logiciel de conception :

- **barre du haut** : nom du plan, Nouveau / Ouvrir / Enregistrer, Annuler / Rétablir (Ctrl+Z, Ctrl+Y), et les modes **Vue 3D**, **Promenade** (à hauteur d'yeux) et **Plan électrique** ;
- **onglets à gauche** : **Objets** (tous les éléments par pièce : un clic sélectionne l'objet et y amène la vue ; l'œil le masque, le cadenas verrouille sa position ; propositions d'agencement), **Éclairage**, **Finitions** (sols et murs) et **Structure** (faux plafonds, coffrage du lit, entrée) ; touches 1 à 4 ;
- **vue 3D au centre** : glisser pour tourner, clic droit pour déplacer la vue, molette pour zoomer vers le curseur, double-clic pour centrer ; en haut, les boutons **Tout / Salle / Cuisine / Salle de bain**, la vue de dessus (T), la rotation et le zoom ;
- **déplacer un meuble** : clic pour le sélectionner, puis le faire glisser (un meuble non sélectionné ne bouge jamais) ; flèches pour l'ajuster de 1 cm (Maj : 10 cm), R pour le faire pivoter, L pour le verrouiller, Suppr pour supprimer un élément du décor ; actions rapides en bas (lit, portes, table, canapé) ;
- **propriétés à droite** : dimensions, finitions et options de l'élément sélectionné ;
- **barre d'état** : les gestes possibles à chaque instant. F1 affiche tous les raccourcis.

L'agencement est enregistré automatiquement sur l'ordinateur.

Les plans se gèrent dans le menu **Fichier** et sont enregistrés dans un **dépôt GitHub privé** : on retrouve les mêmes plans sur tous ses PC.

- **Nouveau plan** (Ctrl+N) : repart de l'agencement d'origine ;
- **Ouvrir…** (Ctrl+O) : liste des plans, pour en ouvrir un ou le **supprimer** ;
- **Enregistrer** (Ctrl+S) et **Enregistrer sous…** (Ctrl+Maj+S).

Dans un navigateur, ce sont les mêmes boutons, dans la barre du haut.

### Connexion à GitHub

Les plans sont des fichiers `.json` dans le dossier `plans` du dépôt. À faire une seule fois :

1. Sur GitHub, crée un dépôt **privé**, par exemple `studio-3d-plans` (coche « Add a README »).
2. **Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token** : « Only select repositories » → ce dépôt ; **Permissions > Repository > Contents : Read and write**.
3. Dans l'application, saisis le dépôt (`compte/studio-3d-plans`) et le jeton. À refaire sur chaque PC : dans l'application, le jeton est gardé chiffré par Windows.

Tes plans et ton agencement sont conservés quand l'application se met à jour.

## Développer sur l'ordinateur

Il faut [Node.js](https://nodejs.org) 20 ou plus récent.

```bash
npm install
npm start        # lance l'application
npm run dist     # construit les .exe dans dist/ (à lancer sous Windows)
npm run icon     # régénère build/icon.png
```

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `src/page.html`, `src/js/*.js` | source : HTML, styles, et toute la scène 3D / l'interface en 8 morceaux d'un seul script |
| `studio-3d.html` | assemblage généré par `node build/build-html.js` (automatique avec `npm start`, `dist`, `release`) |
| `vendor/` | three.js r128, pdf.js 3.11 (import de PDF) et tesseract.js 5 avec le français (`vendor/ocr/` : lecture des cotes et noms de pièces des plans importés), ces deux derniers chargés à la demande, en local, pour que l'application marche sans internet |
| `main.js` | la fenêtre Windows, le menu, les mises à jour et la connexion GitHub des plans |
| `package.json` | les dépendances et la configuration de construction (electron-builder) |
| `build/` | l'icône et son script de génération |
| `.github/workflows/windows.yml` | construit les `.exe` sur GitHub |
