import { useState } from 'react'
import type { FormEvent } from 'react'
import { CalendarDays, ClipboardList, Package, Plus, Store, Utensils } from 'lucide-react'
import type { Session } from '@supabase/supabase-js'
import {
  demoMode, getReports, getSellerMerchants, getSellerProducts, isOperator, saveProduct, signIn, updateReport,
} from './api'
import {
  availableText, dateText, isWeekendOffer, pesos, reportStatusText, saturdayChoices, updatedText, weekendDayText,
} from './model'
import type { Availability, Merchant, Product, Report, ReportStatus, WeekendDays } from './model'
import { ErrorNotice, Loading, message, Modal, useLoad } from './ui'

export function SignInForm() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError('')
    setBusy(true)
    try {
      await signIn(String(form.get('email')).trim(), String(form.get('password')))
    } catch (caught) {
      setError(message(caught))
    } finally {
      setBusy(false)
    }
  }

  return <section className="auth-card">
    <div className="icon-tile"><Store /></div>
    <h1>Entra a tu panel</h1>
    <p className="muted">Accede con la cuenta que el equipo de Mesa Caribe vinculó a tu negocio.</p>
    <form className="fields" onSubmit={login}>
      <label>Correo electrónico<input name="email" type="email" required autoComplete="username" /></label>
      <label>Contraseña<input name="password" type="password" required autoComplete="current-password" /></label>
      {error && <ErrorNotice text={error} />}
      <button type="submit" className="button primary" disabled={busy}>{busy ? 'Ingresando…' : 'Iniciar sesión'}</button>
    </form>
  </section>
}

function ProductEditor({ merchant, product, onClose, onSave }: {
  merchant: Merchant; product?: Product; onClose: () => void; onSave: () => void
}) {
  const [weekend, setWeekend] = useState(product?.weekend_date ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const weekends = saturdayChoices()
  const title = product ? 'Editar producto' : 'Nuevo producto'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = (name: string) => String(form.get(name) ?? '').trim()
    const name = value('name')
    const hours = value('hours')
    if (name.length < 2 || hours.length < 2) {
      setError('Escribe un nombre y un horario de al menos dos caracteres.')
      return
    }
    setError('')
    setBusy(true)
    try {
      await saveProduct(merchant.id, {
        name, name_en: value('name_en'), description: value('description'), description_en: value('description_en'),
        price_cop: Number(value('price')), hours_text: hours, status: value('status') as Availability,
        weekend_date: weekend || null, weekend_days: weekend ? value('days') as WeekendDays : null,
      }, product)
      onSave()
    } catch (caught) {
      setError(message(caught))
    } finally {
      setBusy(false)
    }
  }

  return <Modal title={title} onClose={() => { if (!busy) onClose() }}>
    <p className="eyebrow">{merchant.name}</p>
    <h2>{title}</h2>
    <form className="fields" onSubmit={submit}>
      <label>Nombre del plato<input name="name" autoFocus required minLength={2} maxLength={100} defaultValue={product?.name} /></label>
      <label>Descripción<textarea name="description" maxLength={320} rows={2} defaultValue={product?.description} /></label>
      <details className="translation-fields">
        <summary>Agregar traducción al inglés</summary>
        <label>Nombre en inglés<input name="name_en" maxLength={100} defaultValue={product?.name_en} /></label>
        <label>Descripción en inglés<textarea name="description_en" maxLength={320} rows={2} defaultValue={product?.description_en} /></label>
      </details>
      <div className="field-pair">
        <label>Precio en COP<input name="price" type="number" required min={0} max={1000000} step={1} defaultValue={product?.price_cop} /></label>
        <label>Horario de venta<input name="hours" placeholder="08:00–12:00" required minLength={2} maxLength={100} defaultValue={product?.hours_text} /></label>
      </div>
      <label>Disponibilidad<select name="status" defaultValue={product?.status ?? 'available'}>
        <option value="available">Disponible</option><option value="sold_out">Agotado</option><option value="paused">En pausa</option>
      </select></label>
      <div className="field-pair">
        <label>Fin de semana<select value={weekend} onChange={event => setWeekend(event.target.value)}>
          <option value="">Sin programar</option>
          {product?.weekend_date && !weekends.includes(product.weekend_date) &&
            <option value={product.weekend_date}>{dateText(product.weekend_date)} (fecha anterior)</option>}
          {weekends.map(date => <option key={date} value={date}>Sábado {dateText(date)}</option>)}
        </select></label>
        {weekend && <label>Días de venta<select name="days" defaultValue={product?.weekend_days ?? 'both'}>
          <option value="both">Sábado y domingo</option><option value="sat">Solo sábado</option><option value="sun">Solo domingo</option>
        </select></label>}
      </div>
      {error && <ErrorNotice text={error} />}
      <button className="button primary" type="submit" disabled={busy}>{busy ? 'Guardando…' : 'Guardar producto'}</button>
    </form>
  </Modal>
}

