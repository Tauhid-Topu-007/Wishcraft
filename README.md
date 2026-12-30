# WishCraft — Personalized Greeting Website Generator

WishCraft lets anyone enter their name, choose an occasion and visual theme, add a recipient's name/photo/message, and publish a personalized greeting page with a shareable URL.

## Features
- Simple name-based creator flow (no account/password required).
- Six occasions: New Year, Birthday, Anniversary, Valentine's Day, Congratulations, and Thank You.
- Four themes: Midnight, Botanical, Sunset, and Playful.
- Recipient name, relationship, personal message, optional photo upload, and live preview.
- Unique public greeting URL: `/wish/:slug`.
- React + Vite frontend, Node.js + Express backend, MongoDB + Mongoose database.
- Image upload validation (JPEG, PNG, WEBP, GIF; maximum 5 MB).
- MongoDB is required. The API will not start if the database is unavailable, so greetings are never silently saved only in temporary memory.

## Requirements
- Node.js 20+ and npm
- Docker Desktop (recommended for local MongoDB) OR MongoDB Community Server OR MongoDB Atlas account

## Quick start (Windows / macOS / Linux)

### 1. Start MongoDB locally with Docker
From the project root:

```bash
docker compose up -d mongodb
```

This starts MongoDB on `localhost:27017` and stores its data in a persistent Docker volume named `wishcraft_mongo_data`.

If you already have MongoDB installed or want MongoDB Atlas, skip Docker and use your own connection string in `server/.env`.

### 2. Configure the backend
Copy `server/.env.example` to `server/.env`.

Windows PowerShell:
```powershell
Copy-Item server/.env.example server/.env
```

macOS / Linux / Git Bash:
```bash
cp server/.env.example server/.env
```

For local Docker MongoDB, the default `MONGO_URI` is already correct:

```env
MONGO_URI=mongodb://127.0.0.1:27017/wishcraft
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
```

For MongoDB Atlas, replace `MONGO_URI` with your Atlas connection string. Ensure your database user's credentials and network access are configured. Do not share or commit your `.env` file.

### 3. Install dependencies
Run from the project root:

```bash
npm run install:all
```

### 4. Start frontend and backend
```bash
npm run dev
```

Open **http://localhost:5173**. The API runs at **http://localhost:5000**.

Check database connectivity at **http://localhost:5000/api/health**. A healthy response reports `"database":"mongodb"`.

## Run without Docker
Install and start MongoDB Community Server locally, then make sure the MongoDB service is running and set `MONGO_URI` in `server/.env`. Alternatively, create a MongoDB Atlas cluster and use its connection string.

## Project structure
```text
wishcraft/
├── client/
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       └── styles.css
├── server/
│   ├── .env.example
│   ├── uploads/
│   └── src/index.js
├── docker-compose.yml
├── .gitignore
├── package.json
└── README.md
```

## MongoDB database design
Database: `wishcraft`  
Collection: `wishes`

| Field | Type | Description |
|---|---|---|
| `slug` | String | Unique public URL identifier (unique index) |
| `creator` | String | Sender's name |
| `recipient` | String | Recipient's name |
| `occasion` | String | Occasion key |
| `relationship` | String | Relationship label |
| `message` | String | Personalized greeting message |
| `theme` | String | Selected visual theme |
| `photo` | String | Uploaded image path |
| `createdAt` | Date | Creation timestamp |

## API endpoints
- `GET /api/health` — API and MongoDB health.
- `POST /api/wishes` — multipart form-data: `creator`, `recipient`, `occasion`, `relationship`, `message`, `theme`, optional `photo`.
- `GET /api/wishes/:slug` — fetch a public greeting.

## Production deployment notes
- Deploy the frontend to Vercel or another static hosting provider and set `VITE_API_URL` to the deployed API URL.
- Deploy the Express server separately and set `CLIENT_ORIGIN` to the frontend domain.
- Use MongoDB Atlas for managed production database hosting.
- Local `server/uploads` storage is suitable for development only. Use Cloudinary or S3 for durable image storage in production.
- Before a public launch, add rate limiting, abuse prevention, image scanning, creator ownership/deletion controls, privacy policy, and upload retention rules.
- Name-only entry is a creator label, not verified authentication.
