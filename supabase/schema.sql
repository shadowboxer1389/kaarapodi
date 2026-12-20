-- Run this once in Supabase: SQL Editor > New query > paste > Run
create extension if not exists "pgcrypto";

create table categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('food','podi')),
  sort_order int not null default 0,
  unique (name, type)
);

create table products (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('food','podi')),
  category_id uuid references categories(id) on delete set null,
  name text not null,
  description text not null default '',
  ingredients text not null default '',
  price_inr numeric(10,2) not null check (price_inr >= 0),
  image_url text,
  is_available boolean not null default true,
  is_featured boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- Podi pack sizes (e.g. 100g / 250g). Food items normally have none.
create table product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  label text not null,
  price_inr numeric(10,2) not null check (price_inr >= 0),
  is_available boolean not null default true
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  customer_name text not null,
  phone text not null,
  email text,
  address text not null,
  notes text,
  fulfilment text not null check (fulfilment in ('pickup','delivery')),
  payment_method text not null check (payment_method in ('upi_manual','cod')),
  status text not null default 'pending'
    check (status in ('pending','confirmed','preparing','ready','completed','cancelled')),
  total_inr numeric(10,2) not null,
  created_at timestamptz not null default now()
);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  name text not null,
  variant_label text,
  unit_price_inr numeric(10,2) not null,
  quantity int not null check (quantity > 0)
);

create table settings (
  id int primary key default 1 check (id = 1),
  business_name text not null default 'Karapodi',
  tagline text not null default 'Your tagline goes here.',
  announcement text not null default '',
  operating_days int[] not null default '{6,0}',   -- 0=Sun ... 6=Sat
  open_time time not null default '09:00',
  close_time time not null default '20:00',
  timezone text not null default 'Asia/Kolkata',
  ordering_enabled boolean not null default true,
  contact_phone text not null default '',
  contact_email text not null default '',
  contact_address text not null default '',
  instagram text not null default '',
  whatsapp text not null default '',
  upi_enabled boolean not null default false,
  upi_id text not null default '',
  cod_enabled boolean not null default true
);
insert into settings (id) values (1);

-- Lock the tables: only the server (service role key) may touch them.
alter table categories enable row level security;
alter table products enable row level security;
alter table product_variants enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table settings enable row level security;

-- Public bucket for product images (uploads go through the server only)
insert into storage.buckets (id, name, public) values ('product-images','product-images', true)
on conflict (id) do nothing;
