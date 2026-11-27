export type ReferenceDish = {
  id: number;
  name: string;
  en: string;
  business: string;
  city: string;
  price: number;
  hours: string;
  barrio: string;
  distance: string;
  color: string;
  available: string;
  access: string;
  payment: string;
  image: string;
  businessType: 'Comercio informal' | 'Restaurante tradicional' | 'Cocina familiar';
};

export const referenceDishes: ReferenceDish[] = [
  { id: 1, name: 'Arroz de lisa', en: 'Mullet rice', business: 'El Pescadito', city: 'Barranquilla', price: 28000, hours: '11:00–15:00', barrio: 'Barrio Abajo', distance: '1,2 km', color: '#16AEE8', available: 'Disponible hoy', access: 'Acceso con rampa', payment: 'Efectivo · Nequi', image: '/dishes/real/arroz-lisa-real.jpg', businessType: 'Restaurante tradicional' },
  { id: 2, name: 'Butifarra soledeña', en: 'Soledad-style sausage', business: 'La Soledeña', city: 'Soledad', price: 12000, hours: '07:00–12:00', barrio: 'Centro de Soledad', distance: '8,4 km', color: '#F6B800', available: 'Disponible hoy', access: 'Entrada sin escalones', payment: 'Efectivo', image: '/dishes/real/butifarra-real.jpg', businessType: 'Comercio informal' },
  { id: 3, name: 'Arepa de huevo', en: 'Egg-stuffed arepa', business: 'Arepera del Mercado', city: 'Barranquilla', price: 6000, hours: '06:00–10:00', barrio: 'Centro', distance: '2,6 km', color: '#54C936', available: 'Hasta agotar', access: 'Acceso con rampa', payment: 'Efectivo · Daviplata', image: '/dishes/real/arepa-huevo-real.jpg', businessType: 'Comercio informal' },
  { id: 4, name: 'Pescado frito', en: 'Fried fish', business: 'La Brisa', city: 'Puerto Colombia', price: 32000, hours: '12:00–16:00', barrio: 'Pradomar', distance: '14 km', color: '#D72645', available: 'Disponible hoy', access: 'Acceso con silla de ruedas', payment: 'Efectivo · Tarjeta', image: '/dishes/real/pescado-frito-real.jpg', businessType: 'Restaurante tradicional' },
  { id: 5, name: 'Sancocho de guandú', en: 'Pigeon pea stew', business: 'Fogón de Minga', city: 'Sabanalarga', price: 24000, hours: '11:30–15:30', barrio: 'Centro', distance: '41 km', color: '#0F766E', available: 'Fines de semana', access: 'Entrada sin escalones', payment: 'Efectivo · Nequi', image: '/dishes/real/sancocho-guandu-real.jpg', businessType: 'Cocina familiar' },
  { id: 6, name: 'Pastel de arroz', en: 'Caribbean rice tamale', business: 'Pasteles Doña Elda', city: 'Baranoa', price: 18000, hours: '08:00–13:00', barrio: 'La Candelaria', distance: '29 km', color: '#EA580C', available: 'Por encargo', access: 'Atención en primer piso', payment: 'Efectivo', image: '/dishes/real/pastel-arroz-real.jpg', businessType: 'Cocina familiar' },
  { id: 7, name: 'Bollo de yuca con suero', en: 'Cassava roll with whey', business: 'Puesto de Carmen', city: 'Malambo', price: 8000, hours: '06:00–11:00', barrio: 'El Concorde', distance: '16 km', color: '#F6B800', available: 'Hasta agotar', access: 'Puesto a nivel de calle', payment: 'Efectivo', image: '/dishes/real/bollo-yuca.jpg', businessType: 'Comercio informal' },
  { id: 8, name: 'Mojarra en cabrito', en: 'Wrapped mojarra fish', business: 'Sabores del Río', city: 'Santo Tomás', price: 30000, hours: '11:00–16:00', barrio: 'El Carmen', distance: '31 km', color: '#16AEE8', available: 'Disponible hoy', access: 'Entrada sin escalones', payment: 'Efectivo · Nequi', image: '/dishes/real/mojarra-real.jpg', businessType: 'Restaurante tradicional' },
  { id: 9, name: 'Chicharrón con yuca', en: 'Pork belly with cassava', business: 'Kiosco La Esquina', city: 'Galapa', price: 16000, hours: '09:00–14:00', barrio: 'Centro', distance: '21 km', color: '#D72645', available: 'Disponible hoy', access: 'Puesto a nivel de calle', payment: 'Efectivo', image: '/dishes/real/chicharron.jpg', businessType: 'Comercio informal' },
  { id: 10, name: 'Arroz de coco y bocachico', en: 'Coconut rice and fish', business: 'Casa Marina', city: 'Palmar de Varela', price: 27000, hours: '11:00–15:00', barrio: 'La Rivera', distance: '36 km', color: '#54C936', available: 'Disponible hoy', access: 'Entrada sin escalones', payment: 'Efectivo · Daviplata', image: '/dishes/real/arroz-coco-real.jpg', businessType: 'Cocina familiar' },
];

