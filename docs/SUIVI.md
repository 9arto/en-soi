# Suivi

Le plus récent en haut. Avant la v0.14 : `docs/archives/SUIVI_jusqu_a_v0.13.md`.

## 29/12/2026 — Outils de contrôle (appli inchangée)
- Ajouté : `tools/audit/run.js` (audit en 4 passes, environ 1 min) ; `gestes.js` à la version commune ; `docs/VERIFS.md` réduit au propre à En soi.
- Vérifié : 14 suites, audit 4 passes × 56 écrans à 0 alerte, gestes à 0 défaut, faux défauts tous vus. Copie d'avant : `sauvegardes/2026-12-29-avant-controles/`.

## 25/12/2026 — v0.18.0 publiée
- Fait : reprise des humeurs notées dans Santé par un fichier privé, retrait en un bouton, pas retirés de l'écran. Copie d'avant : `sauvegardes/2026-12-25_23h40_v0.18.0`.
- Testé : 14 suites Node ; essai réel WebKit avec le vrai fichier sur un journal fictif déjà rempli (jours vides remplis, jours déjà notés laissés, rien d'autre changé, retrait = état d'avant à l'identique) ; sauvegarde en ligne 38/38 (faux serveur) ; audit 0 problème (4 passes × 56 écrans) ; gestes 0 défaut.
- Pas testé : vrai iPhone.
- Publiée : action verte, fichiers en ligne identiques, 107 journées fictives intactes sur le site, ajout et retrait d'un historique fictif réussis, dossier privé absent (404).
- À faire : Jérémy ajoute `prive/en-soi-historique.json` sur son iPhone. Ensuite, lui demander s'il faut supprimer `prive/export.zip`.

## 25/12/2026 — v0.17.0 publiée pour tous (choix de Jérémy)
- Action GitHub verte, fichiers en ligne identiques. Sur le site publié : 107 journées d'une version précédente intactes, quatre onglets sans erreur, sauvegarde et récupération réussies sur le vrai serveur (casier d'essai supprimé).
- Contrôle des gestes : 0 défaut. Fausses alertes quand le Mac est saturé (charge > 100, tests d'une autre session) : la 0.16.1 donnait les mêmes.
- À vérifier par Jérémy sur l'iPhone : partage du code, appli fermée en plein envoi, mode avion, récupération.

## 25/12/2026 — v0.17.0, étape 4 : relecture de sécurité (non publié)
- Fait : règles attaquées, trafic examiné, journal piégé restauré. Détail et limites : `docs/SECURITE.md`. Aucune fuite ; règles resserrées, deux avertissements ajoutés à l'écran.
- Règles resserrées collées par Jérémy et vérifiées sur le vrai serveur (`attaque.js` 46/46, `vrai.js` bon).
- À faire : étape 5 (iPhone, « publie »).

## 25/12/2026 — v0.17.0, étapes 0 et 3 : vrai serveur et tests (non publié)
- Fait : base Firebase créée par Jérémy (Belgique) ; règles vérifiées à distance (racine et liste refusées, seules les trois copies d'une adresse de 64 caractères acceptées). Adresse dans `App.nuage.URL` ET `connect-src` d'`index.html` : l'option est maintenant visible.
- Fait : `tests/nuage_test.js`, lancé avant chaque publication : code, chiffrement, pannes, coupure à chaque requête d'un envoi, garde-fou, effacement, arrêt, récupération, anciennes données. 15 sabotages volontaires du code : tous vus (1 contrôle ajouté pour le dernier). Aucun défaut trouvé dans l'appli.
- Testé : `tools/nuage/vrai.js` sur le vrai serveur (envoi, relecture, second téléphone, suppression).
- À faire : 4 (relecture sécurité), 5 (essai iPhone puis « publie »). Ne rien publier avant : publier rendrait l'option visible aux proches.

## 25/12/2026 — v0.17.0, étape 2 : code de la sauvegarde en ligne (non publié)
- Fait : `js/nuage.js` (code, clés, chiffrement, envoi, trois copies, garde-fou, arrêt, récupération) et `js/nuage-ecrans.js` (écrans des maquettes). Branché sur : journée, lettre et affirmation gardées ou effacées, ouverture, retour dans l'appli, retour du réseau, « Tout effacer », accueil, rappel de Pour moi. Option cachée tant que `App.nuage.URL` est vide.
- Testé : `tools/nuage/essai.js` (faux serveur local, WebKit) 38/38 ; 12 suites Node OK ; audit 0 problème (16 passes × 54 écrans, 107 journées intactes) ; gestes 0 défaut.
- Pas testé : vrai Firebase, vrai iPhone (feuille de partage, copie du code, coupure quand l'appli passe en arrière-plan).

## 25/12/2026 — Préparation v0.17 (sauvegarde en ligne) et v0.18 (humeurs de Santé)
- Fait : plan validé, 7 maquettes (`app/_apercu/maquettes-sauvegarde-clair.png` et `-sombre.png`), règles du serveur et guide Firebase. Aucun code dans l'appli.
- Attendu de Jérémy : avis sur les maquettes, adresse de la base, export Santé dans `prive/`.

## 25/12/2026 — v0.16.1 : animations fluides
- Défauts signalés par Jérémy sur la 0.16.0, reproduits puis corrigés : pastille d'onglet qui s'arrêtait avant l'arrivée (un seul trajet calculé, `App.couler`) ; bulle des choix qui clignotait (relais sans fondu avec le vrai bouton) ; fenêtre qui s'effaçait en descendant (le voile sombre s'efface seul).
- Allégé pour l'iPhone : plus de flou animé (affirmation mot à mot, sphère), plus d'ombre animée, reflets en pause pendant les grands mouvements.
- Contrôle : nouveau « film » (25 ms par 25 ms) dans `tools/gestes` : arrêt, retour en arrière, clignotement, disparition, saut. Il signale les trois défauts sur la 0.16.0 ; 19 faux défauts sur 19 vus ; 0 défaut sur la 0.16.1.
- Testé : 12 suites Node, audit 0 problème (16 passes × 42 écrans), 107 journées intactes. Pas testé : fluidité sur un vrai iPhone.
- **Publié le 25/12/2026.** Contrôlé en ligne : version 0.16.1, 4 onglets sans erreur, données intactes.
- Testé par Jérémy après publication : « c'est bon ».

## 25/12/2026 — v0.16.0 : animations + contrôle automatique des gestes
- Ajouté : l'écran glisse avec l'onglet ; fenêtres à ressort ; pastille qui glisse dans tous les choix en rangée ; la sphère réagit à la note ; la lettre se ferme et s'envole. La cascade ne reste qu'à l'ouverture et à l'accueil guidé.
- Corrigé grâce au contrôle : pastille d'onglet qui sortait de 18 px du cadre au bout (défaut de la 0.15, masqué par `overflow: hidden`) ; boutons muets sous le doigt (fermer, retour, liste des pots, mois de « Mon année »).
- Nouveau : `tools/gestes/gestes.js` (~40 s). Preuves : sur la 0.14.0 il signale la barre opaque (0 %), le voile et la barre reconstruite ; 15 faux défauts sur 15 vus (`--epreuve`) ; 0 défaut sur la 0.16.0.
- Testé : 12 suites Node ; audit 0 problème (42 écrans, 3 ambiances, clair/sombre, 390/375, 3 tailles de texte) ; 107 journées intactes ; texte en cours gardé au changement d'onglet ; lettre enregistrée même si la fenêtre est fermée pendant l'envol.
- Pas testé : vrai iPhone (fluidité, verre réel).
- **Publié le 25/12/2026** (0.15 et 0.16 ensemble). Contrôlé en ligne : version 0.16.0, 4 onglets sans erreur, données intactes, outils et docs absents du site.

## 25/12/2026 — v0.15.0 : barre en verre, lots 3 et 4
- Barre d'onglets : vrai verre (fond opaque sous la barre retiré, transparence de Kinetiks), pastille qui glisse, s'étire et rebondit. Barre construite une seule fois (`App.barre`).
- Lot 3 : sauvegarde protégée par mot de passe (`js/donnees.js`), effacer une journée ou tout, taille du texte (Normal / Grand / Très grand), fenêtres lisibles par VoiceOver (nom, curseur, fond caché, Échap).
- Lot 4 : légende et notes dans le mois, engrenage pour les Réglages, titre en double retiré, anniversaire expliqué et confirmé, « Pour moi » 0,4 s → 0,03 s avec 5 ans de données.
- Testé : 12 suites Node (nouvelle `tests/donnees_test.js`) ; audit 0 problème sur 42 écrans (3 ambiances, 3 tailles de texte, clair/sombre, 390/375) ; 107 journées intactes ; aller-retour chiffré, mauvais mot de passe, partage refusé puis repris, effacement (autres applis intactes) rejoués dans WebKit ; verre regardé dans Chromium.
- Pas testé : vrai iPhone (verre, rebond, partage du fichier protégé, VoiceOver). Le WebKit de test n'affiche pas les flous : regarder le verre dans un vrai navigateur.
- Animations : propositions faites à Jérémy, à choisir.

## 25/12/2026 — v0.14.0 : lots 1 et 2 de l'audit
- Corrigé : journée jusqu'à 4 h et saisie attachée à son jour ; restauration complète sur un téléphone neuf (+ « J'ai déjà une sauvegarde » à l'accueil) ; mémoire pleine annoncée, rien n'est perdu ; la météo ne ferme plus le clavier ; tutoiement partout ; `sw.js` ne supprime que les caches d'En soi ; identifiants échappés.
- Ajouté : Humeur courte (note, sommeil, énergie, puis 8 émotions et 8 sujets, « Voir tout ») ; lignes du Journal qui grandissent ; Humeur → Journal ; rappel du soir par le calendrier (`js/rappel.js`) ; lettre en cours gardée (`lettreBrouillon`).
- Testé : 11 suites Node OK (nouvelle `tests/fiabilite_test.js`) ; WebKit : chaque défaut rejoué et corrigé, serveur coupé = appli utilisable, audit 0 problème (37 écrans × 12 passes), 107 journées intactes.
- Pas testé : vrai iPhone (ajout du fichier au Calendrier, clavier, choix du fichier à restaurer).
- **Publié le 25/12/2026** (v0.11 à v0.14 d'un coup, avant : 0.10.0). Contrôlé en ligne : version 0.14.0, ouverture sans erreur, maquettes et docs absentes du site.
