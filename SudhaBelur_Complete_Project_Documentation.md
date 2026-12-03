# SudhaBelur (Juliet)

## Complete Project Specification, Architecture & Implementation Guide

**Document version:** 1.0
**Project type:** Boutique catalogue and tailoring appointment-request
website
**Business location:** Belur, Hassan, Karnataka, India

------------------------------------------------------------------------

# 1. Project overview

SudhaBelur is the digital presence for a real tailoring, boutique and
embroidery business. The website presents the business, displays
examples of available products/services, and allows customers to request
an appointment. The administrator manages the catalogue and appointment
requests.

## 1.1 Primary objectives

1.  Present SudhaBelur professionally online.
2.  Display products grouped by fixed clothing categories.
3.  Allow the administrator to add, edit, publish/unpublish and remove
    products.
4.  Allow products to have multiple photographs.
5.  Display a product price only when the administrator has entered one.
6.  Clearly show whether a product is available or unavailable.
7.  Let a customer request an appointment from an available product or
    through the relevant contact/booking flow.
8.  Let the administrator review, approve or reject appointment
    requests.
9.  Let customers check the status of a request without creating an
    account.
10. Keep the application simple to operate and inexpensive to maintain.


Customers request an appointment and the business handles the next steps
manually. The website does not promise an appointment date or time.


# 2. Business rules

These rules are the source of truth for implementation.

## 2.1 Customer website navigation

The primary navigation contains:

1.  Home
2.  Shop
3.  Contact Us
4.  FAQs

Do not add unnecessary pages or e-commerce navigation such as Cart,
Checkout, Orders or My Account.

## 2.2 Shop categories

The category list is fixed:

-   Blouse
-   Kurti
-   Lehenga
-   Gown
-   Saree
-   Salwar Suit
-   Women Wear

Categories are controlled by the application, not managed as
user-created categories. The administrator can assign a product to an
existing category but cannot create or delete categories.

Suggested database values:

  Display label   Stored value
  --------------- ---------------
  Blouse          `blouse`
  Kurti           `kurti`
  Lehenga         `lehenga`
  Gown            `gown`
  Saree           `saree`
  Salwar Suit     `salwar_suit`
  Women Wear      `women_wear`

## 2.3 Product rules

-   A product belongs to exactly one category.
-   A product can have one or more images. The interface should support
    multiple images.
-   Product name is required.
-   Product description is optional.
-   Product price is optional. If no price is entered, do not display a
    price, zero, placeholder amount or invented range.
-   Product availability is required and must be either Available or
    Unavailable.
-   Unavailable must be visibly distinguished in red and must not offer
    the normal product-based appointment action.
-   Only published/active products appear in the public catalogue.
-   Admin can add, edit, change availability, reorder and remove
    products.
-   Removing a product must also remove its Cloudinary images. Database
    deletion behavior for linked appointment records is specified in
    Section 8.4.

## 2.4 Appointment rules

-   Customers do not register or log in.
-   An appointment request is not a confirmed appointment.
-   There is no appointment date or time field.
-   A customer can submit a request from an available product.
-   A customer may also request a general tailoring appointment through
    the booking/contact flow.
-   Admin reviews each request and sets its status to Approved or
    Rejected.
-   New requests begin as Pending.
-   Admin manually contacts the customer when needed.
-   Customers can later check request status using a private tracking
    credential issued after submission.
-   Do not expose appointment information through guessable sequential
    IDs or public search.

### Required appointment form fields

  -----------------------------------------------------------------------
  Field                               Requirement
  ----------------------------------- -----------------------------------
  Name                                Required

  Phone                               Required

  Address                             Required

  Pincode                             Required

  Service type                        Required; initial supported service
                                      is "Tailoring service"

  Additional message                  Optional

  Related product                     Optional; populated when booking
                                      from a product
  -----------------------------------------------------------------------

Do not add an appointment date field.

### Appointment status lifecycle

`PENDING → APPROVED`

or

`PENDING → REJECTED`

The admin may correct a decision if business policy permits, but every
status change should be recorded. Do not silently overwrite the audit
history.

------------------------------------------------------------------------

# 3. User roles and permissions

There are two application roles.

## 3.1 Public customer

A customer can:

-   View the home page, shop, product details, contact information and
    FAQs.
-   Browse categories and available products.
-   View product images and optional prices.
-   Submit an appointment request without an account.
-   Receive a private tracking credential after submitting.
-   Check the status of their own request using that credential.

A customer cannot:

-   Access the admin dashboard.
-   Create, edit or delete products.
-   View the full appointment list.
-   View another customer's appointment.
-   Approve or reject a request.
-   Access admin APIs.

## 3.2 Administrator

There is one administrator initially.

The administrator can:

-   Sign in through Supabase Auth.
-   Access the protected admin dashboard.
-   Create, edit, publish/unpublish and remove products.
-   Upload, reorder and remove product images.
-   Set or clear a product price.
-   Set product availability.
-   View appointment requests and their full submitted details.
-   Approve or reject requests.
-   View appointment status history.
-   Contact customers manually using the submitted phone number.
-   Update editable business contact/FAQ content only if that
    content-management feature is implemented.
-   stores akk the details of customer appointments in a safe secure db.

Do not provide public administrator registration.

