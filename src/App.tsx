import { useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { demoMode, getCatalog, getReport, getReports, isOperator, observeSession, signOut, submitReport, updateReport } from './api';
import { SellerDashboard, SignInForm } from './dashboard';
import { directionsUrl, sortableDistance, toDish } from './catalog';
import type { Dish, Origin } from './catalog';
import { dateText, isWeekendOffer, reportIdValid, reportStatusText, safeNotice, upcomingWeekend, updatedText } from './model';
import type { FoodEvent, FoodRoute, Report as SavedReport, ReportKind } from './model';
import { ErrorNotice, Loading, message, Modal, useLoad } from './ui';
import { referenceRoutes } from './prototype';
import { foodCategories } from './culinary';
import { filterDishes, priceLimits } from './search';
import type { DishFilters, SearchResults, SortOrder } from './search';
import { CurrencyNote, languageNames, languageLocales, languages, useLocale } from './locale';

type Screen = 'location' | 'home' | 'results' | 'compare' | 'detail' | 'map' | 'report' | 'vitrina' | 'routes' | 'compass' | 'settings' | 'ops' | 'seller' | 'weekend';
type RecentReport = { id: string; subject: string; kind: ReportKind };
type OpenPhoto = (dish: Dish, trigger: HTMLButtonElement) => void;
const initialSearch: SearchResults = { query: '', filters: {}, sort: 'catalog', selected: [] };
type RouteCard = { route: FoodRoute; dish?: Dish; color: string };
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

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
  const { t } = useLocale();
  return <button className={`brand ${light ? 'light' : ''}`} onClick={onClick} aria-label={t("Mesa Caribe, volver al inicio")}>
    <img className="brand-logo" src="/mesa-caribe-logo.png" alt="Mesa Caribe"/>
    <span className="brand-copy">{t("Sabores verificados del Atlántico")}</span>
  </button>;
}

function StepBar({ current }: { current: number }) {
  const { interpolate } = useLocale();
  const label = interpolate('Paso {current} de 6', { current });
  return <div className="stepbar" aria-label={label}>
    <span>{label}</span>
    <div>{[1,2,3,4,5,6].map(n => <i key={n} className={n <= current ? 'done' : ''}/>)}</div>
  </div>;
}

function LanguageToggle() {
  const { language, setLanguage, t } = useLocale();
  return <div className="lang-toggle" role="group" aria-label={t('Idioma')}>
    {languages.map(code => <button key={code} type="button" className={code === language ? 'active' : ''}
      lang={languageLocales[code]} aria-label={languageNames[code]} aria-pressed={code === language} onClick={() => setLanguage(code)}>{code}</button>)}
  </div>;
}

function MobileHeader({ title, onBack, action }: { title?: string; onBack?: () => void; action?: React.ReactNode }) {
  const { t } = useLocale();
  return <header className="mobile-header">
    {onBack ? <button className="icon-button" onClick={onBack} aria-label={t("Volver")}><Icon name="back"/></button> : <Brand/>}
    {title && <strong>{title}</strong>}
    {action || (onBack ? <span className="header-spacer"/> : null)}
  </header>;
}

function PhotoTrigger({ dish, onPhoto, className, children }: { dish: Dish; onPhoto: OpenPhoto; className: string; children: React.ReactNode }) {
  const { dishName, interpolate } = useLocale();
  return <button type="button" className={`${className} photo-trigger`} onClick={event => onPhoto(dish, event.currentTarget)}
    aria-label={interpolate('Ampliar foto de {dish}', { dish: dishName(dish) })}>
    {children}
    <b className="zoom-icon" aria-hidden="true"><Icon name="search" size={15}/></b>
  </button>;
}

function DishBlock({ dish, compact = false, onPhoto }: { dish: Dish; compact?: boolean; onPhoto: OpenPhoto }) {
  const { dishName, t } = useLocale();
  const className = `dish-block dish-${dish.themePosition ?? ''} ${compact ? 'compact' : ''}`;
  const labels = <><span>{dishName(dish)}</span><small>{t(dish.businessType)}</small></>;
  return dish.image
    ? <PhotoTrigger dish={dish} onPhoto={onPhoto} className={className}>
        <img src={dish.image} alt="" loading="lazy"/>{labels}
      </PhotoTrigger>
    : <div className={className} style={{ background: dish.color }}>{labels}</div>;
}

function PhotoViewer({ dish, onClose }: { dish: Dish; onClose: () => void }) {
  const { dishName, interpolate, language, t } = useLocale();
  const name = dishName(dish);
  const description = language === 'EN' && dish.product.description_en
    ? { text: dish.product.description_en, lang: 'en' }
    : { text: dish.product.description, lang: 'es' };
  return <Modal title={interpolate('Foto ampliada de {dish}', { dish: name })} className="photo-dialog" onClose={onClose}>
    <figure className="photo-viewer">
      <img src={dish.image} alt={name}/>
      <figcaption>
        <h2>{name}</h2>
        {dish.profile && <>
          <p><strong>{t('Origen gastronómico')}</strong> · {t(dish.profile.origin)}</p>
          <p>{t(dish.profile.description)}</p>
        </>}
        {!dish.profile && description.text && <p lang={description.lang}>{description.text}</p>}
      </figcaption>
    </figure>
  </Modal>;
}

function InitiativeStrip({ onNavigate }: { onNavigate: (screen: Screen) => void }) {
  const { t } = useLocale();
  const items = [
    ['search', 'Mesa Digital', 'results'],
    ['building', 'Vitrina', 'vitrina'],
    ['route', 'Rutas del Sabor', 'routes'],
    ['flag', 'Brújula', 'compass'],
  ];
  return <section className="initiatives">
    <div className="section-kicker">{t("Un programa · cuatro iniciativas")}</div>
    <div className="initiative-grid">{items.map(([icon, label, screen]) => <button key={label} onClick={() => onNavigate(screen as Screen)}><Icon name={icon}/><span>{t(label)}</span></button>)}</div>
  </section>;
}

function LocationStart({ onLocated, onSearch, onNavigate }: { onLocated: (label: string, origin?: Origin) => void; onSearch: (query: string, filters?: DishFilters) => void; onNavigate: (screen: Screen) => void }) {
  const { t } = useLocale();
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
    <div className="location-art"><div className="location-brand"><Brand light/><LanguageToggle/><span>{t("Tu guía para comer como local")}</span></div><div className="location-map-art"><i/><i/><i/><span><Icon name="pin" size={34}/></span></div></div>
    <section className="location-panel">
      <span className="eyebrow">{t("Mesa Caribe · Sabores del Atlántico")}</span>
      <h1>{t("¿Qué quieres comer hoy?")}</h1>
      <p>{t("Busca un plato directamente o encuentra negocios cerca de donde estás.")}</p>
      <form className="food-first-search" onSubmit={e => { e.preventDefault(); onSearch(food); }}>
        <span><Icon name="search"/></span><input value={food} onChange={e => setFood(e.target.value)} placeholder={t("Arroz de lisa, carimañola, jugo de corozo…")} aria-label={t("Buscar comida")}/><button>{t("Buscar comida")} <Icon name="arrow" size={18}/></button>
      </form>
      <div className="popular-searches"><span>{t("Popular:")}</span>{['Arepa de huevo','Mote de queso','Salchipapa'].map(x => <button key={x} onClick={() => onSearch(x)}>{t(x)}</button>)}</div>
      <div className="discover-divider"><span>{t("También puedes buscar por ubicación")}</span></div>
      <div className="location-options">
        <button className="gps-button" onClick={locate} disabled={status === 'loading'}><span><Icon name="pin"/></span><div><strong>{t(status === 'loading' ? 'Buscando tu ubicación…' : 'Localízame')}</strong><small>{t("Ver lo más cercano con GPS")}</small></div><Icon name="arrow"/></button>
        <form className="address-form" onSubmit={e => { e.preventDefault(); if (address.trim()) onLocated(address); }}>
          <Icon name="map"/><input value={address} onChange={e => setAddress(e.target.value)} placeholder={t("Barrio, dirección o sitio")} aria-label={t("Tu dirección actual")}/><button disabled={!address.trim()}>{t("Ver cerca")}</button>
        </form>
      </div>
      {status === 'error' && <div className="location-error"><Icon name="report" size={17}/>{t("No pudimos acceder al GPS. Escribe tu dirección para continuar.")}</div>}
      <div className="quick-explore">
        <div className="quick-title"><strong>{t("Explora a tu manera")}</strong><button onClick={() => onLocated('Atlántico')}>{t("Ver todo")}</button></div>
        <div className="quick-grid">
          <button onClick={() => onSearch('', { businessType: 'Comercio informal' })}><span className="quick-icon orange"><Icon name="building"/></span><strong>{t("Comercios")}</strong><small>{t("Puestos y carritos")}</small></button>
          <button onClick={() => onLocated('Barranquilla')}><span className="quick-icon blue"><Icon name="map"/></span><strong>{t("Por zonas")}</strong><small>{t("Municipios y barrios")}</small></button>
          <button onClick={() => onSearch('', { openNow: true })}><span className="quick-icon green"><Icon name="clock"/></span><strong>{t("Abierto ahora")}</strong><small>{t("Según su horario")}</small></button>
          <button onClick={() => onNavigate('routes')}><span className="quick-icon yellow"><Icon name="route"/></span><strong>{t("Rutas")}</strong><small>{t("Recorridos del sabor")}</small></button>
        </div>
      </div>
      <div className="location-trust"><Icon name="check"/><span><strong>{t("Tu privacidad importa")}</strong>{t("No guardamos tu ubicación ni necesitas iniciar sesión.")}</span></div>
      <div className="landing-shortcuts"><button onClick={() => onNavigate('weekend')}>{t("Este fin de semana")}</button><button onClick={() => onNavigate('seller')}>{t("Panel del vendedor")}</button></div>
    </section>
  </main>;
}

