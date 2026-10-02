# Vérification et tests

## Tests automatisés

Prérequis : Node.js 18+. À la racine du dépôt :

```sh
npm test
```

Les tests utilisent `node:test` et vérifient les données des cinq sessions, les réponses et types de missions, les budgets, la navigation, le calcul des coûts, le scoring, les oracles Python/SQL cadrés et le boss stratégique. Ils n’installent aucune dépendance et ne pilotent pas un navigateur.

## Vérification manuelle navigateur

Ouvrez `index.html` dans Firefox ou Chrome, puis vérifiez :

1. Entrez un nom d’équipe et démarrez : vérifiez que la première mission apparaît directement. Utilisez « Choisir une session » pour ouvrir chacune des cinq cartes.
2. Jouez une réponse incorrecte : l’avatar doit rester devant la zone et proposer un nouvel essai. Réussissez ensuite : vérifiez TEST PASSED, l’ouverture de la porte et le déplacement automatique vers la prochaine zone.
3. Rechargez une session en cours; vérifiez que la mission et la sélection sont restaurées.
4. Dans la session 2, modifiez le code pytest de la mission terminale et vérifiez que seul le cas de frontière attendu réussit. Dans la session 3, complétez les listes d’association. Dans les sessions 4 et 5, sélectionnez des contrôles de pipeline et observez leur coût. Dans la session 5, complétez les exercices Python/pandas et SQL.
5. Dans le boss final, essayez une sélection qui dépasse le budget puis une stratégie valide; vérifiez incidents détectés, défauts échappés et verdict.
6. Essayez `?teacher=1` : réponses après correction, passage d’une mission et remise à zéro.
7. Utilisez « Réinitialiser » et vérifiez que l’accueil revient sans sauvegarde.
8. Testez à largeur mobile/tablette, avec tabulation clavier et zoom navigateur.
9. Vérifiez une URL GitHub Pages de projet (sous-chemin) : les ressources utilisent des chemins relatifs.

## Limites connues

Les tests automatisés valident le moteur et les données. Ils ne remplacent pas les vérifications visuelles et d’accessibilité dans Chrome/Firefox. La sauvegarde est propre au navigateur et à l’appareil. Le mode enseignant est une aide d’interface sans contrôle d’accès.
