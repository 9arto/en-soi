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
