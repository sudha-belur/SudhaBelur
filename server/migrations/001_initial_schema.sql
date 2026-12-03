create extension if not exists pgcrypto;

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

create table if not exists admin_users (
    id uuid primary key default gen_random_uuid(),
    auth_user_id uuid not null unique,
    username text unique,
    phone varchar(20),
    role text not null default 'admin' check (role = 'admin'),
    is_active boolean not null default true,
    created_at timestamptz not null default now()
);

create table if not exists products (
    id uuid primary key default gen_random_uuid(),
    name varchar(160) not null,
    slug varchar(190) not null unique,
    category text not null check (
        category in (
            'blouse', 'kurti', 'lehenga', 'gown',
            'saree', 'salwar_suit', 'women_wear'
        )
    ),
    description text,
    price numeric(10,2) check (price is null or price >= 0),
    availability text not null check (
        availability in ('available', 'unavailable')
    ),
    is_published boolean not null default true,
    sort_order integer not null default 0,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists idx_products_public_listing
    on products (is_published, category, sort_order);

drop trigger if exists trg_products_updated_at on products;
create trigger trg_products_updated_at
    before update on products
    for each row
    execute function set_updated_at();

create table if not exists product_images (
    id uuid primary key default gen_random_uuid(),
    product_id uuid not null references products(id) on delete cascade,
    cloudinary_public_id text not null unique,
    image_url text not null,
    alt_text varchar(250),
    sort_order integer not null default 0,
    created_at timestamptz not null default now()
);

create index if not exists idx_product_images_product
    on product_images (product_id, sort_order);

create table if not exists appointments (
    id uuid primary key default gen_random_uuid(),
    reference_code varchar(20) not null unique,
    product_id uuid references products(id) on delete set null,
    customer_name varchar(120) not null,
    phone varchar(20) not null,
    address text not null,
    pincode varchar(10) not null,
    service_type varchar(80) not null default 'Tailoring service',
    additional_message text,
    status text not null default 'pending' check (
        status in ('pending', 'approved', 'rejected')
    ),
    tracking_token_hash text not null unique,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    reviewed_at timestamptz,
    reviewed_by uuid references admin_users(id) on delete set null
);

create index if not exists idx_appointments_status_created
    on appointments (status, created_at desc);

create index if not exists idx_appointments_created
    on appointments (created_at desc);

drop trigger if exists trg_appointments_updated_at on appointments;
create trigger trg_appointments_updated_at
    before update on appointments
    for each row
    execute function set_updated_at();

create table if not exists appointment_status_history (
    id uuid primary key default gen_random_uuid(),
    appointment_id uuid not null references appointments(id) on delete cascade,
    old_status text check (
        old_status is null or old_status in ('pending', 'approved', 'rejected')
    ),
    new_status text not null check (
        new_status in ('pending', 'approved', 'rejected')
    ),
    changed_by uuid references admin_users(id) on delete set null,
    note text,
    created_at timestamptz not null default now()
);

create index if not exists idx_appointment_history_appointment
    on appointment_status_history (appointment_id, created_at);

create table if not exists audit_logs (
    id uuid primary key default gen_random_uuid(),
    admin_user_id uuid references admin_users(id) on delete set null,
    action text not null,
    entity_type text not null,
    entity_id uuid,
    details jsonb,
    created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created
    on audit_logs (created_at desc);

create table if not exists site_settings (
    id uuid primary key default gen_random_uuid(),
    business_name text not null default 'SudhaBelur',
    contact_phone text,
    contact_email text,
    address text,
    map_url text,
    opening_hours_text text,
    updated_at timestamptz not null default now()
);

drop trigger if exists trg_site_settings_updated_at on site_settings;
create trigger trg_site_settings_updated_at
    before update on site_settings
    for each row
    execute function set_updated_at();

create table if not exists cloudinary_cleanup_queue (
    id uuid primary key default gen_random_uuid(),
    cloudinary_public_id text not null,
    error_message text,
    attempts integer not null default 1,
    resolved_at timestamptz,
    created_at timestamptz not null default now()
);
