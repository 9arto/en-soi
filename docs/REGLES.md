# Règles techniques

Règles générales : skill `appli-iphone` (`regles.md`). Ici, seulement ce qui est propre à En soi.

- Ordre des scripts dans `app/index.html` : icons → storage → ui → tabs/* → update → app.
- Données : clé localStorage `en-soi_data`, `schemaVersion` dans `App.db.SCHEMA`. Changer la forme = augmenter `SCHEMA` + conversion dans `App.db.normalize` + test.
- Un écran = `app/js/tabs/<nom>.js` qui expose `App.tabs.<nom>.render()` ; ajouté à `App.TABS` (barre) et à `AUDIT_SCREENS` (audit).
- Boutons : `data-act` + `App.actions[...]` (jamais `onclick`, la CSP le bloque). Pas de `style="…"` : classe CSS. Nouveau service extérieur = l'ajouter à la CSP dans `index.html`.
- Icônes : `App.icon('<nom>')`, seulement les noms de `js/icons.js`.
- Jour courant : `App.ui.today()` / `App.ui.jour()`, jamais `new Date()` (la journée finit à 4 h).
- `App.db.save()` renvoie false si rien n'est écrit : ne jamais afficher « gardé » sans l'avoir vérifié.
- Tout texte qui s'adresse à la personne passe par `App.voix.t('{tu|vous}')` (contrôlé par `tests/fiabilite_test.js`).- Taille de texte dans le CSS : toujours `calc(Npx * var(--fs))`, jamais des px seuls.
- Barre d'onglets : ne jamais refaire son HTML à chaque affichage (la pastille ne glisserait plus) ; passer par `App.barre`.
- Fenêtre : ouvrir et fermer seulement par `App.ui.openSheet` / `closeSheet` (gèrent aussi VoiceOver).
- Animations : changement d'onglet = `App.partir` / `App.glisser` ; choix en rangée = automatique pour tout groupe `.segmented` ou `.scale5` ayant un `aria-label` (`App.ui.glisserChoix`) ; `App._entree` vaut `'cascade'`, `'glisse'` ou `true`. Une animation lancée par le JS doit tester `App.calme()`.
- Pastille d'onglet : trajet = `App.couler` (une seule animation, départ de sa position réelle). Ne pas empiler transition + animation sur un même objet.

- Sauvegarde en ligne : une donnée que la personne efface doit appeler `App.nuage.retirer(date ou id)` (sinon elle reste dans les copies de la semaine et du mois) ; une donnée importante gardée appelle `App.nuage.noter()`. Ne jamais changer le sel ni les mots « adresse » / « cle » de `App.nuage.cles` : tous les codes existants deviendraient inutilisables.
- Dépôt public : aucun chiffre tiré de la santé ou des humeurs d'une personne dans `docs/`, `tests/` ou `app/` ; le mettre dans `prive/`.
- Humeur reprise de Santé : `humeur.reprise = {source}`, posée seulement par `App.historique.ajouter`. La marque tombe dès que la personne enregistre l'humeur elle-même. Exclue des sujets, des liens et du rappel de Pour moi. Retrait = `App.historique.enlever`, qui pose le jeton `'reprise'` pour nettoyer aussi les copies en ligne.