function SearchFilters({ dishes, filters, onChange }: {
  dishes: Dish[]; filters: DishFilters; onChange: (change: Partial<DishFilters>) => void
}) {
  const { t, price, locale } = useLocale();
  const cities = [...new Set(dishes.map(dish => dish.city))].sort((a, b) => a.localeCompare(b, locale));
  const businessTypes = [...new Set(dishes.map(dish => dish.businessType))];
  const categories = dishes.some(dish => !dish.profile) ? [...foodCategories, 'Sin categoría' as const] : foodCategories;
  return <div className="search-filters" role="group" aria-label={t('Filtros rápidos')}>
    <label className="price-filter"><span>{t('Precio')}</span>
      <select value={filters.maxPrice ?? ''} onChange={event => onChange({ maxPrice: event.target.value ? Number(event.target.value) : undefined })}>
        <option value="">{t('Cualquier precio')}</option>
        {priceLimits.map(limit => <option key={limit} value={limit}>≤ {price(limit)}</option>)}
      </select>
    </label>
    <button type="button" aria-pressed={Boolean(filters.openNow)} onClick={() => onChange({ openNow: !filters.openNow })}>
      <Icon name="clock" size={17}/>{t('Abierto ahora')}
    </button>
    <label><span>{t('Categoría')}</span>
      <select value={filters.category ?? ''} onChange={event => {
        onChange({ category: categories.find(category => category === event.target.value) });
      }}>
        <option value="">{t('Todos')}</option>
        {categories.map(category => <option key={category} value={category}>{t(category)}</option>)}
      </select>
    </label>
    <label><span>{t('Tipo de comercio')}</span>
      <select value={filters.businessType ?? ''} onChange={event => onChange({ businessType: event.target.value || undefined })}>
        <option value="">{t('Todos')}</option>
        {businessTypes.map(type => <option key={type} value={type}>{t(type)}</option>)}
      </select>
    </label>
    <label><span>{t('Zona')}</span>
      <select value={filters.city ?? ''} onChange={event => onChange({ city: event.target.value || undefined })}>
        <option value="">{t('Todo el Atlántico')}</option>
        {cities.map(city => <option key={city} value={city}>{city}</option>)}
      </select>
    </label>
    <button type="button" aria-pressed={Boolean(filters.stepFree)} onClick={() => onChange({ stepFree: !filters.stepFree })}>
      <Icon name="accessibility" size={17}/>{t('Acceso sin escalones')}
    </button>
  </div>;
}

function Home({ onSearch, onNavigate, location, dishes, browse, onPhoto }: {
  onSearch: (query: string, filters?: DishFilters) => void; onNavigate: (screen: Screen) => void;
  location: string; dishes: Dish[]; browse: SearchResults; onPhoto: OpenPhoto
}) {
  const { dishName, price, t } = useLocale();
  const [query, setQuery] = useState(browse.query);
  const [filters, setFilters] = useState(browse.filters);
  return <main className="mobile-shell home-screen">
    <div className="hero-pattern">
      <MobileHeader/>
      <div className="hero-copy">
        <span className="hero-badge">{t('Guía gastronómica del Atlántico')}</span>
        <h1>{t('¿Qué sabor del Caribe buscas hoy?')}</h1>
        <p>{t('Cocina tradicional, puestos informales y restaurantes del Atlántico.')}</p>
      </div>
    </div>
    <div className="home-content">
      <button className="current-location" onClick={() => onNavigate('location')}><Icon name="pin" size={17}/><span><small>{t('Ubicación de referencia')}</small><strong>{t(location)}</strong></span><Icon name="arrow" size={17}/></button>
      <form onSubmit={event => { event.preventDefault(); onSearch(query, filters); }}>
        <div className="search-card">
          <Icon name="search"/>
          <input value={query} onChange={event => setQuery(event.target.value)} placeholder={t('Busca un plato: arroz de lisa, butifarra...')} aria-label={t('Buscar un plato')}/>
          <button aria-label={t('Buscar')}><Icon name="arrow"/></button>
        </div>
        <SearchFilters dishes={dishes} filters={filters} onChange={change => setFilters(current => ({ ...current, ...change }))}/>
        <button className="primary apply-filters">{t('Aplicar filtros')} <Icon name="arrow" size={17}/></button>
      </form>
      <div className="section-title"><div><span className="eyebrow">{t('Sabores para comenzar')}</span><h2>{t('Platos destacados')}</h2></div><button onClick={() => onSearch('')}>{t('Ver todos')}</button></div>
      {dishes.length > 0 && <CurrencyNote/>}
      <div className="featured-row">
        {dishes.slice(0, 3).map(dish => <article key={dish.id} className="featured-card">
          <DishBlock dish={dish} compact onPhoto={onPhoto}/>
          <button className="featured-summary" onClick={() => onSearch(dish.name)}>
            <strong>{dishName(dish)}</strong><small>{dish.city} · {price(dish.price)}</small>
          </button>
        </article>)}
      </div>
      <InitiativeStrip onNavigate={onNavigate}/>
    </div>
  </main>;
}

function DishDistance({ dish }: { dish: Dish }) {
  const { distance, t } = useLocale();
  return <>{distance(dish)}{dish.distanceKm === null && sortableDistance(dish) !== null && <small className="distance-note">{t('Distancia de ejemplo')}</small>}</>;
}

