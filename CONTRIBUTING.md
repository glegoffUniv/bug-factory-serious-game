# Contribuer à Bug Factory

Merci de contribuer à un jeu pédagogique clair, accessible et facile à adapter par une équipe enseignante.

## Environnement

- HTML, CSS et JavaScript natifs; aucune dépendance de production.
- Node.js 18 ou plus récent uniquement pour lancer les tests.
- Ouvrir `index.html` ou utiliser un serveur statique local pour vérifier l’interface.

## Ajouter une mission

1. Ajoutez l’objet dans le fichier `data/sessionN.js` correspondant.
2. Donnez à la mission un identifiant globalement unique (`sN_mX`).
3. Rédigez une règle vérifiable, une explication courte et un « À retenir ».
4. Définissez une réponse attendue non ambiguë. Pour `matching` et `pipeline`, utilisez `clé=valeur`.
5. Ajoutez un test de données ou une assertion dans `tests/game.test.js` si la nouvelle logique mérite une couverture dédiée.
6. Vérifiez l’affichage sur écran étroit et au clavier, puis lancez `npm test`.

Missions prises en charge : choice, multi-choice, matching, pipeline, strategy, ship et code. Une mission code vérifie un exercice Python cadré dans le navigateur; elle ne doit pas prétendre exécuter Python arbitraire. Chaque session doit définir une zone route par mission afin que l’avatar puisse progresser. Le moteur est dans js/; le contenu reste dans data/

## Qualité des contributions

- Gardez le jeu entièrement statique et utilisable sans compte.
- N’ajoutez pas de dépendance, de collecte d’informations personnelles ou de ressource externe sans justification claire.
- Ne traitez pas une couverture élevée comme une preuve que le besoin est testé.
- Faites relire les réponses attendues et explications par une personne compétente en tests logiciels.
- Évitez les animations indispensables, le son imposé et les formulations culpabilisantes.

## Soumettre une contribution

Ouvrez une issue pour discuter d’une modification pédagogique importante. Pour une correction ou un ajout limité, proposez une pull request avec un résumé, les concepts touchés et les vérifications effectuées. Les changements de contenu doivent mentionner les réponses attendues dans la description de la PR pour faciliter la relecture.