------------------------------------------------------------------------

# 4. Technology stack

The agreed implementation direction is:

  -----------------------------------------------------------------------
  Layer                   Technology              Responsibility
  ----------------------- ----------------------- -----------------------
  Frontend                React (Vite)            Public website and
                                                  admin dashboard

  Backend                 Node.js + Express       REST API, business
                                                  rules and authorization

  Database                Supabase PostgreSQL     Persistent relational
                                                  data

  Authentication          Supabase Auth           Admin identity and
                                                  sessions

  Image hosting           Cloudinary              Product image storage,
                                                  optimization and
                                                  delivery

  Hosting                 Render                  Frontend and backend
                                                  deployment

  Source control          Git + GitHub            Version control and
                                                  deployment source
  -----------------------------------------------------------------------

Use TypeScript if practical for both frontend and backend. Keep the
codebase modular without introducing microservices.

**Architecture clarification:** Render is the hosting provider for both
application parts, but the frontend and backend can be separate Render
services in the same repository: - Render Static Site for the built
React frontend. - Render Web Service for the Express API.

Supabase and Cloudinary remain external managed services.

------------------------------------------------------------------------

# 5. High-level architecture

``` mermaid
flowchart TD
    C[Customer browser] --> FE[React public website]
    A[Admin browser] --> FE
    FE -->|HTTPS REST requests| API[Node.js / Express API]
    FE -->|Admin sign-in / session| AUTH[Supabase Auth]
    API -->|Verify access token| AUTH
    API -->|SQL over TLS| DB[(Supabase PostgreSQL)]
    API -->|Create signed upload authorization| CL[Cloudinary]
    FE -->|Upload image using signed authorization| CL
    CL -->|Image URL and public ID| FE
    FE -->|Save image metadata| API
    CL -->|Optimized image delivery| C
    CL -->|Optimized image delivery| A
```

## 5.1 Request flow

**Public catalogue** 1. Browser requests products from the Express API.
2. API queries PostgreSQL. 3. API returns published products and their
image URLs. 4. Browser renders product cards/details.

**Appointment submission** 1. Customer fills the guest appointment form.
2. Frontend sends the form to the API. 3. API validates and sanitizes
input. 4. API creates a Pending appointment. 5. API creates a
cryptographically random tracking credential and stores only its hash.
6. API returns a one-time display of the tracking credential and a
non-sensitive reference number. 7. Customer saves the credential to
check status later.

**Admin sign-in** 1. Admin signs in using Supabase Auth. 2. Supabase
Auth returns a session/access token. 3. Frontend sends the access token
with protected API requests. 4. Express middleware verifies the token.
5. Backend checks that the authenticated user is on the administrator
allowlist. 6. Only then does the API execute the admin operation.

**Image upload** 1. Admin requests an upload signature from the backend.
2. Backend verifies the admin session and generates a short-lived signed
upload authorization. 3. Browser uploads the file directly to
Cloudinary. 4. Cloudinary returns the asset URL and public ID. 5.
Frontend submits the returned metadata to the backend. 6. Backend
validates and stores the image record in PostgreSQL.

------------------------------------------------------------------------

# 6. Repository and project structure

Use a monorepo with separate frontend and backend applications.

``` text
sudhabelur/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── features/
│   │   │   ├── products/
│   │   │   ├── appointments/
│   │   │   ├── auth/
│   │   │   └── admin/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── types/
│   │   └── styles/
│   ├── .env.example
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── modules/
│   │   │   ├── products/
│   │   │   ├── product-images/
│   │   │   ├── appointments/
│   │   │   ├── admin/
│   │   │   └── uploads/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── validators/
│   │   ├── database/
│   │   ├── utils/
│   │   └── app.ts
│   ├── migrations/
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── docs/
│   ├── architecture.md
│   ├── database.md
│   └── deployment.md
├── .gitignore
└── README.md
```

Keep route handlers thin. Put business logic in services and validation
schemas in dedicated validators. Do not put SQL, authentication checks
and business logic indiscriminately into frontend components.

------------------------------------------------------------------------

# 7. Frontend specification

## 7.1 Public pages

### Home

-   Brand introduction and business identity.
-   Strong visual presentation of tailoring/boutique work.
-   Clear route to Shop.
-   Clear contact information and appointment-request call to action.
-   No fake testimonials, fabricated statistics or unsupported claims.

### Shop

-   Display the fixed categories.
-   Allow category filtering.
-   Display published products only.
-   Product cards show image, name, category and price only when a price
    exists.
-   Availability is clearly visible.
-   Unavailable products are visually marked in red.
-   Do not present unavailable products as bookable.

### Product details

-   Product name and category.
-   Multiple images/gallery.
-   Optional description.
-   Optional price.
-   Availability.
-   Appointment-request action only when Available.
-   Appointment action carries the product ID into the form.

### Contact Us

-   Business contact information and location.
-   Manual contact methods configured by the administrator/developer.
-   No fabricated address, phone number or opening hours.

### FAQs

-   Explain how appointment requests work.
-   Clarify that submission is a request, not a confirmed appointment.
-   Explain how a customer checks request status.
-   Explain that prices may be absent because pricing is handled
    manually.
-   Do not promise a date/time or delivery.

### Appointment request

