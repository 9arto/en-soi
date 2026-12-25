# Relecture de sécurité de la sauvegarde en ligne (25/12/2026, v0.17.0)

## Vérifié
- **Règles, sur le vrai serveur** (`tools/nuage/attaque.js`) : lire la racine, lister ou chercher les casiers, effacer la base, écrire ailleurs, faux jetons, adresse tronquée, lots mélangés : tout est refusé.
- **Trafic réel** (`tools/nuage/lisible.js`) : un seul site contacté, en https ; ni code, ni mot du journal, ni cookie, ni page d'origine détaillée. Contenu indiscernable du hasard ; deux envois du même journal n'ont rien de commun ; 400 falsifications refusées sur 400. Copie rouverte par un autre programme (OpenSSL) avec le code : c'est bien de l'AES-256-GCM standard.
- **Journal piégé** (`tools/nuage/piege.js`) : HTML ou types absurdes dans tous les champs, 54 écrans, aucune injection. Contrôle inverse : protection coupée, l'essai voit bien les injections.
- Dépôt public : aucune clé ni donnée personnelle (historique récent parcouru).

## Trouvé et corrigé
1. **Règles trop larges** : à une adresse inventée, on pouvait déposer n'importe quel texte (hébergement sauvage, quota rempli plus vite avec des emojis). `serveur/regles.json` n'accepte plus que la forme d'un bloc chiffré. **À recoller dans Firebase**, puis relancer `attaque.js` : 0 faille attendue. Sans danger pour les journaux en attendant.
2. **Code vu par quelqu'un** : l'écran « Mon code » explique comment en changer (arrêter, puis réactiver).
3. **Code donné par quelqu'un d'autre** : l'entrer relierait la suite du journal à un code que cette personne connaît. Avertissement ajouté sur l'écran de récupération.

## Limites connues, non corrigeables dans l'appli
- **Qui contrôle le compte GitHub peut publier une version modifiée de l'appli**, donc lire les journaux. C'est le point le plus sensible : validation en deux étapes sur GitHub.
- Qui contrôle le compte Google peut supprimer les copies, pas les lire : validation en deux étapes aussi.
- Téléphone déverrouillé entre d'autres mains : journal et code lisibles.
- Google voit l'adresse internet, l'heure et la taille des envois, et que l'appli est En soi.
- Quelqu'un peut remplir le quota gratuit avec de faux blocs : les envois s'arrêteraient, rien ne serait lu ni perdu sur les téléphones.
- Dans Safari (pas dans l'appli installée, à confirmer sur l'iPhone), les applis du même site `9arto.github.io` partagent leur stockage : une faille dans l'une exposerait les autres.
