# Render Deployment Guide

## 1. Backend Web Service (`server/`)

- **Root Directory**: `server`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Health Check Path**: `/health`
- **Required Environment Variables**:
  - `NODE_ENV=production`
  - `CLIENT_ORIGIN=https://<your-frontend-domain>`
  - `DATABASE_URL=<supabase-postgres-connection-string>`
  - `SUPABASE_URL=https://<project-ref>.supabase.co`
  - `SUPABASE_PUBLISHABLE_KEY=<supabase-publishable-key>`
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
  - `TRACKING_TOKEN_PEPPER=<64-char-random-hex>`

## 2. Frontend Static Site (`client/`)

- **Root Directory**: `client`
- **Build Command**: `npm install && npm run build`
- **Publish Directory**: `dist`
- **Rewrite Rule (SPA Fallback)**: `/*` -> `/index.html` (Status `200`)
- **Environment Variables**:
  - `VITE_API_BASE_URL=https://<your-backend-domain>/api/v1`
  - `VITE_SUPABASE_URL=https://<project-ref>.supabase.co`
  - `VITE_SUPABASE_PUBLISHABLE_KEY=<supabase-publishable-key>`