function ResultCard({ dish, status, selected, onSelect, onOpen, onPhoto }: {
  dish: Dish; status: string; selected: boolean; onSelect: () => void; onOpen: () => void; onPhoto: OpenPhoto
}) {
  const { dishName, price, t } = useLocale();
  return <article className={`result-card ${selected ? 'selected' : ''}`}>
    <div className="result-main">
      <DishBlock dish={dish} onPhoto={onPhoto}/>
      <div className="result-info">
        <div className="result-badges">
          <span className="business-type">{t(dish.profile?.category ?? dish.businessType)}</span>
          <span className="verified"><Icon name="check" size={13}/>{t(dish.product.merchant.is_example ? 'Ejemplo' : 'Por el negocio')}</span>
        </div>
        <span className={`open-status ${status === 'Abierto ahora' ? 'open' : ''}`}>{t(status)}</span>
        <h3><button className="result-title" type="button" onClick={onOpen}>{dishName(dish)}</button></h3>
        <strong>{dish.business}</strong>
        <div className="result-location"><Icon name="pin" size={13}/><span>{dish.city} · {dish.barrio}</span></div>
        {dish.profile && <>
          <div className="origin-line"><span>{t('Origen gastronómico')}</span> · {t(dish.profile.origin)}</div>
          <p className="result-description">{t(dish.profile.description)}</p>
        </>}
        <div className="result-hours"><Icon name="clock" size={14}/>{t(dish.hours)}</div>
        <div className="price-line"><b>{price(dish.price)}</b><span><DishDistance dish={dish}/></span></div>
      </div>
    </div>
    <button className="select-button" aria-pressed={selected} onClick={onSelect}>
      <i className={selected ? 'checked' : ''}>{selected && <Icon name="check" size={14}/>}</i>
      {t(selected ? 'Seleccionado' : 'Añadir a comparación')}
    </button>
  </article>;
}

function Results({ browse, setBrowse, dishes, ready, onBack, onDetail, onCompare, onPhoto }: {
  browse: SearchResults; setBrowse: React.Dispatch<React.SetStateAction<SearchResults>>; dishes: Dish[];
  ready: boolean; onBack: () => void; onDetail: (dish: Dish) => void; onCompare: () => void; onPhoto: OpenPhoto
}) {
  const { dishName, interpolate, t } = useLocale();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const visible = filterDishes(dishes, browse, now, t, dishName);
  const selected = browse.selected.filter(id => dishes.some(dish => dish.id === id));
  const hasFilters = Object.values(browse.filters).some(Boolean);
  const toggle = (id: string) => setBrowse(current => ({
    ...current,
    selected: selected.includes(id) ? selected.filter(currentId => currentId !== id)
      : selected.length < 2 ? [...selected, id] : selected,
  }));
  return <main className="mobile-shell list-screen">
    <MobileHeader title={t('Explora platos')} onBack={onBack}/>
    <StepBar current={2}/>
    <div className="list-content">
      <div className="inline-search">
        <Icon name="search"/>
        <input value={browse.query} onChange={event => setBrowse(current => ({ ...current, query: event.target.value }))} aria-label={t('Filtrar resultados')}/>
        <button aria-label={t('Borrar búsqueda')} onClick={() => setBrowse(current => ({ ...current, query: '' }))}>×</button>
      </div>
      <SearchFilters dishes={dishes} filters={browse.filters}
        onChange={change => setBrowse(current => ({ ...current, filters: { ...current.filters, ...change } }))}/>
      <div className="results-heading">
        <div><span className="eyebrow">{t('Sabores del Atlántico')}</span>
          <h1>{interpolate(visible.length === 1 ? '{count} opción para ti' : '{count} opciones para ti', { count: visible.length })}</h1>
        </div>
        <label className="sort-control">{t('Ordenar por')}
          <select value={browse.sort} onChange={event => setBrowse(current => ({ ...current, sort: event.target.value as SortOrder }))}>
            <option value="catalog">{t('Orden del catálogo')}</option>
            <option value="price">{t('Menor precio')}</option>
            <option value="distance">{t('Mayor cercanía')}</option>
          </select>
        </label>
      </div>
      <CurrencyNote/>
      {visible.length > 0 && <p className="hint">{t('Selecciona hasta 2 opciones para compararlas.')}</p>}
      {ready && !visible.length && <div className="empty-state empty-results">
        <Icon name="search"/><h2>{t('No encontramos platos para esta búsqueda.')}</h2>
        <p>{t('Quita un filtro o prueba con otra búsqueda.')}</p>
        <button className="primary" onClick={() => setBrowse(initialSearch)}>{t('Limpiar filtros')}</button>
      </div>}
      {visible.length > 0 && hasFilters && <button className="reset-filters" onClick={() => setBrowse(current => ({ ...current, filters: {} }))}>{t('Limpiar filtros')}</button>}
      <div className="result-list">
        {visible.map(({ dish, status }) => <ResultCard key={dish.id} dish={dish} status={status} selected={selected.includes(dish.id)}
          onSelect={() => toggle(dish.id)} onOpen={() => onDetail(dish)} onPhoto={onPhoto}/>)}
      </div>
    </div>
    <div className={`compare-dock ${selected.length ? 'show' : ''}`}>
      <span><b>{selected.length}/2</b> {t('seleccionados')}</span>
      <button disabled={selected.length < 2} onClick={onCompare}>{t('Comparar')} <Icon name="arrow" size={18}/></button>
    </div>
  </main>;
}

function Compare({ selected, onBack, onDetail, onPhoto }: { selected: Dish[]; onBack: () => void; onDetail: (d: Dish) => void; onPhoto: OpenPhoto }) {
  const { dishName, price, t } = useLocale();
  const items = selected;
  const nearest = items.length === 2 && items[0].distanceKm != null && items[1].distanceKm != null
    ? (items[0].distanceKm < items[1].distanceKm ? items[0].id : items[1].id) : null;
  return <main className="mobile-shell">
    <MobileHeader title={t("Compara opciones")} onBack={onBack}/>
    <StepBar current={3}/>
    <div className="compare-content">
      <span className="eyebrow">{t("Elige la que más te conviene")}</span>
      <h1>{t("Dos sabores, datos claros")}</h1>
      <CurrencyNote/>
      <div className="compare-grid">{items.map(d => <article className="compare-card" key={d.id}>
        <DishBlock dish={d} compact onPhoto={onPhoto}/>
        {(d.id === nearest || d.product.merchant.is_example) && <span className="best-tag">{t(d.id === nearest ? 'Más cerca' : 'Ejemplo')}</span>}
        <h2>{dishName(d)}</h2><p>{d.business}</p>
        <dl><div><dt>{t("Precio")}</dt><dd>{price(d.price)}</dd></div><div><dt>{t("Horario")}</dt><dd>{t(d.hours)}</dd></div><div><dt>{t("Barrio")}</dt><dd>{d.barrio}</dd></div><div><dt>{t("Distancia")}</dt><dd><DishDistance dish={d}/></dd></div><div><dt>{t("Acceso")}</dt><dd>{t(d.access)}</dd></div></dl>
        <button onClick={() => onDetail(d)}>{t("Ver ficha")} <Icon name="arrow" size={17}/></button>
      </article>)}</div>
      <div className="trust-note"><Icon name="check"/><div><strong>{t("Información que da confianza")}</strong><p>{t(items.some(d => d.product.merchant.is_example) ? 'La comparación incluye fichas de ejemplo del prototipo.' : 'Los datos proceden de los negocios. Puedes consultar la fecha de actualización en cada ficha.')}</p></div></div>
    </div>
  </main>;
}

