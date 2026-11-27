export const municipalities = ['Barranquilla', 'Soledad'] as const
export type Municipality = string
export type Availability = 'available' | 'sold_out' | 'paused'
export type WeekendDays = 'sat' | 'sun' | 'both'
export type ReportStatus = 'pending' | 'in_review' | 'resolved'
export type ReportKind = 'horario' | 'precio' | 'disponibilidad' | 'dirección' | 'acceso' | 'residuos'

export interface Merchant {
  id: string
  name: string
  municipality: Municipality
  neighborhood: string
  address: string
  kind: string
  access: string
  payment: string
  is_published: boolean
  is_example?: boolean
  latitude?: number | null
  longitude?: number | null
}

export interface ProductInput {
  name: string
  name_en: string
  description: string
  description_en: string
  price_cop: number
  hours_text: string
  status: Availability
  weekend_date: string | null
  weekend_days: WeekendDays | null
}

export interface Product extends ProductInput {
  id: string
  merchant_id: string
  photo_key: string | null
  photo_path?: string | null
  catalog_position?: number | null
  updated_at: string
  merchant: Merchant
}

export interface RouteStop {
  id: string
  position: number
  name: string
  address: string
  note: string
}

export interface FoodRoute {
  id: string
  name: string
  geography: string
  duration: string
  summary: string
  steward: string
  official_notice_url: string | null
  reviewed_at: string | null
  stops: RouteStop[]
  is_example?: boolean
  featured_product_id?: string | null
  catalog_position?: number | null
  stop_count_hint?: number | null
}

export interface FoodEvent {
  id: string
  name: string
  starts_on: string
  municipality: Municipality
  venue: string
  hours_text: string
}

export interface ReportInput {
  productId?: string
  routeId?: string
  kind: ReportKind
  details: string
}

export interface ReportStatusData {
  id: string
  status: ReportStatus
  assigned_role: string
  created_at: string
  first_response_at: string | null
  resolved_at: string | null
}

export interface Report extends ReportStatusData {
  kind: ReportKind
  details: string
  product_id: string | null
  route_id: string | null
  resolution_note: string | null
  product?: { name: string; name_en?: string; merchant: { name: string } | null } | null
  route?: { name: string } | null
}

export const availableText: Record<Availability, string> = {
  available: 'Disponible',
  sold_out: 'Agotado',
  paused: 'En pausa',
}

export const reportStatusText: Record<ReportStatus, string> = {
  pending: 'Recibido',
  in_review: 'En revisión',
  resolved: 'Resuelto',
}

export const weekendDayText: Record<WeekendDays, string> = {
  sat: 'Sábado',
  sun: 'Domingo',
  both: 'Sábado y domingo',
}

export const pesos = new Intl.NumberFormat('es-CO', {
  style: 'currency', currency: 'COP', maximumFractionDigits: 0,
})

const calendar = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Bogota',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const shortDate = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'UTC', day: 'numeric', month: 'short',
})
const updatedDate = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
})

export function localDate(now = new Date()) {
  const parts = Object.fromEntries(calendar.formatToParts(now).map(({ type, value }) => [type, value]))
  return `${parts.year}-${parts.month}-${parts.day}`
}

export function shiftDate(date: string, days: number) {
  const result = new Date(`${date}T00:00:00Z`)
  result.setUTCDate(result.getUTCDate() + days)
  return result.toISOString().slice(0, 10)
}

export function upcomingWeekend(now = new Date()) {
  const today = localDate(now)
  const day = new Date(`${today}T00:00:00Z`).getUTCDay()
  const saturday = shiftDate(today, day === 0 ? -1 : 6 - day)
  return { saturday, sunday: shiftDate(saturday, 1), today }
}

export function saturdayChoices() {
  const { saturday } = upcomingWeekend()
  return Array.from({ length: 5 }, (_, i) => shiftDate(saturday, i * 7))
}

export function dateText(date: string, locale = 'es-CO') {
  return (locale === 'es-CO' ? shortDate : new Intl.DateTimeFormat(locale, { timeZone: 'UTC', day: 'numeric', month: 'short' })).format(new Date(`${date}T12:00:00Z`))
}

export function updatedText(iso: string, locale = 'es-CO') {
  return (locale === 'es-CO' ? updatedDate : new Intl.DateTimeFormat(locale, {
    timeZone: 'America/Bogota', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
  })).format(new Date(iso))
}

export function isWeekendOffer(product: Product, now = new Date()) {
  const { saturday, sunday, today } = upcomingWeekend(now)
  return product.status === 'available'
    && product.weekend_date === saturday
    && product.weekend_days !== null
    && (today < sunday || product.weekend_days !== 'sat')
}

export function searchable(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

export function mapUrl(merchant: Merchant) {
  const query = encodeURIComponent(`${merchant.name}, ${merchant.address}, ${merchant.municipality}, Atlántico`)
  return `https://www.google.com/maps/search/?api=1&query=${query}`
}

export function safeNotice(url: string | null) {
  if (!url) return null
  try {
    const candidate = new URL(url)
    return candidate.protocol === 'https:' ? candidate.toString() : null
  } catch {
    return null
  }
}

export function reportIdValid(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
}
