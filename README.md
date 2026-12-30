# Portfolio de Kadmiel Tognon

Portfolio personnel développé avec **Angular 21**, avec une interface publique et un panneau d'administration complet pour gérer le contenu sans toucher au code.

## Fonctionnalités

- **Site public** : présentation, compétences et niveaux techniques, expériences, projets, témoignages et formulaire de contact
- **Panneau d'administration** : tableau de bord, gestion du contenu (à propos, compétences, expériences, projets, blog, témoignages, paramètres), lecture des messages reçus et statistiques de visite (analytics)
- **Authentification admin** par JWT, avec garde de routes côté client et intercepteur HTTP
- **Déploiement Vercel** avec réécriture des appels `/api` vers le backend

## Stack

- Angular 21 (composants standalone, router, forms)
- TypeScript, RxJS
- Font Awesome, SweetAlert2
- Vitest pour les tests unitaires
- Backend associé : [Backend-portfolio](https://github.com/MielDev/Backend-portfolio) (Node.js / Express / MySQL)

## Démarrage

```bash
npm install
npm start        # serveur de développement sur http://localhost:4200
```

L'URL de l'API se configure dans `src/environments/environment.ts`.

## Build et tests

```bash
npm run build    # build de production dans dist/
npm test         # tests unitaires (Vitest)
```

## Licence

[MIT](LICENSE) © 2026 TOGNON Kadmiel