const extraDish = (id: number, name: string, en: string, business: string, city: string, price: number, image: string, type: ReferenceDish['businessType'] = 'Comercio informal'): ReferenceDish => ({
  id, name, en, business, city, price, image, businessType: type,
  hours: id % 3 === 0 ? '16:00–23:00' : id % 2 === 0 ? '07:00–12:00' : '09:00–18:00',
  barrio: id % 2 === 0 ? 'Plaza principal' : 'Centro',
  distance: `${(id % 9) + 1},${id % 8} km`,
  color: ['#16AEE8','#F6B800','#54C936','#D72645','#0F766E','#EA580C'][id % 6],
  available: 'Disponible hoy', access: 'Atención a nivel de calle', payment: 'Efectivo · Nequi',
});

referenceDishes.push(
  extraDish(11, 'Pan de queso con chicha de arroz', 'Cheese bread with rice chicha', 'Carrito de Yiya', 'Barranquilla', 500, '/dishes/real/pan-queso.jpg'),
  extraDish(12, 'Chicharrón con yuca', 'Pork belly with cassava', 'Fritanga El Bordillo', 'Soledad', 14000, '/dishes/real/chicharron.jpg'),
  extraDish(13, 'Deditos de queso', 'Cheese fingers', 'La Ventanita de Ana', 'Barranquilla', 3000, '/dishes/real/deditos-queso.jpg'),
  extraDish(14, 'Carimañola', 'Cassava meat roll', 'Fritos Doña Nena', 'Barranquilla', 3500, '/dishes/real/carimanola.jpg'),
  extraDish(15, 'Sancocho de mondongo', 'Tripe stew', 'Fogón de la 20', 'Soledad', 22000, '/dishes/real/mondongo.jpg', 'Cocina familiar'),
  extraDish(16, 'Mote de queso', 'Yam and cheese soup', 'Sazón de Mery', 'Sabanalarga', 20000, '/dishes/real/mote-queso.jpg', 'Cocina familiar'),
  extraDish(17, 'Bollo de mazorca con queso costeño', 'Corn roll with coastal cheese', 'Bollos La Mona', 'Baranoa', 6000, '/dishes/real/bollo-mazorca.jpg'),
  extraDish(19, 'Jugo de corozo', 'Corozo palm juice', 'Jugos La 30', 'Barranquilla', 5000, '/dishes/real/jugo-corozo.jpg'),
  extraDish(20, 'Jugo de zapote', 'Sapote juice', 'Frutas de Lucy', 'Galapa', 6000, '/dishes/real/jugo-zapote.jpg'),
  extraDish(21, 'Jugo de níspero', 'Sapodilla juice', 'Refrescos La Plaza', 'Santo Tomás', 6000, '/dishes/real/jugo-nispero-real.jpg'),
  extraDish(22, 'Jugo de tamarindo', 'Tamarind juice', 'El Vaso Frío', 'Soledad', 4500, '/dishes/real/jugo-tamarindo.jpg'),
  extraDish(23, 'Agua de panela con limón', 'Panela water with lime', 'Carreta El Refresco', 'Malambo', 3000, '/dishes/real/agua-panela-nueva.png'),
  extraDish(24, 'Enyucado', 'Cassava and coconut cake', 'Dulces de Pabla', 'Puerto Colombia', 5000, '/dishes/real/enyucado.jpg', 'Cocina familiar'),
  extraDish(25, 'Cocadas', 'Coconut sweets', 'Cocadas de Maritza', 'Puerto Colombia', 4000, '/dishes/real/cocadas.png'),
  extraDish(26, 'Bolitas de tamarindo', 'Tamarind candy balls', 'Dulcería La Abuela', 'Sabanalarga', 2500, '/dishes/real/bolitas-tamarindo.jpg'),
  extraDish(27, 'Caballito de papaya', 'Papaya preserve', 'Dulces de Luruaco', 'Luruaco', 4000, '/dishes/real/caballito.jpg', 'Cocina familiar'),
  extraDish(28, 'Alegría de ajonjolí', 'Sesame candy', 'Portal de Sabores', 'Ponedera', 3000, '/dishes/real/ajonjoli.jpg'),
  extraDish(29, 'Chepacorina', 'Traditional butter cookie', 'Horno de Chepa', 'Sabanalarga', 3000, '/dishes/real/chepacorina.jpg', 'Cocina familiar'),
  extraDish(30, 'Panocha', 'Panela sweet', 'Dulces de la 8', 'Campo de la Cruz', 3500, '/dishes/real/panocha.jpg'),
  extraDish(31, 'Chuzo de carne', 'Beef skewer', 'Chuzos El Paisa', 'Barranquilla', 12000, '/dishes/real/chuzo-carne-nuevo.png'),
  extraDish(32, 'Chuzo de pollo', 'Chicken skewer', 'Esquina del Chuzo', 'Soledad', 11000, '/dishes/real/chuzo-pollo.jpg'),
  extraDish(33, 'Salvajada especial', 'Loaded fruit and ice cream dessert', 'Frutera La Nevada', 'Barranquilla', 35000, '/dishes/real/salvajada-loaded.png'),
  extraDish(34, 'Salchipapa monstruosa', 'Caribbean loaded fries', 'El Rey de la Salchipapa', 'Barranquilla', 28000, '/dishes/real/salchipapa-loaded.png'),
  extraDish(35, 'Chuzo desgranado', 'Loaded chicken and fries', 'Desgranados La 72', 'Barranquilla', 22000, '/dishes/real/chuzo-desgranado-nuevo.png'),
  extraDish(36, 'Jugo de mango', 'Mango juice', 'Jugos La Esquina', 'Barranquilla', 6000, '/dishes/real/jugo-mango.jpg'),
  extraDish(37, 'Mango biche con sal, pimienta y limón', 'Green mango with salt, pepper and lime', 'Carreta de Toño', 'Soledad', 5000, '/dishes/real/mango-biche.jpg'),
  extraDish(38, 'Salpicón de pescado · sopa costeña', 'Caribbean fish soup', 'Cocina Mar y Río', 'Barranquilla', 18000, '/dishes/real/salpicon-pescado-sopa.jpg', 'Cocina familiar'),
  extraDish(39, 'Salpicón de frutas', 'Colombian fruit drink', 'Carretilla El Oasis', 'Barranquilla', 7000, '/dishes/real/salpicon-bebida.jpg'),
);

