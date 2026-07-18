create extension if not exists pg_trgm;

create table clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  lat double precision,
  lng double precision,
  phone text,
  email text,
  status text not null default 'active', -- active | inactive
  created_at timestamptz not null default now()
);

create table equipment (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  type text not null, -- router | wifi | camera | software | other
  model text not null,
  version text,
  ip_address text,
  install_date date not null default current_date,
  status text not null default 'active', -- active | removed
  notes text,
  updated_at timestamptz not null default now()
);

create table visits (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  date date not null default current_date,
  total_amount numeric(12,2) not null default 0,
  payment_method text, -- cash | sinpe | transfer | card | none
  notes text,
  created_at timestamptz not null default now()
);

create table visit_items (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references visits(id) on delete cascade,
  equipment_id uuid references equipment(id), -- null when action_type = 'install' at insert time
  action_type text not null, -- install | update | maintenance | removal
  old_value text, -- e.g. 'Wifi 5.0' (only for 'update')
  new_value text, -- e.g. 'Wifi 6.0' (only for 'update' / 'install')
  notes text,
  created_at timestamptz not null default now()
);

create table transactions (
  id uuid primary key default gen_random_uuid(),
  type text not null, -- income | expense
  amount numeric(12,2) not null,
  date date not null default current_date,
  client_id uuid references clients(id),
  visit_id uuid references visits(id), -- null for standalone expenses (gas, tools, etc.)
  category text, -- install | maintenance | equipment_purchase | fuel | other
  description text,
  invoiced boolean not null default false, -- factura issued?
  invoice_amount numeric(12,2), -- amount actually invoiced, if different from total
  created_at timestamptz not null default now()
);

-- helpful indexes
create index on clients using gin (name gin_trgm_ops); -- requires pg_trgm extension, for the search bar
create index on equipment (client_id) where status = 'active';
create index on visits (client_id);
create index on transactions (date);
create index on transactions (client_id);