-   Guest form with the required fields.
-   Show the related product, if applicable.
-   Validate required fields before submission.
-   Prevent accidental repeated submission while a request is
    processing.
-   Show a success confirmation and private tracking credential.
-   Explain that the customer must save the tracking credential.

### Appointment status lookup

-   Accept the private tracking credential.
-   Return only the matching appointment's reference and status.
-   Do not expose name, address, phone, message or other personal
    information.
-   Apply rate limits and generic error responses to reduce credential
    guessing.

## 7.2 Admin pages

-   Admin login
-   Dashboard summary
-   Product list
-   Add product
-   Edit product
-   Product image management
-   Appointment list
-   Appointment details
-   Business settings, only if included in scope

Dashboard counts may include Pending, Approved and Rejected requests. Do
not invent analytics or revenue figures.

## 7.3 Visual direction


Avoid: - Generic AI SaaS dashboards and generic e-commerce templates. -
Harsh gradients and rainbow color schemes. - Pure-white, sterile
layouts. - Heavy drop shadows and liquid-glass effects. - Emoji as
interface decoration. - Unnecessary icon-heavy interfaces. - Bento-grid
layouts and generic three-feature rows. - Fake testimonials, fake
reviews or invented business claims. - Overly technical or
developer-oriented language on the customer website.

The main design guide is in the design_instructions.md file. refer the file for design implementation
------------------------------------------------------------------------

# 8. Database design

Use PostgreSQL in Supabase. The backend is the application's database
access layer. The browser must not connect directly to PostgreSQL.

## 8.1 Entity relationship diagram

``` mermaid
erDiagram
    ADMIN_USERS ||--o{ AUDIT_LOGS : performs
    PRODUCTS ||--o{ PRODUCT_IMAGES : contains
    PRODUCTS ||--o{ APPOINTMENTS : relates_to
    APPOINTMENTS ||--o{ APPOINTMENT_STATUS_HISTORY : has

    ADMIN_USERS {
        uuid id PK
        uuid auth_user_id UK
        text role
        timestamptz created_at
    }
    PRODUCTS {
        uuid id PK
        text name
        text slug UK
        text category
        text description
        numeric price
        text availability
        boolean is_published
        integer sort_order
        timestamptz created_at
        timestamptz updated_at
    }
    PRODUCT_IMAGES {
        uuid id PK
        uuid product_id FK
        text cloudinary_public_id UK
        text image_url
        integer sort_order
        timestamptz created_at
    }
    APPOINTMENTS {
        uuid id PK
        text reference_code UK
        uuid product_id FK
        text customer_name
        text phone
        text address
        text pincode
        text service_type
        text additional_message
        text status
        text tracking_token_hash
        timestamptz created_at
        timestamptz updated_at
    }
    APPOINTMENT_STATUS_HISTORY {
        uuid id PK
        uuid appointment_id FK
        text old_status
        text new_status
        uuid changed_by FK
        timestamptz created_at
    }
    AUDIT_LOGS {
        uuid id PK
        uuid admin_user_id FK
        text action
        text entity_type
        uuid entity_id
        jsonb details
        timestamptz created_at
    }
```

## 8.2 `admin_users`

Purpose: application-level allowlist of users who may act as
administrators. Supabase Auth stores credentials; this table stores
application authorization.

  Column           Type          Rules
  ---------------- ------------- -------------------------------
  `id`             UUID          Primary key
  `auth_user_id`   UUID          Unique; Supabase Auth user ID
  `role`           TEXT          Initially `admin` only
  `is_active`      BOOLEAN       Default true
  `created_at`     TIMESTAMPTZ   Default current timestamp

Never create a public endpoint that inserts administrator records.
Provision the first admin through a controlled setup procedure.

## 8.3 `products`

  Column           Type            Rules
  ---------------- --------------- ----------------------------------------
  `id`             UUID            Primary key
  `name`           VARCHAR(160)    Required
  `slug`           VARCHAR(190)    Required, unique
  `category`       TEXT            Required; fixed allowed values
  `description`    TEXT            Optional
  `price`          NUMERIC(10,2)   Nullable; non-negative; INR
  `availability`   TEXT            Required: `available` or `unavailable`
  `is_published`   BOOLEAN         Default true
  `sort_order`     INTEGER         Default 0
  `created_at`     TIMESTAMPTZ     Required
  `updated_at`     TIMESTAMPTZ     Required

Rules: - `price = NULL` means no price is displayed. - Never store
missing price as zero. - A product must have an allowed category. - A
product must have an explicit availability state. - Public APIs return
only published products. - Unavailable products may remain visible but
cannot be booked through the normal product booking action.

## 8.4 `product_images`

  Column                   Type           Rules
  ------------------------ -------------- -------------------------
  `id`                     UUID           Primary key
  `product_id`             UUID           Foreign key to products
  `cloudinary_public_id`   TEXT           Required; unique
  `image_url`              TEXT           Required
  `alt_text`               VARCHAR(250)   Optional
  `sort_order`             INTEGER        Default 0
  `created_at`             TIMESTAMPTZ    Required

Rules: - One product can have multiple image rows. - Each image belongs
to one product. - The first image or lowest `sort_order` is the
product-card cover. - Store Cloudinary public IDs so the backend can
delete the actual asset. - Validate image type and size before upload. -
The application must handle failed uploads and failed metadata
persistence without leaving confusing broken image records.

