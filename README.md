# Bug Factory — serious game de tests logiciels

**Bug Factory** est un jeu pédagogique en français destiné aux étudiants qui découvrent les tests logiciels. Le joueur rejoint une équipe qui utilise l’IA pour produire du code et doit vérifier que ce code répond au besoin avant la mise en production.

> Avec l’IA, générer du code devient plus rapide. Vérifier qu’il respecte le besoin devient encore plus important.

## Démarrer

Aucune installation n’est nécessaire pour jouer : ouvrez `index.html` dans un navigateur moderne. Le projet est statique et peut aussi être publié sur GitHub Pages.

Pour contribuer et lancer les tests automatisés, il faut Node.js 18 ou plus récent :

```sh
npm test
```

## Les cinq sessions

1. **Penser comme un testeur** — règles métier, cas nominaux et d’erreur, classes d’équivalence et valeurs limites.
2. **Le code ment** — tests unitaires Python, assertions pytest, tests paramétrés, couverture et limites de la couverture.
3. **Les systèmes communiquent** — mocks, tests d’intégration et API, choix du niveau de test.
4. **Release Friday** — contrôles de données, PK/FK, qualité, pipeline, budget QA et stratégie de mise en production.
5. **Data Control Room** — profilage, SQL, tests Python/pandas, validation de pipeline et risque de données.

Chaque séance comprend plusieurs missions, un feedback pédagogique et une carte 2D dédiée. Un avatar se déplace automatiquement d’une zone à l’autre après une mission réussie; un test en échec laisse la porte suivante verrouillée. Les décors sont dessinés avec CSS/SVG, sans moteur de jeu ni images téléchargées. Les assistants IA interviennent dans différentes situations : parfois leurs propositions sont correctes, parfois leurs résultats ou tests ne suffisent pas.

## Jouer

1. Saisissez le pseudo de l’équipe et cliquez sur « Commencer » : la première mission s’ouvre directement.
2. Lisez la règle, choisissez les tests ou la stratégie, puis lancez les tests. En cas d’échec, corrigez votre choix et réessayez; la porte s’ouvre après réussite.
3. Ouvrez « Choisir une session » depuis une mission pour accéder directement aux cinq séances.
4. Reprenez plus tard dans le même navigateur : la progression est enregistrée localement. Le parcours est conçu pour atteindre la première mission en quelques secondes, sans compte ni chargement de service externe.

Le mode enseignant est activable avec `?teacher=1`. Il révèle les réponses attendues après validation, permet de passer une mission et de remettre le score de la session à zéro. Ce mode est une aide d’interface, pas une fonctionnalité sécurisée. La mission terminale de session 2 propose d’écrire une assertion Python/pytest; son résultat est évalué à partir du comportement attendu. Une assertion simple en syntaxe pytest ou unittest est acceptée avec des noms de variables libres; aucun interpréteur Python n’est embarqué.

## Développement et publication

Le jeu est écrit en HTML, CSS et JavaScript natifs, sans backend, framework, base de données ou dépendance de production. Le contenu pédagogique est séparé du moteur :

- `data/session1.js` à `data/session5.js` contiennent les sessions et missions.
- `js/game.js` gère la progression, les coûts et la navigation.
- `js/scoring.js` calcule les résultats.
- `js/storage.js` enregistre la progression dans `localStorage`.
- `js/ui.js` et `css/style.css` gèrent l’interface et les cartes 2D.
- `tests/` contient les tests du moteur et des données.

Pour GitHub Pages, publiez la branche principale depuis la racine du dépôt dans **Settings → Pages**. Tous les liens de scripts et feuilles de style sont relatifs pour prendre en charge les sites publiés sous un sous-chemin.

## Tests et contribution

Consultez [docs/TESTING.md](docs/TESTING.md) pour les tests automatisés et les étapes de vérification navigateur. Consultez [CONTRIBUTING.md](CONTRIBUTING.md) pour ajouter une mission et proposer une modification.

## Inspirations et ressources pédagogiques

Ces ressources abordent des aspects différents du test logiciel. Elles nous inspirent sans remplacer notre approche d’initiation, centrée sur les décisions de stratégie de test, les budgets et le code produit avec l’aide de l’IA.

| Ressource | Activité | Intérêt pour Bug Factory |
| --- | --- | --- |
| [Code Defenders](https://www.code-defenders.org/) · [dépôt source](https://github.com/CodeDefenders/CodeDefenders) | Jeu web compétitif de mutation testing : les attaquants créent des mutants et les défenseurs écrivent des tests pour les tuer. | Relie le score à l’efficacité des tests et met les joueurs en situation adversariale. |
| [Realbugz](https://www.realbugz.com/) | Simulateur de recherche de bugs à partir d’exigences : article, formulaire, base SQL et API REST. | Bon exemple de boucle exigences → observation → signalement de défaut. |
| [QA Academy — Game Testing](https://danielqramirez.itch.io/gametesting) | Prototype HTML5 en cinq modules, incluant triage, types de test et bug hunt chronométré où les faux positifs coûtent des points. | Inspire les missions courtes et la prise en compte de la qualité des rapports. |
| [Sojourner under Sabotage](https://sojourner-under-sabotage.se2.fim.uni-passau.de/) · [article de recherche](https://doi.org/10.1145/3696630.3727231) | Jeu narratif anglophone dans un vaisseau spatial, avec tests unitaires Java/JUnit et débogage sur sept niveaux. | Nous en retenons la progression matérialisée par un personnage; notre jeu reste en français et s’oriente vers Python/pytest. |
| [Testing Robot Challenge](https://github.com/reverse-unina/TestingRobotChallenge) · [fiche ENACTEST](https://enactest-project.eu/capsules-repository/capsule-7-testing-robot-challenge/) | Les joueurs écrivent des tests JUnit 4 pour rivaliser avec des adversaires robots qui représentent des générateurs de tests. | Référence directe pour comparer tests humains et tests générés automatiquement. |
| [TSGame — Test Smell Game](https://enactest-project.eu/capsules-repository/capsule-6-tsgame/) | Détecter et corriger des « test smells » dans du code de tests JUnit. | Rappelle qu’une suite de tests peut elle-même être de mauvaise qualité. Prérequis Java/JUnit : plutôt avancé. |
| [QABattle](https://qabattle.com/) | Plateforme d’exercices QA avec mini-apps buggées, scénarios, scores et parcours thématiques. | Exemple de progression par défis et de pratique dans un contexte proche du métier. |

Les liens externes sont fournis comme ressources d’étude; leur disponibilité, leurs conditions d’accès et leurs licences dépendent de leurs auteurs. Les recherches sur Sojourner rapportent une étude auprès de 79 étudiants; cette observation est propre à l’étude publiée et ne constitue pas une garantie de résultats pour tout cours.

## Confidentialité

Le jeu ne demande qu’un pseudo d’équipe et ne transmet pas la progression à un serveur. Les données de session sont enregistrées dans le `localStorage` du navigateur. Elles restent sur l’appareil et peuvent être supprimées avec « Réinitialiser » ou en effaçant les données du site.

## Licence

Le projet est distribué sous licence MIT. Voir [LICENSE](LICENSE).