function Detail({ dish, onBack, onMap, onReport, onPhoto }: { dish: Dish; onBack: () => void; onMap: () => void; onReport: () => void; onPhoto: OpenPhoto }) {
  const { language, locale, t, dishName, price, payment } = useLocale();
  const sample = dish.product.merchant.is_example;
  const lastUpdate = updatedText(dish.product.updated_at, locale);
  const description = language === 'EN' && dish.product.description_en
    ? dish.product.description_en : dish.product.description;
  const descriptionLang = language === 'EN' && dish.product.description_en ? 'en' : 'es';
  return <main className="mobile-shell detail-screen">
    <div className={`detail-visual ${dish.image ? 'has-photo' : ''}`} style={{ background: dish.color }}>
      {dish.image && <PhotoTrigger dish={dish} onPhoto={onPhoto} className="detail-photo">
        <img src={dish.image} alt=""/>
      </PhotoTrigger>}
      <MobileHeader onBack={onBack} action={<LanguageToggle/>}/>
      <div className="detail-heading">
        <span className="hero-badge">{t(dish.businessType)}</span>
        <span className="detail-name">{dishName(dish)}</span>
      </div>
      {!dish.image && <i className="big-sun" aria-hidden="true"/>}
    </div>
    <StepBar current={4}/>
    <div className="detail-content">
      <div className="verified-line"><span><Icon name="check" size={16}/>{t(sample ? 'Ficha de ejemplo' : 'Datos del negocio')}</span><small>{dish.city}</small></div>
      <h1>{dishName(dish)}</h1>
      <p className="business-name">{dish.business} · {dish.barrio}, {dish.city}</p>
      {dish.profile && <section className="dish-story">
        <Icon name="map" size={21}/>
        <div>
          <h2>{t('Origen gastronómico')}</h2>
          <strong>{t(dish.profile.origin)}</strong>
          <p className="story-category">{t(dish.profile.category)}</p>
          <p>{t(dish.profile.description)}</p>
        </div>
      </section>}
      {description && <p className="business-name" lang={descriptionLang}>{description}</p>}
      <div className="key-facts">
        <div><small>{t('Precio')}</small><b>{price(dish.price)}</b></div>
        <div><small>{t('Horario')}</small><b>{t(dish.hours)}</b></div>
      </div>
      <CurrencyNote cop={dish.price}/>
      <div className="detail-list">
        <div><Icon name="check"/><span><small>{t('Disponibilidad')}</small><b>{t(dish.available)}</b></span></div>
        <div><Icon name="accessibility"/><span><small>{t('Acceso')}</small><b>{t(dish.access)}</b></span></div>
        <div><Icon name="building"/><span><small>{t('Medios de pago')}</small><b>{payment(dish.payment)}</b></span></div>
      </div>
      <div className="review-card"><Icon name="check"/><div><strong>{t('Última actualización')} · {lastUpdate}</strong><p>{sample ? t('Datos de muestra del prototipo') : dish.business}</p></div></div>
      <div className="detail-actions"><button className="primary" onClick={onMap}><Icon name="route"/>{t('Cómo llegar')}</button><button onClick={onReport}><Icon name="report"/>{t('Reportar dato')}</button></div>
    </div>
  </main>;
}

function MapScreen({ dish, route, origin, location, onBack, onDetail, onReport }: { dish?: Dish; route?: FoodRoute; origin: Origin | null; location: string; onBack: () => void; onDetail: () => void; onReport: () => void }) {
  const { interpolate, t } = useLocale();
  const [zoom, setZoom] = useState(1);
  const stops = [...(route?.stops ?? [])].sort((a, b) => a.position - b.position);
  const title = route ? t(route.name) : interpolate('Hacia {place}', { place: dish?.business ?? '' });
  const hasFixtureRoute = !route && dish?.themePosition === 1;
  const notice = safeNotice(route?.official_notice_url ?? null);
  return <main className="mobile-shell map-screen">
    <MobileHeader title={t("Ruta al sabor")} onBack={onBack}/>
    <StepBar current={5}/>
    <div className="map-canvas">
      <div className="illustrated-map" style={{ transform: `scale(${zoom})` }}>
      <div className="map-grid"/>
      <div className="river">Río Magdalena</div>
      <svg className="route-line" viewBox="0 0 390 470" preserveAspectRatio="none"><path d="M62 405 C92 340, 50 290, 135 246 S248 240, 278 155 S320 110, 330 62"/></svg>
      <span className="map-label l1">Barrio Abajo</span><span className="map-label l2">Centro</span><span className="map-label l3">La Loma</span>
      <div className="map-pin start"><span>1</span><small>{t(location)}</small></div>
      {(stops[0] || hasFixtureRoute) && <div className="map-pin stop"><span>2</span><small>{t(stops[0]?.name ?? 'Estación Joe Arroyo')}</small></div>}
      {dish && <button className="map-pin end" onClick={onDetail}><span><Icon name="pin" size={17}/></span><small>{dish.business}</small></button>}
      </div>
      {hasFixtureRoute && <div className="map-alert heat"><b>32°</b> {t("Hidrátate")}</div>}
      <div className="map-alert safe"><Icon name="check" size={15}/> {t("Ruta sugerida")}</div>
      <div className="map-zoom"><button aria-label={t("Acercar mapa")} disabled={zoom >= 1.6} onClick={() => setZoom(value => Math.min(1.6, value + 0.2))}>+</button><button aria-label={t("Alejar mapa")} disabled={zoom <= 1} onClick={() => setZoom(value => Math.max(1, value - 0.2))}>−</button></div>
    </div>
    <section className="route-sheet">
      <div className="sheet-handle"/>
      <div className="route-title"><div><span className="business-type">{route?.geography ?? dish?.city}</span><h2>{title}</h2><p>{route ? route.duration : hasFixtureRoute ? t('32 min · 2,4 km · conexión Transmetro') : dish?.product.merchant.address}</p></div>{hasFixtureRoute && <div className="route-time">11:38<small>{t("llegada")}</small></div>}</div>
      {hasFixtureRoute && <div className="transit-row"><span className="bus-badge">T</span><div><strong>{t("A pie + Transmetro")}</strong><p>{t('Estación Joe Arroyo · Ruta A8-1')}</p></div><Icon name="arrow"/></div>}
      {stops.map(stop => <div className="transit-row" key={stop.id}><span className="bus-badge">{stop.position}</span><div><strong>{stop.name}</strong><p>{stop.address}{stop.note && ` · ${t(stop.note)}`}</p></div></div>)}
      <div className="demo-note"><Icon name="report" size={17}/>{t(route?.is_example || hasFixtureRoute || dish?.product.merchant.is_example ? 'Recorrido de ejemplo · confirmar paradas y horarios' : 'Mapa esquemático · consulta el trayecto antes de salir')}</div>
      {notice && <a className="secondary-action" href={notice} target="_blank" rel="noreferrer">{t("Consultar avisos oficiales")}</a>}
      {dish && <button className="primary full" onClick={onDetail}>{t("Ver ficha del negocio")} <Icon name="arrow"/></button>}
      {dish && !dish.product.merchant.is_example && <a className="secondary-action" href={directionsUrl(dish, origin, location)} target="_blank" rel="noreferrer">{t("Abrir indicaciones en el mapa")}</a>}
      {route && <button className="secondary-action" onClick={onReport}><Icon name="report" size={17}/>{t("Reportar residuos")}</button>}
    </section>
  </main>;
}

