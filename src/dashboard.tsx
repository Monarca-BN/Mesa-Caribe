import { useState } from 'react'
import type { FormEvent } from 'react'
import { CalendarDays, Package, Plus, Store, Utensils } from 'lucide-react'
import type { Session } from '@supabase/supabase-js'
import {
  getSellerMerchants, getSellerProducts, saveProduct, signIn,
} from './api'
import {
  availableText, dateText, isWeekendOffer, pesos, saturdayChoices, updatedText, weekendDayText,
} from './model'
import type { Availability, Merchant, Product, WeekendDays } from './model'
import { ErrorNotice, Loading, message, Modal, useLoad } from './ui'
import { useLocale } from './locale'

export function SignInForm() {
  const { t } = useLocale()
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
    <h1>{t("Entra a tu panel")}</h1>
    <p className="muted">{t("Accede con la cuenta que el equipo de Mesa Caribe vinculó a tu negocio.")}</p>
    <form className="fields" onSubmit={login}>
      <label>{t("Correo electrónico")}<input name="email" type="email" required autoComplete="username" /></label>
      <label>{t("Contraseña")}<input name="password" type="password" required autoComplete="current-password" /></label>
      {error && <ErrorNotice text={error} />}
      <button type="submit" className="button primary" disabled={busy}>{t(busy ? 'Ingresando…' : 'Iniciar sesión')}</button>
    </form>
  </section>
}

