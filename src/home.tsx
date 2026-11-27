import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  CalendarDays, Check, Clock3, Flag, MapPin, MapPinned, Search, Share2, Store, Utensils,
} from 'lucide-react'
import { demoMode, getCatalog, submitReport } from './api'
import {
  availableText, dateText, isWeekendOffer, mapUrl, municipalities, pesos, safeNotice, searchable,
  upcomingWeekend, updatedText, weekendDayText,
} from './model'
import type { FoodRoute, Municipality, Product, ReportInput, ReportKind } from './model'
import { ErrorNotice, Loading, message, Modal, useLoad } from './ui'

type Detail = { product: Product } | { route: FoodRoute } | { compare: Product[] } | { report: ReportInput; subject: string }

const photoKeys = new Set(['arepa', 'butifarra', 'chicharron'])
function productImage(photoKey: string | null) {
  return photoKey && photoKeys.has(photoKey) ? `/media/${photoKey}.webp` : null
}

function ProductCard({ product, selected, onOpen, onCompare, selectionFull }: {
  product: Product; selected: boolean; onOpen: () => void; onCompare: () => void; selectionFull: boolean
}) {
  const imageUrl = productImage(product.photo_key)
  return <article className="food-card">
    <button className="food-photo" onClick={onOpen} aria-label={`Ver ficha de ${product.name}`}>
      {imageUrl ? <img src={imageUrl} alt="" loading="lazy" /> : <span className="photo-placeholder"><Utensils size={38} /></span>}
      <span className="photo-label"><MapPin size={14} /> {product.merchant.municipality}</span>
    </button>
    <div className="food-content">
      <div className="row-between food-heading">
        <h3><button className="plain" onClick={onOpen}>{product.name}</button></h3>
        <strong className="price">{pesos.format(product.price_cop)}</strong>
      </div>
      <p className="merchant-name">{product.merchant.name}</p>
      <p className="food-description">{product.description || 'Consulta la ficha para ver los detalles del negocio.'}</p>
      <div className="food-info">
        <span><Clock3 size={15} /> {product.hours_text}</span>
        {isWeekendOffer(product) && product.weekend_days && <span><CalendarDays size={15} /> {weekendDayText[product.weekend_days]}</span>}
      </div>
      <div className="food-bottom">
        <span className={`status ${product.status}`}>{availableText[product.status]}</span>
        <button className="text-action" onClick={onCompare} aria-pressed={selected}
          disabled={selectionFull && !selected} aria-label={`Comparar ${product.name} de ${product.merchant.name}`}>
          {selected ? <><Check size={15} /> Agregado</> : 'Comparar'}
        </button>
      </div>
    </div>
  </article>
}

function ProductDetail({ product, onReport }: { product: Product; onReport: () => void }) {
  const [english, setEnglish] = useState(false)
  const { merchant } = product
  const imageUrl = productImage(product.photo_key)
  const description = english ? product.description_en : product.description

  return <div lang={english ? 'en' : 'es'}>
    <div className="row-between">
      <p className="eyebrow">{merchant.municipality}</p>
      <div className="language-toggle" aria-label="Idioma de la ficha">
        <button aria-pressed={!english} onClick={() => setEnglish(false)}>ES</button>
        <button aria-pressed={english} onClick={() => setEnglish(true)}>EN</button>
      </div>
    </div>
    {imageUrl && <img className="detail-image" src={imageUrl} alt="" />}
    <h2>{english ? product.name_en || product.name : product.name}</h2>
    <p className="muted">{merchant.name} · {merchant.neighborhood || merchant.municipality}</p>
    {description && <p>{description}</p>}
    <dl className="detail-grid">
      <div><dt>{english ? 'Price' : 'Precio'}</dt><dd>{pesos.format(product.price_cop)} COP</dd></div>
      <div><dt>{english ? 'Hours' : 'Horario'}</dt><dd>{product.hours_text}</dd></div>
      <div><dt>{english ? 'Availability' : 'Disponibilidad'}</dt><dd>{english ? (product.status === 'sold_out' ? 'Sold out' : 'Available') : availableText[product.status]}</dd></div>
      <div><dt>{english ? 'Address' : 'Dirección'}</dt><dd>{merchant.address}</dd></div>
      <div><dt>{english ? 'Access' : 'Acceso'}</dt><dd lang="es">{merchant.access}</dd></div>
      <div><dt>{english ? 'Payment' : 'Pago'}</dt><dd lang="es">{merchant.payment}</dd></div>
    </dl>
    <div className="notice">
      <Clock3 size={18} /><span>{demoMode ? (english ? 'Example listing' : 'Ficha de ejemplo') : (english ? 'Information provided by the vendor' : 'Datos informados por el vendedor')}.
        {' '}{english ? 'Last updated' : 'Última actualización'} {updatedText(product.updated_at)}.</span>
    </div>
    <div className="row-actions detail-actions">
      <a className="button primary" href={mapUrl(merchant)} target="_blank" rel="noreferrer"><MapPin size={17} /> {english ? 'Open map' : 'Abrir mapa'}</a>
      <button className="button outline" onClick={onReport}><Flag size={16} /> {english ? 'Report information' : 'Reportar un dato'}</button>
    </div>
  </div>
}

