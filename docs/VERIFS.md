# Vérifications propres à En soi

**La liste commune est dans le skill `appli-iphone`, fichier `verifs.md`** (données, tests, audit, gestes, pannes, captures, iPhone, publication) : la suivre en entier. Ici, seulement ce qui est propre à cette appli. Noter le résultat dans `docs/SUIVI.md`.

- Pendant le travail : `bash ~/.claude/skills/appli-iphone/outils/verifs.sh rapide`
- Avant « fini » et avant publication : `bash ~/.claude/skills/appli-iphone/outils/verifs.sh`

## Contrôles en plus
- Sauvegarde en ligne touchée : `node tools/nuage/essai.js` (faux serveur, 38 contrôles), et avant publication `vrai.js`, `attaque.js`, `lisible.js`, `piege.js` du même dossier.
- `prive/` : jamais publié ni copié dans `app/` (`git check-ignore prive`).
- Publication seulement sur « publie », puis `https://9arto.github.io/en-soi/sw.js` affiche la nouvelle version.

## Exceptions acceptées
(aucune : objectif 0 alerte, 0 défaut)
