# En soi

Journal de gratitude et d'humeur pour iPhone : 5 questions du soir, humeur du jour, bilan du mois.
Pour Jérémy et ses proches, chacun sa copie. Rien ne quitte le téléphone, sauf sauvegarde en ligne chiffrée si la personne l'active (v0.17). Design premium rose pastel, sans emoji.

Appli web pour iPhone (installée sur l'écran d'accueil). Suivre le skill `appli-iphone` (règles, vérifications, leçons).

## Règles
- **Ne jamais modifier ni perdre les données des personnes qui utilisent l'appli.** Une mise à jour ne fait qu'ajouter ou convertir sans perte, testé sur des données existantes.
- Copie datée dans `sauvegardes/` avant chaque modification. Ne jamais modifier `original/`.
- Avant de dire « fini » et avant chaque publication : **toutes les vérifications de `docs/VERIFS.md`**.
- Publier seulement quand Jérémy écrit « publie » (envoi direct sur main → https://9arto.github.io/en-soi/).

## Index
- `app/` : l'appli (ouvrir `app/index.html`). Version 0.18.0 (en ligne : 0.18.0). `js/historique.js` : reprise des humeurs de Santé.
- `app/_apercu/` : maquettes et `audit.js` (jamais publiés).
- `tests/` : `node tests/base_test.js` (données, nombres, échappement) ; `nuage_test.js` : sauvegarde en ligne, avec faux serveur ; `historique_test.js` : reprise et retrait des humeurs de Santé. Toute suite `tests/*_test.js` est lancée avant publication.
- `tools/audit/run.js` : audit d'interface, 4 passes en 1 min (écrans : `AUDIT_SCREENS`, données : `tools/gestes/config.js`). Jamais publié.
- `tools/gestes/` : contrôle automatique des gestes, des animations et du verre (`gestes.js`, réglages dans `config.js`). Jamais publié.
- `tools/nuage/essai.js` : faux serveur + parcours complet de la sauvegarde en ligne (38 contrôles) ; `tools/nuage/vrai.js` : essai court sur le vrai serveur, casier supprimé ensuite ; `attaque.js` (règles du serveur), `lisible.js` (trafic illisible), `piege.js` (journal piégé). Jamais publiés.
- `tools/import/` : fabrique le fichier d'historique de Jérémy à partir de sa vidéo de Santé (`video.js`), convertisseur et essai. Jamais publié.
- `prive/` : `en-soi-historique.json` (humeurs de Jérémy, pour son seul iPhone) et `NOTES.md` (chiffres). **Ignoré par git, ne jamais publier ni copier dans `app/`.**
- `docs/CAHIER.md` : cahier des charges complet validé (écrans, ajouts, lots).
- `docs/references/` : note et captures d'origine.
- `docs/RACCOURCI.md` : Raccourci iOS (rappel + sommeil/pas), pourquoi copier-coller.
- `docs/VERIFS.md` : vérifications avant publication.
- `docs/REGLES.md` : conventions techniques propres à l'appli.
- `docs/AUDIT.md` : audit complet du 25/12/2026, entièrement traité.
- `docs/PLAN_SAUVEGARDE.md` : plan de la sauvegarde chiffrée en ligne et de l'import de l'humeur depuis Santé (validé).
- `docs/FIREBASE.md` : guide pour créer le serveur ; `serveur/regles.json` : ses règles d'accès.
- `docs/SECURITE.md` : relecture de sécurité de la sauvegarde en ligne, limites connues.
- `docs/SUIVI.md` : avancement daté, le plus récent en haut. Avant la v0.14 : `docs/archives/`.
- `docs/DECISIONS.md` : décisions prises.
- `docs/QUESTIONS.md` : questions ouvertes.
