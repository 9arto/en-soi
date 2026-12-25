# Audit complet du 25/12/2026 (v0.13.0)

**Lots 1 et 2 : faits en v0.14.0. Lots 3 et 4 : à valider par Jérémy.** « Reproduit » = défaut provoqué dans WebKit ; « lu » = constaté dans le code ou à l'écran.

## Lot 1 : corriger (défauts)
1. Minuit (reproduit) : journal commencé à 23 h 57 et gardé à 0 h 03 → rangé au lendemain, brouillon orphelin la veille. Proposé : garder le jour où la saisie a commencé, et la journée dure jusqu'à 4 h du matin.
2. Nouveau téléphone (reproduit) : si le prénom est déjà saisi, la restauration ne reprend ni anniversaire, ni tu/vous, ni ambiance, ni choix masqués. Proposé : « J'ai déjà une sauvegarde » au 1er écran de l'accueil + reprise des réglages.
3. Mémoire pleine (reproduit) : l'appli affiche « gardé » (mémo) alors que rien n'est écrit. Proposé : ne confirmer que si l'écriture a réussi, garder le texte à l'écran.
4. Clavier qui se ferme (reproduit) : l'arrivée de la météo redessine le Journal pendant la saisie. Le texte reste. Proposé : ne mettre à jour que la phrase d'accueil (#lead).
5. Tutoiement (lu) : une trentaine de textes restent au « vous » en mode Tu. Proposé : tout passer par App.voix.t + test automatique.
6. sw.js (reproduit) : à l'activation, supprime les caches de TOUT le domaine 9arto.github.io (Kinetiks compris). Même code dans Kinetiks et dans le modèle du skill. Hors-ligne seulement, pas de données perdues. Effet sur les applis installées sur iPhone : non vérifié.
7. Sauvegarde piégée (reproduit) : `soin.js` met un identifiant non échappé dans data-arg. La CSP bloque tout script. Proposé : échapper + filtrer les identifiants à la restauration.

## Lot 2 : confort de tous les soirs
8. Humeur = 2,4 écrans de haut. Proposé : note, sommeil et énergie d'abord ; émotions et sujets : les plus utilisés, puis « Voir tout ».
9. Journal : champs sur une seule ligne, une longue phrase disparaît sur le côté. Proposé : champs qui grandissent.
10. Après l'humeur, rien ne mène au Journal s'il est vide (l'inverse existe). Proposé : bouton « Écrire mon journal ».
11. Rappel du soir : 8 actions de Raccourci, environ 10 min. Proposé : rappel seul par événement de calendrier (.ics) en quelques touchers ; Santé reste en option.
12. Lettre en cours perdue si l'appli est quittée. Proposé : brouillon gardé dans les données.

## Lot 3 : vie privée et accessibilité
13. Sauvegarde lisible par toute personne qui a le fichier. Proposé : mot de passe facultatif (chiffrement par l'iPhone, irrécupérable si oublié).
14. Impossible d'effacer une journée ou toutes ses données. Proposé : les deux, avec confirmation.
15. Tailles en px : le réglage « Taille du texte » de l'iPhone n'a pas d'effet. Proposé : Normal / Grand / Très grand dans Couleurs et thème.
16. VoiceOver : la fenêtre du bas n'a pas de nom, ne prend pas le focus, le fond reste lisible, Échap ne ferme pas.

## Lot 4 : finitions
17. Mois : 10 couleurs pastel proches, sans légende (l'Année en a une). Proposé : légende + note affichable.
18. Icône des Réglages = une personne. Proposé : un engrenage.
19. « Besoin de parler ? » écrit deux fois. Anniversaire : aucune explication ni confirmation.
20. Historique de 5 ans (628 Ko) : « Pour moi » met 0,4 s à s'ouvrir sur le Mac. Proposé : garder les lettres du mois en mémoire.

## Vérifié, rien à signaler
CSP stricte, aucune clé dans le code, météo = coordonnées de la ville seulement, textes échappés (sauf point 7), 36 écrans sans alerte, 107 journées intactes.