function Report({ dish, route, onBack, onComplete, onTrack, onPhoto }: { dish?: Dish; route?: FoodRoute; onBack: () => void; onComplete: (report: RecentReport) => void; onTrack: () => void; onPhoto: OpenPhoto }) {
  const { dishName, t } = useLocale();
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
    } catch {
      setError('No se pudo enviar el reporte. Intenta de nuevo.');
    } finally {
      setBusy(false);
    }
  }
  if (sent) return <main className="mobile-shell report-success">
    <MobileHeader onBack={onBack}/>
    <StepBar current={6}/>
    <div className="success-content"><div className="success-icon"><Icon name="check" size={36}/></div><h1>{t("Reporte recibido")}</h1><p>{t("Gracias por ayudarnos a mantener la información útil para toda la comunidad.")}</p><div className="review-time"><Icon name="clock"/><div><strong>{t("Meta de primera atención · 72 h")}</strong><span>{t(route?.steward ?? 'Equipo de Brújula Mesa Caribe')}</span></div></div><p className="report-code" aria-label={t("Código de seguimiento")}>{sent.id}</p><button className="primary full" onClick={onTrack}>{t("Ver seguimiento del equipo")} <Icon name="arrow"/></button><button className="text-button" onClick={onBack}>{t(route ? 'Volver al recorrido' : 'Volver a la ficha')}</button></div>
  </main>;
  return <main className="mobile-shell report-screen">
    <MobileHeader title={t(route ? 'Reportar residuos' : 'Reportar un dato')} onBack={onBack}/>
    <StepBar current={6}/>
    <div className="report-content"><span className="eyebrow">{t("Brújula Mesa Caribe")}</span><h1>{t(route ? 'Ayúdanos a cuidar esta ruta' : 'Ayúdanos a mantener esta ficha al día')}</h1>
      {dish && !route ? <div className="report-business"><DishBlock dish={dish} compact onPhoto={onPhoto}/><div><span className="business-type">{t(dish.businessType)}</span><strong>{dishName(dish)}</strong><span>{dish.business}</span></div></div> : <p>{t(subject)}</p>}
      <form onSubmit={e => { e.preventDefault(); void send(); }}>
        {!route && <fieldset><legend>{t("¿Qué cambió?")}</legend><p>{t("Selecciona una opción")}</p>{(['horario','precio','dirección','disponibilidad','acceso'] as const).map(x => <label key={x} className={type === x ? 'active' : ''}><input type="radio" name="type" checked={type === x} onChange={() => setType(x)}/><span className="capitalize">{t(x)}</span><i>{type === x && <Icon name="check" size={15}/>}</i></label>)}</fieldset>}
        <label className="note-label"><strong>{t(route ? 'Punto de la ruta y hallazgo' : 'Nota opcional')}</strong><textarea value={note} onChange={e => setNote(e.target.value)} placeholder={t(route ? 'Indica en qué parada estaban los residuos…' : 'Cuéntanos qué dato viste diferente...')} maxLength={160} required={Boolean(route)}/><small>{note.length}/160</small></label>
        <div className="privacy"><Icon name="check"/><span>{t("No necesitas crear una cuenta. Verificaremos el dato antes de publicarlo.")}</span></div>
        {error && <p className="sync-error" role="alert">{t(error)}</p>}
        <button className="primary full" type="submit" disabled={busy}>{t(busy ? 'Enviando…' : 'Enviar reporte')} <Icon name="arrow"/></button>
      </form>
    </div>
  </main>;
}

function ProgramNav({ active, onNavigate }: { active: Screen; onNavigate: (screen: Screen) => void }) {
  const { language, t } = useLocale();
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
    <button className="ops-link" onClick={() => onNavigate('ops')}>{t("Vista de operación")}</button>
  </nav>;
}

function Vitrina({ dishes, onOpen, onSeller, onPhoto }: { dishes: Dish[]; onOpen: (dish: Dish) => void; onSeller: () => void; onPhoto: OpenPhoto }) {
  const { dishName, interpolate, t } = useLocale();
  const [type, setType] = useState('Todos');
  const visible = type === 'Todos' ? dishes : dishes.filter(d => d.businessType === type);
  const cities = new Set(visible.map(d => d.city)).size;
  const businesses = new Set(visible.map(d => d.product.merchant_id)).size;
  return <main className="mobile-shell directory-screen">
    <MobileHeader title={t("Vitrina del negocio")}/>
    <section className="page-hero compact-hero"><span className="eyebrow">{t("Vitrina del negocio")}</span><h1>{t("Quienes mantienen vivo el sabor")}</h1><p>{t("Restaurantes tradicionales, cocinas familiares y comercios informales.")}</p></section>
    <div className="directory-content">
      <div className="chips">{['Todos', ...new Set(dishes.map(d => d.businessType))].map(x => <button className={type === x ? 'active' : ''} aria-pressed={type === x} onClick={() => setType(x)} key={x}>{t(x)}</button>)}</div>
      <div className="directory-meta"><strong>{interpolate('{count} negocios', { count: businesses })}</strong><span>{interpolate('en {count} municipios del Atlántico', { count: cities })}</span></div>
      <div className="business-grid">{visible.map(d => <article className="business-card" key={d.id}>
        <DishBlock dish={d} onPhoto={onPhoto}/>
        <div><span className="business-type">{t(d.businessType)}</span><h2>{d.business}</h2><p><Icon name="pin" size={14}/>{d.city} · {d.barrio}</p><strong>{dishName(d)}</strong>{d.product.merchant.is_example && <span className="example-tag">{t("Ejemplo")}</span>}<button onClick={() => onOpen(d)}>{t("Ver ficha")} <Icon name="arrow" size={16}/></button></div>
      </article>)}</div>
      <div className="allies-card vendor-entry"><div><h2>{t("Panel del vendedor")}</h2><p>{t("Actualiza tus platos, horarios, precios y disponibilidad.")}</p></div><button onClick={onSeller}>{t("Entrar")} <Icon name="arrow"/></button></div>
    </div>
  </main>;
}

function RoutesHub({ routes, onRoute, onWeekend, onPhoto }: { routes: RouteCard[]; onRoute: (item: RouteCard) => void; onWeekend: () => void; onPhoto: OpenPhoto }) {
  const { dishName, interpolate, t } = useLocale();
  const cities = new Set(routes.flatMap(({ route }) => route.geography.split(' · '))).size;
  return <main className="mobile-shell routes-hub">
    <MobileHeader title={t("Rutas del Sabor")}/>
    <section className="page-hero route-hero"><span className="eyebrow">{t("Rutas del Sabor")}</span><h1>{t("Recorre el Atlántico bocado a bocado")}</h1><p>{t("Itinerarios sugeridos que conectan platos, negocios y transporte público.")}</p></section>
    <div className="routes-content"><div className="route-summary"><Icon name="map"/><div><strong>{interpolate('{count} municipios en los recorridos', { count: cities })}</strong><span>{t("Elige una ruta y revisa sus paradas")}</span></div></div>
      <div className="routes-grid">{routes.map(({route, dish, color}, i) => {
        const count = route.stop_count_hint ?? route.stops.length;
        return <article className="route-card" key={route.id}><div className="route-cover" style={{background:color}}>{dish?.image && <PhotoTrigger dish={dish} onPhoto={onPhoto} className="route-photo"><img src={dish.image} alt="" loading="lazy"/></PhotoTrigger>}<span>{interpolate('Ruta {number}', { number: String(i + 1).padStart(2, '0') })}</span></div><div><span className="business-type">{route.geography}</span><h2>{t(route.name)}</h2><p><Icon name="clock" size={15}/>{route.duration}<i/> {interpolate(count === 1 ? '{count} parada' : '{count} paradas', { count })}</p>{(dish || route.stops[0]) && <div className="stop-preview"><b>1</b><span>{dish?.business ?? route.stops[0].name}<small>{dish ? dishName(dish) : t(route.stops[0].note ?? '')}</small></span></div>}{route.is_example && <span className="example-tag">{t("Ejemplo")}</span>}<button onClick={() => onRoute({route, dish, color})}>{t("Abrir recorrido")} <Icon name="arrow"/></button></div></article>;
      })}</div>
      <button className="secondary-action" onClick={onWeekend}>{t("Consultar agenda del fin de semana")}</button>
    </div>
  </main>;
}

