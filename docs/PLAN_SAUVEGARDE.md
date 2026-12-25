# Plan : sauvegarde chiffrée en ligne (v0.17) et import Santé (v0.18)
Proposé le 25/12/2026. **Validé par Jérémy le 25/12/2026** (import Santé recentré sur l'humeur). Étapes 0 à 4 faites et v0.17.0 publiée le 25/12/2026. Étape 6 : v0.18.0 préparée le 25/12/2026, non publiée. Reste : essais sur l'iPhone.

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
| 6 | Import de l'humeur depuis Santé, retrait des pas | v0.18.0 | principal |

Points de décision : après l'étape 1 (maquettes), avant l'étape 5 (publication). Les proches seulement après une semaine d'essai de Jérémy, avec une vraie restauration réussie.

## Import Santé (v0.18) : l'humeur d'avant l'appli
Demande de Jérémy (25/12) : remplir les jours d'AVANT l'utilisation d'En soi, avec le plus d'informations possible. **Les pas ne servent à rien ici : retirés de l'appli** (les valeurs déjà enregistrées restent dans les données, plus affichées).
- Source : Santé › photo de profil › « Exporter toutes les données » (.zip), lu sur le téléphone (lecteur de `Kinetiks/app/js/health.js` à adapter).
- Correspondances :
  | Santé (« État d'esprit ») | En soi |
  |---|---|
  | Agrément, de -1 à 1 | Note de 1 à 10 (humeur du jour ; sinon moyenne des émotions notées ce jour-là) |
  | Étiquettes (serein, anxieux…) | Émotions : même mot si possible, sinon émotion ajoutée dans sa famille |
  | Associations (famille, travail…) | Sujets : listes très proches |
  | Durée de sommeil | Durée + note de 1 à 5 (règle `App.sante.note`) |
  | (n'existe pas) | Énergie et journal : laissés vides, jamais inventés |
- Une journée déjà notée dans En soi n'est **jamais** modifiée. Journée importée marquée « Repris de Santé », modifiable. Aperçu avant de valider, « Retirer l'import » ensuite.
- Un jour avec seulement du sommeil n'a pas d'humeur : la nuit est gardée, aucune note n'est inventée.
- **Vérifié le 25/12/2026 sur l'export réel de Jérémy : « État d'esprit » n'y est PAS.** L'import par ce fichier est abandonné.
- Pistes, à vérifier sur un vrai fichier avant de coder :
  - C. **Voie retenue (25/12/2026)** : vidéo du calendrier État d'esprit de Santé ; la couleur des fleurs a 21 nuances, lues de -1 à 1 par pas de 0,1, confirmé par la vidéo du curseur (10 sur 10 à 0,1 près). Émotions et sujets absents du calendrier. Chiffres : `prive/NOTES.md`.
  - A. ABANDONNÉE (refus de Jérémy, 25/12/2026). Appli tierce « Health Auto Export » : JSON documenté avec `kind`, `valence` (-1 à 1), `labels`, `associations`, `start`. Essai de 7 jours, puis 2,99 $ une fois. Non précisé : la formule qui inclut État d'esprit.
  - B. Export de l'appli Journal (gratuit) : l'importateur d'Obsidian y lit un « state-of-mind », mais Apple ne le confirme pas et son guide parle de PDF.
- L'export contient toute la santé : fichier gardé dans `prive/` (ignoré par git), jamais envoyé, supprimé après l'essai.

### Réalisé en v0.18.0 (25/12/2026)
- Vidéo → `node tools/import/video.js` → `prive/en-soi-historique.json` (note = arrondi de 5 + 4 × valeur, soit 1 à 9). L'appli le lit par Réglages › Sauvegarde › Restaurer une sauvegarde (`js/historique.js`).
- Non repris : émotions, sujets, sommeil (absents du calendrier de Santé).
- `tools/import/convertir.js` sait aussi lire Health Auto Export et le Journal d'Apple : essayé sur données fictives seulement, pas dans l'appli.
