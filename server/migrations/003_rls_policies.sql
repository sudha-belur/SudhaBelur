-- Enable Row Level Security across all application tables and enforce aal2 MFA for admin access.
-- Note: The Express backend connects using the PostgreSQL connection string (table owner / service role)
-- for server-side operations, while Supabase PostgREST / Data API requests run as `anon` or `authenticated`.

alter table public.admin_users enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.appointments enable row level security;
alter table public.appointment_status_history enable row level security;
alter table public.audit_logs enable row level security;
alter table public.site_settings enable row level security;
alter table public.cloudinary_cleanup_queue enable row level security;

-- Helper function: true ONLY when the caller holds an aal2 Supabase JWT AND is an active admin in admin_users.
create or replace function public.is_aal2_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    and exists (
      select 1
      from public.admin_users au
      where au.auth_user_id = auth.uid()
        and au.role = 'admin'
        and au.is_active = true
    );
$$;

-- Restrictive policies for admin_users (no anon access, no aal1 access; only aal2 admin can read own row)
drop policy if exists "admin_users_select_aal2" on public.admin_users;
create policy "admin_users_select_aal2"
  on public.admin_users
  for select
  to authenticated
  using (auth.uid() = auth_user_id and public.is_aal2_admin());

-- Products: public read of published items only; full admin control only at aal2
drop policy if exists "products_public_select_published" on public.products;
create policy "products_public_select_published"
  on public.products
  for select
  to anon, authenticated
  using (is_published = true);

drop policy if exists "products_admin_all_aal2" on public.products;
create policy "products_admin_all_aal2"
  on public.products
  for all
  to authenticated
  using (public.is_aal2_admin())
  with check (public.is_aal2_admin());

-- Product images: public read only when parent product is published; full admin control only at aal2
drop policy if exists "product_images_public_select_published" on public.product_images;
create policy "product_images_public_select_published"
  on public.product_images
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.products p
      where p.id = product_images.product_id
        and p.is_published = true
    )
  );

drop policy if exists "product_images_admin_all_aal2" on public.product_images;
create policy "product_images_admin_all_aal2"
  on public.product_images
  for all
  to authenticated
  using (public.is_aal2_admin())
  with check (public.is_aal2_admin());

-- Appointments: NEVER exposed to anon or aal1; only aal2 admins may access via Data API
drop policy if exists "appointments_admin_all_aal2" on public.appointments;
create policy "appointments_admin_all_aal2"
  on public.appointments
  for all
  to authenticated
  using (public.is_aal2_admin())
  with check (public.is_aal2_admin());

-- Appointment status history: only aal2 admins
drop policy if exists "appointment_status_history_admin_all_aal2" on public.appointment_status_history;
create policy "appointment_status_history_admin_all_aal2"
  on public.appointment_status_history
  for all
  to authenticated
  using (public.is_aal2_admin())
  with check (public.is_aal2_admin());

-- Audit logs: only aal2 admins can read or insert
drop policy if exists "audit_logs_admin_select_aal2" on public.audit_logs;
create policy "audit_logs_admin_select_aal2"
  on public.audit_logs
  for select
  to authenticated
  using (public.is_aal2_admin());

drop policy if exists "audit_logs_admin_insert_aal2" on public.audit_logs;
create policy "audit_logs_admin_insert_aal2"
  on public.audit_logs
  for insert
  to authenticated
  with check (public.is_aal2_admin());

-- Site settings: public read-only; admin updates only at aal2
drop policy if exists "site_settings_public_select" on public.site_settings;
create policy "site_settings_public_select"
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "site_settings_admin_all_aal2" on public.site_settings;
create policy "site_settings_admin_all_aal2"
  on public.site_settings
  for all
  to authenticated
  using (public.is_aal2_admin())
  with check (public.is_aal2_admin());

-- Cloudinary cleanup queue: only aal2 admins
drop policy if exists "cloudinary_cleanup_queue_admin_all_aal2" on public.cloudinary_cleanup_queue;
create policy "cloudinary_cleanup_queue_admin_all_aal2"
  on public.cloudinary_cleanup_queue
  for all
  to authenticated
  using (public.is_aal2_admin())
  with check (public.is_aal2_admin());