function Compass({ reports, initialCode, onReport, onOps }: { reports: RecentReport[]; initialCode: string; onReport: () => void; onOps: () => void }) {
  const { t } = useLocale();
  const statuses = useLoad(() => Promise.all(reports.map(async report => ({ report, status: await getReport(report.id) }))), [reports]);
  const [code, setCode] = useState(initialCode);
  const [lookup, setLookup] = useState(initialCode);
  const [codeError, setCodeError] = useState(false);
  const tracked = useLoad(() => reportIdValid(lookup) ? getReport(lookup) : Promise.resolve(null), [lookup]);
  return <main className="mobile-shell compass-screen">
    <MobileHeader title={t("Brújula Mesa Caribe")}/>
    <section className="page-hero compass-hero"><span className="eyebrow">{t("Brújula Mesa Caribe")}</span><h1>{t("Entre todos cuidamos la información")}</h1><p>{t("Reporta cambios, consulta el proceso de verificación y conecta con el equipo del programa.")}</p><button className="primary" onClick={onReport}><Icon name="report"/>{t("Reportar un dato")}</button></section>
    <div className="compass-content">
      <div className="compass-grid"><article><span><Icon name="report"/></span><strong>{t("Reporta")}</strong><p>{t("Horario, precio, dirección o accesibilidad.")}</p></article><article><span><Icon name="check"/></span><strong>{t("Verificamos")}</strong><p>{t("Confirmamos el cambio con cada negocio.")}</p></article><article><span><Icon name="flag"/></span><strong>{t("Actualizamos")}</strong><p>{t("Publicamos el dato para toda la comunidad.")}</p></article></div>
      <section className="tracking-card"><div><span className="eyebrow">{t("Seguimiento")}</span><h2>{t("Tus reportes recientes")}</h2></div>
        {reports.length > 0 && <button className="secondary-action" onClick={statuses.reload}>{t("Actualizar reportes")}</button>}
        {statuses.error && <p role="alert" className="sync-error">{t("No se pudo consultar el estado.")}</p>}
        {statuses.loading && reports.length > 0 && <p role="status">{t("Consultando el estado…")}</p>}
        {statuses.data?.map(({ report: r, status }) => <div className="tracking-row" key={r.id}><span><Icon name="clock"/></span><div><strong className="capitalize">{t(r.kind)}</strong><p>{t(r.subject)}</p>{status && <p>{t(status.assigned_role)}</p>}</div><i>{t(status ? reportStatusText[status.status] : 'Sin registro')}</i></div>)}
        {!reports.length && <div className="empty-state"><Icon name="flag"/><p>{t("Aún no has enviado reportes desde este dispositivo.")}</p></div>}
        <form className="lookup-report" onSubmit={event => {
          event.preventDefault();
          const id = code.trim();
          setCodeError(!reportIdValid(id));
          if (reportIdValid(id)) {
            if (id === lookup) tracked.reload();
            else setLookup(id);
          }
        }}><label>{t("Código de seguimiento")}<input autoComplete="off" value={code} onChange={event => setCode(event.target.value)}/></label><button className="primary" type="submit">{t("Consultar")}</button></form>
        {codeError && <p className="sync-error" role="alert">{t("Escribe el código completo de tu reporte.")}</p>}
        {reportIdValid(lookup) && tracked.loading && <p role="status">{t("Buscando el reporte…")}</p>}
        {tracked.error && <p className="sync-error" role="alert">{t("No se pudo consultar el reporte.")}</p>}
        {reportIdValid(lookup) && tracked.data === null && <p role="status">{t("No encontramos un reporte con ese código.")}</p>}
        {tracked.data && <p role="status"><strong>{t(reportStatusText[tracked.data.status])}</strong> · {t(tracked.data.assigned_role)}</p>}
      </section>
      <section className="allies-card"><div><span className="eyebrow">{t("Remisiones")}</span><h2>{t("¿Necesitas apoyo?")}</h2><p>{t("Conectamos a negocios con aliados para formalización, accesibilidad y presencia digital.")}</p></div><button onClick={onOps}>{t("Conocer la operación")} <Icon name="arrow"/></button></section>
    </div>
  </main>;
}

function Settings({ scale, setScale, assisted, setAssisted, onSave }: { scale: number; setScale: (v: number) => void; assisted: boolean; setAssisted: (v: boolean) => void; onSave: () => void }) {
  const { language, setLanguage, t } = useLocale();
  const [saved, setSaved] = useState(false);
  const copy = {
    ES: ['Configuración','Personaliza tu experiencia','Idioma de la interfaz','Tamaño del contenido','Compatibilidad con lector de pantalla','Refuerza etiquetas, foco visible y anuncios de navegación.','Vista previa','Guardar preferencias'],
    EN: ['Settings','Personalize your experience','Interface language','Content size','Screen reader compatibility','Strengthens labels, visible focus and navigation announcements.','Preview','Save preferences'],
    PT: ['Configurações','Personalize sua experiência','Idioma da interface','Tamanho do conteúdo','Compatibilidade com leitor de tela','Reforça rótulos, foco visível e anúncios de navegação.','Prévia','Salvar preferências'],
    FR: ['Réglages','Personnalisez votre expérience',`Langue de l’interface`,'Taille du contenu',`Compatibilité lecteur d’écran`,'Renforce les libellés, le focus visible et les annonces de navigation.','Aperçu','Enregistrer'],
  }[language];
  return <main className="mobile-shell settings-screen">
    <MobileHeader title={copy[0]}/>
    <section className="page-hero settings-hero"><span className="eyebrow">{t("Mesa Caribe para todos")}</span><h1>{copy[1]}</h1><p>{t("Configura el idioma, la lectura y el tamaño sin perder tu recorrido.")}</p></section>
    <div className="settings-content">
      <section className="setting-card"><div className="setting-heading"><span><Icon name="map"/></span><div><h2>{copy[2]}</h2><p>{t('Elige el idioma de toda la aplicación.')}</p></div></div><div className="language-grid">{languages.map(code => <button className={language === code ? 'active' : ''} aria-pressed={language === code} onClick={() => setLanguage(code)} key={code}><b>{code}</b><span lang={languageLocales[code]}>{languageNames[code]}</span>{language === code && <Icon name="check" size={16}/>}</button>)}</div></section>
      <section className="setting-card"><div className="setting-heading"><span><b>Aa</b></span><div><h2>{copy[3]}</h2><p>{t("Ajusta textos, botones y tarjetas.")}</p></div></div><div className="size-control"><button onClick={() => setScale(Math.max(85, scale - 15))} aria-label={t("Disminuir tamaño")}>A−</button><div><span style={{width:`${(scale-85)/30*100}%`}}/><i style={{left:`${(scale-85)/30*100}%`}}/></div><button onClick={() => setScale(Math.min(115, scale + 15))} aria-label={t("Aumentar tamaño")}>A+</button></div><div className="size-labels"><span>{t("Compacto")}</span><strong>{scale}%</strong><span>{t("Grande")}</span></div></section>
      <section className="setting-card toggle-card"><div className="setting-heading"><span><Icon name="eye"/></span><div><h2>{copy[4]}</h2><p>{copy[5]}</p></div></div><button className={`switch ${assisted ? 'on' : ''}`} role="switch" aria-label={copy[4]} aria-checked={assisted} onClick={() => setAssisted(!assisted)}><i/></button></section>
      <section className="preview-card"><span className="eyebrow">{copy[6]}</span><h2>{t("Arroz de lisa")}</h2><p>El Pescadito · Barrio Abajo</p><button className="primary">{t("Ver ficha")} <Icon name="arrow"/></button></section>
      <button className="primary full" onClick={() => { onSave(); setSaved(true); }}>{copy[7]} <Icon name="check"/></button>{saved && <p role="status">{t("Preferencias guardadas.")}</p>}
    </div>
  </main>;
}