function RouteDetail({ route, onReport }: { route: FoodRoute; onReport: () => void }) {
  const noticeUrl = safeNotice(route.official_notice_url)
  return <>
    <p className="eyebrow">{route.geography}</p>
    <h2>{route.name}</h2>
    <p>{route.summary}</p>
    <div className="row-actions muted"><span><Clock3 size={17} /> {route.duration}</span>
      <span>{route.reviewed_at ? `Revisada el ${updatedText(route.reviewed_at)}` : 'Recorrido referencial'}</span></div>
    <ol className="route-stops">
      {[...route.stops].sort((a, b) => a.position - b.position).map(stop => <li key={stop.id}>
        <span className="station">{stop.position}</span><div><strong>{stop.name}</strong><p>{stop.address}</p><p className="muted">{stop.note}</p></div>
      </li>)}
    </ol>
    <p className="muted">Responsable de reportes: {route.steward}.</p>
    <div className="row-actions detail-actions">
      {noticeUrl && <a className="button outline" href={noticeUrl} target="_blank" rel="noreferrer">Consultar avisos oficiales</a>}
      <button className="button primary" onClick={onReport}><Flag size={16} /> Reportar residuos</button>
    </div>
  </>
}

const productReportKinds = ['horario', 'precio', 'disponibilidad', 'dirección', 'acceso'] as const

function ReportForm({ initial, subject, close }: { initial: ReportInput; subject: string; close: () => void }) {
  const [id, setId] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const details = String(form.get('details')).trim()
    if (details.length < 5) {
      setError('Describe el caso en al menos 5 caracteres.')
      return
    }
    setBusy(true)
    setError('')
    try {
      setId(await submitReport({ ...initial, kind: (form.get('kind') ?? initial.kind) as ReportKind, details }))
    } catch (caught) {
      setError(message(caught))
    } finally {
      setBusy(false)
    }
  }

  if (id) return <>
    <div className="icon-tile"><Check /></div>
    <h2>Reporte recibido</h2>
    <p>Guarda este código para consultar el estado. La meta de primera atención es de 72 horas.</p>
    <label className="tracking-code">Código de seguimiento<input value={id} readOnly onFocus={event => event.target.select()} /></label>
    <a className="button primary" href={`#reportes/${id}`} onClick={close}>Consultar estado</a>
  </>

  return <>
    <p className="eyebrow">Brújula Mesa Caribe</p>
    <h2>{initial.routeId ? 'Reportar residuos' : 'Reportar un dato'}</h2>
    <p className="muted">{subject}</p>
    <form className="fields" onSubmit={submit}>
      {!initial.routeId && <label>¿Qué cambió?<select name="kind">
        {productReportKinds.map(kind => <option key={kind} value={kind}>{kind}</option>)}
      </select></label>}
      <label>{initial.routeId ? 'Describe el punto de la ruta y lo que encontraste' : 'Cuéntanos qué encontraste'}
        <textarea name="details" minLength={5} maxLength={360} rows={4} required /></label>
      <p className="muted form-note">Evita incluir nombres personales, teléfonos o documentos.</p>
      {error && <ErrorNotice text={error} />}
      <button className="button primary" type="submit" disabled={busy}>{busy ? 'Enviando…' : 'Enviar reporte'}</button>
    </form>
  </>
}

