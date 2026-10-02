# Guide enseignant

## Utilisation en séance

Après la saisie du pseudo, la mission 1 s’ouvre directement pour réduire le temps de démarrage. Depuis l’écran d’une mission, « Choisir une session » autorise l’accès direct aux cinq sessions. Le jeu ne contrôle pas le temps. Une équipe peut donc reprendre une séance ou explorer les suivantes selon l’organisation du cours.

Chaque session affiche un petit personnage 2D qui avance sur une carte dessinée en CSS/SVG après une réponse correcte. Une réponse incorrecte le laisse devant la porte verrouillée; il peut corriger et réessayer.

La progression narrative suit le même fil rouge : l’équipe de Bug Factory doit évaluer du code et des tests produits avec l’aide d’un assistant IA avant une release. Les messages de l’assistant ne sont pas des verdicts : chaque mission demande de comparer les preuves à une règle ou à un risque.

## Mode enseignant

Ouvrez l’application avec `?teacher=1`. Après validation, les réponses attendues apparaissent dans le feedback. Sur une mission en cours, les boutons permettent de passer l’activité ou de remettre à zéro le score et la progression de la session active. Les boutons ne sont pas protégés : ne partagez pas ce mode comme un espace sécurisé d’évaluation.

La mission pytest de session 2 demande de compléter une vraie assertion Python. Pour préserver le fonctionnement statique sans dépendance distante, le navigateur reconnaît l’assertion attendue (syntaxe pytest ou unittest et alias numérique simple) et la compare à l’oracle du scénario : il ne lance pas un interpréteur Python.

## Débriefs suggérés

- **Session 1** : demander aux étudiants pourquoi une sélection minimale peut être plus utile qu’une longue liste de valeurs proches.
- **Session 2** : comparer « tous les tests passent » avec « les assertions vérifient le besoin », puis demander un exemple absent de la couverture.
- **Session 3** : faire distinguer l’isolation par mock et la preuve d’un contrat réel entre composants.
- **Session 4** : comparer les incidents couverts par chaque dépense QA et discuter du défaut résiduel accepté.
- **Session 5** : faire distinguer contrôle de qualité, test de transformation et requête SQL; demander pourquoi un contrôle doit être placé avant la consommation des données.

Le résultat du boss varie avec la stratégie. Invitez les équipes à justifier le risque qu’elles acceptent, pas seulement à comparer leurs scores.
