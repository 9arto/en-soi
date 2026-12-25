# Raccourci iOS « En soi » (rappel du soir + sommeil)

Le même guide est dans l'appli : Profil › Rappel et Santé › Installer le Raccourci (`app/js/sante.js`).

## Pourquoi copier-coller plutôt qu'ouvrir l'appli avec les données
Un Raccourci ne sait pas ouvrir une appli web installée sur l'écran d'accueil : « Ouvrir l'URL » ouvre Safari, dont les données sont séparées de celles de l'appli installée (vérifié le 06/12/2026, forum Automators : https://talk.automators.fm/t/launching-pwas-from-a-shortcut/4327).
Le Raccourci copie donc un texte, et l'appli le colle (bouton « Coller depuis Santé » dans Humeur, ou champ à coller si iOS refuse la lecture directe).

## Format du texte copié
`EN SOI;sommeil=7,4`. Depuis la v0.18.0 les pas ne servent plus : un ancien Raccourci qui ajoute `;pas=8123` marche toujours, ils sont ignorés. Le sommeil est accepté en heures (7,4), heures:minutes (7:24), minutes (444) ou secondes (26640). Les espaces dans les nombres sont ignorés.

## Actions du Raccourci (dans l'ordre)
1. Rechercher des échantillons de santé : Analyse du sommeil, date de début dans les dernières 18 heures, Valeur n'est pas Au lit, Valeur n'est pas Éveillé (ne compter que le sommeil, sinon double compte).
2. Obtenir les détails des échantillons de santé : Durée.
3. Calculer des statistiques : Somme → renommer « Sommeil ».
4. Texte : `EN SOI;sommeil=` [Sommeil].
5. Copier dans le presse-papiers.
6. Afficher une notification « Votre journal vous attend ».

Automatisation : Heure de la journée 21 h, chaque jour, Exécuter immédiatement → Raccourci « En soi ».

## À vérifier sur l'iPhone de Jérémy
Intitulés exacts des actions et du filtre « Valeur » du sommeil, unité de la somme des durées : voir `docs/QUESTIONS.md`.