**Deletion behavior:** when an administrator removes a product, remove
its Cloudinary assets and image records. For linked appointments, follow
the business rule: delete associated Pending and Rejected appointment
records; preserve Approved appointment records as historical records and
set their `product_id` to NULL. Perform the database changes
transactionally. Cloudinary deletion is an external operation and must
be handled safely with retries/logging if it fails.

## 8.5 `appointments`

  -----------------------------------------------------------------------
  Column                  Type                    Rules
  ----------------------- ----------------------- -----------------------
  `id`                    UUID                    Primary key

  `reference_code`        VARCHAR(20)             Unique, non-sequential
                                                  public reference

  `product_id`            UUID                    Nullable FK to products

  `customer_name`         VARCHAR(120)            Required

  `phone`                 VARCHAR(20)             Required

  `address`               TEXT                    Required

  `pincode`               VARCHAR(10)             Required; validate
                                                  Indian PIN format

  `service_type`          VARCHAR(80)             Required; initial value
                                                  `Tailoring service`

  `additional_message`    TEXT                    Optional,
                                                  length-limited

  `status`                TEXT                    `pending`, `approved`,
                                                  `rejected`

  `tracking_token_hash`   TEXT                    Required; unique

  `created_at`            TIMESTAMPTZ             Required

  `updated_at`            TIMESTAMPTZ             Required

  `reviewed_at`           TIMESTAMPTZ             Nullable

  `reviewed_by`           UUID                    Nullable FK to
                                                  admin_users
  -----------------------------------------------------------------------

Do not add appointment date/time columns.

## 8.6 `appointment_status_history`

Purpose: preserve a record of status changes.

  -----------------------------------------------------------------------
  Column                  Type                    Rules
  ----------------------- ----------------------- -----------------------
  `id`                    UUID                    Primary key

  `appointment_id`        UUID                    Required FK

  `old_status`            TEXT                    Nullable for initial
                                                  creation

  `new_status`            TEXT                    Required

  `changed_by`            UUID                    Nullable for
                                                  customer-created
                                                  initial record; admin
                                                  ID for review

  `note`                  TEXT                    Optional internal note

  `created_at`            TIMESTAMPTZ             Required
  -----------------------------------------------------------------------

Every new appointment creates an initial Pending history row. Every
admin decision creates a new history row. Do not expose internal notes
to customers.

## 8.7 `audit_logs`

Purpose: accountability for sensitive admin actions.

  -----------------------------------------------------------------------
  Column                  Type                    Rules
  ----------------------- ----------------------- -----------------------
  `id`                    UUID                    Primary key

  `admin_user_id`         UUID                    Required FK

  `action`                TEXT                    Required

  `entity_type`           TEXT                    Required

  `entity_id`             UUID                    Nullable

  `details`               JSONB                   Optional; never store
                                                  secrets or unnecessary
                                                  personal data

  `created_at`            TIMESTAMPTZ             Required
  -----------------------------------------------------------------------

Record actions such as product creation/update/deletion, image removal
and appointment approval/rejection.

## 8.8 Optional `site_settings`

Only implement this if the admin needs to update business details
through the dashboard.

Suggested fields: - `id` - `business_name` - `contact_phone` -
`contact_email` - `address` - `map_url` - `opening_hours_text` -
`updated_at`

Do not invent business contact values. Populate them only from details
supplied by the business owner.

------------------------------------------------------------------------

# 9. Initial PostgreSQL migration

The following is the baseline schema. Antigravity should turn it into a
version-controlled migration, review it, and apply it to the Supabase
project. It must not run destructive SQL against an existing production
database without explicit review.

``` sql
create extension if not exists pgcrypto;

create table if not exists admin_users (
    id uuid primary key default gen_random_uuid(),
    auth_user_id uuid not null unique,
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
```

The `updated_at` columns must be maintained by application logic or a
database trigger. Implement one consistent approach and test it.

**Important deletion implementation note:** the product-to-appointment
foreign key above uses `ON DELETE SET NULL` to preserve approved
historical appointments. Before deleting a product, the backend must
explicitly delete linked Pending and Rejected appointments in the same
database transaction, then delete the product. The product-image rows
cascade in PostgreSQL. Cloudinary assets must be deleted through the
backend's cleanup process.

------------------------------------------------------------------------

# 10. API specification

All API routes should be versioned under `/api/v1`.

## 10.1 Public product APIs

  -------------------------------------------------------------------------------
  Method                  Endpoint                   Purpose
  ----------------------- -------------------------- ----------------------------
  GET                     `/api/v1/products`         List published products;
                                                     support
                                                     category/filter/pagination

  GET                     `/api/v1/products/:slug`   Get one published product
                                                     and its images

  GET                     `/api/v1/categories`       Return the fixed category
                                                     list
  -------------------------------------------------------------------------------

Public product responses must not include internal admin-only fields.

## 10.2 Public appointment APIs

  -------------------------------------------------------------------------------
  Method                  Endpoint                        Purpose
  ----------------------- ------------------------------- -----------------------
  POST                    `/api/v1/appointments`          Create a guest
                                                          appointment request

  POST                    `/api/v1/appointments/status`   Check status using
                                                          private tracking
                                                          credential
  -------------------------------------------------------------------------------