function SellerProducts({ merchant }: { merchant: Merchant }) {
  const products = useLoad(() => getSellerProducts(merchant.id), [merchant.id])
  const [editor, setEditor] = useState<{ product?: Product } | null>(null)
  const [saved, setSaved] = useState(false)
  const items = products.data ?? []

  return <>
    <div className="stats">
      <div className="stat"><Utensils /><span>Productos</span><strong>{items.length}</strong></div>
      <div className="stat"><CalendarDays /><span>Este fin de semana</span><strong>{items.filter(item => isWeekendOffer(item)).length}</strong></div>
      <div className="stat"><Package /><span>Agotados</span><strong>{items.filter(item => item.status === 'sold_out').length}</strong></div>
    </div>
    <section className="panel">
      <div className="panel-head">
        <div><h2>Mis productos</h2><p className="muted">{merchant.municipality} · {merchant.kind}</p></div>
        <button className="button primary" onClick={() => { setSaved(false); setEditor({}) }}><Plus size={17} /> Nuevo producto</button>
      </div>
      {!merchant.is_published && <p className="notice">El negocio está pendiente de publicación. Puedes preparar tus fichas mientras Mesa Caribe revisa el perfil.</p>}
      {saved && <p className="notice success" role="status">Producto guardado.</p>}
      {products.loading && <Loading>Cargando tus productos…</Loading>}
      {products.error && <ErrorNotice text={products.error} retry={products.reload} />}
      {products.data?.length === 0 && <p className="empty">Agrega tu primer plato y programa cuándo estará disponible.</p>}
      <div className="seller-list">
        {items.map(item => <div className="seller-row" key={item.id}>
          <div><strong>{item.name}</strong><div className="muted">{item.hours_text} · Editado {updatedText(item.updated_at)}</div></div>
          <span>{pesos.format(item.price_cop)}</span>
          <span className={`status ${item.status}`}>{availableText[item.status]}</span>
          <span>{item.weekend_date && item.weekend_days ? `${dateText(item.weekend_date)} · ${weekendDayText[item.weekend_days]}` : 'Sin programar'}</span>
          <button className="button outline small" aria-label={`Editar ${item.name}`} onClick={() => { setSaved(false); setEditor({ product: item }) }}>Editar</button>
        </div>)}
      </div>
    </section>
    {editor && <ProductEditor merchant={merchant} product={editor.product} onClose={() => setEditor(null)}
      onSave={() => { setEditor(null); setSaved(true); products.reload() }} />}
  </>
}

