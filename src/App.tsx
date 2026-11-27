import { useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { demoMode, getCatalog, getReport, getReports, isOperator, observeSession, signOut, submitReport, updateReport } from './api';
import { SellerDashboard, SignInForm } from './dashboard';
import { directionsUrl, isOpenNow, toDish } from './catalog';
import type { Dish, Origin } from './catalog';
import { dateText, isWeekendOffer, reportIdValid, reportStatusText, safeNotice, upcomingWeekend, updatedText } from './model';
import type { FoodEvent, FoodRoute, Report as SavedReport, ReportKind } from './model';
import { ErrorNotice, Loading, message, Modal, useLoad } from './ui';
import { referenceRoutes } from './prototype';

type Screen = 'location' | 'home' | 'results' | 'compare' | 'detail' | 'map' | 'report' | 'vitrina' | 'routes' | 'compass' | 'settings' | 'ops' | 'seller' | 'weekend';
type Language = 'ES' | 'EN' | 'PT' | 'FR';
type RecentReport = { id: string; subject: string; kind: ReportKind };
type RouteCard = { route: FoodRoute; dish?: Dish; color: string };
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const money = (value: number) => `$${value.toLocaleString('es-CO')}`;

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15m6-12v15"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2"/></>,
    arrow: <><path d="M5 12h14m-5-5 5 5-5 5"/></>,
    back: <><path d="M19 12H5m5 5-5-5 5-5"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    flag: <><path d="M5 21V4m0 1h11l-2 4 2 4H5"/></>,
    accessibility: <><circle cx="12" cy="4" r="2"/><path d="M10 8h4l1 5h3m-8-5-2 5m4-1-2 7m4-6 2 6"/></>,
    report: <><path d="M12 9v4m0 4h.01"/><path d="M10 3 2 19h20L14 3Z"/></>,
    layers: <><path d="m12 2 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5m-18 5 9 5 9-5"/></>,
    route: <><circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h3a3 3 0 0 0 3-3V8a3 3 0 0 1 3-3"/></>,
    building: <><path d="M4 21V5l8-3 8 3v16M9 9h.01M15 9h.01M9 13h.01M15 13h.01M9 17h6"/></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z"/></>,
    eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function Brand({ light = false, onClick }: { light?: boolean; onClick?: () => void }) {
  return <button className={`brand ${light ? 'light' : ''}`} onClick={onClick} aria-label="Mesa Caribe, volver al inicio">
    <img className="brand-logo" src="/mesa-caribe-logo.png" alt="Mesa Caribe"/>
    <span className="brand-copy">Sabores verificados del Atlántico</span>
  </button>;
}

function StepBar({ current }: { current: number }) {
  return <div className="stepbar" aria-label={`Paso ${current} de 6`}>
    <span>Paso {current} de 6</span>
    <div>{[1,2,3,4,5,6].map(n => <i key={n} className={n <= current ? 'done' : ''}/>)}</div>
  </div>;
}

function MobileHeader({ title, onBack, action }: { title?: string; onBack?: () => void; action?: React.ReactNode }) {
  return <header className="mobile-header">
    {onBack ? <button className="icon-button" onClick={onBack} aria-label="Volver"><Icon name="back"/></button> : <Brand/>}
    {title && <strong>{title}</strong>}
    {action || (onBack ? <span className="header-spacer"/> : null)}
  </header>;
}

function DishBlock({ dish, compact = false }: { dish: Dish; compact?: boolean }) {
  return <div className={`dish-block dish-${dish.themePosition ?? ''} ${compact ? 'compact' : ''}`} style={{ background: dish.color }}>
    {dish.image && <img src={dish.image} alt={dish.name} loading="lazy"/>}
    <span>{dish.name}</span>
    <small>{dish.businessType}</small>
  </div>;
}

function InitiativeStrip({ onNavigate }: { onNavigate: (screen: Screen) => void }) {
  const items = [
    ['search', 'Mesa Digital', 'results'],
    ['building', 'Vitrina', 'vitrina'],
    ['route', 'Rutas del Sabor', 'routes'],
    ['flag', 'Brújula', 'compass'],
  ];
  return <section className="initiatives">
    <div className="section-kicker">Un programa · cuatro iniciativas</div>
    <div className="initiative-grid">{items.map(([icon, label, screen]) => <button key={label} onClick={() => onNavigate(screen as Screen)}><Icon name={icon}/><span>{label}</span></button>)}</div>
  </section>;
}

function LocationStart({ onLocated, onSearch, onNavigate }: { onLocated: (label: string, origin?: Origin) => void; onSearch: (query: string, openNow?: boolean) => void; onNavigate: (screen: Screen) => void }) {
  const [address, setAddress] = useState('');
  const [food, setFood] = useState('');
  const [status, setStatus] = useState<'idle'|'loading'|'error'>('idle');
  const locate = () => {
    if (!navigator.geolocation) { setStatus('error'); return; }
    setStatus('loading');
    navigator.geolocation.getCurrentPosition(
      position => onLocated('Ubicación actual', { latitude: position.coords.latitude, longitude: position.coords.longitude }),
      () => setStatus('error'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };
  return <main className="location-start discovery-start">
    <div className="location-art"><div className="location-brand"><Brand light/><span>Tu guía para comer como local</span></div><div className="location-map-art"><i/><i/><i/><span><Icon name="pin" size={34}/></span></div></div>
    <section className="location-panel">
      <span className="eyebrow">Mesa Caribe · Sabores del Atlántico</span>
      <h1>¿Qué quieres comer hoy?</h1>
      <p>Busca un plato directamente o encuentra negocios cerca de donde estás.</p>
      <form className="food-first-search" onSubmit={e => { e.preventDefault(); onSearch(food); }}>
        <span><Icon name="search"/></span><input value={food} onChange={e => setFood(e.target.value)} placeholder="Arroz de lisa, carimañola, jugo de corozo…" aria-label="Buscar comida"/><button>Buscar comida <Icon name="arrow" size={18}/></button>
      </form>
      <div className="popular-searches"><span>Popular:</span>{['Arepa de huevo','Mote de queso','Salchipapa'].map(x => <button key={x} onClick={() => onSearch(x)}>{x}</button>)}</div>
      <div className="discover-divider"><span>También puedes buscar por ubicación</span></div>
      <div className="location-options">
        <button className="gps-button" onClick={locate} disabled={status === 'loading'}><span><Icon name="pin"/></span><div><strong>{status === 'loading' ? 'Buscando tu ubicación…' : 'Localízame'}</strong><small>Ver lo más cercano con GPS</small></div><Icon name="arrow"/></button>
        <form className="address-form" onSubmit={e => { e.preventDefault(); if (address.trim()) onLocated(address); }}>
          <Icon name="map"/><input value={address} onChange={e => setAddress(e.target.value)} placeholder="Barrio, dirección o sitio" aria-label="Tu dirección actual"/><button disabled={!address.trim()}>Ver cerca</button>
        </form>
      </div>
      {status === 'error' && <div className="location-error"><Icon name="report" size={17}/>No pudimos acceder al GPS. Escribe tu dirección para continuar.</div>}
      <div className="quick-explore">
        <div className="quick-title"><strong>Explora a tu manera</strong><button onClick={() => onLocated('Atlántico')}>Ver todo</button></div>
        <div className="quick-grid">
          <button onClick={() => onSearch('Comercio informal')}><span className="quick-icon orange"><Icon name="building"/></span><strong>Comercios</strong><small>Puestos y carritos</small></button>
          <button onClick={() => onLocated('Barranquilla')}><span className="quick-icon blue"><Icon name="map"/></span><strong>Por zonas</strong><small>Municipios y barrios</small></button>
          <button onClick={() => onSearch('', true)}><span className="quick-icon green"><Icon name="clock"/></span><strong>Abierto ahora</strong><small>Según su horario</small></button>
          <button onClick={() => onNavigate('routes')}><span className="quick-icon yellow"><Icon name="route"/></span><strong>Rutas</strong><small>Recorridos del sabor</small></button>
        </div>
      </div>
      <div className="location-trust"><Icon name="check"/><span><strong>Tu privacidad importa</strong>No guardamos tu ubicación ni necesitas iniciar sesión.</span></div>
      <div className="landing-shortcuts"><button onClick={() => onNavigate('weekend')}>Este fin de semana</button><button onClick={() => onNavigate('seller')}>Panel del vendedor</button></div>
    </section>
  </main>;
}

function Home({ onSearch, onNavigate, location, dishes }: { onSearch: (query: string) => void; onNavigate: (screen: Screen) => void; location: string; dishes: Dish[] }) {
  const [query, setQuery] = useState('');
  return <main className="mobile-shell home-screen">
    <div className="hero-pattern">
      <MobileHeader/>
      <div className="hero-copy">
        <span className="hero-badge">Guía gastronómica del Atlántico</span>
        <h1>¿Qué sabor del<br/>Caribe buscas hoy?</h1>
        <p>Cocina tradicional, puestos informales y restaurantes del Atlántico.</p>
      </div>
    </div>
    <div className="home-content">
      <button className="current-location" onClick={() => onNavigate('location')}><Icon name="pin" size={17}/><span><small>Ubicación de referencia</small><strong>{location}</strong></span><Icon name="arrow" size={17}/></button>
      <form className="search-card" onSubmit={e => { e.preventDefault(); onSearch(query || 'Arroz de lisa'); }}>
        <Icon name="search"/>
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Busca un plato: arroz de lisa, butifarra..." aria-label="Buscar un plato"/>
        <button aria-label="Buscar"><Icon name="arrow"/></button>
      </form>
      <div className="chips" aria-label="Filtros rápidos">
        {['Municipio', 'Precio', 'Horario', 'Accesibilidad', 'ES / EN'].map(x => <button key={x} onClick={() => onSearch(query)}>{x} <span>⌄</span></button>)}
      </div>
      <div className="section-title"><div><span className="eyebrow">Sabores para comenzar</span><h2>Platos destacados</h2></div><button onClick={() => onSearch('')}>Ver todos</button></div>
      <div className="featured-row">{dishes.slice(0,3).map(dish => <button key={dish.id} className="featured-card" onClick={() => onSearch(dish.name)}><DishBlock dish={dish} compact/><strong>{dish.name}</strong><small>{dish.city} · {money(dish.price)}</small></button>)}</div>
      <InitiativeStrip onNavigate={onNavigate}/>
    </div>
  </main>;
}

function ResultCard({ dish, selected, onSelect, onOpen }: { dish: Dish; selected: boolean; onSelect: () => void; onOpen: () => void }) {
  return <article className={`result-card ${selected ? 'selected' : ''}`}>
    <button className="result-main" onClick={onOpen}>
      <DishBlock dish={dish}/>
      <div className="result-info">
        <div><span className="business-type">{dish.businessType}</span><span className="verified"><Icon name="check" size={13}/> {dish.product.merchant.is_example ? 'Ejemplo' : 'Por el negocio'}</span></div>
        <h3>{dish.name}</h3>
        <strong>{dish.business}</strong>
        <p><Icon name="clock" size={16}/>{dish.hours}<span/> <Icon name="pin" size={16}/>{dish.barrio}</p>
        <div className="price-line"><b>{money(dish.price)}</b><span>{dish.distance}</span></div>
      </div>
    </button>
    <button className="select-button" onClick={onSelect}><i className={selected ? 'checked' : ''}>{selected && <Icon name="check" size={14}/>}</i>{selected ? 'Seleccionado' : 'Añadir a comparación'}</button>
  </article>;
}

function Results({ query, dishes, initialOpenNow, onBack, onDetail, onCompare }: { query: string; dishes: Dish[]; initialOpenNow: boolean; onBack: () => void; onDetail: (d: Dish) => void; onCompare: (ids: string[]) => void }) {
  const [term, setTerm] = useState(query);
  const [selected, setSelected] = useState<string[]>([]);
  const [city, setCity] = useState('Todos');
  const [openNow, setOpenNow] = useState(initialOpenNow);
  const [lowestPrice, setLowestPrice] = useState(false);
  const cities = [...new Set(dishes.map(d => d.city))];
  const visible = dishes.filter(d => {
    const matchesTerm = !term || normalize(`${d.name} ${d.en} ${d.business} ${d.businessType} ${d.city} ${d.barrio} ${d.product.merchant.address}`).includes(normalize(term.trim()));
    return matchesTerm && (city === 'Todos' || d.city === city) && (!openNow || isOpenNow(d));
  }).sort((a, b) => lowestPrice ? a.price - b.price : (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
  const toggle = (id: string) => setSelected(s => s.includes(id) ? s.filter(x => x !== id) : s.length < 2 ? [...s, id] : s);
  return <main className="mobile-shell list-screen">
    <MobileHeader title="Explora platos" onBack={onBack}/>
    <StepBar current={2}/>
    <div className="list-content">
      <div className="inline-search"><Icon name="search"/><input value={term} onChange={e => setTerm(e.target.value)} aria-label="Filtrar resultados"/><button onClick={() => setTerm('')}>×</button></div>
      <div className="chips scroll">
        {['Todos', ...cities].map(x => <button className={city === x ? 'active' : ''} aria-pressed={city === x} onClick={() => setCity(x)} key={x}>{x}</button>)}
        <button className={lowestPrice ? 'active' : ''} aria-pressed={lowestPrice} onClick={() => setLowestPrice(value => !value)}>Precio ⌄</button>
        <button className={openNow ? 'active' : ''} aria-pressed={openNow} onClick={() => setOpenNow(value => !value)}>Abierto ahora</button>
      </div>
      <div className="results-heading"><div><span className="eyebrow">Sabores del Atlántico</span><h1>{visible.length} {visible.length === 1 ? 'opción' : 'opciones'} para ti</h1></div><span className="region-tag">{cities.length} municipios</span></div>
      <p className="hint">Selecciona hasta 2 opciones para compararlas.</p>
      {!visible.length && <div className="empty-state"><Icon name="search"/><p>No encontramos platos para esta búsqueda.</p></div>}
      <div className="result-list">{visible.map(d => <ResultCard key={d.id} dish={d} selected={selected.includes(d.id)} onSelect={() => toggle(d.id)} onOpen={() => onDetail(d)}/>)}</div>
    </div>
    <div className={`compare-dock ${selected.length ? 'show' : ''}`}><span><b>{selected.length}/2</b> seleccionados</span><button disabled={selected.length < 2} onClick={() => onCompare(selected)}>Comparar <Icon name="arrow" size={18}/></button></div>
  </main>;
}

function Compare({ selected, onBack, onDetail }: { selected: Dish[]; onBack: () => void; onDetail: (d: Dish) => void }) {
  const items = selected;
  const nearest = items.length === 2 && items[0].distanceKm != null && items[1].distanceKm != null
    ? (items[0].distanceKm < items[1].distanceKm ? items[0].id : items[1].id) : null;
  return <main className="mobile-shell">
    <MobileHeader title="Compara opciones" onBack={onBack}/>
    <StepBar current={3}/>
    <div className="compare-content">
      <span className="eyebrow">Elige la que más te conviene</span>
      <h1>Dos sabores, datos claros</h1>
      <div className="compare-grid">{items.map(d => <article className="compare-card" key={d.id}>
        <DishBlock dish={d} compact/>
        {(d.id === nearest || d.product.merchant.is_example) && <span className="best-tag">{d.id === nearest ? 'Más cerca' : 'Ejemplo'}</span>}
        <h2>{d.name}</h2><p>{d.business}</p>
        <dl><div><dt>Precio</dt><dd>{money(d.price)}</dd></div><div><dt>Horario</dt><dd>{d.hours}</dd></div><div><dt>Barrio</dt><dd>{d.barrio}</dd></div><div><dt>Distancia</dt><dd>{d.distance}</dd></div><div><dt>Acceso</dt><dd>{d.access.replace('Acceso con ', '')}</dd></div></dl>
        <button onClick={() => onDetail(d)}>Ver ficha <Icon name="arrow" size={17}/></button>
      </article>)}</div>
      <div className="trust-note"><Icon name="check"/><div><strong>Información que da confianza</strong><p>{items.some(d => d.product.merchant.is_example) ? 'La comparación incluye fichas de ejemplo del prototipo.' : 'Los datos proceden de los negocios. Puedes consultar la fecha de actualización en cada ficha.'}</p></div></div>
    </div>
  </main>;
}

function Detail({ dish, lang, setLang, onBack, onMap, onReport }: { dish: Dish; lang: 'ES'|'EN'; setLang: (v:'ES'|'EN') => void; onBack: () => void; onMap: () => void; onReport: () => void }) {
  const en = lang === 'EN';
  const sample = dish.product.merchant.is_example;
  const lastUpdate = updatedText(dish.product.updated_at, en ? 'en-US' : 'es-CO');
  return <main className="mobile-shell detail-screen">
    <div className="detail-visual" style={{ background: dish.color }}>
      <MobileHeader onBack={onBack} action={<div className="lang-toggle"><button className={!en ? 'active' : ''} onClick={() => setLang('ES')}>ES</button><button className={en ? 'active' : ''} onClick={() => setLang('EN')}>EN</button></div>}/>
      <div><span className="hero-badge">{dish.businessType}</span><span>{en ? dish.en : dish.name}</span><i className="big-sun"/></div>
    </div>
    <StepBar current={4}/>
    <div className="detail-content">
      <div className="verified-line"><span><Icon name="check" size={16}/>{sample ? (en ? 'Example listing' : 'Ficha de ejemplo') : (en ? 'Provided by the business' : 'Datos del negocio')}</span><small>{dish.city}</small></div>
      <h1>{en ? dish.en : dish.name}</h1>
      <p className="business-name">{dish.business} · {dish.barrio}</p>
      {(en ? dish.product.description_en : dish.product.description) && <p className="business-name">{en ? dish.product.description_en : dish.product.description}</p>}
      <div className="key-facts"><div><small>{en ? 'PRICE' : 'PRECIO'}</small><b>{money(dish.price)}</b></div><div><small>{en ? 'HOURS' : 'HORARIO'}</small><b>{dish.hours}</b></div></div>
      <div className="detail-list">
        <div><Icon name="check"/><span><small>{en ? 'AVAILABILITY' : 'DISPONIBILIDAD'}</small><b>{en && dish.product.status === 'sold_out' ? 'Sold out' : en && !sample ? 'Available' : dish.available}</b></span></div>
        <div><Icon name="accessibility"/><span><small>{en ? 'ACCESS' : 'ACCESO'}</small><b lang="es">{dish.access}</b></span></div>
        <div><Icon name="building"/><span><small>{en ? 'PAYMENT METHODS' : 'MEDIOS DE PAGO'}</small><b>{dish.payment}</b></span></div>
      </div>
      <div className="review-card"><Icon name="check"/><div><strong>{en ? 'Last updated' : 'Última actualización'} · {lastUpdate}</strong><p>{sample ? (en ? 'Prototype sample data' : 'Datos de muestra del prototipo') : dish.business}</p></div></div>
      <div className="detail-actions"><button className="primary" onClick={onMap}><Icon name="route"/>{en ? 'Get directions' : 'Cómo llegar'}</button><button onClick={onReport}><Icon name="report"/>{en ? 'Report information' : 'Reportar dato'}</button></div>
    </div>
  </main>;
}

function MapScreen({ dish, route, origin, location, onBack, onDetail, onReport }: { dish?: Dish; route?: FoodRoute; origin: Origin | null; location: string; onBack: () => void; onDetail: () => void; onReport: () => void }) {
  const [zoom, setZoom] = useState(1);
  const stops = [...(route?.stops ?? [])].sort((a, b) => a.position - b.position);
  const title = route?.name ?? `Hacia ${dish?.business}`;
  const hasFixtureRoute = !route && dish?.themePosition === 1;
  const notice = safeNotice(route?.official_notice_url ?? null);
  return <main className="mobile-shell map-screen">
    <MobileHeader title="Ruta al sabor" onBack={onBack}/>
    <StepBar current={5}/>
    <div className="map-canvas">
      <div className="illustrated-map" style={{ transform: `scale(${zoom})` }}>
      <div className="map-grid"/>
      <div className="river">Río Magdalena</div>
      <svg className="route-line" viewBox="0 0 390 470" preserveAspectRatio="none"><path d="M62 405 C92 340, 50 290, 135 246 S248 240, 278 155 S320 110, 330 62"/></svg>
      <span className="map-label l1">Barrio Abajo</span><span className="map-label l2">Centro</span><span className="map-label l3">La Loma</span>
      <div className="map-pin start"><span>1</span><small>{location}</small></div>
      {(stops[0] || hasFixtureRoute) && <div className="map-pin stop"><span>2</span><small>{stops[0]?.name ?? 'Estación Joe Arroyo'}</small></div>}
      {dish && <button className="map-pin end" onClick={onDetail}><span><Icon name="pin" size={17}/></span><small>{dish.business}</small></button>}
      </div>
      {hasFixtureRoute && <div className="map-alert heat"><b>32°</b> Hidrátate</div>}
      <div className="map-alert safe"><Icon name="check" size={15}/> Ruta sugerida</div>
      <div className="map-zoom"><button aria-label="Acercar mapa" disabled={zoom >= 1.6} onClick={() => setZoom(value => Math.min(1.6, value + 0.2))}>+</button><button aria-label="Alejar mapa" disabled={zoom <= 1} onClick={() => setZoom(value => Math.max(1, value - 0.2))}>−</button></div>
    </div>
    <section className="route-sheet">
      <div className="sheet-handle"/>
      <div className="route-title"><div><span className="business-type">{route?.geography ?? dish?.city}</span><h2>{title}</h2><p>{route ? route.duration : hasFixtureRoute ? '32 min · 2,4 km · conexión Transmetro' : dish?.product.merchant.address}</p></div>{hasFixtureRoute && <div className="route-time">11:38<small>llegada</small></div>}</div>
      {hasFixtureRoute && <div className="transit-row"><span className="bus-badge">T</span><div><strong>A pie + Transmetro</strong><p>Estación Joe Arroyo · Ruta A8-1</p></div><Icon name="arrow"/></div>}
      {stops.map(stop => <div className="transit-row" key={stop.id}><span className="bus-badge">{stop.position}</span><div><strong>{stop.name}</strong><p>{stop.address}{stop.note && ` · ${stop.note}`}</p></div></div>)}
      <div className="demo-note"><Icon name="report" size={17}/>{route?.is_example || hasFixtureRoute || dish?.product.merchant.is_example ? 'Recorrido de ejemplo · confirmar paradas y horarios' : 'Mapa esquemático · consulta el trayecto antes de salir'}</div>
      {notice && <a className="secondary-action" href={notice} target="_blank" rel="noreferrer">Consultar avisos oficiales</a>}
      {dish && <button className="primary full" onClick={onDetail}>Ver ficha del negocio <Icon name="arrow"/></button>}
      {dish && !dish.product.merchant.is_example && <a className="secondary-action" href={directionsUrl(dish, origin, location)} target="_blank" rel="noreferrer">Abrir indicaciones en el mapa</a>}
      {route && <button className="secondary-action" onClick={onReport}><Icon name="report" size={17}/>Reportar residuos</button>}
    </section>
  </main>;
}

function Report({ dish, route, onBack, onComplete, onTrack }: { dish?: Dish; route?: FoodRoute; onBack: () => void; onComplete: (report: RecentReport) => void; onTrack: () => void }) {
  const subject = route?.name ?? dish?.business ?? '';
  const [type, setType] = useState<ReportKind>(route ? 'residuos' : 'horario');
  const [note, setNote] = useState('');
  const [sent, setSent] = useState<RecentReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function send() {
    const details = note.trim();
    if (route && details.length < 5) {
      setError('Describe el sitio del recorrido y lo que encontraste.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const id = await submitReport({
        productId: route ? undefined : dish?.id,
        routeId: route?.id,
        kind: type,
        details: details.length >= 5 ? details : `Cambio reportado en ${type}${details ? `: ${details}` : ''}.`,
      });
      const record = { id, subject, kind: type };
      onComplete(record);
      setSent(record);
    } catch (caught) {
      setError(message(caught));
    } finally {
      setBusy(false);
    }
  }
  if (sent) return <main className="mobile-shell report-success">
    <MobileHeader onBack={onBack}/>
    <StepBar current={6}/>
    <div className="success-content"><div className="success-icon"><Icon name="check" size={36}/></div><h1>Reporte recibido</h1><p>Gracias por ayudarnos a mantener la información útil para toda la comunidad.</p><div className="review-time"><Icon name="clock"/><div><strong>Meta de primera atención · 72 h</strong><span>{route?.steward ?? 'Equipo de Brújula Mesa Caribe'}</span></div></div><p className="report-code" aria-label="Código de seguimiento">{sent.id}</p><button className="primary full" onClick={onTrack}>Ver seguimiento del equipo <Icon name="arrow"/></button><button className="text-button" onClick={onBack}>{route ? 'Volver al recorrido' : 'Volver a la ficha'}</button></div>
  </main>;
  return <main className="mobile-shell report-screen">
    <MobileHeader title={route ? 'Reportar residuos' : 'Reportar un dato'} onBack={onBack}/>
    <StepBar current={6}/>
    <div className="report-content"><span className="eyebrow">Brújula Mesa Caribe</span><h1>{route ? 'Ayúdanos a cuidar esta ruta' : 'Ayúdanos a mantener esta ficha al día'}</h1>
      {dish && !route ? <div className="report-business"><DishBlock dish={dish} compact/><div><span className="business-type">{dish.businessType}</span><strong>{dish.name}</strong><span>{dish.business}</span></div></div> : <p>{subject}</p>}
      <form onSubmit={e => { e.preventDefault(); void send(); }}>
        {!route && <fieldset><legend>¿Qué cambió?</legend><p>Selecciona una opción</p>{(['horario','precio','dirección','disponibilidad','acceso'] as const).map(x => <label key={x} className={type === x ? 'active' : ''}><input type="radio" name="type" checked={type === x} onChange={() => setType(x)}/><span className="capitalize">{x}</span><i>{type === x && <Icon name="check" size={15}/>}</i></label>)}</fieldset>}
        <label className="note-label"><strong>{route ? 'Punto de la ruta y hallazgo' : 'Nota opcional'}</strong><textarea value={note} onChange={e => setNote(e.target.value)} placeholder={route ? 'Indica en qué parada estaban los residuos…' : 'Cuéntanos qué dato viste diferente...'} maxLength={160} required={Boolean(route)}/><small>{note.length}/160</small></label>
        <div className="privacy"><Icon name="check"/><span>No necesitas crear una cuenta. Verificaremos el dato antes de publicarlo.</span></div>
        {error && <p className="sync-error" role="alert">{error}</p>}
        <button className="primary full" type="submit" disabled={busy}>{busy ? 'Enviando…' : 'Enviar reporte'} <Icon name="arrow"/></button>
      </form>
    </div>
  </main>;
}

function ProgramNav({ active, onNavigate, language }: { active: Screen; onNavigate: (screen: Screen) => void; language: Language }) {
  const labels = {
    ES: ['La lupa','La vitrina','Rutas del sabor','La brújula','Ajustes'],
    EN: ['Search','Businesses','Food routes','Compass','Settings'],
    PT: ['Buscar','Vitrine','Rotas de sabor','Bússola','Ajustes'],
    FR: ['Recherche','Adresses','Routes gourmandes','Boussole','Réglages'],
  }[language];
  const items: [Screen, string, string][] = [
    ['home', 'search', labels[0]],
    ['vitrina', 'building', labels[1]],
    ['routes', 'route', labels[2]],
    ['compass', 'flag', labels[3]],
    ['settings', 'settings', labels[4]],
  ];
  return <nav className="program-nav">
    <Brand onClick={() => onNavigate('home')}/>
    <div>{items.map(([screen, icon, label]) => <button className={(active === screen || (screen === 'home' && ['results','compare','detail'].includes(active))) ? 'active' : ''} onClick={() => onNavigate(screen)} key={screen}><Icon name={icon}/><span>{label}</span></button>)}</div>
    <button className="ops-link" onClick={() => onNavigate('ops')}>Vista de operación</button>
  </nav>;
}

function Vitrina({ dishes, onOpen, onSeller }: { dishes: Dish[]; onOpen: (dish: Dish) => void; onSeller: () => void }) {
  const [type, setType] = useState('Todos');
  const visible = type === 'Todos' ? dishes : dishes.filter(d => d.businessType === type);
  const cities = new Set(visible.map(d => d.city)).size;
  const businesses = new Set(visible.map(d => d.product.merchant_id)).size;
  return <main className="mobile-shell directory-screen">
    <MobileHeader title="Vitrina del negocio"/>
    <section className="page-hero compact-hero"><span className="eyebrow">Vitrina del negocio</span><h1>Quienes mantienen vivo el sabor</h1><p>Restaurantes tradicionales, cocinas familiares y comercios informales.</p></section>
    <div className="directory-content">
      <div className="chips">{['Todos', ...new Set(dishes.map(d => d.businessType))].map(x => <button className={type === x ? 'active' : ''} aria-pressed={type === x} onClick={() => setType(x)} key={x}>{x}</button>)}</div>
      <div className="directory-meta"><strong>{businesses} negocios</strong><span>en {cities} municipios del Atlántico</span></div>
      <div className="business-grid">{visible.map(d => <article className="business-card" key={d.id}>
        <button onClick={() => onOpen(d)}><DishBlock dish={d}/></button>
        <div><span className="business-type">{d.businessType}</span><h2>{d.business}</h2><p><Icon name="pin" size={14}/>{d.city} · {d.barrio}</p><strong>{d.name}</strong>{d.product.merchant.is_example && <span className="example-tag">Ejemplo</span>}<button onClick={() => onOpen(d)}>Ver ficha <Icon name="arrow" size={16}/></button></div>
      </article>)}</div>
      <div className="allies-card vendor-entry"><div><h2>Panel del vendedor</h2><p>Actualiza tus platos, horarios, precios y disponibilidad.</p></div><button onClick={onSeller}>Entrar <Icon name="arrow"/></button></div>
    </div>
  </main>;
}

function RoutesHub({ routes, onRoute, onWeekend }: { routes: RouteCard[]; onRoute: (item: RouteCard) => void; onWeekend: () => void }) {
  const cities = new Set(routes.flatMap(({ route }) => route.geography.split(' · '))).size;
  return <main className="mobile-shell routes-hub">
    <MobileHeader title="Rutas del Sabor"/>
    <section className="page-hero route-hero"><span className="eyebrow">Rutas del Sabor</span><h1>Recorre el Atlántico bocado a bocado</h1><p>Itinerarios sugeridos que conectan platos, negocios y transporte público.</p></section>
    <div className="routes-content"><div className="route-summary"><Icon name="map"/><div><strong>{cities} municipios en los recorridos</strong><span>Elige una ruta y revisa sus paradas</span></div></div>
      <div className="routes-grid">{routes.map(({route, dish, color}, i) => <article className="route-card" key={route.id}><div className="route-cover" style={{background:color}}>{dish?.image && <img src={dish.image} alt="" loading="lazy"/>}<span>Ruta {String(i+1).padStart(2,'0')}</span></div><div><span className="business-type">{route.geography}</span><h2>{route.name}</h2><p><Icon name="clock" size={15}/>{route.duration}<i/> {route.stop_count_hint ?? route.stops.length} paradas</p>{(dish || route.stops[0]) && <div className="stop-preview"><b>1</b><span>{dish?.business ?? route.stops[0].name}<small>{dish?.name ?? route.stops[0].note}</small></span></div>}{route.is_example && <span className="example-tag">Ejemplo</span>}<button onClick={() => onRoute({route, dish, color})}>Abrir recorrido <Icon name="arrow"/></button></div></article>)}</div>
      <button className="secondary-action" onClick={onWeekend}>Consultar agenda del fin de semana</button>
    </div>
  </main>;
}

function Compass({ reports, initialCode, onReport, onOps }: { reports: RecentReport[]; initialCode: string; onReport: () => void; onOps: () => void }) {
  const statuses = useLoad(() => Promise.all(reports.map(async report => ({ report, status: await getReport(report.id) }))), [reports]);
  const [code, setCode] = useState(initialCode);
  const [lookup, setLookup] = useState(initialCode);
  const [codeError, setCodeError] = useState(false);
  const tracked = useLoad(() => reportIdValid(lookup) ? getReport(lookup) : Promise.resolve(null), [lookup]);
  return <main className="mobile-shell compass-screen">
    <MobileHeader title="Brújula Mesa Caribe"/>
    <section className="page-hero compass-hero"><span className="eyebrow">Brújula Mesa Caribe</span><h1>Entre todos cuidamos la información</h1><p>Reporta cambios, consulta el proceso de verificación y conecta con el equipo del programa.</p><button className="primary" onClick={onReport}><Icon name="report"/>Reportar un dato</button></section>
    <div className="compass-content">
      <div className="compass-grid"><article><span><Icon name="report"/></span><strong>Reporta</strong><p>Horario, precio, dirección o accesibilidad.</p></article><article><span><Icon name="check"/></span><strong>Verificamos</strong><p>Confirmamos el cambio con cada negocio.</p></article><article><span><Icon name="flag"/></span><strong>Actualizamos</strong><p>Publicamos el dato para toda la comunidad.</p></article></div>
      <section className="tracking-card"><div><span className="eyebrow">Seguimiento</span><h2>Tus reportes recientes</h2></div>
        {reports.length > 0 && <button className="secondary-action" onClick={statuses.reload}>Actualizar reportes</button>}
        {statuses.error && <p role="alert" className="sync-error">No se pudo consultar el estado.</p>}
        {statuses.loading && reports.length > 0 && <p role="status">Consultando el estado…</p>}
        {statuses.data?.map(({ report: r, status }) => <div className="tracking-row" key={r.id}><span><Icon name="clock"/></span><div><strong className="capitalize">{r.kind}</strong><p>{r.subject}</p>{status && <p>{status.assigned_role}</p>}</div><i>{status ? reportStatusText[status.status] : 'Sin registro'}</i></div>)}
        {!reports.length && <div className="empty-state"><Icon name="flag"/><p>Aún no has enviado reportes desde este dispositivo.</p></div>}
        <form className="lookup-report" onSubmit={event => {
          event.preventDefault();
          const id = code.trim();
          setCodeError(!reportIdValid(id));
          if (reportIdValid(id)) {
            if (id === lookup) tracked.reload();
            else setLookup(id);
          }
        }}><label>Código de seguimiento<input autoComplete="off" value={code} onChange={event => setCode(event.target.value)}/></label><button className="primary" type="submit">Consultar</button></form>
        {codeError && <p className="sync-error" role="alert">Escribe el código completo de tu reporte.</p>}
        {reportIdValid(lookup) && tracked.loading && <p role="status">Buscando el reporte…</p>}
        {tracked.error && <p className="sync-error" role="alert">No se pudo consultar el reporte.</p>}
        {reportIdValid(lookup) && tracked.data === null && <p role="status">No encontramos un reporte con ese código.</p>}
        {tracked.data && <p role="status"><strong>{reportStatusText[tracked.data.status]}</strong> · {tracked.data.assigned_role}</p>}
      </section>
      <section className="allies-card"><div><span className="eyebrow">Remisiones</span><h2>¿Necesitas apoyo?</h2><p>Conectamos a negocios con aliados para formalización, accesibilidad y presencia digital.</p></div><button onClick={onOps}>Conocer la operación <Icon name="arrow"/></button></section>
    </div>
  </main>;
}

function Settings({ language, setLanguage, scale, setScale, assisted, setAssisted, onSave }: { language: Language; setLanguage: (v: Language) => void; scale: number; setScale: (v: number) => void; assisted: boolean; setAssisted: (v: boolean) => void; onSave: () => void }) {
  const [saved, setSaved] = useState(false);
  const copy = {
    ES: ['Configuración','Personaliza tu experiencia','Idioma de la interfaz','Tamaño del contenido','Compatibilidad con lector de pantalla','Refuerza etiquetas, foco visible y anuncios de navegación.','Vista previa','Guardar preferencias'],
    EN: ['Settings','Personalize your experience','Interface language','Content size','Screen reader compatibility','Strengthens labels, visible focus and navigation announcements.','Preview','Save preferences'],
    PT: ['Configurações','Personalize sua experiência','Idioma da interface','Tamanho do conteúdo','Compatibilidade com leitor de tela','Reforça rótulos, foco visível e anúncios de navegação.','Prévia','Salvar preferências'],
    FR: ['Réglages','Personnalisez votre expérience',`Langue de l’interface`,'Taille du contenu',`Compatibilité lecteur d’écran`,'Renforce les libellés, le focus visible et les annonces de navigation.','Aperçu','Enregistrer'],
  }[language];
  return <main className="mobile-shell settings-screen">
    <MobileHeader title={copy[0]}/>
    <section className="page-hero settings-hero"><span className="eyebrow">Mesa Caribe para todos</span><h1>{copy[1]}</h1><p>Configura el idioma, la lectura y el tamaño sin perder tu recorrido.</p></section>
    <div className="settings-content">
      <section className="setting-card"><div className="setting-heading"><span><Icon name="map"/></span><div><h2>{copy[2]}</h2><p>Español, English, Português o Français.</p></div></div><div className="language-grid">{(['ES','EN','PT','FR'] as Language[]).map(code => <button className={language === code ? 'active' : ''} onClick={() => { setLanguage(code); document.documentElement.lang = code.toLowerCase(); }} key={code}><b>{code}</b><span>{{ES:'Español',EN:'English',PT:'Português',FR:'Français'}[code]}</span>{language === code && <Icon name="check" size={16}/>}</button>)}</div></section>
      <section className="setting-card"><div className="setting-heading"><span><b>Aa</b></span><div><h2>{copy[3]}</h2><p>Ajusta textos, botones y tarjetas.</p></div></div><div className="size-control"><button onClick={() => setScale(Math.max(85, scale - 15))} aria-label="Disminuir tamaño">A−</button><div><span style={{width:`${(scale-85)/30*100}%`}}/><i style={{left:`${(scale-85)/30*100}%`}}/></div><button onClick={() => setScale(Math.min(115, scale + 15))} aria-label="Aumentar tamaño">A+</button></div><div className="size-labels"><span>Compacto</span><strong>{scale}%</strong><span>Grande</span></div></section>
      <section className="setting-card toggle-card"><div className="setting-heading"><span><Icon name="eye"/></span><div><h2>{copy[4]}</h2><p>{copy[5]}</p></div></div><button className={`switch ${assisted ? 'on' : ''}`} role="switch" aria-checked={assisted} onClick={() => setAssisted(!assisted)}><i/></button></section>
      <section className="preview-card"><span className="eyebrow">{copy[6]}</span><h2>Arroz de lisa</h2><p>El Pescadito · Barrio Abajo</p><button className="primary">Ver ficha <Icon name="arrow"/></button></section>
      <button className="primary full" onClick={() => { onSave(); setSaved(true); }}>{copy[7]} <Icon name="check"/></button>{saved && <p role="status">Preferencias guardadas.</p>}
    </div>
  </main>;
}

function Weekend({ dishes, events, onOpen, onBack }: { dishes: Dish[]; events: FoodEvent[]; onOpen: (dish: Dish) => void; onBack: () => void }) {
  const { saturday, sunday } = upcomingWeekend();
  const offers = dishes.filter(dish => isWeekendOffer(dish.product));
  const url = new URL(window.location.href);
  url.hash = 'fin-de-semana';
  return <main className="mobile-shell directory-screen">
    <MobileHeader title="Fin de semana" onBack={onBack}/>
    <section className="page-hero compact-hero"><span className="eyebrow">{dateText(saturday)} al {dateText(sunday)}</span><h1>¿Qué comer este fin de semana?</h1><p>Consulta los platos que los negocios programaron para estas fechas.</p></section>
    <div className="directory-content">
      {offers.length ? <div className="business-grid">{offers.map(dish => <article className="business-card" key={dish.id}>
        <button aria-label={`Ver ${dish.name}`} onClick={() => onOpen(dish)}><DishBlock dish={dish}/></button>
        <div><span className="business-type">{dish.city}</span><h2>{dish.name}</h2><p>{dish.business} · {dish.hours}</p><strong>{money(dish.price)}</strong>{dish.product.merchant.is_example && <span className="example-tag">Ejemplo</span>}<button onClick={() => onOpen(dish)}>Ver ficha <Icon name="arrow" size={16}/></button></div>
      </article>)}</div> : <div className="empty-state"><Icon name="clock"/><p>Aún no hay platos programados para estas fechas.</p></div>}
      <section className="tracking-card"><span className="eyebrow">Ferias y mercados</span><h2>En la agenda</h2>
        {events.map(event => <article className="tracking-row" key={event.id}><span><Icon name="pin"/></span><div><strong>{event.name}</strong><p>{dateText(event.starts_on)} · {event.hours_text}</p><p>{event.venue} · {event.municipality}</p></div></article>)}
        {!events.length && <p>Por ahora no hay ferias publicadas.</p>}
      </section>
      <a className="secondary-action" href={`https://wa.me/?text=${encodeURIComponent(`Qué comer este fin de semana en Mesa Caribe · ${url}`)}`} target="_blank" rel="noreferrer">Compartir agenda por WhatsApp</a>
    </div>
  </main>;
}

function Operations({ dishes, routes, onBack, onSignOut }: { dishes: Dish[]; routes: RouteCard[]; onBack: () => void; onSignOut?: () => void }) {
  const reports = useLoad(getReports, []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [closing, setClosing] = useState<SavedReport | null>(null);
  const [note, setNote] = useState('');
  const [showAll, setShowAll] = useState(false);
  const queue = reports.data ?? [];
  const pending = queue.filter(item => item.status !== 'resolved');
  const visible = showAll ? queue : pending;
  const businesses = new Map(dishes.map(item => [item.product.merchant_id, item.product.merchant]));
  const coverage = [...new Set([...businesses.values()].map(merchant => merchant.municipality))].map(city =>
    [city, [...businesses.values()].filter(merchant => merchant.municipality === city).length] as const);

  async function save(report: SavedReport, resolving = false) {
    if (resolving && note.trim().length < 5) {
      setError('Describe la acción tomada en al menos cinco caracteres.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await updateReport(report, resolving ? 'resolved' : 'in_review', resolving ? note.trim() : null);
      setClosing(null);
      reports.reload();
    } catch (caught) {
      setError(message(caught));
    } finally {
      setBusy(false);
    }
  }

  return <main className="ops-shell">
    <aside><Brand light onClick={onBack}/><nav><a className="active" href="#ops-resumen"><Icon name="layers"/>Resumen</a><a href="#ops-cobertura"><Icon name="map"/>Cobertura</a><a href="#ops-reportes"><Icon name="report"/>Reportes <b>{pending.length}</b></a></nav><div className="pilot-card"><span>Cobertura del catálogo</span><strong>{coverage.length} municipios del Atlántico</strong><small>Red gastronómica local</small></div></aside>
    <section className="ops-main" id="ops-resumen">
      <header><div><span className="eyebrow">Vista de operación</span><h1>Buenos días, equipo Mesa Caribe</h1><p>Revisa la calidad y cobertura de la información del programa.</p></div><div className="ops-user"><span>MC</span><div><strong>Equipo operador</strong><small>QUIJAM City Challenge 2034</small></div></div></header>
      <div className="ops-actions"><button className="back-site" onClick={onBack}><Icon name="back" size={17}/> Volver al prototipo</button>{onSignOut && <button className="back-site" onClick={onSignOut}>Cerrar sesión</button>}<button className="back-site" onClick={reports.reload}>Actualizar</button></div>
      <div className="metric-grid">
        <div><span className="metric-icon green"><Icon name="building"/></span><small>FICHAS PUBLICADAS</small><strong>{dishes.length}</strong><p>{dishes.filter(item => item.product.merchant.is_example).length} de ejemplo</p></div>
        <div><span className="metric-icon orange"><Icon name="report"/></span><small>REPORTES PENDIENTES</small><strong>{pending.length}</strong><p>Meta de primera atención · 72 h</p></div>
        <div><span className="metric-icon blue"><Icon name="map"/></span><small>COBERTURA DEL CATÁLOGO</small><strong>{businesses.size}</strong><p>Negocios publicados</p></div>
        <div><span className="metric-icon yellow"><Icon name="route"/></span><small>RECORRIDOS</small><strong>{routes.length}</strong><p>{routes.filter(item => item.route.is_example).length} de ejemplo</p></div>
      </div>
      <div className="ops-grid">
        <section className="ops-card reports-card" id="ops-reportes"><div className="card-heading"><div><h2>Reportes {showAll ? 'recibidos' : 'pendientes'}</h2><p>Cambios enviados por la comunidad</p></div><button onClick={() => setShowAll(value => !value)}>{showAll ? 'Ver pendientes' : 'Ver todos'}</button></div>
          {reports.loading && <p role="status">Cargando reportes…</p>}
          {(reports.error || (error && !closing)) && <p role="alert" className="sync-error">{reports.error || error}</p>}
          {!reports.loading && !reports.error && !visible.length && <p>Por ahora no hay reportes en esta vista.</p>}
          <div className="table-head"><span>NEGOCIO / PLATO</span><span>CAMBIO</span><span>RECIBIDO</span><span>ESTADO</span><span/></div>
          {visible.map(report => <div className="report-row" key={report.id}>
            <div><i style={{background: '#16AEE8'}}>MC</i><span><strong>{report.product?.name ?? report.route?.name ?? 'Reporte de la comunidad'}</strong><small>{report.product?.merchant?.name ?? report.assigned_role}</small><small>{report.details}</small>{report.resolution_note && <small>{report.resolution_note}</small>}</span></div>
            <span className="capitalize">{report.kind}</span><span>{updatedText(report.created_at)}</span><span className={report.status === 'in_review' ? 'status reviewing' : 'status'}>{reportStatusText[report.status]}</span>
            {report.status === 'pending' && <button disabled={busy} onClick={() => void save(report)}>Revisar</button>}
            {report.status === 'in_review' && <button disabled={busy} onClick={() => { setNote(''); setError(''); setClosing(report); }}>Cerrar reporte</button>}
          </div>)}
        </section>
        <section className="ops-card coverage" id="ops-cobertura"><div className="card-heading"><div><h2>Cobertura por municipio</h2><p>Negocios con fichas publicadas</p></div><span className="region-tag">Atlántico</span></div>
          <div className="coverage-number"><strong>{businesses.size}</strong><span>negocios</span></div>
          {coverage.map(([city, count]) => <div className="bar-item" key={city}><div><span>{city}</span><b>{count}</b></div><i><em style={{width: `${count / Math.max(1, businesses.size) * 100}%`}}/></i></div>)}
          <div className="mini-map"><span className="zone bq">Barranquilla<b>{coverage.find(([city]) => city === 'Barranquilla')?.[1] ?? 0}</b></span><span className="zone sol">Soledad<b>{coverage.find(([city]) => city === 'Soledad')?.[1] ?? 0}</b></span></div>
        </section>
      </div>
      <section className="ops-card initiative-status"><div><span className="eyebrow">Programa articulado</span><h2>Las cuatro iniciativas, una sola operación</h2></div>{[['search','Mesa Digital',`${dishes.length} platos`],['building','Vitrina del Negocio',`${businesses.size} negocios`],['route','Rutas del Sabor',`${routes.length} recorridos`],['flag','Brújula Mesa Caribe',`${queue.length} reportes`]].map(x => <div key={x[1]}><span><Icon name={x[0]}/></span><p><strong>{x[1]}</strong><small>{x[2]}</small></p><i>Activa</i></div>)}</section>
    </section>
    {closing && <div className="partner-ui"><Modal title="Cerrar reporte" onClose={() => { if (!busy) setClosing(null); }}><h2>Cerrar reporte</h2><form className="fields" onSubmit={event => { event.preventDefault(); void save(closing, true); }}><label>¿Cómo se atendió?<textarea rows={3} required minLength={5} maxLength={360} value={note} onChange={event => setNote(event.target.value)}/></label>{error && <ErrorNotice text={error}/>}<button className="primary" type="submit" disabled={busy}>Guardar cierre</button></form></Modal></div>}
  </main>;
}

function readStored<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') as T ?? fallback; }
  catch { return fallback; }
}

function saveStored(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { /* The app still works if storage is unavailable. */ }
}

const preferencesKey = 'mesa-caribe-preferences';
const reportsKey = 'mesa-caribe-recent-reports';
const sharedPages: Record<string, Screen> = { '#vendedor': 'seller', '#fin-de-semana': 'weekend', '#operacion': 'ops', '#reportes': 'compass' };

function sharedScreen(hash: string) {
  return hash.startsWith('#reportes/') ? 'compass' : sharedPages[hash];
}

export default function App() {
  const [screen, setScreen] = useState<Screen>(() => sharedScreen(window.location.hash) ?? 'location');
  const [reportCode, setReportCode] = useState(() => window.location.hash.match(/^#reportes\/(.+)$/)?.[1] ?? '');
  const [location, setLocation] = useState('Barranquilla, Atlántico');
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [query, setQuery] = useState('');
  const [openNow, setOpenNow] = useState(false);
  const [searchVersion, setSearchVersion] = useState(0);
  const [dishId, setDishId] = useState<string>();
  const [routeId, setRouteId] = useState<string>();
  const [detailBack, setDetailBack] = useState<Screen>('results');
  const [selected, setSelected] = useState<string[]>([]);
  const [lang, setLang] = useState<'ES'|'EN'>('ES');
  const [language, setLanguage] = useState<Language>(() => {
    const first = readStored(preferencesKey, {language: 'ES' as Language}).language;
    return ['ES', 'EN', 'PT', 'FR'].includes(first) ? first : 'ES';
  });
  const [scale, setScale] = useState(() => (readStored(preferencesKey, {scale: 100}).scale || 100));
  const [assisted, setAssisted] = useState(() => Boolean(readStored(preferencesKey, {assisted: false}).assisted));
  const [reports, setReports] = useState<RecentReport[]>(() => {
    const saved = readStored<RecentReport[]>(demoMode ? `${reportsKey}-demo` : reportsKey, []);
    return Array.isArray(saved) ? saved.filter(item => item && typeof item.id === 'string').slice(0, 25) : [];
  });
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [authError, setAuthError] = useState('');
  const catalog = useLoad(getCatalog, []);
  const operator = useLoad(() => screen === 'ops' && (demoMode || session) ? isOperator(session?.user.id ?? '') : Promise.resolve(false), [screen, session?.user.id]);
  const dishes = useMemo(() => catalog.data?.products.map(product => toDish(product, origin)) ?? [], [catalog.data?.products, origin]);
  const routeCards: RouteCard[] = (catalog.data?.routes ?? []).map(route => ({
    route,
    dish: dishes.find(dish => dish.id === route.featured_product_id),
    color: (route.catalog_position ? referenceRoutes[route.catalog_position - 1]?.color : undefined) ?? '#0F766E',
  }));
  const dish = dishes.find(item => item.id === dishId);
  const route = routeCards.find(item => item.route.id === routeId)?.route;

  useEffect(() => observeSession(setSession), []);
  useEffect(() => { window.scrollTo(0, 0); }, [screen]);
  useEffect(() => {
    function onHashChange() {
      const hash = window.location.hash;
      setReportCode(hash.match(/^#reportes\/(.+)$/)?.[1] ?? '');
      const next = sharedScreen(hash) ?? (!hash ? 'location' : undefined);
      if (next) {
        if (screen === 'seller' && next !== 'seller') catalog.reload();
        setScreen(next);
      }
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [screen, catalog.reload]);

  function navigate(next: Screen) {
    if (next === 'results') {
      setQuery('');
      setOpenNow(false);
      setSearchVersion(value => value + 1);
    }
    if (screen === 'seller' && next !== 'seller') catalog.reload();
    const hash = next === 'seller' ? '#vendedor' : next === 'weekend' ? '#fin-de-semana' : next === 'ops' ? '#operacion' : '';
    if (window.location.hash !== hash) history.replaceState(null, '', `${window.location.pathname}${window.location.search}${hash}`);
    setScreen(next);
  }

  function search(term: string, now = false) {
    setQuery(term);
    setOpenNow(now);
    setSearchVersion(value => value + 1);
    setScreen('results');
  }

  function detail(item: Dish, back: Screen = screen) {
    setDishId(item.id);
    setRouteId(undefined);
    setDetailBack(back);
    setLang(language === 'EN' ? 'EN' : 'ES');
    setScreen('detail');
  }

  function remember(report: RecentReport) {
    const list = [report, ...reports.filter(item => item.id !== report.id)].slice(0, 25);
    setReports(list);
    saveStored(demoMode ? `${reportsKey}-demo` : reportsKey, list);
  }

  async function logout() {
    setAuthError('');
    try { await signOut(); }
    catch (caught) { setAuthError(message(caught)); }
  }

  const connection = catalog.error ? <div className="sync-banner" role="alert">No se pudo cargar el catálogo. <button onClick={catalog.reload}>Reintentar</button></div>
    : catalog.loading ? <div className="sync-banner" role="status">Cargando el catálogo…</div> : null;
  if (screen === 'location') return <>{connection}<LocationStart
    onLocated={(label, located) => {
      setLocation(label.trim());
      setOrigin(located ?? null);
      const zone = [...new Set(dishes.map(item => item.city))].find(city => normalize(label).includes(normalize(city)));
      search(located || label === 'Atlántico' ? '' : zone ?? label.trim());
    }}
    onSearch={search} onNavigate={navigate}
  /></>;

  if (screen === 'seller' || screen === 'ops') {
    const needsLogin = !demoMode && !session;
    if (screen === 'ops' && !needsLogin && !operator.loading && operator.data) return <>{connection}<Operations dishes={dishes} routes={routeCards} onBack={() => navigate('home')} onSignOut={session ? () => void logout() : undefined}/></>;
    return <><ProgramNav active={screen} onNavigate={navigate} language={language}/><main className="mobile-shell partner-shell">
      <MobileHeader title={screen === 'seller' ? 'Vitrina del negocio' : 'Vista de operación'} onBack={() => navigate(screen === 'seller' ? 'vitrina' : 'compass')} action={session ? <button className="secondary-action" onClick={() => void logout()}>Salir</button> : undefined}/>
      <div className="partner-ui">
        {authError && <ErrorNotice text={authError}/>}
        {session === undefined && !demoMode ? <Loading/> : needsLogin ? <SignInForm/> : screen === 'seller'
          ? <SellerDashboard key={session?.user.id ?? 'demo'} session={session ?? null}/>
          : operator.loading ? <Loading/> : operator.error ? <ErrorNotice text={operator.error} retry={operator.reload}/>
          : <p className="notice">Esta vista requiere una cuenta de operación de Mesa Caribe.</p>}
      </div>
    </main></>;
  }

  let content: React.ReactNode;
  if (screen === 'home') content = <Home dishes={dishes} location={location} onSearch={search} onNavigate={navigate}/>;
  else if (screen === 'results') content = <Results key={searchVersion} dishes={dishes} initialOpenNow={openNow} query={query} onBack={() => navigate('home')} onDetail={detail} onCompare={ids => { setSelected(ids); setScreen('compare'); }}/>;
  else if (screen === 'compare') content = <Compare selected={selected.flatMap(id => dishes.find(d => d.id === id) ?? [])} onBack={() => setScreen('results')} onDetail={detail}/>;
  else if (screen === 'detail' && dish) content = <Detail dish={dish} lang={lang} setLang={setLang} onBack={() => setScreen(detailBack)} onMap={() => setScreen('map')} onReport={() => setScreen('report')}/>;
  else if (screen === 'map' && (dish || route)) content = <MapScreen dish={dish} route={route} origin={origin} location={location} onBack={() => setScreen(route ? 'routes' : 'detail')} onDetail={() => { setRouteId(undefined); setDetailBack(route ? 'routes' : detailBack); setScreen('detail'); }} onReport={() => setScreen('report')}/>;
  else if (screen === 'report' && (dish || route)) content = <Report key={route?.id ?? dish?.id} dish={dish} route={route} onBack={() => setScreen(route ? 'map' : 'detail')} onComplete={remember} onTrack={() => navigate('compass')}/>;
  else if (screen === 'vitrina') content = <Vitrina dishes={dishes} onOpen={detail} onSeller={() => navigate('seller')}/>;
  else if (screen === 'routes') content = <RoutesHub routes={routeCards} onWeekend={() => navigate('weekend')} onRoute={({ route: selectedRoute, dish: featured }) => { setRouteId(selectedRoute.id); setDishId(featured?.id); setScreen('map'); }}/>;
  else if (screen === 'settings') content = <Settings language={language} setLanguage={setLanguage} scale={scale} setScale={setScale} assisted={assisted} setAssisted={setAssisted} onSave={() => saveStored(preferencesKey, {language, scale, assisted})}/>;
  else if (screen === 'weekend') content = <Weekend dishes={dishes} events={catalog.data?.events ?? []} onOpen={detail} onBack={() => navigate('location')}/>;
  else content = <Compass key={reportCode} reports={reports} initialCode={reportCode} onReport={() => search('')} onOps={() => navigate('ops')}/>;
  return <div className={`app-accessibility scale-${scale} ${assisted ? 'assisted-mode' : ''}`}><span className="sr-announcer" aria-live="polite">{assisted ? `Vista actual: ${screen}` : ''}</span><ProgramNav active={screen} onNavigate={navigate} language={language}/>{connection}{content}</div>;
}
