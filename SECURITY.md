# Sécurité

Bug Factory est un site statique sans compte, backend ni endpoint applicatif. Il ne collecte ni ne transmet les pseudos d’équipe ou les résultats; la progression reste dans le `localStorage` du navigateur.

Pour signaler un problème de sécurité dans le code, ouvrez une issue privée si la plateforme du dépôt le permet. Sinon, contactez les mainteneurs via les coordonnées publiées sur le dépôt. N’incluez pas de données personnelles ou de secrets dans un rapport.

Le paramètre `?teacher=1` ne constitue pas un contrôle d’accès. Les clés de réponses sont présentes dans les fichiers de données chargés côté client; n’utilisez pas le jeu comme système d’examen sécurisé.