function Weekend({ dishes, events, onOpen, onBack, onPhoto }: { dishes: Dish[]; events: FoodEvent[]; onOpen: (dish: Dish) => void; onBack: () => void; onPhoto: OpenPhoto }) {
  const { dishName, interpolate, locale, price, t } = useLocale();
  const { saturday, sunday } = upcomingWeekend();
  const offers = dishes.filter(dish => isWeekendOffer(dish.product));
  const url = new URL(window.location.href);
  url.hash = 'fin-de-semana';
  return <main className="mobile-shell directory-screen">
    <MobileHeader title={t("Fin de semana")} onBack={onBack}/>
    <section className="page-hero compact-hero"><span className="eyebrow">{interpolate('{start} al {end}', { start: dateText(saturday, locale), end: dateText(sunday, locale) })}</span><h1>{t("¿Qué comer este fin de semana?")}</h1><p>{t("Consulta los platos que los negocios programaron para estas fechas.")}</p></section>
    <div className="directory-content">
      {offers.length > 0 && <CurrencyNote/>}
      {offers.length ? <div className="business-grid">{offers.map(dish => <article className="business-card" key={dish.id}>
        <DishBlock dish={dish} onPhoto={onPhoto}/>
        <div><span className="business-type">{dish.city}</span><h2>{dishName(dish)}</h2><p>{dish.business} · {t(dish.hours)}</p><strong>{price(dish.price)}</strong>{dish.product.merchant.is_example && <span className="example-tag">{t("Ejemplo")}</span>}<button onClick={() => onOpen(dish)}>{t("Ver ficha")} <Icon name="arrow" size={16}/></button></div>
      </article>)}</div> : <div className="empty-state"><Icon name="clock"/><p>{t("Aún no hay platos programados para estas fechas.")}</p></div>}
      <section className="tracking-card"><span className="eyebrow">{t("Ferias y mercados")}</span><h2>{t("En la agenda")}</h2>
        {events.map(event => <article className="tracking-row" key={event.id}><span><Icon name="pin"/></span><div><strong>{t(event.name)}</strong><p>{dateText(event.starts_on, locale)} · {t(event.hours_text)}</p><p>{event.venue} · {event.municipality}</p></div></article>)}
        {!events.length && <p>{t("Por ahora no hay ferias publicadas.")}</p>}
      </section>
      <a className="secondary-action" href={`https://wa.me/?text=${encodeURIComponent(`${t('Qué comer este fin de semana en Mesa Caribe')} · ${url}`)}`} target="_blank" rel="noreferrer">{t("Compartir agenda por WhatsApp")}</a>
    </div>
  </main>;
}

