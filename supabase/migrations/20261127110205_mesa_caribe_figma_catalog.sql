alter table public.mc_merchants
  drop constraint mc_merchants_municipality_check,
  add constraint mc_merchants_municipality_check check (char_length(btrim(municipality)) between 2 and 80),
  add column is_example boolean not null default false,
  add column latitude numeric(9, 6) check (latitude between -90 and 90),
  add column longitude numeric(9, 6) check (longitude between -180 and 180),
  add constraint mc_merchant_coordinates_pair_check check ((latitude is null) = (longitude is null));

alter table public.mc_events
  drop constraint mc_events_municipality_check,
  add constraint mc_events_municipality_check check (char_length(btrim(municipality)) between 2 and 80);

alter table public.mc_products
  add column photo_path text check (photo_path ~ '^/dishes/[a-zA-Z0-9/_-]+\.(png|jpe?g|webp)$'),
  add column catalog_position smallint unique check (catalog_position > 0);

alter table public.mc_routes
  add column is_example boolean not null default false,
  add column featured_product_id uuid references public.mc_products(id) on delete set null,
  add column catalog_position smallint unique check (catalog_position > 0),
  add column stop_count_hint smallint check (stop_count_hint > 0);

create index mc_routes_product_idx on public.mc_routes(featured_product_id) where featured_product_id is not null;
-- Imported from the user's Figma Make export. All entries are labeled as examples.
with source_dishes as (
  select * from jsonb_to_recordset($catalog$
[
  {
    "position": 1,
    "name": "Arroz de lisa",
    "name_en": "Mullet rice",
    "business": "El Pescadito",
    "municipality": "Barranquilla",
    "neighborhood": "Barrio Abajo",
    "kind": "Restaurante tradicional",
    "access": "Acceso con rampa",
    "payment": "Efectivo · Nequi",
    "price": 28000,
    "hours": "11:00–15:00",
    "photo": "/dishes/real/arroz-lisa-real.jpg"
  },
  {
    "position": 2,
    "name": "Butifarra soledeña",
    "name_en": "Soledad-style sausage",
    "business": "La Soledeña",
    "municipality": "Soledad",
    "neighborhood": "Centro de Soledad",
    "kind": "Comercio informal",
    "access": "Entrada sin escalones",
    "payment": "Efectivo",
    "price": 12000,
    "hours": "07:00–12:00",
    "photo": "/dishes/real/butifarra-real.jpg"
  },
  {
    "position": 3,
    "name": "Arepa de huevo",
    "name_en": "Egg-stuffed arepa",
    "business": "Arepera del Mercado",
    "municipality": "Barranquilla",
    "neighborhood": "Centro",
    "kind": "Comercio informal",
    "access": "Acceso con rampa",
    "payment": "Efectivo · Daviplata",
    "price": 6000,
    "hours": "06:00–10:00",
    "photo": "/dishes/real/arepa-huevo-real.jpg"
  },
  {
    "position": 4,
    "name": "Pescado frito",
    "name_en": "Fried fish",
    "business": "La Brisa",
    "municipality": "Puerto Colombia",
    "neighborhood": "Pradomar",
    "kind": "Restaurante tradicional",
    "access": "Acceso con silla de ruedas",
    "payment": "Efectivo · Tarjeta",
    "price": 32000,
    "hours": "12:00–16:00",
    "photo": "/dishes/real/pescado-frito-real.jpg"
  },
  {
    "position": 5,
    "name": "Sancocho de guandú",
    "name_en": "Pigeon pea stew",
    "business": "Fogón de Minga",
    "municipality": "Sabanalarga",
    "neighborhood": "Centro",
    "kind": "Cocina familiar",
    "access": "Entrada sin escalones",
    "payment": "Efectivo · Nequi",
    "price": 24000,
    "hours": "11:30–15:30",
    "photo": "/dishes/real/sancocho-guandu-real.jpg"
  },
  {
    "position": 6,
    "name": "Pastel de arroz",
    "name_en": "Caribbean rice tamale",
    "business": "Pasteles Doña Elda",
    "municipality": "Baranoa",
    "neighborhood": "La Candelaria",
    "kind": "Cocina familiar",
    "access": "Atención en primer piso",
    "payment": "Efectivo",
    "price": 18000,
    "hours": "08:00–13:00",
    "photo": "/dishes/real/pastel-arroz-real.jpg"
  },
  {
    "position": 7,
    "name": "Bollo de yuca con suero",
    "name_en": "Cassava roll with whey",
    "business": "Puesto de Carmen",
    "municipality": "Malambo",
    "neighborhood": "El Concorde",
    "kind": "Comercio informal",
    "access": "Puesto a nivel de calle",
    "payment": "Efectivo",
    "price": 8000,
    "hours": "06:00–11:00",
    "photo": "/dishes/real/bollo-yuca.jpg"
  },
  {
    "position": 8,
    "name": "Mojarra en cabrito",
    "name_en": "Wrapped mojarra fish",
    "business": "Sabores del Río",
    "municipality": "Santo Tomás",
    "neighborhood": "El Carmen",
    "kind": "Restaurante tradicional",
    "access": "Entrada sin escalones",
    "payment": "Efectivo · Nequi",
    "price": 30000,
    "hours": "11:00–16:00",
    "photo": "/dishes/real/mojarra-real.jpg"
  },
  {
    "position": 9,
    "name": "Chicharrón con yuca",
    "name_en": "Pork belly with cassava",
    "business": "Kiosco La Esquina",
    "municipality": "Galapa",
    "neighborhood": "Centro",
    "kind": "Comercio informal",
    "access": "Puesto a nivel de calle",
    "payment": "Efectivo",
    "price": 16000,
    "hours": "09:00–14:00",
    "photo": "/dishes/real/chicharron.jpg"
  },
  {
    "position": 10,
    "name": "Arroz de coco y bocachico",
    "name_en": "Coconut rice and fish",
    "business": "Casa Marina",
    "municipality": "Palmar de Varela",
    "neighborhood": "La Rivera",
    "kind": "Cocina familiar",
    "access": "Entrada sin escalones",
    "payment": "Efectivo · Daviplata",
    "price": 27000,
    "hours": "11:00–15:00",
    "photo": "/dishes/real/arroz-coco-real.jpg"
  },
  {
    "position": 11,
    "name": "Pan de queso con chicha de arroz",
    "name_en": "Cheese bread with rice chicha",
    "business": "Carrito de Yiya",
    "municipality": "Barranquilla",
    "neighborhood": "Centro",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 500,
    "hours": "09:00–18:00",
    "photo": "/dishes/real/pan-queso.jpg"
  },
  {
    "position": 12,
    "name": "Chicharrón con yuca",
    "name_en": "Pork belly with cassava",
    "business": "Fritanga El Bordillo",
    "municipality": "Soledad",
    "neighborhood": "Plaza principal",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 14000,
    "hours": "16:00–23:00",
    "photo": "/dishes/real/chicharron.jpg"
  },
  {
    "position": 13,
    "name": "Deditos de queso",
    "name_en": "Cheese fingers",
    "business": "La Ventanita de Ana",
    "municipality": "Barranquilla",
    "neighborhood": "Centro",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 3000,
    "hours": "09:00–18:00",
    "photo": "/dishes/real/deditos-queso.jpg"
  },
  {
    "position": 14,
    "name": "Carimañola",
    "name_en": "Cassava meat roll",
    "business": "Fritos Doña Nena",
    "municipality": "Barranquilla",
    "neighborhood": "Plaza principal",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 3500,
    "hours": "07:00–12:00",
    "photo": "/dishes/real/carimanola.jpg"
  },
  {
    "position": 15,
    "name": "Sancocho de mondongo",
    "name_en": "Tripe stew",
    "business": "Fogón de la 20",
    "municipality": "Soledad",
    "neighborhood": "Centro",
    "kind": "Cocina familiar",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 22000,
    "hours": "16:00–23:00",
    "photo": "/dishes/real/mondongo.jpg"
  },
  {
    "position": 16,
    "name": "Mote de queso",
    "name_en": "Yam and cheese soup",
    "business": "Sazón de Mery",
    "municipality": "Sabanalarga",
    "neighborhood": "Plaza principal",
    "kind": "Cocina familiar",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 20000,
    "hours": "07:00–12:00",
    "photo": "/dishes/real/mote-queso.jpg"
  },
  {
    "position": 17,
    "name": "Bollo de mazorca con queso costeño",
    "name_en": "Corn roll with coastal cheese",
    "business": "Bollos La Mona",
    "municipality": "Baranoa",
    "neighborhood": "Centro",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 6000,
    "hours": "09:00–18:00",
    "photo": "/dishes/real/bollo-mazorca.jpg"
  },
  {
    "position": 19,
    "name": "Jugo de corozo",
    "name_en": "Corozo palm juice",
    "business": "Jugos La 30",
    "municipality": "Barranquilla",
    "neighborhood": "Centro",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 5000,
    "hours": "09:00–18:00",
    "photo": "/dishes/real/jugo-corozo.jpg"
  },
  {
    "position": 20,
    "name": "Jugo de zapote",
    "name_en": "Sapote juice",
    "business": "Frutas de Lucy",
    "municipality": "Galapa",
    "neighborhood": "Plaza principal",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 6000,
    "hours": "07:00–12:00",
    "photo": "/dishes/real/jugo-zapote.jpg"
  },
  {
    "position": 21,
    "name": "Jugo de níspero",
    "name_en": "Sapodilla juice",
    "business": "Refrescos La Plaza",
    "municipality": "Santo Tomás",
    "neighborhood": "Centro",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 6000,
    "hours": "16:00–23:00",
    "photo": "/dishes/real/jugo-nispero-real.jpg"
  },
  {
    "position": 22,
    "name": "Jugo de tamarindo",
    "name_en": "Tamarind juice",
    "business": "El Vaso Frío",
    "municipality": "Soledad",
    "neighborhood": "Plaza principal",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 4500,
    "hours": "07:00–12:00",
    "photo": "/dishes/real/jugo-tamarindo.jpg"
  },
  {
    "position": 23,
    "name": "Agua de panela con limón",
    "name_en": "Panela water with lime",
    "business": "Carreta El Refresco",
    "municipality": "Malambo",
    "neighborhood": "Centro",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 3000,
    "hours": "09:00–18:00",
    "photo": "/dishes/real/agua-panela-nueva.png"
  },
  {
    "position": 24,
    "name": "Enyucado",
    "name_en": "Cassava and coconut cake",
    "business": "Dulces de Pabla",
    "municipality": "Puerto Colombia",
    "neighborhood": "Plaza principal",
    "kind": "Cocina familiar",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 5000,
    "hours": "16:00–23:00",
    "photo": "/dishes/real/enyucado.jpg"
  },
  {
    "position": 25,
    "name": "Cocadas",
    "name_en": "Coconut sweets",
    "business": "Cocadas de Maritza",
    "municipality": "Puerto Colombia",
    "neighborhood": "Centro",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 4000,
    "hours": "09:00–18:00",
    "photo": "/dishes/real/cocadas.png"
  },
  {
    "position": 26,
    "name": "Bolitas de tamarindo",
    "name_en": "Tamarind candy balls",
    "business": "Dulcería La Abuela",
    "municipality": "Sabanalarga",
    "neighborhood": "Plaza principal",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 2500,
    "hours": "07:00–12:00",
    "photo": "/dishes/real/bolitas-tamarindo.jpg"
  },
  {
    "position": 27,
    "name": "Caballito de papaya",
    "name_en": "Papaya preserve",
    "business": "Dulces de Luruaco",
    "municipality": "Luruaco",
    "neighborhood": "Centro",
    "kind": "Cocina familiar",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 4000,
    "hours": "16:00–23:00",
    "photo": "/dishes/real/caballito.jpg"
  },
  {
    "position": 28,
    "name": "Alegría de ajonjolí",
    "name_en": "Sesame candy",
    "business": "Portal de Sabores",
    "municipality": "Ponedera",
    "neighborhood": "Plaza principal",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 3000,
    "hours": "07:00–12:00",
    "photo": "/dishes/real/ajonjoli.jpg"
  },
  {
    "position": 29,
    "name": "Chepacorina",
    "name_en": "Traditional butter cookie",
    "business": "Horno de Chepa",
    "municipality": "Sabanalarga",
    "neighborhood": "Centro",
    "kind": "Cocina familiar",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 3000,
    "hours": "09:00–18:00",
    "photo": "/dishes/real/chepacorina.jpg"
  },
  {
    "position": 30,
    "name": "Panocha",
    "name_en": "Panela sweet",
    "business": "Dulces de la 8",
    "municipality": "Campo de la Cruz",
    "neighborhood": "Plaza principal",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 3500,
    "hours": "16:00–23:00",
    "photo": "/dishes/real/panocha.jpg"
  },
  {
    "position": 31,
    "name": "Chuzo de carne",
    "name_en": "Beef skewer",
    "business": "Chuzos El Paisa",
    "municipality": "Barranquilla",
    "neighborhood": "Centro",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 12000,
    "hours": "09:00–18:00",
    "photo": "/dishes/real/chuzo-carne-nuevo.png"
  },
  {
    "position": 32,
    "name": "Chuzo de pollo",
    "name_en": "Chicken skewer",
    "business": "Esquina del Chuzo",
    "municipality": "Soledad",
    "neighborhood": "Plaza principal",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 11000,
    "hours": "07:00–12:00",
    "photo": "/dishes/real/chuzo-pollo.jpg"
  },
  {
    "position": 33,
    "name": "Salvajada especial",
    "name_en": "Loaded fruit and ice cream dessert",
    "business": "Frutera La Nevada",
    "municipality": "Barranquilla",
    "neighborhood": "Centro",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 35000,
    "hours": "16:00–23:00",
    "photo": "/dishes/real/salvajada-loaded.png"
  },
  {
    "position": 34,
    "name": "Salchipapa monstruosa",
    "name_en": "Caribbean loaded fries",
    "business": "El Rey de la Salchipapa",
    "municipality": "Barranquilla",
    "neighborhood": "Plaza principal",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 28000,
    "hours": "07:00–12:00",
    "photo": "/dishes/real/salchipapa-loaded.png"
  },
  {
    "position": 35,
    "name": "Chuzo desgranado",
    "name_en": "Loaded chicken and fries",
    "business": "Desgranados La 72",
    "municipality": "Barranquilla",
    "neighborhood": "Centro",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 22000,
    "hours": "09:00–18:00",
    "photo": "/dishes/real/chuzo-desgranado-nuevo.png"
  },
  {
    "position": 36,
    "name": "Jugo de mango",
    "name_en": "Mango juice",
    "business": "Jugos La Esquina",
    "municipality": "Barranquilla",
    "neighborhood": "Plaza principal",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 6000,
    "hours": "16:00–23:00",
    "photo": "/dishes/real/jugo-mango.jpg"
  },
  {
    "position": 37,
    "name": "Mango biche con sal, pimienta y limón",
    "name_en": "Green mango with salt, pepper and lime",
    "business": "Carreta de Toño",
    "municipality": "Soledad",
    "neighborhood": "Centro",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 5000,
    "hours": "09:00–18:00",
    "photo": "/dishes/real/mango-biche.jpg"
  },
  {
    "position": 38,
    "name": "Salpicón de pescado · sopa costeña",
    "name_en": "Caribbean fish soup",
    "business": "Cocina Mar y Río",
    "municipality": "Barranquilla",
    "neighborhood": "Plaza principal",
    "kind": "Cocina familiar",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 18000,
    "hours": "07:00–12:00",
    "photo": "/dishes/real/salpicon-pescado-sopa.jpg"
  },
  {
    "position": 39,
    "name": "Salpicón de frutas",
    "name_en": "Colombian fruit drink",
    "business": "Carretilla El Oasis",
    "municipality": "Barranquilla",
    "neighborhood": "Centro",
    "kind": "Comercio informal",
    "access": "Atención a nivel de calle",
    "payment": "Efectivo · Nequi",
    "price": 7000,
    "hours": "16:00–23:00",
    "photo": "/dishes/real/salpicon-bebida.jpg"
  }
]
$catalog$::jsonb) as d(
    position smallint, name text, name_en text, business text, municipality text,
    neighborhood text, kind text, access text, payment text, price integer, hours text, photo text
  )
), source_routes as (
  select * from jsonb_to_recordset($routes$
[
  {
    "position": 1,
    "name": "Sabores de Barrio Abajo",
    "geography": "Barranquilla",
    "duration": "2 h 15 min",
    "count": 4,
    "product_position": 1
  },
  {
    "position": 2,
    "name": "La tradición soledeña",
    "geography": "Soledad",
    "duration": "1 h 40 min",
    "count": 3,
    "product_position": 2
  },
  {
    "position": 3,
    "name": "Fogones del centro",
    "geography": "Sabanalarga",
    "duration": "2 h",
    "count": 4,
    "product_position": 5
  },
  {
    "position": 4,
    "name": "Costa, río y pescado",
    "geography": "Puerto Colombia",
    "duration": "2 h 30 min",
    "count": 3,
    "product_position": 4
  },
  {
    "position": 5,
    "name": "Bollos y fogones de Baranoa",
    "geography": "Baranoa",
    "duration": "1 h 50 min",
    "count": 4,
    "product_position": 17
  },
  {
    "position": 6,
    "name": "Fritos al caer la tarde",
    "geography": "Malambo",
    "duration": "1 h 30 min",
    "count": 5,
    "product_position": 14
  },
  {
    "position": 7,
    "name": "Dulces de carretera",
    "geography": "Sabanalarga · Luruaco",
    "duration": "3 h",
    "count": 5,
    "product_position": 28
  },
  {
    "position": 8,
    "name": "El corredor del chuzo",
    "geography": "Barranquilla · Soledad",
    "duration": "2 h",
    "count": 4,
    "product_position": 32
  },
  {
    "position": 9,
    "name": "Jugos de plaza y mercado",
    "geography": "Santo Tomás · Galapa",
    "duration": "2 h 20 min",
    "count": 5,
    "product_position": 22
  },
  {
    "position": 10,
    "name": "Noche de fritos y salchipapa",
    "geography": "Barranquilla",
    "duration": "2 h 45 min",
    "count": 4,
    "product_position": 34
  }
]
$routes$::jsonb) as r(position smallint, name text, geography text, duration text, count smallint, product_position smallint)
), sample_merchants as (
  insert into public.mc_merchants
    (name, municipality, neighborhood, address, kind, access, payment, is_published, is_example)
  select business, municipality, neighborhood, concat_ws(', ', neighborhood, municipality), kind, access, payment, true, true
  from source_dishes
  returning id, name, municipality
), sample_products as (
  insert into public.mc_products
    (merchant_id, name, name_en, price_cop, hours_text, status, photo_path, catalog_position, updated_at)
  select m.id, d.name, d.name_en, d.price, d.hours, 'available', d.photo, d.position, '2026-11-24T13:00:00Z'
  from source_dishes d join sample_merchants m on m.name = d.business and m.municipality = d.municipality
  returning id, catalog_position
), sample_routes as (
  insert into public.mc_routes
    (name, geography, duration, summary, steward, is_published, is_example, featured_product_id, catalog_position, stop_count_hint)
  select r.name, r.geography, r.duration, 'Recorrido de ejemplo del prototipo.', 'Equipo de Rutas del Sabor',
    true, true, p.id, r.position, r.count
  from source_routes r join sample_products p on p.catalog_position = r.product_position
  returning id, catalog_position
)
insert into public.mc_route_stops (route_id, position, name, address, note)
select route.id, 1, d.business, concat_ws(', ', d.neighborhood, d.municipality), d.name
from sample_routes route join source_routes r on r.position = route.catalog_position
join source_dishes d on d.position = r.product_position;
