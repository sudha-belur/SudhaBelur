# Architecture

SudhaBelur uses a modular two-service monorepo:

1. **Frontend (`client/`)**: React + Vite SPA styled with Tailwind CSS v4 using the Serene Atelier warm-neutral OKLCH token system, Cormorant Garamond headings, and Inter body typography.
2. **Backend (`server/`)**: Node.js + Express REST API under `/api/v1` acting as the sole database access layer, input validator, and authorization gatekeeper.
3. **Database & RLS (`server/migrations/`)**: Supabase PostgreSQL with Row Level Security (`003_rls_policies.sql`) enforcing `aal2` MFA + `admin_users` allowlist membership via `public.is_aal2_admin()`.
4. **Authentication & 2FA**: Supabase Auth email/password + mandatory TOTP authenticator app MFA (`aal2`). There is no public registration; the `Admin` login link appears only in the website footer. Express `requireAdmin` verifies every admin API request at `aal2` and rejects password-only (`aal1`) tokens with `403 MFA_REQUIRED`.
5. **Images**: Signed direct upload to Cloudinary (`POST /api/v1/admin/uploads/signature`), with magic-byte-verified local upload fallback for offline development/testing when Cloudinary keys are absent.
