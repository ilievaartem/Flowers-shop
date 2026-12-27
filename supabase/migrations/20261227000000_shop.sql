-- Anthology flower shop: catalog, accounts, saved bouquets and orders.
-- Money is integer cents. Clients never send prices; place_order() works them out.

-- ---------------------------------------------------------------- catalog

create table public.products (
  id text primary key,
  slug text not null unique,
  name text not null,
  latin text not null default '',
  category text not null check (category in ('bouquets', 'bunches', 'dried', 'plants')),
  tagline text not null default '',
  description text not null default '',
  contains text[] not null default '{}',
  care text not null default '',
  colors text[] not null default '{}',
  occasions text[] not null default '{}',
  -- Bundled image key, or an object path in the product-images bucket.
  image text not null,
  is_new boolean not null default false,
  in_stock boolean not null default true,
  popularity integer not null default 0,
  added_on date not null default current_date
);

create table public.product_variants (
  id text primary key,
  product_id text not null references public.products (id) on delete cascade,
  label text not null,
  detail text not null default '',
  price_cents integer not null check (price_cents >= 0),
  position smallint not null default 0
);
create index product_variants_product_id_idx on public.product_variants (product_id);

create table public.stems (
  id text primary key,
  name text not null,
  latin text not null default '',
  kind text not null check (kind in ('focal', 'accent', 'filler', 'greenery', 'decor')),
  price_cents integer not null check (price_cents >= 0),
  meaning text not null default '',
  width double precision not null check (width > 0),
  attach_x double precision not null,
  attach_y double precision not null,
  stem_color text not null,
  position smallint not null default 0
);

create table public.bouquet_options (
  kind text not null check (kind in ('wrap', 'ribbon')),
  id text not null,
  name text not null,
  price_cents integer not null check (price_cents >= 0),
  primary key (kind, id)
);

-- --------------------------------------------------------------- accounts

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 80),
  phone text not null default '' check (char_length(phone) <= 20),
  address jsonb check (address is null or pg_column_size(address) < 2000),
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'name', ''), 80));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
create index favorites_product_id_idx on public.favorites (product_id);

create table public.saved_bouquets (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  design jsonb not null check (jsonb_typeof(design) = 'object' and pg_column_size(design) < 32000),
  updated_at timestamptz not null default now()
);
create index saved_bouquets_user_id_idx on public.saved_bouquets (user_id, updated_at desc);

-- ----------------------------------------------------------------- orders

create sequence public.order_number_seq start 104213;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  -- Sent by the client once per checkout; makes a retry return the first order.
  request_id uuid not null unique,
  number text not null unique default 'AN-' || nextval('public.order_number_seq'),
  user_id uuid references auth.users (id) on delete set null,
  status text not null default 'received'
    check (status in ('received', 'arranging', 'on-the-way', 'delivered', 'cancelled')),
  delivery jsonb not null,
  subtotal_cents integer not null default 0 check (subtotal_cents >= 0),
  delivery_cents integer not null default 0 check (delivery_cents >= 0),
  total_cents integer generated always as (subtotal_cents + delivery_cents) stored,
  created_at timestamptz not null default now()
);
create index orders_user_id_idx on public.orders (user_id, created_at desc);

-- Titles and prices are copied, so old orders survive catalog changes.
create table public.order_lines (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  title text not null,
  detail text not null,
  quantity integer not null check (quantity between 1 and 20),
  unit_cents integer not null check (unit_cents >= 0),
  image text,
  design jsonb
);
create index order_lines_order_id_idx on public.order_lines (order_id);

-- Mirrors deliveryPriceCents() in src/features/checkout/delivery.ts.
create function public.delivery_price_cents(p_method text, p_subtotal integer) returns integer
language sql immutable set search_path = '' as $$
  select case p_method
    when 'pickup' then 0
    when 'morning' then 1800
    when 'standard' then case when p_subtotal >= 12000 then 0 else 900 end
  end;
