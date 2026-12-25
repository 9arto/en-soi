# Suivi

## 06/12/2026 — v0.1.0
- Fait : cadrage complet (`docs/CAHIER.md`), squelette depuis le modèle, captures rangées dans `docs/references/`.
- Fait : maquettes 2 directions (A Poudre, B Nacre) × 7 écrans + 3 logos, `app/_apercu/maquettes.html` + captures PNG. Rendu vérifié sous WebKit, aucune erreur.
- À corriger au codage : en B, texte blanc sur pastilles en dégradé pâle = contraste trop faible (foncer le dégradé).
- Choisi : direction B, vouvoiement, logo spirale.
- À faire : lots 1 à 6 (voir `docs/CAHIER.md` › Étapes).

## 06/12/2026 — v0.2.0 (lot 1, publié)
- Fait : thème Nacre clair/sombre, barre d'onglets flottante, icône spirale ; Journal (5 questions, brouillon gardé à chaque lettre, mémo + affirmation du jour, Modifier, rattraper hier) ; Profil (prénom, accords, tu/vous, ton, anniversaire, ville météo, apparence, export) ; phrases d'accueil selon date/heure/météo/ton ; 288 + 70 affirmations écrites pour l'appli. Humeur et Mois : écran « bientôt ».
- Testé : `tests/base_test.js` + `tests/journal_test.js` OK ; parcours WebKit (saisie, rechargement, brouillon, mémo, modifier, profil, tu/vous, météo Strasbourg) sans erreur ; audit 0 problème en clair/sombre × 390/375.
- Pas testé : vrai iPhone (bande floue iOS 26, clavier « Suivant », texte agrandi, mode avion), export vers Fichiers.
- À noter : 288 affirmations générales → une répétition après 288 jours (en ajouter ~80 pour couvrir l'année).
- Publié le 06/12/2026 : https://9arto.github.io/en-soi/ (dépôt public 9arto/en-soi, action verte, sw.js en ligne = v0.2.0). `docs/references/` gardé hors du dépôt.

## 06/12/2026 — v0.3.0 (lot 2 Humeur, publié avec la v0.4.0)
- Fait : onglet Humeur (20 émotions accordées, 18 sujets, sommeil 1–5, énergie 1–5, jauge 10 niveaux en 2 rangées de 5 pour des zones ≥ 44 px, brouillon gardé), carte « spectre lumineux » (halo + sphère de la couleur du niveau, allumage animé), Modifier. Journal : sphère du jour sur le mémo (touchable), bouton « Noter mon humeur », affirmation douce si le jour ou la veille ≤ 3.
- Testé : 3 suites Node OK ; WebKit avec données d'un utilisateur v0.2.0 (journal conservé), sélection, brouillon après rechargement, carte, affirmation douce, clair + sombre, audit 0 problème × 4 passes, aucune erreur de console.
- Pas testé : vrai iPhone.

## 06/12/2026 — v0.4.0 (lot 3 Mois, publié)
- Fait : onglet Mois (calendrier lundi → dimanche, sphère du niveau par jour, cercle plein = journal écrit sans humeur, mois précédents, pas de mois futur ; toucher un jour ouvre son mémo ou permet de le rattraper). Statistiques : humeur moyenne + sphère, jours notés, courbe du mois, top 3 des sujets en % des jours notés, répartition des émotions + les plus fréquentes, « les jours avec X » (≥ 3 jours, écart ≥ 0,5), sommeil bonne / mauvaise nuit (≥ 2 jours de chaque). Journal : souvenirs « il y a un mois / un an » sous le mémo du jour, titres « Ce jour-là » / « Rattraper ce jour » pour les jours passés.
- Testé : 4 suites Node OK (dont `tests/mois_test.js` : calculs, 31 mars → 28 février, échappement, pas de mois futur) ; WebKit avec 6 semaines de données, clair + sombre, audit 0 problème × 4 passes (après correction : cases du calendrier 44 px à 375 de large, contraste des jours futurs), aucune erreur de console.
- Pas testé : vrai iPhone.
- Publié le 06/12/2026 : action verte, sw.js en ligne = v0.4.0, onglet Mois ouvert sur le site en ligne sans erreur de console.

## 06/12/2026 — v0.5.0 (lot 4 + accueil guidé, publié avec v0.7.0)
- Corrigé : glisser le Profil vers le bas laissait un grand vide en haut de la fenêtre (rebond iOS du contenu en plus du glissement). Correction aussi reportée dans le modèle du skill.
- Fait : accueil guidé à la 1re ouverture (avancé du lot 5) : présentation, prénom, accords avec exemple, tu/vous + ton avec exemple, récapitulatif des 3 onglets. Affiché si pas de prénom et accueil jamais terminé ; ne touche qu'au profil.
- Fait (lot 4) : respiration guidée 1 min (sphère 5 s / 5 s, « Inspirez / Expirez », compte à rebours), bouton dans l'en-tête de l'onglet Humeur + proposée les jours ≤ 4 ; pot à bonheurs (victoires et gratitudes des autres jours, même tirage dans la journée, « Un autre ») sur la carte Humeur des jours ≤ 4 et dans l'onglet Mois (« Piocher ») ; message 3114 (lien d'appel direct, 15/112) si les 2 dernières journées notées sur 7 jours sont ≤ 2, et toujours présent en bas du Profil.
- Testé : 5 suites Node OK (nouvelle `tests/soin_test.js`) ; WebKit avec des données sans prénom (cas de Jérémy) : accueil complet, données conservées, plus d'accueil après relance, 3114 + pot, respiration jusqu'au bout (horloge accélérée), glisser du Profil (la fenêtre suit le doigt, le contenu ne rebondit pas, fermeture) ; audit 0 problème × 4 passes ; aucune erreur de console.
- Pas testé : vrai iPhone (geste de glisser réel, appel tel:3114).