function Operations({ dishes, routes, onBack, onSignOut }: { dishes: Dish[]; routes: RouteCard[]; onBack: () => void; onSignOut?: () => void }) {
  const { locale, errorText, interpolate, productName, t } = useLocale();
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

  function reportNote(report: SavedReport) {
    const prefix = `Cambio reportado en ${report.kind}`;
    if (report.details === `${prefix}.`) return t('Sin nota adicional.');
    if (report.details.startsWith(`${prefix}: `) && report.details.endsWith('.')) {
      const shortNote = report.details.slice(prefix.length + 2, -1);
      if (shortNote.length < 5) return shortNote;
    }
    return report.details;
  }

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
    <aside><Brand light onClick={onBack}/><nav><a className="active" href="#ops-resumen"><Icon name="layers"/>{t("Resumen")}</a><a href="#ops-cobertura"><Icon name="map"/>{t("Cobertura")}</a><a href="#ops-reportes"><Icon name="report"/>{t("Reportes")} <b>{pending.length}</b></a></nav><div className="pilot-card"><span>{t("Cobertura del catálogo")}</span><strong>{interpolate('{count} municipios del Atlántico', { count: coverage.length })}</strong><small>{t("Red gastronómica local")}</small></div></aside>
    <section className="ops-main" id="ops-resumen">
      <header><div><span className="eyebrow">{t("Vista de operación")}</span><h1>{t("Buenos días, equipo Mesa Caribe")}</h1><p>{t("Revisa la calidad y cobertura de la información del programa.")}</p></div><div className="ops-user"><span>MC</span><div><strong>{t("Equipo operador")}</strong><small>QUIJAM City Challenge 2034</small></div></div></header>
      <div className="ops-actions"><button className="back-site" onClick={onBack}><Icon name="back" size={17}/> {t("Volver al prototipo")}</button>{onSignOut && <button className="back-site" onClick={onSignOut}>{t("Cerrar sesión")}</button>}<button className="back-site" onClick={reports.reload}>{t("Actualizar")}</button></div>
      <div className="metric-grid">
        <div><span className="metric-icon green"><Icon name="building"/></span><small>{t('Fichas publicadas').toLocaleUpperCase(locale)}</small><strong>{dishes.length}</strong><p>{interpolate('{count} de ejemplo', { count: dishes.filter(item => item.product.merchant.is_example).length })}</p></div>
        <div><span className="metric-icon orange"><Icon name="report"/></span><small>{t('Reportes pendientes').toLocaleUpperCase(locale)}</small><strong>{pending.length}</strong><p>{t("Meta de primera atención · 72 h")}</p></div>
        <div><span className="metric-icon blue"><Icon name="map"/></span><small>{t('Cobertura del catálogo').toLocaleUpperCase(locale)}</small><strong>{businesses.size}</strong><p>{t("Negocios publicados")}</p></div>
        <div><span className="metric-icon yellow"><Icon name="route"/></span><small>{t('Recorridos').toLocaleUpperCase(locale)}</small><strong>{routes.length}</strong><p>{interpolate('{count} de ejemplo', { count: routes.filter(item => item.route.is_example).length })}</p></div>
      </div>
      <div className="ops-grid">
        <section className="ops-card reports-card" id="ops-reportes"><div className="card-heading"><div><h2>{t(showAll ? 'Reportes recibidos' : 'Reportes pendientes')}</h2><p>{t("Cambios enviados por la comunidad")}</p></div><button onClick={() => setShowAll(value => !value)}>{t(showAll ? 'Ver pendientes' : 'Ver todos')}</button></div>
          {reports.loading && <p role="status">{t("Cargando reportes…")}</p>}
          {(reports.error || (error && !closing)) && <p role="alert" className="sync-error">{errorText(reports.error || error)}</p>}
          {!reports.loading && !reports.error && !visible.length && <p>{t("Por ahora no hay reportes en esta vista.")}</p>}
          <div className="table-head"><span>{t('Negocio / plato').toLocaleUpperCase(locale)}</span><span>{t('Cambio').toLocaleUpperCase(locale)}</span><span>{t('Recibido').toLocaleUpperCase(locale)}</span><span>{t('Estado').toLocaleUpperCase(locale)}</span><span/></div>
          {visible.map(report => <div className="report-row" key={report.id}>
            <div><i style={{background: '#16AEE8'}}>MC</i><span><strong>{report.product ? productName(report.product) : t(report.route?.name ?? 'Reporte de la comunidad')}</strong><small>{report.product?.merchant?.name ?? t(report.assigned_role)}</small><small>{reportNote(report)}</small>{report.resolution_note && <small>{report.resolution_note}</small>}</span></div>
            <span className="capitalize">{t(report.kind)}</span><span>{updatedText(report.created_at, locale)}</span><span className={report.status === 'in_review' ? 'status reviewing' : 'status'}>{t(reportStatusText[report.status])}</span>
            {report.status === 'pending' && <button disabled={busy} onClick={() => void save(report)}>{t("Revisar")}</button>}
            {report.status === 'in_review' && <button disabled={busy} onClick={() => { setNote(''); setError(''); setClosing(report); }}>{t("Cerrar reporte")}</button>}
          </div>)}
        </section>
        <section className="ops-card coverage" id="ops-cobertura"><div className="card-heading"><div><h2>{t("Cobertura por municipio")}</h2><p>{t("Negocios con fichas publicadas")}</p></div><span className="region-tag">Atlántico</span></div>
          <div className="coverage-number"><strong>{businesses.size}</strong><span>{t("negocios")}</span></div>
          {coverage.map(([city, count]) => <div className="bar-item" key={city}><div><span>{city}</span><b>{count}</b></div><i><em style={{width: `${count / Math.max(1, businesses.size) * 100}%`}}/></i></div>)}
          <div className="mini-map"><span className="zone bq">Barranquilla<b>{coverage.find(([city]) => city === 'Barranquilla')?.[1] ?? 0}</b></span><span className="zone sol">Soledad<b>{coverage.find(([city]) => city === 'Soledad')?.[1] ?? 0}</b></span></div>
        </section>
      </div>
      <section className="ops-card initiative-status"><div><span className="eyebrow">{t("Programa articulado")}</span><h2>{t("Las cuatro iniciativas, una sola operación")}</h2></div>{[['search','Mesa Digital',interpolate('{count} platos', { count: dishes.length })],['building','Vitrina del negocio',interpolate('{count} negocios', { count: businesses.size })],['route','Rutas del Sabor',interpolate('{count} recorridos', { count: routes.length })],['flag','Brújula Mesa Caribe',interpolate('{count} reportes', { count: queue.length })]].map(x => <div key={x[1]}><span><Icon name={x[0]}/></span><p><strong>{t(x[1])}</strong><small>{x[2]}</small></p><i>{t("Activa")}</i></div>)}</section>
    </section>
    {closing && <div className="partner-ui"><Modal title={t("Cerrar reporte")} onClose={() => { if (!busy) setClosing(null); }}><h2>{t("Cerrar reporte")}</h2><form className="fields" onSubmit={event => { event.preventDefault(); void save(closing, true); }}><label>{t("¿Cómo se atendió?")}<textarea rows={3} required minLength={5} maxLength={360} value={note} onChange={event => setNote(event.target.value)}/></label>{error && <ErrorNotice text={error}/>}<button className="primary" type="submit" disabled={busy}>{t("Guardar cierre")}</button></form></Modal></div>}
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
  const [browse, setBrowse] = useState<SearchResults>(initialSearch);
  const [zoomDishId, setZoomDishId] = useState<string>();
  const photoTrigger = useRef<HTMLButtonElement | null>(null);
  const [dishId, setDishId] = useState<string>();
  const [routeId, setRouteId] = useState<string>();
  const [detailBack, setDetailBack] = useState<Screen>('results');
  const { language, interpolate, t } = useLocale();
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
  const zoomDish = dishes.find(item => item.id === zoomDishId);
  function openPhoto(item: Dish, trigger: HTMLButtonElement) {
    photoTrigger.current = trigger;
    setZoomDishId(item.id);
  }

  function closePhoto() {
    setZoomDishId(undefined);
    const trigger = photoTrigger.current;
    photoTrigger.current = null;
    window.requestAnimationFrame(() => trigger?.focus({ preventScroll: true }));
  }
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
    if (next === 'results') setBrowse(initialSearch);
    if (screen === 'seller' && next !== 'seller') catalog.reload();
    const hash = next === 'seller' ? '#vendedor' : next === 'weekend' ? '#fin-de-semana' : next === 'ops' ? '#operacion' : '';
    if (window.location.hash !== hash) history.replaceState(null, '', `${window.location.pathname}${window.location.search}${hash}`);
    setScreen(next);
  }

  function search(query: string, filters: DishFilters = {}, sort: SortOrder = 'catalog') {
    setBrowse({ query, filters, sort, selected: [] });
    setScreen('results');
  }

  function detail(item: Dish, back: Screen = screen) {
    setDishId(item.id);
    setRouteId(undefined);
    setDetailBack(back);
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

  const connection = catalog.error ? <div className="sync-banner" role="alert">{t('No se pudo cargar el catálogo.')} <button onClick={catalog.reload}>{t('Reintentar')}</button></div>
    : catalog.loading ? <div className="sync-banner" role="status">{t('Cargando el catálogo…')}</div> : null;
  if (screen === 'location') return <>{connection}<LocationStart
    onLocated={(label, located) => {
      setLocation(label.trim());
      setOrigin(located ?? null);
      const zone = [...new Set(dishes.map(item => item.city))].find(city => normalize(label).includes(normalize(city)));
      search(located || label === 'Atlántico' || zone ? '' : label.trim(), zone ? { city: zone } : {}, located ? 'distance' : 'catalog');
    }}
    onSearch={search} onNavigate={navigate}
  /></>;

  if (screen === 'seller' || screen === 'ops') {
    const needsLogin = !demoMode && !session;
    if (screen === 'ops' && !needsLogin && !operator.loading && operator.data) return <>{connection}<Operations dishes={dishes} routes={routeCards} onBack={() => navigate('home')} onSignOut={session ? () => void logout() : undefined}/></>;
    return <><ProgramNav active={screen} onNavigate={navigate}/><main className="mobile-shell partner-shell">
      <MobileHeader title={t(screen === 'seller' ? 'Vitrina del negocio' : 'Vista de operación')} onBack={() => navigate(screen === 'seller' ? 'vitrina' : 'compass')} action={session ? <button className="secondary-action" onClick={() => void logout()}>{t('Salir')}</button> : undefined}/>
      <div className="partner-ui">
        {authError && <ErrorNotice text={authError}/>}
        {session === undefined && !demoMode ? <Loading/> : needsLogin ? <SignInForm/> : screen === 'seller'
          ? <SellerDashboard key={session?.user.id ?? 'demo'} session={session ?? null}/>
          : operator.loading ? <Loading/> : operator.error ? <ErrorNotice text={operator.error} retry={operator.reload}/>
          : <p className="notice">{t('Esta vista requiere una cuenta de operación de Mesa Caribe.')}</p>}
      </div>
    </main></>;
  }

  let content: React.ReactNode;
  if (screen === 'home') content = <Home dishes={dishes} browse={browse} location={location} onSearch={search} onNavigate={navigate} onPhoto={openPhoto}/>;
  else if (screen === 'results') content = <Results dishes={dishes} ready={Boolean(catalog.data)} browse={browse} setBrowse={setBrowse} onBack={() => navigate('home')} onDetail={detail} onCompare={() => setScreen('compare')} onPhoto={openPhoto}/>;
  else if (screen === 'compare') content = <Compare onPhoto={openPhoto} selected={browse.selected.flatMap(id => dishes.find(d => d.id === id) ?? [])} onBack={() => setScreen('results')} onDetail={detail}/>;
  else if (screen === 'detail' && dish) content = <Detail dish={dish} onPhoto={openPhoto} onBack={() => setScreen(detailBack)} onMap={() => setScreen('map')} onReport={() => setScreen('report')}/>;
  else if (screen === 'map' && (dish || route)) content = <MapScreen dish={dish} route={route} origin={origin} location={location} onBack={() => setScreen(route ? 'routes' : 'detail')} onDetail={() => { setRouteId(undefined); setDetailBack(route ? 'routes' : detailBack); setScreen('detail'); }} onReport={() => setScreen('report')}/>;
  else if (screen === 'report' && (dish || route)) content = <Report key={route?.id ?? dish?.id} onPhoto={openPhoto} dish={dish} route={route} onBack={() => setScreen(route ? 'map' : 'detail')} onComplete={remember} onTrack={() => navigate('compass')}/>;
  else if (screen === 'vitrina') content = <Vitrina dishes={dishes} onPhoto={openPhoto} onOpen={detail} onSeller={() => navigate('seller')}/>;
  else if (screen === 'routes') content = <RoutesHub routes={routeCards} onPhoto={openPhoto} onWeekend={() => navigate('weekend')} onRoute={({ route: selectedRoute, dish: featured }) => { setRouteId(selectedRoute.id); setDishId(featured?.id); setScreen('map'); }}/>;
  else if (screen === 'settings') content = <Settings scale={scale} setScale={setScale} assisted={assisted} setAssisted={setAssisted} onSave={() => saveStored(preferencesKey, {language, scale, assisted})}/>;
  else if (screen === 'weekend') content = <Weekend dishes={dishes} onPhoto={openPhoto} events={catalog.data?.events ?? []} onOpen={detail} onBack={() => navigate('location')}/>;
  else content = <Compass key={reportCode} reports={reports} initialCode={reportCode} onReport={() => search('')} onOps={() => navigate('ops')}/>;
  const screenLabels = {
    home: 'Inicio', results: 'Resultados', compare: 'Compara opciones', detail: 'Ver ficha',
    map: 'Ruta al sabor', report: 'Reportar un dato', vitrina: 'Vitrina del negocio', routes: 'Rutas del Sabor',
    compass: 'Brújula', settings: 'Idioma', weekend: 'Fin de semana',
  };
  return <div className={`app-accessibility scale-${scale} ${assisted ? 'assisted-mode' : ''}`}><span className="sr-announcer" aria-live="polite">{assisted ? interpolate('Vista actual: {view}', { view: t(screenLabels[screen]) }) : ''}</span><ProgramNav active={screen} onNavigate={navigate}/>{connection}{content}{zoomDish?.image && <PhotoViewer dish={zoomDish} onClose={closePhoto}/>}</div>;
}
