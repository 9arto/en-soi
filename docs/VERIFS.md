# Vérifications avant « fini » et avant chaque publication

Noter le résultat dans `docs/SUIVI.md` : ce qui est testé, ce qui ne l'est pas.

## 1. Données des personnes
- Aucune mise à jour ne modifie ni ne supprime les données ; conversion sans perte.
- Au lancement après mise à jour : toutes les données d'avant sont là (test navigateur avec des données d'un « ancien » utilisateur).
- Conversion testée sur un profil existant avec historique (test automatique « anciennes données → nouvelles, rien de perdu »).
- Nouveau réglage : valeur par défaut = comportement d'avant (comparer l'ancien et le nouveau moteur sur toutes les combinaisons si c'est un calcul).
- Sauvegarde datée dans `sauvegardes/` avant modification.

## 2. Tests automatiques
- Toutes les suites `node tests/<nom>_test.js` passent ; `node --check` sur tous les fichiers JS.
- Console du navigateur : aucune erreur, en particulier aucun blocage « Content Security Policy » (sauf test volontaire).
- Si possible : tests de navigateur sous WebKit (Playwright 1.55.1 sur ce Mac), sans erreur de console.
- Nouvelle suite : nommée `tests/<nom>_test.js` (le modèle la lance automatiquement avant publication ; dans un ancien projet, l'ajouter à `.github/workflows/pages.yml`).

## 3. Audit d'interface (outil `audit.js`)
Outil `app/_apercu/audit.js` (jamais publié). Écrans audités : `window.AUDIT_SCREENS` (fin de `app/js/app.js`). Dans la console de l'aperçu :
```js
await new Promise((ok) => { const s = document.createElement('script'); s.src = '/_apercu/audit.js?' + Date.now(); s.onload = ok; document.head.appendChild(s); });
window._R = null; kRunAll().then((r) => (window._R = kSummary(r))); // [] = rien à corriger ; détail : kRunAll() seul
```
**4 passes** : sombre et clair × 390 × 844 et 375 × 667. Objectif 0 problème (exceptions notées dans `docs/VERIFS.md` du projet) :
contraste, texte ≥ 11 px, champs ≥ 16 px, zones ≥ 44 × 44, rien ne dépasse à droite, boutons à icône avec `aria-label`.
Nouvel écran ou nouvelle fenêtre = ajouté à `AUDIT_SCREENS`. Après ajout d'une zone `::after`, vérifier qu'elle ne recouvre pas un bouton voisin.

## 3 bis. Gestes, animations et verre (outil `gestes.js`, obligatoire)
`node tools/gestes/gestes.js` (~40 s, objectif 0 défaut). L'audit ci-dessus regarde des écrans figés ; celui-ci touche l'appli et mesure :
barre vraiment transparente et rien d'opaque autour ; pastilles qui glissent, restent dans leur cadre et s'arrêtent à leur place ; durées, animations lourdes, contenu resté invisible, vide sous une fenêtre ; « Réduire les animations » ; touchers rapides ; boutons muets, recouverts ou cachés derrière la barre.
- Partie « film » (`--film` pour elle seule) : temps figé, avancé de 25 ms en 25 ms ; voit arrêt en route, clignotement, disparition avant la fin, saut si on change d'avis.
- **Nouvelle animation ou nouveau geste = une ligne dans `tools/gestes/config.js`.** Un geste absent de la liste n'est pas contrôlé.
- Outil ou config modifié : `node tools/gestes/gestes.js --epreuve` (de faux défauts, tous doivent être « VU »).
- Ne juge pas : le goût, la fluidité et le verre réels de l'iPhone. À regarder à l'œil.

## 4. À l'œil (captures)
- Écrans modifiés en sombre et en clair, aux 2 tailles. Textes centrés/alignés, rien de coupé, pas d'emoji décoratif.
- Fenêtres « sans défilement » : `scrollHeight <= clientHeight`.
- Envoyer les captures utiles à Jérémy.

## 5. iPhone (appli installée)
- `var(--safe-top)` partout en haut ; fenêtres du bas sous la bande floutée.
- Réglages iOS › Accessibilité › Taille du texte au plus grand : rien n'est coupé.
- Mode avion : l'appli s'ouvre et reste utilisable.
- Export : « Partager › Enregistrer dans Fichiers » fonctionne, la restauration relit le fichier.
- Bandeau « Nouvelle version » : apparaît et reste jusqu'à l'action.
- Ce que l'ordinateur ne montre pas (bande floue, vibrations, caméra, partage, serveur, mise en veille) : liste précise à Jérémy pour qu'il vérifie sur son iPhone, en clair et en sombre.

## 6. Version et publication
- Version augmentée partout où elle apparaît (`VERSION` de `sw.js` + libellé affiché dans l'appli). Nouveau fichier ajouté à `FILES`.
- Docs du projet à jour : `SUIVI.md` daté, `DECISIONS.md`, `REGLES.md`, index de `CLAUDE.md`.
- Rien de privé publié (`git status`, `git check-ignore`).
- Seulement sur « publie ». Après l'envoi : action GitHub verte, puis `https://<compte>.github.io/<appli>/sw.js` affiche la nouvelle version.
