# Architecture technique

Bug Factory est une application statique. `index.html` charge les contenus puis les scripts dans cet ordre : données des sessions, stockage, score, moteur, interface, application.

```text
index.html
  ├── data/session1.js … session5.js  → contenu global window.SESSIONS
  └── js/app.js                        → événements navigateur
       ├── js/game.js                  → session active, navigation et budget
       ├── js/scoring.js               → réponses et incidents détectés
       ├── js/storage.js               → localStorage
       └── js/ui.js                    → rendu HTML
```

## Format des sessions et missions

Un fichier de session ajoute un objet à `window.SESSIONS`. Une mission contient au minimum un `id` globalement unique, un `title`, `story`, `rule`, `aiMessage`, `prompt`, `type`, `budget`, `severity`, une explication, un concept et un takeaway.
Chaque session définit environment, mapTitle et route, avec une zone par mission. L’avatar suit l’index de progression et ne se déplace qu’après une validation correcte.

- `choice` : un identifiant attendu dans `expected`.
- `multi-choice` : plusieurs réponses, avec `maxChoices`.
- `matching` : `items` et `options`; réponses attendues `itemId=optionId`.
- `pipeline` : `stages` et `options`; réponses attendues `stageId=optionId`; le coût est défini sur l’option choisie.
- `strategy` : choix testables avec coût et incidents couverts; le score calcule les incidents détectés et échappés.
- `ship` : choix binaire avec `expected` (même présentation qu’un choix unique).
- code : éditeur de texte pour une réponse Python ou SQL. Un oracle JavaScript vérifie seulement les éléments attendus du scénario (assertion Python ou structure de requête SQL); il n’exécute ni Python ni SQL arbitraire.

Les choix standards ont la forme `[id, label, coûtOptionnel]`. Pour les stratégies, ajouter la liste des identifiants d’incidents couverts en quatrième élément. Un choix standard coûte 1 point QA par défaut; une option de pipeline ou de stratégie peut définir son coût explicitement.

Le budget de session (`qaBudget`) est consommé entre les missions. Le budget d’une mission limite aussi la sélection de cette mission. Gardez une marge suffisante pour le boss final.

## Sauvegarde

L’état actif et une copie par équipe/session sont écrits dans `localStorage`. Les noms de clé sont préfixés `bugFactory`. Il n’y a pas de synchronisation entre appareils. « Réinitialiser » supprime les sauvegardes Bug Factory du navigateur. Si le navigateur bloque localStorage, le jeu continue avec une sauvegarde mémoire valable jusqu’à la fermeture de la page.

## Déploiement

Les données, styles et scripts sont chargés par chemins relatifs pour permettre une publication sous un sous-répertoire GitHub Pages. Le jeu ne dépend pas d’un serveur applicatif ni d’un service tiers.
