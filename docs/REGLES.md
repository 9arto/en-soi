# Règles techniques

Règles générales : skill `appli-iphone` (`regles.md`). Ici, seulement ce qui est propre à En soi.

- Ordre des scripts dans `app/index.html` : icons → storage → ui → tabs/* → update → app.
- Données : clé localStorage `en-soi_data`, `schemaVersion` dans `App.db.SCHEMA`. Changer la forme = augmenter `SCHEMA` + conversion dans `App.db.normalize` + test.
- Un écran = `app/js/tabs/<nom>.js` qui expose `App.tabs.<nom>.render()` ; ajouté à `App.TABS` (barre) et à `AUDIT_SCREENS` (audit).
- Boutons : `data-act` + `App.actions[...]` (jamais `onclick`, la CSP le bloque). Pas de `style="…"` : classe CSS. Nouveau service extérieur = l'ajouter à la CSP dans `index.html`.
- Icônes : `App.icon('<nom>')`, seulement les noms de `js/icons.js`.
