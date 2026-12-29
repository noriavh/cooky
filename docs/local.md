# Tester Cooky en local

L'application locale utilise sa propre base, dans Docker, avec une copie des données. Rien de ce qui s'y passe ne touche le vrai site.

## Démarrer

Docker Desktop doit être ouvert.

```bash
scripts/local-db.sh start
```

```bash
npm run dev
```

L'application s'ouvre sur http://localhost:8080. Node 22 est requis (`nvm use`).

## Se connecter

| Compte | Email |
|---|---|
| Benoit | benoit@cooky.local |
| Anne-Laure | anne-laure@cooky.local |

Le mot de passe, commun aux deux, est `LOCAL_PASSWORD` dans [scripts/local_seed.py](../scripts/local_seed.py).

Les emails « mot de passe oublié » ne partent pas : ils arrivent dans http://127.0.0.1:55324.

## Autres commandes

| Commande | Effet |
|---|---|
| `scripts/local-db.sh rebuild` | Repart des données copiées et rejoue la migration. **Efface ce qui a été fait en local.** Environ 30 secondes. |
| `scripts/local-db.sh sync` | Applique les nouvelles migrations sans toucher aux données. |
| `scripts/local-db.sh test` | Vérifie les droits et les règles de la base. |
| `scripts/local-db.sh stop` | Arrête la base et garde les données. |
| `npm test` | Vérifie les règles de l'application. |

## À savoir

- Le journal alimentaire local est vide : il n'a pas été copié.
- Les photos des recettes viennent du vrai site, en lecture. Une photo ajoutée en local reste en local.
- Le connecteur Claude de claude.ai continue de parler au vrai site.
- `rebuild` a besoin de la copie de données dans `migration/local/data`, non versionnée.
- `.env.development.local` dirige l'application vers la base locale. Le supprimer la ramène sur la vraie base, qui n'a pas encore la nouvelle structure.
