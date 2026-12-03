# Database & Backup Guide

## Baseline Migrations

Apply `server/migrations/001_initial_schema.sql` to your Supabase PostgreSQL project, followed optionally by `server/migrations/002_seed_dev_data.sql`.

### Core Tables

- `admin_users`: Application-level administrator allowlist (`auth_user_id`, `username`, `phone`, `role`, `is_active`).
- `products`: Published and draft garments across the 7 fixed categories (`blouse`, `kurti`, `lehenga`, `gown`, `saree`, `salwar_suit`, `women_wear`), optional `price` (`NULL` = hidden), and `availability` (`available` | `unavailable`).
- `product_images`: Ordered image gallery metadata (`cloudinary_public_id`, `image_url`, `sort_order`).
- `appointments`: Guest requests with non-sequential `reference_code`, HMAC-hashed `tracking_token_hash`, and no date/time columns.
- `appointment_status_history`: Append-only transition audit trail (`pending` -> `approved` / `rejected`).
- `audit_logs`: Accountability records for admin actions.
- `site_settings`: Configurable business contact details.
- `cloudinary_cleanup_queue`: Tracks any failed external asset deletions for safe retry.

## Product Deletion Integrity

Removing a product runs transactionally:
1. Deletes linked `pending` and `rejected` appointments.
2. Preserves `approved` appointments as historical records with `product_id = NULL`.
3. Cascades `product_images` deletion and cleans up Cloudinary assets.

## Backup & Restoration

- Enable daily automated backups / Point-in-Time Recovery in Supabase for production.
- Periodically verify restoration by running `pg_dump` to an isolated staging database and executing `server/tests/api.test.js` or read checks against the restored schema.
