# SudhaBelur

Boutique garment catalogue and guest tailoring appointment-request platform for **SudhaBelur** (Belur, Hassan District, Karnataka, India).

## Monorepo Structure

- `client/`: React + Vite + Tailwind CSS v4 (JavaScript)
- `server/`: Node.js + Express REST API (JavaScript)
- `server/migrations/`: Version-controlled PostgreSQL schema migrations
- `docs/`: Architecture, database, and Render deployment guides

## Prerequisites

- Node.js 20+ LTS and npm
- Optional for production: Supabase (PostgreSQL + Auth), Cloudinary (image hosting), Twilio (SMS 2FA)

## Local Setup

1. Install dependencies in both applications:
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```
2. Create local environment files from `.env.example` in `server/` and `client/`.
   - Without `DATABASE_URL` configured, `server/` automatically runs against a local file-backed transactional store (`server/data/local-db.json`) in `development` mode with initial sample items across all 7 categories so you can test every flow immediately.
   - When `DATABASE_URL` is set (e.g. Supabase PostgreSQL), apply `server/migrations/001_initial_schema.sql` and `server/migrations/002_seed_dev_data.sql` first.
3. Run the backend API (`http://localhost:5000`):
   ```bash
   cd server && npm run dev
   ```
4. Run the frontend (`http://localhost:5173`):
   ```bash
   cd client && npm run dev
   ```

## Verification

- Backend API integration tests:
  ```bash
  cd server && npm test
  ```
- Frontend lint & production build:
  ```bash
  cd client && npm run lint && npm run build
  ```
