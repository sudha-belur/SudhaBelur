# Architecture

SudhaBelur uses a modular two-service monorepo:

1. **Frontend (`client/`)**: React + Vite SPA styled with Tailwind CSS v4 using the Serene Atelier warm-neutral OKLCH token system, Cormorant Garamond headings, and Inter body typography.
2. **Backend (`server/`)**: Node.js + Express REST API under `/api/v1` acting as the sole database access layer, input validator, and authorization gatekeeper.
3. **Database**: PostgreSQL (Supabase in production; transactional local store fallback for local development when `DATABASE_URL` is unset).
4. **Authentication & 2FA**: Single-administrator login accessible from the footer (`Admin`) with no public registration, protected by password verification + 6-digit SMS OTP challenge (Twilio when configured, or local dev console preview in non-production) and signed session JWTs (plus optional Supabase Auth verification).
5. **Images**: Signed direct upload to Cloudinary (`POST /api/v1/admin/uploads/signature`), with safe magic-byte-verified local upload fallback during local development when Cloudinary keys are absent.
