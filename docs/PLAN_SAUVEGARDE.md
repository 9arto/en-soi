# Plan : sauvegarde chiffrée en ligne (v0.17) et import Santé (v0.18)
Proposé le 25/12/2026. **Rien n'est codé : validation de Jérémy attendue.**

## Objectif
Téléphone perdu, cassé ou changé : retrouver son journal avec un code. Facultatif, éteint par défaut, gratuit, illisible pour le serveur, pour Google et pour Jérémy.
Ce n'est pas une synchronisation : un code = un téléphone à la fois.

## Hébergeur : Firebase Realtime Database, en Belgique
- Déjà utilisé et vérifié dans Gamelle (contenu chiffré AES-GCM, accès par empreinte du code, règles réutilisables). Projet **séparé** pour En soi : un quota ou une panne ne touche pas les autres applis.
- Gratuit : 1 Go stocké, 10 Go téléchargés par mois ; au-delà, le service se coupe, rien n'est facturé (offre Spark, sans carte).
- Écartés : Supabase (projet gratuit mis en pause après une semaine sans activité), Cloudflare (bon, mais un service de plus à apprendre et à entretenir).

## Fonctionnement
1. Réglages › Sauvegarde › « Sauvegarde automatique » : explication, puis activation.
2. Le téléphone tire au hasard un **code de récupération** (120 bits, en groupes de 4 lettres et chiffres sans caractères ambigus). Copier ou partager vers Mots de passe ou Notes ; retaper le dernier groupe pour continuer.
3. Deux valeurs indépendantes sont tirées du code (HKDF-SHA256) : l'**adresse** du casier et la **clé** de chiffrement. Le serveur ne reçoit que l'adresse et un bloc illisible. Code jamais envoyé.
4. Envoi après chaque journée enregistrée et à l'ouverture s'il en restait un. Sans réseau : en attente, sans message gênant. Appli fermée : rien ne part (limite d'iOS).
5. Trois copies : la dernière, une de la semaine, une du mois. Relecture après envoi avant d'afficher « Sauvegardé ».
6. Nouveau téléphone : accueil › « J'ai déjà une sauvegarde » › code. Passe par `App.db.fusion` : ajoute, n'efface jamais.

## Garde-fous
- Ne jamais remplacer une bonne copie par une copie vide ou nettement plus petite sans demander.
- Effacer une journée = retirée aussi des trois copies en ligne. « Tout effacer » propose de supprimer le casier.
- Bouton « Arrêter et supprimer la sauvegarde en ligne ». Alerte si la dernière réussite date de plus de 14 jours.
- L'export de fichier reste : c'est le secours si Firebase ferme ou change ses conditions.
- Règles du serveur : aucune liste des casiers, taille limitée, lecture et écriture seulement avec l'adresse exacte.

## Risques acceptés ou à savoir
- **Code perdu ET téléphone perdu = journal perdu.** Personne ne peut le retrouver.
- Le code est gardé sur le téléphone (nécessaire pour envoyer tout seul), au même endroit que le journal, lui-même en clair.
- Google voit l'adresse IP, l'heure et la taille des envois, pas le contenu.
- Pas de compte : un malveillant pourrait remplir le quota gratuit. Les envois s'arrêteraient ; rien ne serait lu ni perdu sur les téléphones.
- Droit : usage entre proches a priori « domestique » (RGPD, art. 2), à confirmer si l'appli est diffusée au-delà. Humeur et sommeil = données sensibles.
- Revient sur la décision du 06/12 « aucun serveur » : corriger tous les textes « rien ne quitte le téléphone ».

## Étapes
| # | Étape | Livrable | Modèle |
|---|---|---|---|
| 0 | Créer le projet Firebase et la base en Belgique, coller les règles | base prête | Jérémy, guidé |
| 1 | Maquettes : activation, code, état, restauration (clair/sombre) | planche à valider | principal |
| 2 | Code, chiffrement, envoi, copies, restauration | `js/nuage.js` | principal |
| 3 | Faux serveur et tests : coupure, code faux, copie vide, effacement, quota plein, anciennes données | `tests/nuage_test.js` | Sonnet, relu par le principal |
| 4 | Relecture sécurité (règles attaquées, contenu vérifié illisible) | compte rendu | principal |
| 5 | Vérifications complètes, essai sur l'iPhone de Jérémy, puis « publie » | v0.17.0 | principal |
| 6 | Import Santé | v0.18.0 | principal |

Points de décision : après l'étape 1 (maquettes), avant l'étape 5 (publication). Les proches seulement après une semaine d'essai de Jérémy, avec une vraie restauration réussie.

## Import Santé (v0.18)
- Une appli web ne peut pas lire Santé directement. Existant : Raccourci + « Coller depuis Santé » (sommeil et pas du jour).
- **Historique** : Santé › photo de profil › « Exporter toutes les données » donne un .zip. Kinetiks sait déjà le lire sur le téléphone (`Kinetiks/app/js/health.js`) ; à adapter. Le fichier ne va sur aucun serveur.
- Ajoute durée de sommeil et pas aux journées passées. **Ne remplace jamais** une valeur ni une note déjà mise ; aperçu « 212 nuits, 230 jours de pas » avant de valider ; annulable.
- Journées sans humeur : valeurs gardées à part (`sante`, ajout au schéma), sans inventer une humeur.
- « État d'esprit » d'Apple : présence dans l'export non confirmée (avis contradictoires). À vérifier sur un vrai export avant de promettre.