export function SellerDashboard({ session }: { session: Session | null }) {
  const userId = session?.user.id ?? ''
  const merchants = useLoad(() => getSellerMerchants(userId), [userId])
  const [selected, setSelected] = useState<string>('')
  const merchant = merchants.data?.find(item => item.id === selected) ?? merchants.data?.[0]

  return <main className="shell page dashboard">
    <div className="page-heading">
      <div><p className="eyebrow">Vitrina del negocio</p><h1>Panel del vendedor</h1><p>Actualiza precios, horarios y la oferta del fin de semana.</p></div>
      {merchant && <label className="store-select">Negocio<select value={merchant.id} onChange={event => setSelected(event.target.value)}>
        {merchants.data?.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>}
    </div>
    {merchants.loading && <Loading>Cargando negocios…</Loading>}
    {merchants.error && <ErrorNotice text={merchants.error} retry={merchants.reload} />}
    {merchants.data?.length === 0 && <p className="notice">Tu cuenta aún no está vinculada a un negocio. Contacta al equipo de Mesa Caribe.</p>}
    {merchant && <SellerProducts key={merchant.id} merchant={merchant} />}
  </main>
}

function OperatorReports() {
  const reports = useLoad(getReports, [])
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [closing, setClosing] = useState<Report | null>(null)

  async function change(report: Report, status: ReportStatus, resolutionNote: string | null = null) {
    setPending(report.id)
    setError('')
    try {
      await updateReport(report, status, resolutionNote)
      setClosing(null)
      reports.reload()
    } catch (caught) {
      setError(message(caught))
    } finally {
      setPending(null)
    }
  }

  return <section className="panel">
    <div className="panel-head"><h2>Reportes recibidos</h2><button className="button outline small" onClick={reports.reload}>Actualizar</button></div>
    {reports.loading && <Loading />}
    {reports.error && <ErrorNotice text={reports.error} retry={reports.reload} />}
    {error && <ErrorNotice text={error} />}
    {reports.data?.length === 0 && <p className="empty">Todavía no hay reportes. Los casos aparecerán aquí con su responsable y estado.</p>}
    {reports.data?.map(report => <article key={report.id} className="report-entry">
      <div className="row-between"><strong className="capitalize">{report.kind}</strong><span className="status">{reportStatusText[report.status]}</span></div>
      {report.route && <p><strong>{report.route.name}</strong></p>}
      {report.product && <p><strong>{report.product.name}</strong>{report.product.merchant && ` · ${report.product.merchant.name}`}</p>}
      <p>{report.details}</p>
      <p className="muted">{report.assigned_role} · Recibido {updatedText(report.created_at)}</p>
      {report.first_response_at && <p className="muted">Primera atención {updatedText(report.first_response_at)} · {
        new Date(report.first_response_at).getTime() - new Date(report.created_at).getTime() <= 72 * 3600000 ? 'Dentro de la meta de 72 h' : 'Fuera de la meta de 72 h'
      }</p>}
      {report.resolution_note && <p className="muted">Acción registrada: {report.resolution_note}</p>}
      <div className="row-actions">
        {report.status === 'pending' && <button className="button outline small" disabled={pending !== null}
          onClick={() => change(report, 'in_review')}>Iniciar revisión</button>}
        {report.status === 'in_review' && <button className="button primary small" disabled={pending !== null}
          onClick={() => { setError(''); setClosing(report) }}>Marcar resuelto</button>}
      </div>
    </article>)}
    {closing && <Modal title="Cerrar reporte" onClose={() => { if (!pending) setClosing(null) }}>
      <h2>Cerrar reporte</h2>
      <form className="fields" onSubmit={event => {
        event.preventDefault()
        const note = String(new FormData(event.currentTarget).get('resolution')).trim()
        if (note.length < 5) {
          setError('Describe la acción tomada en al menos 5 caracteres.')
          return
        }
        void change(closing, 'resolved', note)
      }}>
        <label>¿Cómo se atendió?<textarea name="resolution" required minLength={5} maxLength={360} rows={3} /></label>
        {error && <ErrorNotice text={error} />}
        <button className="button primary" type="submit" disabled={pending !== null}>Guardar cierre</button>
      </form>
    </Modal>}
  </section>
}

export function OperationsDashboard({ session }: { session: Session | null }) {
  const userId = session?.user.id ?? ''
  const access = useLoad(() => isOperator(userId), [userId])
  return <main className="shell page dashboard">
    <div className="page-heading"><div><p className="eyebrow">Brújula</p><h1>Operación</h1>
      <p>Atiende los reportes de fichas y residuos. Meta de primera atención de 72 horas.</p></div>
      <div className="icon-tile"><ClipboardList /></div></div>
    {access.loading && <Loading />}
    {access.error && <ErrorNotice text={access.error} retry={access.reload} />}
    {access.data === false && <p className="notice">Esta vista requiere una cuenta de operación de Mesa Caribe.</p>}
    {(demoMode || access.data === true) && <OperatorReports />}
  </main>
}
