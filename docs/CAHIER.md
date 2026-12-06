# Appli « En soi » — journal de gratitude et d'humeur (iPhone)

## Contexte
Appli web iPhone (installée sur l'écran d'accueil) dans `~/Documents/CLAUDE/En soi`, dossier vide.
Cahier des charges : note « Application En soi » + 8 captures (06/12/2026). Méthode : skill `appli-iphone`.
Cadrage validé : Jérémy + proches, chacun sa copie, aucun serveur, pas de verrou, rappel iPhone simple.

Décidé le 06/12 : jauge à **10 niveaux** (intitulés de la note). Accueil guidé : **prénom + accord (féminin / masculin / neutre)**, modifiables dans un petit **Profil** ; prénom repris dans l'accueil (« Comment vous sentez-vous, Lucie ? » — vouvoiement comme dans l'exemple, ajustable en maquette).

## Direction visuelle (priorité n° 1)
Interface claire, intuitive, épurée, « premium », qui donne envie. Aucun emoji, mais du graphisme :
- sphères lumineuses dessinées par nous (dégradés nacrés, halo doux), couleur selon le niveau 1–10, du rose poudré au doré lumineux ;
- petits motifs SVG originaux (pétales, rose stylisée pour le logo), icônes Lucide fines ;
- typographie élégante (titres avec empattements, texte sans empattements), beaucoup d'air, cartes aux coins doux ;
- micro-animations discrètes (la sphère qui s'allume à la validation, le questionnaire qui se replie en mémo) ;
- un seul geste évident par écran ; écrans courts sans défilement quand c'est possible.
Les 2 directions de maquette sont jugées d'abord sur ce critère.

## Les captures, rangées
| Onglet | Capture (docs/references/) | Rôle |
|---|---|---|
| 1 Journal | aadcf4c7 « Garde une trace » | Forme du mémo du jour (date + contenu) |
| 2 Humeur | a255f5f3 « Ma palette d'émotions » | Pastilles d'émotions (agréables / désagréables / neutres) |
| 2 Humeur | 97471656 « Quel aspect de votre vie… » | Pastilles « ce qui m'affecte » (3 groupes) |
| 2 Humeur | edb76688 « Comment était ma journée ? » | Jauge 1–9 + intitulé du niveau |
| 2 Humeur | 9366ab1f « sam. 5 déc. » | Carte résultat : sphère lumineuse + intitulé (à rendre plus lumineux) |
| 3 Mois | 39760a9c calendrier fleurs | Calendrier de sphères colorées |
| 3 Mois | 0d8a7b8e « Février » | Variante calendrier grille |
| Logo | dd065c96 roses | Ambiance du logo : rose ancien, pastel |
Fichiers : 1-journal-memo, 2-humeur-emotions, 2-humeur-aspects, 2-humeur-jauge (1–9 sur la capture ; 10 niveaux retenus), 2-humeur-carte, 3-mois-calendrier-spheres, 3-mois-calendrier-grille, logo-ambiance-roses. Note d'origine : cahier-des-charges.md.

## Écrans
1. **Journal (Aujourd'hui)** : 5 questions, 3/3/1/1/1 lignes à puces → une fois validé : affirmation du jour au-dessus + mémo daté. Bouton « Modifier ». Journée d'hier rattrapable.
2. **Humeur** : émotions (choix multiples) → ce qui m'affecte (choix multiples) → jauge 1–10 → carte « spectre lumineux » couleur du niveau + intitulé + émotions + aspects.
3. **Mois** : calendrier de sphères (dessin original, pas celui d'Apple), toucher un jour = son mémo + sa carte. Statistiques (voir propositions).
4. **Profil** (petit, via icône) : prénom, accord des textes, thème, heure du rappel, export/import.
- Accueil guidé (3 écrans courts) à la 1re ouverture : prénom → accord → heure du rappel.

## Propositions retenues (validées le 06/12/2026)
- Statistiques : humeur moyenne du mois + courbe ; top 3 « ce qui m'affecte » en % ; répartition émotions agréables/désagréables/neutres ; « les jours où X, ton humeur moyenne est Y ».
- « Il y a un mois / un an » : relire un ancien mémo.
- Affirmations : ~370 écrites par nous (pas copiées d'internet : droits d'auteur), une par jour sans répétition.
- Filet de sécurité : si humeur ≤ 2 plusieurs jours de suite, message doux + 3114 (prévention du suicide, gratuit 24h/24).
- Sauvegarde : export fichier + rappel tous les 14 jours (données seulement sur le téléphone).

## Ajouts validés (06/12/2026)
- **Respiration guidée** : 1 min, sphère qui gonfle/dégonfle 5 s / 5 s ; proposée si humeur ≤ 4, accessible à tout moment.
- **Pot à bonheurs** : les jours difficiles, une ancienne victoire/gratitude tirée au hasard.
- **Sommeil + énergie** : 2 échelles 1–5 dans l'onglet Humeur (avant la jauge) → liens dans les stats.
- Refusés / écartés : photo du jour ; séries de jours (remplacées par « X jours notés ce mois ») ; plusieurs humeurs par jour.
- Impossible en appli web (noté) : widget, synchro Santé Apple directe, Face ID.

## Données Santé (validé 06/12/2026 ; Clue abandonné)
- **Raccourci iOS « En soi »** lancé par l'automatisation du rappel du soir : lit dans Santé le sommeil de la nuit et les pas, puis ouvre l'appli avec ces valeurs dans le `#` de l'adresse (rien ne quitte le téléphone). Sommeil pré-rempli (modifiable), énergie manuelle.
- Champs exacts lisibles par le Raccourci : à vérifier sur l'iPhone. Sans Raccourci, saisie manuelle du sommeil (l'appli marche quand même).
- Stats : liens sommeil/pas ↔ humeur. Pas d'import de l'export complet de Santé.

## Personnalisation (validé 06/12/2026)
- Inclus : accueil guidé (prénom, accord, sujets qui comptent, heure du rappel), salutation selon l'heure, affirmations plus douces après une journée difficile + favorites.
- Émotions et sujets : ajouter les siens, masquer, tri par fréquence d'usage.
- 3 ambiances couleur : rose poudré, pêche, lavande (Profil).
- « Ce qui me fait du bien » : suggestion occasionnelle tirée des meilleures journées, « Pourquoi pas » / « Non merci ».
- Écartés : questions du journal modifiables ; IA externe (données intimes).

## Étapes
1. Squelette `creer.py` + `CLAUDE.md` + `docs/` (SUIVI, DECISIONS, REGLES, QUESTIONS) + captures dans `docs/references/`.
2. Maquettes 2 directions (rose poudré clair / rose nacré plus lumineux) × 3 écrans + 2 logos dans `app/_apercu/` → choix.
3. Lot 1 : Journal + affirmations. Lot 2 : Humeur + sphère. Lot 3 : Mois + stats + souvenirs. Lot 4 : respiration, pot à bonheurs, filet 3114. Lot 5 : profil, accueil guidé, personnalisation, ambiances, export. Lot 6 : Raccourci iOS (rappel + Santé) avec guide d'installation pas à pas. Chaque lot testé.
4. Vérifs complètes (`verifs.md`, audit 2 thèmes / 2 tailles), test sur iPhone, publication sur « publie ».

## Vérification
Tests Node (`tests/`), audit `outils/audit.js`, aperçu dans le navigateur intégré en taille iPhone clair/sombre, puis essai réel sur iPhone.