## 06/12/2026 — v0.6.0 (lot 5, publié avec v0.7.0)
- Fait : émotions et sujets personnels (« + Ajouter » dans chaque famille et pour les sujets, doublon = réaffiché et coché), « Masquer ou retrouver des choix » (rien n'est effacé), tri par fréquence d'usage ; 3 ambiances (Rose, Pêche, Lavande) dans le Profil, appliquées dès l'ouverture, en clair et en sombre ; « Ce qui me fait du bien » (un jour sur deux sur le Journal, sujet lié à +1 point d'humeur sur 60 jours, « Pourquoi pas » / « Non merci » = écarté 14 jours) ; rappel de sauvegarde après 14 jours (« Plus tard » = 3 jours) ; export par la feuille de partage d'iPhone ; restauration d'une sauvegarde (ajoute sans rien effacer, copie des données d'avant gardée).
- Testé : 6 suites Node OK (nouvelle `tests/perso_test.js` : données v0.5.0 gardées, tri, masques, libellés perso non transformés et échappés, suggestion, rappel, restauration) ; WebKit : ajout, doublon, masque, carte, ambiance gardée après relance, export → restauration sur une appli vide (31 journées, profil, ambiance, choix perso) ; suggestion + rappel affichés et masqués après réponse ; audit 0 problème × 3 ambiances × 2 thèmes × 2 tailles ; parcours des lots 3 et 4 relancés sans régression ; aucune erreur de console.
- Pas testé : vrai iPhone (feuille de partage « Enregistrer dans Fichiers », choix du fichier à restaurer).
- Reste du cahier : affirmations favorites (non fait), ~80 affirmations à ajouter, lot 6 (Raccourci iOS : rappel + Santé).

## 06/12/2026 — v0.7.0 (lot 6 Raccourci + Santé) — publié avec v0.5.0 et v0.6.0
- Vérifié sur le web : un Raccourci ne peut pas ouvrir l'appli installée avec des données (il ouvre Safari, données séparées). Choix : le Raccourci copie « EN SOI;sommeil=…;pas=… », l'appli le colle.
- Fait : `js/sante.js` (lecture du texte, heures / h:mm / minutes / secondes, note de sommeil proposée), bouton « Coller depuis Santé » dans Humeur (affiché après réglage ou 1er collage), champ à coller si iOS refuse le presse-papiers, heures + pas sur la carte, ligne « jours les plus actifs » dans Mois, guide pas à pas dans Profil › Rappel et Santé et `docs/RACCOURCI.md`.
- Testé : 7 suites Node OK (nouvelle `tests/sante_test.js`) ; WebKit : guide, collage direct, collage à la main, mauvais texte refusé, carte, clair + sombre, audit 0 problème × 4 ; parcours des lots 3, 4, 5 relancés sans régression.
- Pas testé : le Raccourci lui-même sur l'iPhone (intitulés, unité du sommeil), la bulle « Coller » d'iOS.
- Publié le 06/12/2026 : action verte, sw.js en ligne = v0.7.0, site en ligne ouvert sans erreur (accueil guidé, Profil › Rappel et Santé).

## 07/12/2026 — v0.8.0 : animations (niveau B), en local, pas publié
- Fait : arrivée sur un écran en cascade, rebond de l'onglet, boutons qui s'enfoncent, « pop » des choix, puces du journal qui s'allument, paillettes + affirmation mot à mot après « Garder ma journée », reflet qui tourne sur les grandes sphères, jauge qui change de couleur en douceur, halo de la carte qui respire, calendrier en vague, courbe qui se dessine, barres qui se remplissent, moyenne qui compte.
- Testé : 7 suites Node OK ; WebKit : parcours lots 3 à 6 sans régression, audit 0 problème (clair/sombre, 390/375, 3 ambiances) ; test animations (entrée seulement au changement d'écran, jauge mise à jour sur place, état final visible) avec et sans « Réduire les animations ».
- Pas testé : fluidité réelle sur l'iPhone (batterie, saccades).
- Publié le 07/12/2026 : action verte, sw.js en ligne = v0.8.0, site en ligne ouvert sans erreur.

## 07/12/2026 — v0.9.0 : lot 7 (favorites, mes affirmations, lettres), en local, pas publié
- Fait : `js/mots.js`. Cœur sur l'affirmation du mémo ; Profil › « Mes affirmations et lettres » (liste : écrire / modifier / supprimer ses affirmations, favorites) ; vos affirmations un jour sur trois (titre « Votre affirmation ») ; lettres à soi-même scellées 1 / 3 / 6 mois ou 1 an, carte « Une lettre de vous » dans le Journal le jour venu, relisibles ensuite.
- Données : `perso.affirmations`, `perso.favoris`, `lettres` ajoutés vides aux anciennes données ; suppression = marque « sup » ; restauration fusionne (plus récent gagne, lettre lue reste lue).
- Testé : 8 suites Node (nouvelle `tests/mots_test.js` : anciennes données intactes, rotation, favorites, échappement, lettres scellées, fusion) ; WebKit clair + sombre (cœur, lettre, liste, persistance), audit 0 problème × 4 (écrans ajoutés à l'audit).
- Parcours des lots 3 à 6 et des animations relancés : aucune régression, audits vides.
- Publié le 07/12/2026 (1er envoi en échec côté GitHub « artifact introuvable », relancé : vert). sw.js en ligne = v0.9.0, site ouvert sans erreur.

## 07/12/2026 — v0.10.0 : lot 8 (Mon année, lettre du mois, recherche), publiée
- Fait : `js/recul.js`. Onglet Mois : bouton « Mois | Année » ; année = mosaïque de 12 petits calendriers serrés (cases carrées colorées, moyenne de chaque mois), toucher un mois l'ouvre ; choisie le 07/12 parmi 3 maquettes (`app/_apercu/annee.html`) ; carte « Humeur de l'année » (mois le plus lumineux à partir de 5 jours notés). Lettre du mois (≥ 5 jours notés) : moyenne + comparaison au mois d'avant, points communs des plus belles journées, émotion la plus fréquente, sommeil, plus belle victoire (sinon gratitude) ; carte dans le Journal du 1er au 7 tant qu'elle n'est pas lue, puis « Lire » dans chaque mois passé. Recherche (loupe en haut de Mois) : sans accents ni majuscules, du plus récent au plus ancien, mot surligné, toucher = ouvrir le jour.
- Données : `lettresMois` (date de lecture) ajouté, fusionné à la restauration.
- Testé : 9 suites Node (nouvelle `tests/recul_test.js`) ; WebKit clair + sombre sur une année de données (carte, lettre, vue année, ouverture d'un mois, recherche → jour), audit 0 problème × 4, pas de débordement à 375. Mosaïque resserrée (mois quasi collés) à la demande de Jérémy. Non-régression : parcours des lots 3 à 8 relancés, 0 erreur, audits vides. À vérifier sur l'iPhone : animations, cœurs, lettres, lettre du mois, recherche, vue année.

## 25/12/2026 — v0.11.0 : style « Nacre épurée », en local, pas publiée
- Fait : barre d'onglets en icônes seules, onglet actif visible, page qui s'efface dessous ; capsules partout, hauteurs 56/48/40, couleurs en aplat, petits titres en minuscules, cartes à plat, questions du journal en cartes, vide sous le calendrier retiré, note d'humeur en premier dans Humeur.
- Testé : 9 suites Node OK ; WebKit : 107 journées existantes intactes, saisie d'humeur gardée après rechargement, audit 0 problème (24 écrans × clair/sombre × 390/375 × 3 ambiances).
- Pas testé : vrai iPhone (barre du bas, flou, texte agrandi, fluidité).

## 25/12/2026 — v0.12.0 : onglet « Pour moi » et réglages en liste, en local, pas publiée
- Fait : 4e onglet « Pour moi » (lettre à soi-même en premier avec sa date d'ouverture, pot à bonheurs, pot à fun facts, affirmations, respiration, lettres du mois) ; écran de lettre refait (brouillon gardé tant que l'appli reste ouverte, bouton qui dit la date) ; Réglages = liste courte avec la valeur actuelle à droite, une page par sujet ; pot retiré de l'onglet Mois ; accueil guidé à 4 lignes.
- Données : rien de modifié ; les pots lisent le journal existant.
- Testé : 10 suites Node OK (nouvelle `tests/moi_test.js`) ; WebKit : audit 0 problème (36 écrans × clair/sombre × 390/375 × 3 ambiances), 107 journées existantes intactes, parcours lettre + réglages au toucher et après relance, aucune erreur de console ; Réglages et accueil sans défilement à 375 × 667.
- Pas testé : vrai iPhone (toucher, clavier de la lettre, texte agrandi, fluidité des pots, mode avion).

## 25/12/2026 — v0.13.0 : invitation à écrire une lettre + audit complet, en local, pas publiée
- Fait : carte dans le Journal le 1er janvier et le jour de l'anniversaire (« Écrire ma lettre » ouvre la lettre avec 1 an déjà choisi, « Non merci ») ; né·e un 29 février : le 28 les années sans 29 ; « 1er janvier » au lieu de « 1 janvier ». Ce jour-là, les autres cartes attendent (la lettre du mois revient dès le 2).
- Testé : 10 suites Node OK ; WebKit avec l'horloge au 01/01/2027 et au 14/05/2027 (écrire, sceller, refuser, relancer), clair 390 et sombre 375 ; audit 0 problème (36 écrans × 12 passes), 107 journées intactes.
- Pas testé : vrai iPhone.
- Audit complet : `docs/AUDIT.md`, 20 propositions en 4 lots, choix de Jérémy attendu.

## 25/12/2026 — v0.14.0 : lots 1 et 2 de l'audit
- Corrigé : journée jusqu'à 4 h et saisie attachée à son jour ; restauration complète sur un téléphone neuf (+ « J'ai déjà une sauvegarde » à l'accueil) ; mémoire pleine annoncée, rien n'est perdu ; la météo ne ferme plus le clavier ; tutoiement partout ; `sw.js` ne supprime que les caches d'En soi ; identifiants échappés.
- Ajouté : Humeur courte (note, sommeil, énergie, puis 8 émotions et 8 sujets, « Voir tout ») ; lignes du Journal qui grandissent ; Humeur → Journal ; rappel du soir par le calendrier (`js/rappel.js`) ; lettre en cours gardée (`lettreBrouillon`).
- Testé : 11 suites Node OK (nouvelle `tests/fiabilite_test.js`) ; WebKit : chaque défaut rejoué et corrigé, serveur coupé = appli utilisable, audit 0 problème (37 écrans × 12 passes), 107 journées intactes.
- Pas testé : vrai iPhone (ajout du fichier au Calendrier, clavier, choix du fichier à restaurer).
- **Publié le 25/12/2026** (v0.11 à v0.14 d'un coup, avant : 0.10.0). Contrôlé en ligne : version 0.14.0, ouverture sans erreur, maquettes et docs absentes du site.

## 25/12/2026 — v0.15.0 : barre en verre, lots 3 et 4
- Barre d'onglets : vrai verre (fond opaque sous la barre retiré, transparence de Kinetiks), pastille qui glisse, s'étire et rebondit. Barre construite une seule fois (`App.barre`).
- Lot 3 : sauvegarde protégée par mot de passe (`js/donnees.js`), effacer une journée ou tout, taille du texte (Normal / Grand / Très grand), fenêtres lisibles par VoiceOver (nom, curseur, fond caché, Échap).
- Lot 4 : légende et notes dans le mois, engrenage pour les Réglages, titre en double retiré, anniversaire expliqué et confirmé, « Pour moi » 0,4 s → 0,03 s avec 5 ans de données.
- Testé : 12 suites Node (nouvelle `tests/donnees_test.js`) ; audit 0 problème sur 42 écrans (3 ambiances, 3 tailles de texte, clair/sombre, 390/375) ; 107 journées intactes ; aller-retour chiffré, mauvais mot de passe, partage refusé puis repris, effacement (autres applis intactes) rejoués dans WebKit ; verre regardé dans Chromium.
- Pas testé : vrai iPhone (verre, rebond, partage du fichier protégé, VoiceOver). Le WebKit de test n'affiche pas les flous : regarder le verre dans un vrai navigateur.
- Animations : propositions faites à Jérémy, à choisir.

## 25/12/2026 — v0.16.0 : animations + contrôle automatique des gestes
- Ajouté : l'écran glisse avec l'onglet ; fenêtres à ressort ; pastille qui glisse dans tous les choix en rangée ; la sphère réagit à la note ; la lettre se ferme et s'envole. La cascade ne reste qu'à l'ouverture et à l'accueil guidé.
- Corrigé grâce au contrôle : pastille d'onglet qui sortait de 18 px du cadre au bout (défaut de la 0.15, masqué par `overflow: hidden`) ; boutons muets sous le doigt (fermer, retour, liste des pots, mois de « Mon année »).
- Nouveau : `tools/gestes/gestes.js` (~40 s). Preuves : sur la 0.14.0 il signale la barre opaque (0 %), le voile et la barre reconstruite ; 15 faux défauts sur 15 vus (`--epreuve`) ; 0 défaut sur la 0.16.0.
- Testé : 12 suites Node ; audit 0 problème (42 écrans, 3 ambiances, clair/sombre, 390/375, 3 tailles de texte) ; 107 journées intactes ; texte en cours gardé au changement d'onglet ; lettre enregistrée même si la fenêtre est fermée pendant l'envol.
- Pas testé : vrai iPhone (fluidité, verre réel).
- **Publié le 25/12/2026** (0.15 et 0.16 ensemble). Contrôlé en ligne : version 0.16.0, 4 onglets sans erreur, données intactes, outils et docs absents du site.

## 25/12/2026 — v0.16.1 : animations fluides
- Défauts signalés par Jérémy sur la 0.16.0, reproduits puis corrigés : pastille d'onglet qui s'arrêtait avant l'arrivée (un seul trajet calculé, `App.couler`) ; bulle des choix qui clignotait (relais sans fondu avec le vrai bouton) ; fenêtre qui s'effaçait en descendant (le voile sombre s'efface seul).
- Allégé pour l'iPhone : plus de flou animé (affirmation mot à mot, sphère), plus d'ombre animée, reflets en pause pendant les grands mouvements.
- Contrôle : nouveau « film » (25 ms par 25 ms) dans `tools/gestes` : arrêt, retour en arrière, clignotement, disparition, saut. Il signale les trois défauts sur la 0.16.0 ; 19 faux défauts sur 19 vus ; 0 défaut sur la 0.16.1.
- Testé : 12 suites Node, audit 0 problème (16 passes × 42 écrans), 107 journées intactes. Pas testé : fluidité sur un vrai iPhone.
- **Publié le 25/12/2026.** Contrôlé en ligne : version 0.16.1, 4 onglets sans erreur, données intactes.
- Testé par Jérémy après publication : « c'est bon ».

## 25/12/2026 — Préparation v0.17 (sauvegarde en ligne) et v0.18 (humeurs de Santé)
- Fait : plan validé, 7 maquettes (`app/_apercu/maquettes-sauvegarde-clair.png` et `-sombre.png`), règles du serveur et guide Firebase. Aucun code dans l'appli.
- Attendu de Jérémy : avis sur les maquettes, adresse de la base, export Santé dans `prive/`.

## 25/12/2026 — v0.17.0, étape 2 : code de la sauvegarde en ligne (non publié)
- Fait : `js/nuage.js` (code, clés, chiffrement, envoi, trois copies, garde-fou, arrêt, récupération) et `js/nuage-ecrans.js` (écrans des maquettes). Branché sur : journée, lettre et affirmation gardées ou effacées, ouverture, retour dans l'appli, retour du réseau, « Tout effacer », accueil, rappel de Pour moi. Option cachée tant que `App.nuage.URL` est vide.
- Testé : `tools/nuage/essai.js` (faux serveur local, WebKit) 38/38 ; 12 suites Node OK ; audit 0 problème (16 passes × 54 écrans, 107 journées intactes) ; gestes 0 défaut.
- Pas testé : vrai Firebase, vrai iPhone (feuille de partage, copie du code, coupure quand l'appli passe en arrière-plan).


## 25/12/2026 — v0.17.0, étapes 0 et 3 : vrai serveur et tests (non publié)
- Fait : base Firebase créée par Jérémy (Belgique) ; règles vérifiées à distance (racine et liste refusées, seules les trois copies d'une adresse de 64 caractères acceptées). Adresse dans `App.nuage.URL` ET `connect-src` d'`index.html` : l'option est maintenant visible.
- Fait : `tests/nuage_test.js`, lancé avant chaque publication : code, chiffrement, pannes, coupure à chaque requête d'un envoi, garde-fou, effacement, arrêt, récupération, anciennes données. 15 sabotages volontaires du code : tous vus (1 contrôle ajouté pour le dernier). Aucun défaut trouvé dans l'appli.
- Testé : `tools/nuage/vrai.js` sur le vrai serveur (envoi, relecture, second téléphone, suppression).
- À faire : 4 (relecture sécurité), 5 (essai iPhone puis « publie »). Ne rien publier avant : publier rendrait l'option visible aux proches.

## 25/12/2026 — v0.17.0, étape 4 : relecture de sécurité (non publié)
- Fait : règles attaquées, trafic examiné, journal piégé restauré. Détail et limites : `docs/SECURITE.md`. Aucune fuite ; règles resserrées, deux avertissements ajoutés à l'écran.
- Règles resserrées collées par Jérémy et vérifiées sur le vrai serveur (`attaque.js` 46/46, `vrai.js` bon).
- À faire : étape 5 (iPhone, « publie »).

## 25/12/2026 — v0.17.0 publiée pour tous (choix de Jérémy)
- Action GitHub verte, fichiers en ligne identiques. Sur le site publié : 107 journées d'une version précédente intactes, quatre onglets sans erreur, sauvegarde et récupération réussies sur le vrai serveur (casier d'essai supprimé).
- Contrôle des gestes : 0 défaut. Fausses alertes quand le Mac est saturé (charge > 100, tests d'une autre session) : la 0.16.1 donnait les mêmes.
- À vérifier par Jérémy sur l'iPhone : partage du code, appli fermée en plein envoi, mode avion, récupération.

## 25/12/2026 — v0.18.0 publiée
- Fait : reprise des humeurs notées dans Santé par un fichier privé, retrait en un bouton, pas retirés de l'écran. Copie d'avant : `sauvegardes/2026-12-25_23h40_v0.18.0`.
- Testé : 14 suites Node ; essai réel WebKit avec le vrai fichier sur un journal fictif déjà rempli (jours vides remplis, jours déjà notés laissés, rien d'autre changé, retrait = état d'avant à l'identique) ; sauvegarde en ligne 38/38 (faux serveur) ; audit 0 problème (4 passes × 56 écrans) ; gestes 0 défaut.
- Pas testé : vrai iPhone.
- Publiée : action verte, fichiers en ligne identiques, 107 journées fictives intactes sur le site, ajout et retrait d'un historique fictif réussis, dossier privé absent (404).
- À faire : Jérémy ajoute `prive/en-soi-historique.json` sur son iPhone. Ensuite, lui demander s'il faut supprimer `prive/export.zip`.
