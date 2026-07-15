# Voyageurs Hub

Application web de gestion de voyages, clients, demandes et avis.

Le projet est compose d'un frontend React/Vite et d'une API Node.js/Express connectee a une base de donnees MySQL.

## Fonctionnalites

- Site client pour consulter les voyages disponibles.
- Inscription et connexion des clients.
- Espace administrateur protege par JWT.
- Gestion des voyages, clients, demandes et avis.
- Upload d'images de voyages cote admin.
- Initialisation automatique des tables MySQL au demarrage.
- Build React servi par Express en production.

## Technologies

- React
- Vite
- Node.js
- Express
- MySQL
- JWT

## Structure du projet

```text
.
+-- backend/              # API Express
|   +-- src/              # Routes, configuration, base de donnees
|   +-- uploads/          # Images uploadees
|   +-- app.js
|   +-- package.json
+-- frontend/             # Application React/Vite
|   +-- public/
|   +-- src/
|   +-- index.html
|   +-- package.json
+-- package.json          # Scripts globaux
+-- README.md
```