$$;

-- Mirrors priceBouquet() in src/features/builder/pricing.ts. Null means the design is not sellable.
create function public.bouquet_price_cents(p_design jsonb) returns integer
language plpgsql stable set search_path = '' as $$
declare
  v_count integer;
  v_known integer;
  v_blooms integer;
  v_stems integer;
  v_wrap integer;
  v_ribbon integer;
begin
  if jsonb_typeof(p_design -> 'items') is distinct from 'array' then
    return null;
  end if;
  select count(*), count(s.id), count(*) filter (where s.kind in ('focal', 'accent', 'filler')),
         coalesce(sum(s.price_cents), 0)
    into v_count, v_known, v_blooms, v_stems
    from jsonb_array_elements(p_design -> 'items') item
    left join public.stems s on s.id = item ->> 'stemId';
  if v_count > 40 or v_known <> v_count or v_blooms < 3 then
    return null;
  end if;
  select price_cents into v_wrap from public.bouquet_options
    where kind = 'wrap' and id = p_design ->> 'wrap';
  select price_cents into v_ribbon from public.bouquet_options
    where kind = 'ribbon' and id = p_design ->> 'ribbon';
  return v_stems + v_wrap + v_ribbon + 800; -- null if either option is unknown
end;
$$;

create function public.order_json(p_order_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', o.id,
    'number', o.number,
    'createdAt', o.created_at,
    'status', o.status,
    'subtotalCents', o.subtotal_cents,
    'deliveryCents', o.delivery_cents,
    'totalCents', o.total_cents,
    'delivery', o.delivery,
    'lines', coalesce((
      select jsonb_agg(jsonb_build_object(
        'title', l.title, 'detail', l.detail, 'quantity', l.quantity,
        'unitCents', l.unit_cents, 'image', l.image, 'design', l.design) order by l.id)
      from public.order_lines l where l.order_id = o.id), '[]'::jsonb))
  from public.orders o where o.id = p_order_id;
$$;

create function public.my_orders() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(public.order_json(o.id) order by o.created_at desc), '[]'::jsonb)
  from public.orders o where o.user_id = (select auth.uid());
$$;