The status endpoint must return only: - Reference code - Status -
Request creation time - Last status update time - A generic next-step
explanation

It must not return customer address, phone, message or internal admin
notes.

## 10.3 Admin product APIs

All routes below require valid Supabase access token and active admin
authorization.

  ----------------------------------------------------------------------------------------------
  Method                  Endpoint                                       Purpose
  ----------------------- ---------------------------------------------- -----------------------
  GET                     `/api/v1/admin/products`                       List all products,
                                                                         including unpublished

  POST                    `/api/v1/admin/products`                       Create product

  GET                     `/api/v1/admin/products/:id`                   Get product for editing

  PATCH                   `/api/v1/admin/products/:id`                   Update product

  DELETE                  `/api/v1/admin/products/:id`                   Remove product and
                                                                         apply defined cleanup
                                                                         behavior

  POST                    `/api/v1/admin/uploads/signature`              Generate Cloudinary
                                                                         signed upload
                                                                         authorization

  POST                    `/api/v1/admin/products/:id/images`            Save uploaded image
                                                                         metadata

  PATCH                   `/api/v1/admin/products/:id/images/reorder`    Change image order

  DELETE                  `/api/v1/admin/products/:id/images/:imageId`   Remove image and
                                                                         Cloudinary asset
  ----------------------------------------------------------------------------------------------

## 10.4 Admin appointment APIs

  -----------------------------------------------------------------------------------------
  Method                  Endpoint                                  Purpose
  ----------------------- ----------------------------------------- -----------------------
  GET                     `/api/v1/admin/appointments`              List/filter/paginate
                                                                    requests

  GET                     `/api/v1/admin/appointments/:id`          View full request
                                                                    details and history

  PATCH                   `/api/v1/admin/appointments/:id/status`   Approve or reject

  GET                     `/api/v1/admin/dashboard`                 Return basic status
                                                                    counts
  -----------------------------------------------------------------------------------------

## 10.5 API behavior

-   Use correct HTTP status codes.
-   Validate all input on the backend, even if frontend validation
    exists.
-   Return consistent JSON error shapes.
-   Paginate lists.
-   Do not expose SQL errors, stack traces, secrets or internal file
    paths.
-   Do not trust product prices, status values, admin IDs or upload
    metadata supplied by the browser without validation.
-   Use transactions for related database writes.
-   Prevent duplicate form submissions where practical.
-   Use request IDs and structured server logs for debugging.

Example error format:

``` json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please check the submitted information.",
    "fields": {
      "phone": "Enter a valid phone number."
    }
  }
}
```

------------------------------------------------------------------------

# 11. Authentication and authorization

## 11.1 Supabase Auth setup

1.  Create a Supabase project.
2.  Enable the chosen admin sign-in method (email/password).
3.  Disable public sign-ups.
4.  Create the administrator account through a controlled process.
5.  Insert that Auth user's UUID into `admin_users`.
6.  Configure the frontend Supabase client using the project URL and
    publishable key.
7.  Configure backend token verification.
8.  Require authentication and active admin allowlist membership on
    every admin endpoint.

## 11.2 Backend authorization

Authentication answers: "Who is signed in?"

Authorization answers: "Is this user allowed to administer SudhaBelur?"

Both checks are required. A valid Supabase user is not automatically an
administrator.

The backend must: - Verify the access token using a supported Supabase
verification method. - Obtain the authenticated user identity from the
verified token. - Check `admin_users.auth_user_id` and `is_active`. -
Reject all admin requests if either check fails. - Never trust a role
sent in a request body or browser local state.

## 11.3 Multi-factor authentication

Admin security should support MFA. Supabase Auth supports MFA factors;
select and configure the actual factor during implementation. TOTP
authenticator-based MFA is a practical default. If SMS OTP is a hard
requirement, verify provider support, pricing and recovery behavior
before committing to it. let that be sms based multi factor authentication.




Also implement: - Strong unique admin password - Secure session
handling - Login rate limiting - Logout - Session expiry and refresh
handling - No public admin registration - No default or hardcoded admin
password

## 11.4 Supabase database security

The frontend must not receive a database password or Supabase
secret/service-role key.

Because the Express backend is the database access layer: - Keep the
database connection string server-side. - Do not expose PostgreSQL to
browser clients. - Do not enable permissive public database policies. -
If Supabase Data API access is enabled, apply restrictive Row Level
Security policies to exposed tables. - Review grants and policies before
production. - Use TLS for database connections.

------------------------------------------------------------------------

# 12. Cloudinary image management

## 12.1 Why Cloudinary

Cloudinary stores and delivers image files. PostgreSQL stores only image
metadata and relationships.

Benefits: - Image optimization and resizing - Responsive image
delivery - CDN-backed delivery - Multiple images per product - Asset
deletion using public IDs

## 12.2 Upload sequence

1.  Admin selects image files in the dashboard.
2.  Frontend requests a signed upload authorization from the backend.
3.  Backend authenticates admin and generates a signature using the
    Cloudinary API secret.
4.  Frontend uploads directly to Cloudinary.
5.  Cloudinary returns the asset URL and public ID.
6.  Frontend sends metadata to the backend.
7.  Backend verifies the expected product and metadata, then inserts
    `product_images` rows.
