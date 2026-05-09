create extension if not exists pgcrypto;

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  brand text not null,
  category text not null check (category in ('Fashion', 'Beauty', 'Accessories', 'Wellness')),
  price numeric(10, 2) not null,
  commission_rate numeric(5, 2) not null,
  affiliate_url text not null,
  image_url text not null,
  tags text[] not null default '{}',
  featured boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists partner_applications (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  platform text not null,
  niche text not null,
  audience_size integer not null default 0,
  message text,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  style_interest text not null,
  source text not null default 'website',
  created_at timestamptz not null default now()
);

create table if not exists click_events (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references products(id) on delete set null,
  campaign text not null default 'website',
  referrer text,
  created_at timestamptz not null default now()
);

create table if not exists brand_inquiries (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  contact_name text not null,
  email text not null,
  category text not null,
  budget text,
  goals text not null,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

insert into products (name, brand, category, price, commission_rate, affiliate_url, image_url, tags, featured)
values
  ('Silk-Blend Slip Dress', 'Maison Aurelia', 'Fashion', 148.00, 12.50, 'https://example.com/affiliate/slip-dress', 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80', array['evening', 'minimal', 'silk'], true),
  ('Glass Skin Serum', 'Luma Theory', 'Beauty', 64.00, 18.00, 'https://example.com/affiliate/glass-skin-serum', 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=900&q=80', array['serum', 'glow', 'skincare'], true),
  ('Sculpted Gold Hoops', 'Atelier Nori', 'Accessories', 86.00, 15.00, 'https://example.com/affiliate/gold-hoops', 'https://images.unsplash.com/photo-1535632787350-4e68ef0ac584?auto=format&fit=crop&w=900&q=80', array['jewelry', 'gold', 'editorial'], false),
  ('Cashmere Rib Cardigan', 'Northline Studio', 'Fashion', 220.00, 10.00, 'https://example.com/affiliate/cashmere-cardigan', 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80', array['cashmere', 'layering', 'capsule'], true),
  ('Rose Clay Lip Tint', 'Velvet Lab', 'Beauty', 28.00, 20.00, 'https://example.com/affiliate/lip-tint', 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=80', array['makeup', 'lip', 'clean'], false)
on conflict do nothing;