export const referenceRoutes = [
    { title:'Sabores de Barrio Abajo', city:'Barranquilla', time:'2 h 15 min', stops:'4 paradas', dish:referenceDishes[0], color:'#16AEE8' },
    { title:'La tradición soledeña', city:'Soledad', time:'1 h 40 min', stops:'3 paradas', dish:referenceDishes[1], color:'#F6B800' },
    { title:'Fogones del centro', city:'Sabanalarga', time:'2 h', stops:'4 paradas', dish:referenceDishes[4], color:'#54C936' },
    { title:'Costa, río y pescado', city:'Puerto Colombia', time:'2 h 30 min', stops:'3 paradas', dish:referenceDishes[3], color:'#D72645' },
    { title:'Bollos y fogones de Baranoa', city:'Baranoa', time:'1 h 50 min', stops:'4 paradas', dish:referenceDishes[16], color:'#EA580C' },
    { title:'Fritos al caer la tarde', city:'Malambo', time:'1 h 30 min', stops:'5 paradas', dish:referenceDishes[13], color:'#202A64' },
    { title:'Dulces de carretera', city:'Sabanalarga · Luruaco', time:'3 h', stops:'5 paradas', dish:referenceDishes[26], color:'#D72645' },
    { title:'El corredor del chuzo', city:'Barranquilla · Soledad', time:'2 h', stops:'4 paradas', dish:referenceDishes[30], color:'#0F766E' },
    { title:'Jugos de plaza y mercado', city:'Santo Tomás · Galapa', time:'2 h 20 min', stops:'5 paradas', dish:referenceDishes[20], color:'#F6B800' },
    { title:'Noche de fritos y salchipapa', city:'Barranquilla', time:'2 h 45 min', stops:'4 paradas', dish:referenceDishes[32], color:'#16AEE8' },
  ];