create function public.place_order(p_request_id uuid, p_delivery jsonb, p_lines jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c_keys constant text[] := array['method', 'date', 'slot', 'contactName', 'email', 'phone',
    'recipientName', 'street', 'city', 'postcode', 'cardMessage', 'courierNote', 'payment'];
  v_user uuid := (select auth.uid());
  v_order_id uuid;
  v_owner uuid;
  v_delivery jsonb;
  v_method text := p_delivery ->> 'method';
  v_date date;
  v_line jsonb;
  v_quantity integer;
  v_unit integer;
  v_title text;
  v_detail text;
  v_image text;
  v_subtotal integer := 0;
begin
  select id, user_id into v_order_id, v_owner from public.orders where request_id = p_request_id;
  if found then
    if v_owner is distinct from v_user then
      raise exception 'forbidden';
    end if;
    return public.order_json(v_order_id);
  end if;

  if jsonb_typeof(p_lines) is distinct from 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'empty_order';
  end if;
  if jsonb_array_length(p_lines) > 50 then
    raise exception 'too_many_lines';
  end if;

  -- Keep known fields only, as text, at a sensible length.
  select jsonb_object_agg(k, left(coalesce(p_delivery ->> k, ''), 254)) into v_delivery
    from unnest(c_keys) k;
  if v_method is null or v_method not in ('standard', 'morning', 'pickup')
     or v_delivery ->> 'payment' not in ('card-on-delivery', 'cash-on-delivery')
     or trim(v_delivery ->> 'slot') = ''
     or trim(v_delivery ->> 'contactName') = ''
     or trim(v_delivery ->> 'phone') = ''
     or v_delivery ->> 'email' !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
     or (v_method <> 'pickup' and (trim(v_delivery ->> 'recipientName') = ''
         or trim(v_delivery ->> 'street') = '' or trim(v_delivery ->> 'city') = ''
         or trim(v_delivery ->> 'postcode') = '')) then
    raise exception 'invalid_delivery';
  end if;
  if v_delivery ->> 'date' !~ '^\d{4}-\d{2}-\d{2}$' then
    raise exception 'invalid_date';
  end if;
  v_date := (v_delivery ->> 'date')::date;
  if v_date < current_date or v_date > current_date + 30 or extract(dow from v_date) = 0 then
    raise exception 'invalid_date';
  end if;

  insert into public.orders (request_id, user_id, delivery)
    values (p_request_id, v_user, v_delivery) returning id into v_order_id;

  for v_line in select * from jsonb_array_elements(p_lines) loop
    v_quantity := (v_line ->> 'quantity')::integer;
    v_unit := null;
    v_image := null;
    if v_line ->> 'type' = 'product' then
      select v.price_cents, p.name, concat_ws(', ', v.label, nullif(v.detail, '')), p.image
        into v_unit, v_title, v_detail, v_image
        from public.product_variants v
        join public.products p on p.id = v.product_id
        where v.id = v_line ->> 'variant_id' and p.id = v_line ->> 'product_id' and p.in_stock;
    elsif v_line ->> 'type' = 'bouquet' and pg_column_size(v_line -> 'design') < 32000 then
      v_unit := public.bouquet_price_cents(v_line -> 'design');
      v_title := left(coalesce(nullif(v_line -> 'design' ->> 'name', ''), 'My bouquet'), 40);
      v_detail := 'Made by you, ' || jsonb_array_length(v_line -> 'design' -> 'items') || ' stems';
    end if;
    if v_unit is null then
      raise exception 'unavailable_item';
    end if;
    insert into public.order_lines (order_id, title, detail, quantity, unit_cents, image, design)
      values (v_order_id, v_title, v_detail, v_quantity, v_unit, v_image, v_line -> 'design');
    v_subtotal := v_subtotal + v_unit * v_quantity;
  end loop;

  update public.orders
    set subtotal_cents = v_subtotal,
        delivery_cents = public.delivery_price_cents(v_method, v_subtotal)
    where id = v_order_id;
  return public.order_json(v_order_id);
end;
$$;

-- ------------------------------------------------------ row level security

alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.stems enable row level security;
alter table public.bouquet_options enable row level security;
alter table public.profiles enable row level security;
alter table public.favorites enable row level security;
alter table public.saved_bouquets enable row level security;
alter table public.orders enable row level security;
alter table public.order_lines enable row level security;

create policy "catalog is public" on public.products for select using (true);
create policy "catalog is public" on public.product_variants for select using (true);
create policy "catalog is public" on public.stems for select using (true);
create policy "catalog is public" on public.bouquet_options for select using (true);

create policy "read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "update own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "own favorites" on public.favorites
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own bouquets" on public.saved_bouquets
  for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Orders are readable by their owner and written only by place_order().
create policy "read own orders" on public.orders
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "read own order lines" on public.order_lines
  for select to authenticated using (exists (
    select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));

-- ----------------------------------------------------------------- grants

revoke all on all tables in schema public from anon, authenticated;
grant select on public.products, public.product_variants, public.stems, public.bouquet_options
  to anon, authenticated;
grant select on public.profiles, public.orders, public.order_lines to authenticated;
grant update (name, phone, address) on public.profiles to authenticated;
grant select, insert, update, delete on public.favorites, public.saved_bouquets to authenticated;

-- order_json() reads any order, so it must never be callable from the API.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.place_order(uuid, jsonb, jsonb) to anon, authenticated;
grant execute on function public.my_orders() to authenticated;

-- ---------------------------------------------------------------- storage

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880,
        array['image/webp', 'image/jpeg', 'image/png', 'image/avif'])
on conflict (id) do nothing;
-- A public bucket serves files by URL. With no policies, only the service role can write.