function ProductEditor({ merchant, product, onClose, onSave }: {
  merchant: Merchant; product?: Product; onClose: () => void; onSave: () => void
}) {
  const { locale, interpolate, t } = useLocale()
  const [weekend, setWeekend] = useState(product?.weekend_date ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const weekends = saturdayChoices()
  const title = t(product ? 'Editar producto' : 'Nuevo producto')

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
      <label>{t("Nombre del plato en español")}<input name="name" lang="es-CO" autoFocus required minLength={2} maxLength={100} defaultValue={product?.name} /></label>
      <label>{t("Descripción en español")}<textarea name="description" lang="es-CO" maxLength={320} rows={2} defaultValue={product?.description} /></label>
      <details className="translation-fields">
        <summary>{t("Agregar traducción al inglés")}</summary>
        <label>{t("Nombre en inglés")}<input name="name_en" lang="en-US" maxLength={100} defaultValue={product?.name_en} /></label>
        <label>{t("Descripción en inglés")}<textarea name="description_en" lang="en-US" maxLength={320} rows={2} defaultValue={product?.description_en} /></label>
      </details>
      <div className="field-pair">
        <label>{t("Precio en COP")}<input name="price" type="number" required min={0} max={1000000} step={1} defaultValue={product?.price_cop} /></label>
        <label>{t("Horario de venta")}<input name="hours" placeholder="08:00–12:00" required minLength={2} maxLength={100} defaultValue={product?.hours_text} /></label>
      </div>
      <label>{t("Disponibilidad")}<select name="status" defaultValue={product?.status ?? 'available'}>
        <option value="available">{t("Disponible")}</option><option value="sold_out">{t("Agotado")}</option><option value="paused">{t("En pausa")}</option>
      </select></label>
      <div className="field-pair">
        <label>{t("Fin de semana")}<select value={weekend} onChange={event => setWeekend(event.target.value)}>
          <option value="">{t("Sin programar")}</option>
          {product?.weekend_date && !weekends.includes(product.weekend_date) &&
            <option value={product.weekend_date}>{interpolate('{date} (fecha anterior)', { date: dateText(product.weekend_date, locale) })}</option>}
          {weekends.map(date => <option key={date} value={date}>{interpolate('Sábado {date}', { date: dateText(date, locale) })}</option>)}
        </select></label>
        {weekend && <label>{t("Días de venta")}<select name="days" defaultValue={product?.weekend_days ?? 'both'}>
          <option value="both">{t("Sábado y domingo")}</option><option value="sat">{t("Solo sábado")}</option><option value="sun">{t("Solo domingo")}</option>
        </select></label>}
      </div>
      {error && <ErrorNotice text={error} />}
      <button className="button primary" type="submit" disabled={busy}>{t(busy ? 'Guardando…' : 'Guardar producto')}</button>
    </form>
  </Modal>
}

function SellerProducts({ merchant }: { merchant: Merchant }) {
  const { locale, interpolate, productName, t } = useLocale()
  const products = useLoad(() => getSellerProducts(merchant.id), [merchant.id])
  const [editor, setEditor] = useState<{ product?: Product } | null>(null)
  const [saved, setSaved] = useState(false)
  const items = products.data ?? []

  return <>
    <div className="stats">
      <div className="stat"><Utensils /><span>{t("Productos")}</span><strong>{items.length}</strong></div>
      <div className="stat"><CalendarDays /><span>{t("Este fin de semana")}</span><strong>{items.filter(item => isWeekendOffer(item)).length}</strong></div>
      <div className="stat"><Package /><span>{t("Agotados")}</span><strong>{items.filter(item => item.status === 'sold_out').length}</strong></div>
    </div>
    <section className="panel">
      <div className="panel-head">
        <div><h2>{t("Mis productos")}</h2><p className="muted">{merchant.municipality} · {t(merchant.kind)}</p></div>
        <button className="button primary" onClick={() => { setSaved(false); setEditor({}) }}><Plus size={17} /> {t("Nuevo producto")}</button>
      </div>
      {!merchant.is_published && <p className="notice">{t("El negocio está pendiente de publicación. Puedes preparar tus fichas mientras Mesa Caribe revisa el perfil.")}</p>}
      {saved && <p className="notice success" role="status">{t("Producto guardado.")}</p>}
      {products.loading && <Loading>{t("Cargando tus productos…")}</Loading>}
      {products.error && <ErrorNotice text={products.error} retry={products.reload} />}
      {products.data?.length === 0 && <p className="empty">{t("Agrega tu primer plato y programa cuándo estará disponible.")}</p>}
      <div className="seller-list">
        {items.map(item => <div className="seller-row" key={item.id}>
          <div><strong>{productName(item)}</strong><div className="muted">{t(item.hours_text)} · {interpolate('Editado {date}', { date: updatedText(item.updated_at, locale) })}</div></div>
          <span>{pesos.format(item.price_cop)} COP</span>
          <span className={`status ${item.status}`}>{t(availableText[item.status])}</span>
          <span>{item.weekend_date && item.weekend_days ? `${dateText(item.weekend_date, locale)} · ${t(weekendDayText[item.weekend_days])}` : t('Sin programar')}</span>
          <button className="button outline small" aria-label={interpolate('Editar {dish}', { dish: productName(item) })} onClick={() => { setSaved(false); setEditor({ product: item }) }}>{t("Editar")}</button>
        </div>)}
      </div>
    </section>
    {editor && <ProductEditor merchant={merchant} product={editor.product} onClose={() => setEditor(null)}
      onSave={() => { setEditor(null); setSaved(true); products.reload() }} />}
  </>
}

export function SellerDashboard({ session }: { session: Session | null }) {
  const { t } = useLocale()
  const userId = session?.user.id ?? ''
  const merchants = useLoad(() => getSellerMerchants(userId), [userId])
  const [selected, setSelected] = useState<string>('')
  const merchant = merchants.data?.find(item => item.id === selected) ?? merchants.data?.[0]

  return <section className="page dashboard">
    <div className="page-heading">
      <div><p className="eyebrow">{t("Vitrina del negocio")}</p><h1>{t("Panel del vendedor")}</h1><p>{t("Actualiza precios, horarios y la oferta del fin de semana.")}</p></div>
      {merchant && <label className="store-select">{t("Negocio")}<select value={merchant.id} onChange={event => setSelected(event.target.value)}>
        {merchants.data?.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>}
    </div>
    {merchants.loading && <Loading>{t("Cargando negocios…")}</Loading>}
    {merchants.error && <ErrorNotice text={merchants.error} retry={merchants.reload} />}
    {merchants.data?.length === 0 && <p className="notice">{t("Tu cuenta aún no está vinculada a un negocio. Contacta al equipo de Mesa Caribe.")}</p>}
    {merchant && <SellerProducts key={merchant.id} merchant={merchant} />}
  </section>
}