8.  Frontend refreshes the product gallery.

## 12.3 Upload validation

Set explicit limits in configuration. A reasonable initial policy is: -
Accept JPEG, PNG and WebP. - Reject SVG unless a safe, explicit SVG
policy is implemented. - Set a maximum upload size (for example, 8 MB
per image). - Limit images per product to a sensible configurable
number. - Generate filenames/public IDs server-side. - Restrict uploads
to the expected Cloudinary folder. - Do not trust the browser's MIME
type alone.

## 12.4 Image deletion and failure handling

-   Delete an image from Cloudinary when the admin removes it.
-   Delete all associated Cloudinary assets when a product is removed.
-   If Cloudinary deletion fails, log the failure and retry safely.
-   Do not delete the database reference first and permanently lose the
    public ID needed for cleanup.
-   Avoid orphaned Cloudinary assets and broken image URLs.
-   Keep the Cloudinary API secret exclusively on the backend.

------------------------------------------------------------------------

# 13. Security, privacy and reliability

## 13.1 General API security

-   HTTPS in production.
-   Strict CORS allowlist for the deployed frontend origin.
-   Helmet/security headers.
-   Rate limiting on public appointment submission, status lookup and
    login-related endpoints.
-   Request body size limits.
-   Input validation and output encoding.
-   Parameterized SQL queries.
-   Safe error handling.
-   Dependency updates and vulnerability checks.
-   Secrets only in environment variables or the hosting provider's
    secret configuration.
-   JWT tokens may be used

## 13.2 Customer data

Appointment records contain personal information. Treat them as private.

-   Collect only the information needed to handle the request.
-   Restrict full appointment details to the administrator.
-   Do not put phone numbers, addresses or messages in public URLs.
-   Do not log full request bodies or tracking credentials.
-   Do not expose sequential database IDs.
-   Provide a reasonable retention/deletion process for old personal
    data.
-   Keep production database access limited.

## 13.3 Guest status tracking

A guest needs a way to check status without creating an account.

Recommended design: - Generate a high-entropy random tracking credential
after successful submission. - Store only a cryptographic hash of that
credential. - Display the credential once on the confirmation screen. -
Ask the customer to save it. - Use it for status lookup. - Rate-limit
lookup attempts. - Never use the appointment's sequential UUID or
reference code alone as authorization.

If the customer loses the credential, the fallback should be manual
contact with the business. Do not create a weak phone-number-only
lookup.

## 13.4 Database consistency

-   Use transactions for appointment status updates and history
    insertion.
-   Use transactions for product deletion and related appointment
    cleanup.
-   Ensure product image rows cannot refer to nonexistent products.
-   Add indexes for common filters.
-   Back up production data and periodically test restoration.
-   Keep migration history under version control.

------------------------------------------------------------------------

# 14. Environment variables

Use separate `.env` files locally and environment-variable configuration
in Render. Commit only `.env.example` placeholders.

## 14.1 Frontend (`client/.env.example`)

``` dotenv
VITE_API_BASE_URL=http://localhost:5000/api/v1
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

Only public browser-safe values belong in the frontend. Never put
database credentials, Cloudinary API secret or Supabase
secret/service-role key here.

## 14.2 Backend (`server/.env.example`)

``` dotenv
NODE_ENV=development
PORT=5000
CLIENT_ORIGIN=http://localhost:5173

DATABASE_URL=

SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

