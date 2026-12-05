# SudhaBelur

https://sudhabelur.vercel.app/

Boutique garment catalogue and guest tailoring appointment-request platform for **SudhaBelur** (Belur, Hassan District, Karnataka, India).

## Monorepo Structure

- `client/`: React + Vite + Tailwind CSS v4 (JavaScript)
- `server/`: Node.js + Express REST API (JavaScript)
- `server/migrations/`: Version-controlled PostgreSQL schema & RLS migrations
- `docs/`: Architecture, database, and Render deployment guides

## Prerequisites

- Node.js 20+ LTS and npm
- Supabase project (PostgreSQL database + Supabase Auth with TOTP MFA)
- Cloudinary account (for production image hosting)

## Setup

1. Install dependencies in both applications:
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```
2. Create `server/.env` and `client/.env` from `.env.example` files.
3. Apply SQL migrations in Supabase SQL Editor in order:
   - `server/migrations/001_initial_schema.sql`
   - `server/migrations/002_seed_dev_data.sql`
   - `server/migrations/003_rls_policies.sql`
4. In Supabase Dashboard → **Authentication**:
   - Disable public user sign-ups (**Sign In / Providers → Allow new users to sign up: OFF**).
   - Enable **TOTP (App Authenticator)** under **Multi-Factor Authentication**.
   - Create the single admin user under **Users → Add user** and insert their Auth UUID into `public.admin_users`:
     ```sql
     insert into public.admin_users (auth_user_id, username, role, is_active)
     values ('<AUTH_USER_UUID>', '<admin-email>', 'admin', true);
     ```
5. Run backend (`http://localhost:5000`) and frontend (`http://localhost:5173`):
   ```bash
   cd server && npm run dev
   cd ../client && npm run dev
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