function Comparison({ products, onOpen }: { products: Product[]; onOpen: (item: Product) => void }) {
  return <>
    <h2>Compara tus opciones</h2>
    <div className="compare-grid">{products.map(item => <section key={item.id}>
      <h3>{item.name}</h3><p>{item.merchant.name}</p>
      <dl className="detail-grid">
        <div><dt>Precio</dt><dd>{pesos.format(item.price_cop)}</dd></div>
        <div><dt>Horario</dt><dd>{item.hours_text}</dd></div>
        <div><dt>Municipio</dt><dd>{item.merchant.municipality}</dd></div>
        <div><dt>Acceso</dt><dd>{item.merchant.access}</dd></div>
        <div><dt>Última actualización</dt><dd>{updatedText(item.updated_at)}</dd></div>
      </dl>
      <button className="button outline" onClick={() => onOpen(item)}>Ver ficha</button>
    </section>)}</div>
  </>
}

export function Home() {
  const catalog = useLoad(getCatalog, [])
  const [search, setSearch] = useState('')
  const [city, setCity] = useState<Municipality | 'Todos'>('Todos')
  const [showAll, setShowAll] = useState(false)
  const [compare, setCompare] = useState<string[]>([])
  const [detail, setDetail] = useState<Detail | null>(null)
  const { saturday, sunday } = upcomingWeekend()
  const products = catalog.data?.products ?? []
  const term = searchable(search)
  const eligible = products.filter(item =>
    (city === 'Todos' || item.merchant.municipality === city) &&
    (!term || searchable(`${item.name} ${item.name_en} ${item.merchant.name} ${item.merchant.neighborhood}`).includes(term))
  )
  const visible = showAll || term ? eligible : eligible.filter(item => isWeekendOffer(item))
  const picked = compare.flatMap(id => products.find(item => item.id === id) ?? [])
  const whatsappMessage = encodeURIComponent(`Qué comer este fin de semana en Mesa Caribe: ${location.origin}${location.pathname}#fin-de-semana`)

  function searchCatalog(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setShowAll(Boolean(term))
    document.getElementById('fin-de-semana')?.scrollIntoView()
  }

  useEffect(() => {
    if (location.hash === '#rutas' || location.hash === '#fin-de-semana') {
      const anchor = location.hash.slice(1)
      requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView())
    }
  }, [])

  return <main>
    <section className="shell hero">
      <div className="hero-copy">
        <p className="eyebrow"><span className="accent-dot" /> Barranquilla y Soledad</p>
        <h1>¿Qué comer<br /> este fin de<br className="hero-br" /> <em>semana?</em></h1>
        <p>Encuentra platos locales y consulta los precios y horarios que comparten los negocios del Atlántico.</p>
        <form className="search-box" role="search" onSubmit={searchCatalog}>
          <Search size={21} aria-hidden />
          <input type="search" value={search} onChange={event => setSearch(event.target.value)} aria-label="Buscar plato o negocio" placeholder="Busca un plato o negocio" />
          <button className="button primary" type="submit">Buscar</button>
        </form>
      </div>
      <div className="hero-visual">
        <img src="/media/hero.webp" alt="Chicharrón con yuca servido en una mesa de mercado" fetchPriority="high" />
        <div className="hero-caption"><MapPin size={15} /> Cocina del Atlántico</div>
      </div>
    </section>

    <section className="shell section" id="fin-de-semana">
      <div className="section-heading">
        <div><p className="eyebrow date-line"><CalendarDays size={16} /> {dateText(saturday)} al {dateText(sunday)}</p>
          <h2>{term ? 'Resultados de búsqueda' : showAll ? 'Explora los platos' : 'En el menú del fin de semana'}</h2></div>
        <button className="button outline small" onClick={() => { setSearch(''); setShowAll(!showAll && !term) }}>
          {showAll || term ? 'Ver fin de semana' : 'Ver todos los platos'}
        </button>
      </div>
      <div className="filter-row">
        <div className="filters" aria-label="Filtrar por municipio">
          {(['Todos', ...municipalities] as const).map(item => <button key={item} aria-pressed={item === city}
            onClick={() => setCity(item)}>{item}</button>)}
        </div>
        <a className="text-action share-link" href={`https://wa.me/?text=${whatsappMessage}`} target="_blank" rel="noreferrer">
          <Share2 size={16} /> Compartir agenda
        </a>
      </div>
      {catalog.loading && <Loading>Cargando la oferta local…</Loading>}
      {catalog.error && <ErrorNotice text="No pudimos cargar la agenda. Comprueba la conexión e intenta de nuevo." retry={catalog.reload} />}
      {catalog.data && visible.length === 0 && <div className="empty">
        <Search size={23} /><p>{term ? 'No encontramos coincidencias. Prueba otro plato o municipio.' : 'Aún no hay platos publicados para esta selección.'}</p>
      </div>}
      <div className="food-grid">
        {visible.map(item => <ProductCard key={item.id} product={item} selected={compare.includes(item.id)}
          selectionFull={compare.length >= 2} onOpen={() => setDetail({ product: item })}
          onCompare={() => setCompare(ids => ids.includes(item.id) ? ids.filter(id => id !== item.id) : [...ids, item.id])} />)}
      </div>
    </section>

    <section className="shell section routes-section" id="rutas">
      <div className="section-heading"><div><p className="eyebrow">Recorre el Atlántico</p><h2>Rutas y ferias</h2></div></div>
      <div className="routes-events">
        <div>
          {catalog.data?.routes.length === 0 && <p className="empty">Aún no hay recorridos publicados.</p>}
          {catalog.data?.routes.map(route => <article key={route.id} className="route-card">
            <div className="icon-tile"><MapPinned /></div>
            <div><p className="eyebrow">{route.geography}</p><h3>{route.name}</h3><p>{route.summary}</p>
              <button className="button outline small" onClick={() => setDetail({ route })}>Ver paradas y avisos</button></div>
          </article>)}
        </div>
        <aside className="events-card">
          <div className="row-actions"><CalendarDays size={22} /><h3>En la agenda</h3></div>
          {catalog.data?.events.length === 0 && <p className="muted">Por ahora no hay ferias programadas.</p>}
          {catalog.data?.events.map(event => <article key={event.id} className="event">
            <strong>{event.name}</strong><p>{dateText(event.starts_on)} · {event.hours_text}</p>
            <p className="muted">{event.venue}, {event.municipality}</p>
          </article>)}
        </aside>
      </div>
    </section>

    <section className="shell merchant-section">
      <div className="icon-tile"><Store /></div>
      <div><h2>¿Tienes un negocio de comida?</h2><p>Publica tus platos y avísales a tus clientes cuándo pueden encontrarte.</p></div>
      <a className="button primary" href="#vendedor">Ir al panel del vendedor</a>
    </section>

    {picked.length > 0 && <div className="compare-tray">
      <span>{picked.length} de 2 seleccionados</span>
      <button className="button primary small" disabled={picked.length !== 2} onClick={() => setDetail({ compare: picked })}>Comparar opciones</button>
      <button className="text-action" onClick={() => setCompare([])}>Limpiar</button>
    </div>}
    {detail && <Modal title="Detalle de Mesa Caribe" onClose={() => setDetail(null)} wide={'compare' in detail}>
      {'product' in detail && <ProductDetail product={detail.product} onReport={() => setDetail({
        report: { productId: detail.product.id, kind: 'horario', details: '' }, subject: detail.product.name,
      })} />}
      {'route' in detail && <RouteDetail route={detail.route} onReport={() => setDetail({
        report: { routeId: detail.route.id, kind: 'residuos', details: '' }, subject: detail.route.name,
      })} />}
      {'compare' in detail && <Comparison products={detail.compare} onOpen={product => setDetail({ product })} />}
      {'report' in detail && <ReportForm initial={detail.report} subject={detail.subject} close={() => setDetail(null)} />}
    </Modal>}
  </main>
}
