# Paws & Mates — API Backend

Application complète de services animaliers pour la France, la Suisse et la Belgique.  
**3 200+ prestataires** : Vétérinaires, Toiletteurs, Dog Sitters, Dresseurs, Pensions, Comportementalistes, Nutritionnistes, Ostéopathes.

## Stack technique
- **Backend** : Node.js + Express
- **Base de données** : MySQL 8
- **Frontend** : HTML/CSS/JS (Firebase Auth)

## Démarrer en local (Laragon)

```bash
npm install
npm start
# → http://localhost:3000
```

## Variables d'environnement

Créer un fichier `.env` :

```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=paws_and_mates_mvp
PORT=3000
```

## API Endpoints

| Méthode | URL | Description |
|---------|-----|-------------|
| GET | `/api/health` | Statut de l'API |
| GET | `/api/categories` | Liste des catégories |
| GET | `/api/providers` | Prestataires (filtres: country, city, category, is_premium, page, limit, search) |
| GET | `/api/providers/:id` | Un prestataire par ID |
| GET | `/api/stats` | Statistiques globales |
| POST | `/api/leads` | Enregistrer un clic/contact |

## Déploiement Railway

1. Créer un compte sur [railway.app](https://railway.app)
2. New Project → Deploy from GitHub
3. Ajouter un service MySQL dans Railway
4. Configurer les variables d'environnement avec les valeurs Railway
5. Importer la base : `mysql -h HOST -u USER -p DB_NAME < export_mysql.sql`
