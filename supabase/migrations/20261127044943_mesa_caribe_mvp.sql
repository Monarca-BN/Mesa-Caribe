create table public.mc_merchants (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 100),
  municipality text not null check (municipality in ('Barranquilla', 'Soledad')),
  neighborhood text not null default '',
  address text not null,
  kind text not null check (char_length(btrim(kind)) between 2 and 60),
  access text not null default 'Por confirmar',
  payment text not null default 'Por confirmar',
  is_published boolean not null default false
);

create table public.mc_merchant_members (
  merchant_id uuid not null references public.mc_merchants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (merchant_id, user_id)
);
create index mc_merchant_members_user_idx on public.mc_merchant_members(user_id);

create table public.mc_products (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.mc_merchants(id),
  name text not null check (char_length(btrim(name)) between 2 and 100),
  name_en text not null default '' check (char_length(name_en) <= 100),
  description text not null default '' check (char_length(description) <= 320),
  description_en text not null default '' check (char_length(description_en) <= 320),
  price_cop integer not null check (price_cop between 0 and 1000000),
  hours_text text not null check (char_length(btrim(hours_text)) between 2 and 100),
  status text not null default 'paused' check (status in ('available', 'sold_out', 'paused')),
  weekend_date date,
  weekend_days text,
  photo_key text check (photo_key in ('arepa', 'butifarra', 'chicharron')),
  updated_at timestamptz not null default now(),
  check (
    (weekend_date is null and weekend_days is null)
    or (weekend_date is not null and weekend_days is not null
        and extract(isodow from weekend_date) = 6 and weekend_days in ('sat', 'sun', 'both'))
  )
);
create index mc_products_merchant_idx on public.mc_products(merchant_id);
create index mc_products_weekend_idx on public.mc_products(weekend_date) where status = 'available';

create table public.mc_routes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  geography text not null,
  duration text not null,
  summary text not null,
  steward text not null check (char_length(btrim(steward)) between 2 and 120),
  official_notice_url text check (official_notice_url like 'https://%'),
  reviewed_at timestamptz,
  is_published boolean not null default false
);

create table public.mc_route_stops (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.mc_routes(id) on delete cascade,
  position smallint not null check (position > 0),
  name text not null,
  address text not null,
  note text not null default '',
  unique (route_id, position)
);

create table public.mc_events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  starts_on date not null,
  municipality text not null check (municipality in ('Barranquilla', 'Soledad')),
  venue text not null,
  hours_text text not null,
  is_published boolean not null default false
);
create index mc_events_date_idx on public.mc_events(starts_on) where is_published;

