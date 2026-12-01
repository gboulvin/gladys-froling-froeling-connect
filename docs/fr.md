# Fröling (froeling-connect)

Suivez vos chaudières bois et granulés Fröling via le cloud Fröling Connect.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Fröling (froeling-connect)** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et saisissez l'identifiant et le mot de passe de votre compte Fröling Connect (celui de l'application Fröling Connect ou de connect-web.froeling.com). Vous pouvez changer l'intervalle de rafraîchissement (300 s par défaut, une minute minimum). Enregistrez, puis cliquez sur **Tester la connexion** : l'intégration indique combien de chaudières elle a trouvées.

L'intégration passe uniquement par le **cloud** Fröling (pas de connexion locale) et n'écrit jamais sur votre chaudière : elle ne fait que lire les données. Votre mot de passe reste dans Gladys et n'est envoyé qu'à Fröling.

## Utilisation

Dans **Intégrations**, lancez une recherche : chaque chaudière du compte est proposée comme appareil. Ses capteurs sont créés d'après ce que le portail Fröling indique (températures, heures de fonctionnement, puissance, état de fonctionnement...) et rafraîchis à l'intervalle choisi. Les valeurs dont l'unité n'est pas connue sont ignorées. Ajoutez les appareils à vos tableaux de bord et utilisez-les dans vos scènes.

## Scènes et tableaux de bord

**Déclencheurs**

- **État de la chaudière modifié** : l'état signalé par Fröling a changé (filtre par chaudière). Variables : nom, nouvel état et état précédent.
- **Notification de la chaudière** : Fröling a envoyé une nouvelle alarme, erreur, avertissement ou information (filtres par chaudière et par type). Variables : nom de la chaudière, type, objet, numéro de la notification.

Les notifications déjà présentes au démarrage de l'intégration ne déclenchent rien.

**Action**

- **Actualiser les données des chaudières** : lit le cloud tout de suite. Sorties : nombre de chaudières trouvées, notifications non lues.

**Widget**

- **État de la chaudière** : températures en direct, état de chaque chaudière, notifications non lues et bouton **Actualiser**.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-froling-froeling-connect/issues).
