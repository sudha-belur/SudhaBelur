# Vercel Deployment Guide (Free Hobby Tier)

SudhaBelur deploys on Vercel as **two projects** from the same GitHub repository (`sudha-belur/SudhaBelur`):

## 1. Backend API Project (`server/`)

- **Root Directory**: `server`
- **Framework Preset**: Other (uses `server/api/index.js` + `server/vercel.json`)
- **Required Environment Variables**:
  - `NODE_ENV=production`
  - `CLIENT_ORIGIN=https://<your-vercel-frontend-domain>` (comma-separated if adding a custom domain too)
  - `DATABASE_URL=<supabase-transaction-pooler-uri>` *(recommended: Supabase port `6543` transaction pooler for serverless)*
  - `SUPABASE_URL=https://<project-ref>.supabase.co`
  - `SUPABASE_PUBLISHABLE_KEY=<supabase-publishable-key>`
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
  - `TRACKING_TOKEN_PEPPER=<64-char-random-hex>`

## 2. Frontend Project (`client/`)

- **Root Directory**: `client`
- **Framework Preset**: Vite (uses `client/vercel.json` for SPA fallback rewrites)
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Required Environment Variables**:
  - `VITE_API_BASE_URL=https://<your-vercel-api-domain>/api/v1`
  - `VITE_SUPABASE_URL=https://<project-ref>.supabase.co`
  - `VITE_SUPABASE_PUBLISHABLE_KEY=<supabase-publishable-key>`

## 3. Custom Domain Integration

1. Add your custom domain (e.g. `sudhabelur.com` and `www.sudhabelur.com`) in **Vercel → Frontend Project → Settings → Domains** and follow the DNS records Vercel provides.
2. Update `CLIENT_ORIGIN` on the Backend Vercel project to include `https://sudhabelur.com,https://www.sudhabelur.com` and redeploy the backend.
3. Update **Site URL** in **Supabase Dashboard → Authentication → URL Configuration** to `https://sudhabelur.com`.