TRACKING_TOKEN_PEPPER=
```

The exact Supabase server verification configuration should follow the
selected supported SDK/JWT verification method. Do not invent or
hardcode signing secrets. If a separate server-only secret is required
for a specific operation, keep it server-side and use the least
privilege available.

`TRACKING_TOKEN_PEPPER` is a server-only random secret used as part of
secure tracking-token hashing. Generate it securely and keep it out of
source control.

## 14.3 Production configuration

In Render: - Set production environment variables separately for
frontend and backend. - Set the production frontend origin in backend
CORS configuration. - Set the production API URL in the frontend. - Use
production Supabase and Cloudinary credentials. - Never reuse committed
development secrets. - Rotate any credential that has accidentally been
exposed.

------------------------------------------------------------------------

# 15. Local development setup

Prerequisites: - Git - Node.js LTS compatible with the selected
dependencies - npm - Supabase project - Cloudinary account - GitHub
repository

Suggested process:

1.  Create the repository and project folders.
2.  Generate the React frontend and Express backend.
3.  Install dependencies separately in `client` and `server`.
4.  Create local environment files from `.env.example`.
5.  Create the Supabase project.
6.  Generate and review SQL migrations.
7.  Apply migrations to the Supabase development database.
8.  Create the admin Auth user and add its UUID to the admin allowlist.
9.  Configure Cloudinary credentials.
10. Start the backend locally.
11. Start the frontend locally.
12. Verify API connectivity, database connectivity, login and uploads.
13. Test the complete customer and admin flows.

Do not claim an integration is complete merely because environment
variables have been added. Test the actual operation.

------------------------------------------------------------------------

# 16. Deployment on Render

## 16.1 GitHub

-   Push the monorepo to GitHub.
-   Ensure `.env`, secrets, database dumps and private credentials are
    ignored.
-   Include setup instructions in README.
-   Keep migrations committed.

## 16.2 Backend Render Web Service

Configure: - Repository: SudhaBelur GitHub repository - Root directory:
`server` - Build command: install dependencies and build TypeScript if
used - Start command: start the compiled Express application -
Environment: production - Environment variables: backend variables from
Section 14

The backend must listen on the port provided by Render and bind to
`0.0.0.0`.

Add a health endpoint such as `GET /health` that reports application
health without leaking secrets.

## 16.3 Frontend Render Static Site

Configure: - Repository: same GitHub repository - Root directory:
`client` - Build command: install dependencies and run frontend build -
Publish directory: frontend build output (commonly `dist` for Vite) -
Environment variables: frontend public configuration

Configure SPA fallback/rewrite behavior so direct navigation to
client-side routes works.

## 16.4 Supabase production database

-   Apply reviewed migrations to the production project.
-   Confirm indexes and constraints.
-   Confirm no permissive anonymous access.
-   Configure backups appropriate to the selected Supabase plan.
-   Use the correct connection method for Render networking. Check
    current Supabase direct-connection and session-pooler guidance; do
    not assume every connection string works from every host/network.
-   Require TLS for database connections.

## 16.5 Domain and HTTPS

-   Connect the business domain when available.
-   Configure DNS according to Render's current instructions.
-   Enforce HTTPS.
-   Set the exact production frontend origin in CORS.
-   Test both the public website and API after DNS propagation.

------------------------------------------------------------------------

# 17. Testing and acceptance criteria

Do not consider the project finished until these scenarios pass.

## 17.1 Public website

-   [ ] Home page loads on desktop and mobile.
-   [ ] Navigation contains Home, Shop, Contact Us and FAQs.
-   [ ] All seven categories display correctly.
-   [ ] Only published products appear publicly.
-   [ ] Product detail shows all uploaded images.
-   [ ] Optional price is hidden when null.
-   [ ] Available and Unavailable states are visually distinct.
-   [ ] Unavailable products cannot be booked through the normal product
    action.
-   [ ] Contact and FAQ content is accurate.

## 17.2 Guest appointments

-   [ ] Customer can submit without registering.
-   [ ] Name, phone, address and pincode are required.
-   [ ] Service type is captured.
-   [ ] Additional message is optional.
-   [ ] Product association is stored when booking from a product.
-   [ ] New request starts Pending.
-   [ ] No appointment date/time is requested.
-   [ ] Confirmation shows a reference and private tracking credential.
-   [ ] Tracking credential can retrieve only its matching request
    status.
-   [ ] Status lookup does not reveal personal details.
-   [ ] Invalid credentials receive a safe generic error.
-   [ ] Rate limiting works.

## 17.3 Admin authentication

-   [ ] Public sign-up is disabled.
-   [ ] Valid admin can sign in.
-   [ ] Invalid credentials are rejected.
-   [ ] Non-admin authenticated user is rejected by admin APIs.
-   [ ] Unauthenticated user is rejected by admin APIs.
-   [ ] Inactive admin is rejected.
-   [ ] MFA is configured according to the selected policy.
-   [ ] Logout and session expiry work.

## 17.4 Product management

-   [ ] Admin can create a product.
-   [ ] Category must be one of the seven allowed categories.
-   [ ] Admin can set a price or leave it blank.
-   [ ] Admin can change availability.
-   [ ] Admin can publish/unpublish.
-   [ ] Admin can upload multiple images.
-   [ ] Admin can reorder images.
-   [ ] Admin can remove an individual image.
-   [ ] Product edits appear on the public website.
-   [ ] Product removal follows the specified appointment and Cloudinary
    cleanup rules.

## 17.5 Appointment administration

-   [ ] Admin can see Pending, Approved and Rejected requests.
-   [ ] Admin can view full request details.
-   [ ] Admin can approve a Pending request.
-   [ ] Admin can reject a Pending request.
-   [ ] Status history is recorded.
-   [ ] Customer status lookup reflects the new status.
-   [ ] Admin can manually contact the customer using the submitted
    details.

## 17.6 Production readiness

-   [ ] No secrets in GitHub.
-   [ ] No secret keys in frontend bundles.
-   [ ] CORS is restricted.
-   [ ] HTTPS works.
-   [ ] API health check works.
-   [ ] Database connection works from Render.
-   [ ] Cloudinary upload and delete work in production.
-   [ ] Logs do not expose customer personal data or credentials.
-   [ ] Database backup and restoration procedure is documented.
-   [ ] Error and empty states are handled.

------------------------------------------------------------------------

# 18. Build phases and delivery order

Use these phases to avoid building everything at once without
verification.

## Phase 1 --- Foundation

-   Repository and folder structure
-   React application
-   Express application
-   Environment configuration
-   Health endpoint
-   Basic error handling
-   Git setup

**Exit condition:** frontend and backend run locally and communicate.

## Phase 2 --- Database

-   Supabase project
-   SQL migrations
-   Products schema
-   Product images schema
-   Appointments schema
-   Admin allowlist
-   Status history and audit log
-   Indexes and constraints

**Exit condition:** migrations apply cleanly and database constraints
are verified.

## Phase 3 --- Public website

-   Home
-   Shop
-   Categories
-   Product details
-   Contact Us
-   FAQs
-   Responsive layouts

**Exit condition:** public pages use real API data, not mock product
data.

## Phase 4 --- Admin authentication

-   Supabase Auth client
-   Admin login
-   Backend token verification
-   Admin allowlist authorization
-   MFA
-   Protected admin routes

**Exit condition:** non-admin users cannot access any admin operation.

## Phase 5 --- Product administration

-   Product CRUD
-   Availability
-   Optional price
-   Publish/unpublish
-   Product image management

**Exit condition:** admin changes persist in PostgreSQL and appear
correctly on the public site.

## Phase 6 --- Cloudinary

-   Signed upload authorization
-   Direct browser upload
-   Image metadata persistence
-   Image ordering
-   Asset deletion
-   Failure cleanup

**Exit condition:** multiple images can be uploaded, displayed and
removed safely.

## Phase 7 --- Guest appointment system

-   Appointment form
-   Server-side validation
-   Pending request creation
-   Tracking credential
-   Status lookup
-   Admin appointment list and details
-   Approve/reject workflow
-   Status history

**Exit condition:** complete guest-to-admin workflow passes.

## Phase 8 --- Hardening

-   Security review
-   Rate limiting
-   Privacy review
-   Error states
-   Mobile testing
-   Accessibility checks
-   Backup/restore test
-   Acceptance tests

**Exit condition:** all acceptance criteria pass.

## Phase 9 --- Deployment

-   GitHub production branch
-   Render backend
-   Render frontend
-   Supabase production configuration
-   Cloudinary production configuration
-   Domain and HTTPS
-   End-to-end production test

**Exit condition:** live application works with production services and
no development secrets.

------------------------------------------------------------------------

# 19. Operational maintenance

## Regular tasks

-   Review pending appointment requests.
-   Keep product availability accurate.
-   Remove outdated products and images.
-   Check Render logs for application errors.
-   Monitor Supabase database usage and backups.
-   Monitor Cloudinary storage and transformation usage.
-   Update dependencies carefully.
-   Review admin access periodically.
-   Test backup restoration periodically.

## Incident response

If a credential is exposed: 1. Rotate the affected credential
immediately. 2. Update the relevant Render environment variable. 3.
Redeploy/restart affected services. 4. Review logs and access activity.
5. Remove the exposed secret from the repository history where
applicable.

If image deletion fails: 1. Retain the Cloudinary public ID in a cleanup
record/log. 2. Retry deletion. 3. Verify the asset no longer exists. 4.
Only then consider cleanup complete.

If a migration fails: 1. Stop deployment. 2. Inspect the migration and
database state. 3. Restore from backup if data was damaged. 4. Correct
the migration. 5. Test against a non-production database before
retrying.

------------------------------------------------------------------------

# 20. Decisions that must be confirmed during implementation

These details were not fully fixed and must not be silently invented:

1.  **Frontend framework:** this specification uses React + Vite. If the
    project is intentionally switched to Next.js, revise routing,
    rendering and environment variable conventions consistently.
2.  **Admin MFA factor:** MFA is required as a security objective;
    choose TOTP or SMS after checking provider support, cost and
    recovery.
3.  **Business contact data:** actual phone, email, full address, map
    link and opening hours must come from the owner.
4.  **Tracking credential delivery:** initial design displays a private
    credential after submission. Automated SMS/email delivery is not
    included unless a provider is separately selected.
5.  **Appointment re-review:** decide whether an Approved/Rejected
    request may be changed again by the admin. If yes, preserve every
    change in history.
6.  **Product deletion policy:** this document implements the stated
    rule: delete linked Pending and Rejected appointments, preserve
    Approved history with a null product reference.
7.  **Content editing:** decide whether FAQs and contact details are
    hardcoded initially or editable through the admin dashboard.
8.  **Retention period:** choose how long rejected/old appointment
    personal data is retained before deletion or anonymization.

Do not block the entire build on optional content-management decisions.
Use clearly identified placeholders for business information that has
not yet been supplied.

------------------------------------------------------------------------

# 21. Final architecture summary

``` text
Customer / Admin browser
        |
        v
React + Vite frontend (Render Static Site)
        |
        | HTTPS REST API
        v
Node.js + Express backend (Render Web Service)
        |
        +------ Supabase Auth
        |       Admin identity and session verification
        |
        +------ Supabase PostgreSQL
        |       Products, images metadata, appointments,
        |       status history, admin allowlist, audit logs
        |
        +------ Cloudinary
                Product image storage and delivery
```

**The core principle:** Antigravity is the development environment/AI
coding assistant, not a production infrastructure dependency. It
generates and edits the code. GitHub stores the source. Render runs the
application. Supabase stores relational data and handles admin identity.
Cloudinary stores and serves product photographs.

The finished product is a boutique catalogue and guest
appointment-request website with a secure single-admin management
dashboard---not an online shopping platform.

### Admin details:
the admin details are already pre decided in the code itself. so you can only have the option to login to admin page but not register. the admin button will only appear in the footer of the website. 
Admin details:
username: "sudha t s"
password: "IjboicOcEt5S6501"
phone number: 7892546347

so when 2fa , u call this phone number to generate otp and login
