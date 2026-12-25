# Créer le serveur de sauvegarde (une seule fois, par Jérémy)
Gratuit, sans carte bancaire. Les intitulés de Firebase peuvent changer un peu.

1. Ouvrir https://console.firebase.google.com avec le même compte Google que Gamelle.
2. **Créer un projet**, nom : `en-soi`. Google Analytics : **désactivé**.
3. Menu **Realtime Database** (pas « Firestore ») › **Créer une base de données**.
4. Emplacement : **Belgique (europe-west1)**. Ce choix est définitif.
5. Mode **verrouillé** › Activer.
6. Onglet **Règles** : tout effacer, coller le contenu de `serveur/regles.json`, **Publier**.
7. Onglet **Données** : copier l'adresse affichée (`https://en-soi-….europe-west1.firebasedatabase.app`) et la donner à Claude. Elle n'est pas secrète.

Rester sur l'offre **Spark**. Ne donner ni mot de passe, ni clé.