create table public.mc_operators (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table public.mc_reports (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.mc_products(id),
  route_id uuid references public.mc_routes(id),
  kind text not null,
  details text not null check (char_length(btrim(details)) between 5 and 360),
  status text not null default 'pending' check (status in ('pending', 'in_review', 'resolved')),
  assigned_role text not null check (char_length(btrim(assigned_role)) between 2 and 120),
  created_at timestamptz not null default now(),
  first_response_at timestamptz,
  resolved_at timestamptz,
  resolution_note text check (char_length(btrim(resolution_note)) between 5 and 360),
  check ((status = 'resolved') = (resolution_note is not null)),
  check (
    (product_id is not null and route_id is null and kind in ('horario', 'precio', 'disponibilidad', 'dirección', 'acceso'))
    or (route_id is not null and product_id is null and kind = 'residuos')
  )
);
create index mc_reports_product_idx on public.mc_reports(product_id, created_at desc);
create index mc_reports_route_idx on public.mc_reports(route_id, created_at desc);

create function public.mc_set_product_timestamp() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;

create trigger mc_products_edited before update on public.mc_products
for each row execute function public.mc_set_product_timestamp();

create function public.mc_set_report_timestamp() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status = new.status then
    return new;
  end if;
  if (old.status = 'pending' and new.status not in ('in_review', 'resolved'))
     or (old.status = 'in_review' and new.status <> 'resolved')
     or old.status = 'resolved' then
    raise exception 'Transición de reporte no permitida';
  end if;
  new.first_response_at := coalesce(old.first_response_at, clock_timestamp());
  if new.status = 'resolved' then
    new.resolved_at := clock_timestamp();
  end if;
  return new;
end;
$$;

create trigger mc_reports_reviewed before update on public.mc_reports
for each row execute function public.mc_set_report_timestamp();

alter table public.mc_merchants enable row level security;
alter table public.mc_merchant_members enable row level security;
alter table public.mc_products enable row level security;
alter table public.mc_routes enable row level security;
alter table public.mc_route_stops enable row level security;
alter table public.mc_events enable row level security;
alter table public.mc_operators enable row level security;
alter table public.mc_reports enable row level security;

revoke all on public.mc_merchants, public.mc_merchant_members, public.mc_products, public.mc_routes,
  public.mc_route_stops, public.mc_events, public.mc_operators, public.mc_reports from public, anon, authenticated;
grant select on public.mc_merchants, public.mc_products, public.mc_routes,
  public.mc_route_stops, public.mc_events to anon, authenticated;
grant select on public.mc_merchant_members, public.mc_operators, public.mc_reports to authenticated;
grant insert (merchant_id, name, name_en, description, description_en, price_cop, hours_text, status, weekend_date, weekend_days)
  on public.mc_products to authenticated;
grant update (name, name_en, description, description_en, price_cop, hours_text, status, weekend_date, weekend_days)
  on public.mc_products to authenticated;
grant update (status, resolution_note) on public.mc_reports to authenticated;

create policy mc_members_read_own on public.mc_merchant_members
for select to authenticated using (user_id = (select auth.uid()));

create policy mc_merchants_public on public.mc_merchants
for select to anon, authenticated using (is_published);
create policy mc_merchants_member on public.mc_merchants
for select to authenticated using (
  exists (select 1 from public.mc_merchant_members member where member.merchant_id = id
          and member.user_id = (select auth.uid()))
);

create policy mc_products_public on public.mc_products
for select to anon, authenticated using (
  status <> 'paused' and exists (
    select 1 from public.mc_merchants merchant where merchant.id = merchant_id and merchant.is_published
  )
);
create policy mc_products_member_read on public.mc_products
for select to authenticated using (
  exists (select 1 from public.mc_merchant_members member where member.merchant_id = mc_products.merchant_id
          and member.user_id = (select auth.uid()))
);
create policy mc_products_member_insert on public.mc_products
for insert to authenticated with check (
  exists (select 1 from public.mc_merchant_members member where member.merchant_id = mc_products.merchant_id
          and member.user_id = (select auth.uid()))
);
create policy mc_products_member_update on public.mc_products
for update to authenticated using (
  exists (select 1 from public.mc_merchant_members member where member.merchant_id = mc_products.merchant_id
          and member.user_id = (select auth.uid()))
) with check (
  exists (select 1 from public.mc_merchant_members member where member.merchant_id = mc_products.merchant_id
          and member.user_id = (select auth.uid()))
);

create policy mc_routes_public on public.mc_routes
for select to anon, authenticated using (is_published);
create policy mc_route_stops_public on public.mc_route_stops
for select to anon, authenticated using (
  exists (select 1 from public.mc_routes route where route.id = route_id and route.is_published)
);
create policy mc_events_public on public.mc_events
for select to anon, authenticated using (is_published);

create policy mc_operators_read_own on public.mc_operators
for select to authenticated using (user_id = (select auth.uid()));
create policy mc_reports_operator_read on public.mc_reports
for select to authenticated using (
  exists (select 1 from public.mc_operators operator where operator.user_id = (select auth.uid()))
);
create policy mc_reports_operator_update on public.mc_reports
for update to authenticated using (
  exists (select 1 from public.mc_operators operator where operator.user_id = (select auth.uid()))
) with check (
  exists (select 1 from public.mc_operators operator where operator.user_id = (select auth.uid()))
);

-- Keep the privileged report operations outside the schemas exposed by PostgREST.
create schema mesa_caribe_private;
revoke all on schema mesa_caribe_private from public, anon, authenticated;
grant usage on schema mesa_caribe_private to anon, authenticated;

-- Guests can submit a report. Only the operator can read the submitted text.
create function mesa_caribe_private.submit_report(p_product_id uuid, p_route_id uuid, p_kind text, p_details text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  report_id uuid;
  responsible text;
  note text := btrim(p_details);
begin
  if current_setting('role', true) is distinct from 'anon' and (select auth.uid()) is null then
    raise exception 'Se requiere una sesión válida' using errcode = '42501';
  end if;
  if note is null or char_length(note) not between 5 and 360 then
    raise exception 'El reporte debe tener entre 5 y 360 caracteres';
  end if;
  if p_product_id is not null and p_route_id is null and
     p_kind in ('horario', 'precio', 'disponibilidad', 'dirección', 'acceso') then
    select 'Equipo de verificación' into responsible
    from public.mc_products product join public.mc_merchants merchant on merchant.id = product.merchant_id
    where product.id = p_product_id and product.status <> 'paused' and merchant.is_published;
  elsif p_route_id is not null and p_product_id is null and p_kind = 'residuos' then
    select route.steward into responsible
    from public.mc_routes route where route.id = p_route_id and route.is_published;
  end if;
  if responsible is null then
    raise exception 'La ficha o ruta ya no está disponible';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(coalesce(p_product_id, p_route_id)::text, 0));
  if (select count(*) from public.mc_reports report
      where ((p_product_id is not null and report.product_id = p_product_id)
        or (p_route_id is not null and report.route_id = p_route_id))
        and report.created_at > now() - interval '1 minute') >= 12 then
    raise exception 'Hay varios reportes recientes. Intenta nuevamente en un minuto.';
  end if;
  insert into public.mc_reports(product_id, route_id, kind, details, assigned_role)
  values (p_product_id, p_route_id, p_kind, note, responsible)
  returning id into report_id;
  return report_id;
end;
$$;

create function mesa_caribe_private.track_report(p_report_id uuid)
returns table (
  id uuid, status text, assigned_role text, created_at timestamptz,
  first_response_at timestamptz, resolved_at timestamptz
) language sql stable security definer set search_path = '' as $$
  select r.id, r.status, r.assigned_role, r.created_at, r.first_response_at, r.resolved_at
  from public.mc_reports r
  where r.id = p_report_id
    and (current_setting('role', true) = 'anon' or (select auth.uid()) is not null)
$$;

create function public.mc_submit_report(p_product_id uuid, p_route_id uuid, p_kind text, p_details text)
returns uuid language sql security invoker set search_path = '' as $$
  select mesa_caribe_private.submit_report(p_product_id, p_route_id, p_kind, p_details)
$$;

create function public.mc_track_report(p_report_id uuid)
returns table (
  id uuid, status text, assigned_role text, created_at timestamptz,
  first_response_at timestamptz, resolved_at timestamptz
) language sql stable security invoker set search_path = '' as $$
  select * from mesa_caribe_private.track_report(p_report_id)
$$;

revoke all on function public.mc_set_product_timestamp(), public.mc_set_report_timestamp() from public, anon, authenticated;
revoke all on function mesa_caribe_private.submit_report(uuid, uuid, text, text),
  mesa_caribe_private.track_report(uuid) from public, anon, authenticated;
grant execute on function mesa_caribe_private.submit_report(uuid, uuid, text, text),
  mesa_caribe_private.track_report(uuid) to anon, authenticated;
revoke all on function public.mc_submit_report(uuid, uuid, text, text),
  public.mc_track_report(uuid) from public, anon, authenticated;
grant execute on function public.mc_submit_report(uuid, uuid, text, text),
  public.mc_track_report(uuid) to anon, authenticated;
