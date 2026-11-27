import { upcomingWeekend } from './model'
import type { FoodEvent, FoodRoute, Merchant, Product, ProductInput, Report, ReportInput, ReportStatus } from './model'
import { referenceDishes, referenceRoutes } from './prototype'

const fixtureMerchantId = (position: number) => `figma-merchant-${position}`
const fixtureProductId = (position: number) => `figma-product-${position}`

const vendorList: Merchant[] = referenceDishes.map(dish => ({
  id: fixtureMerchantId(dish.id), name: dish.business, municipality: dish.city, neighborhood: dish.barrio,
  address: `${dish.barrio}, ${dish.city}`, kind: dish.businessType, access: dish.access,
  payment: dish.payment, is_published: true, is_example: true,
}))

function seedProducts(): Product[] {
  const { saturday } = upcomingWeekend()
  return referenceDishes.map((dish, index) => ({
    id: fixtureProductId(dish.id), merchant_id: fixtureMerchantId(dish.id), merchant: vendorList[index],
    name: dish.name, name_en: dish.en, description: '', description_en: '',
    price_cop: dish.price, hours_text: dish.hours, status: 'available',
    weekend_date: index < 3 ? saturday : null, weekend_days: index < 3 ? 'both' : null,
    photo_key: null, photo_path: dish.image, catalog_position: dish.id,
    updated_at: '2026-11-24T13:00:00.000Z',
  }))
}

export const demoRoutes: FoodRoute[] = referenceRoutes.map((route, index) => ({
  id: `figma-route-${index + 1}`, name: route.title, geography: route.city,
  duration: route.time, summary: 'Recorrido de ejemplo del prototipo.', steward: 'Equipo de Rutas del Sabor',
  official_notice_url: null, reviewed_at: null, is_example: true,
  featured_product_id: fixtureProductId(route.dish.id), catalog_position: index + 1,
  stop_count_hint: Number(route.stops.split(' ')[0]),
  stops: [{
    id: `figma-stop-${index + 1}`, position: 1, name: route.dish.business,
    address: `${route.dish.barrio}, ${route.dish.city}`, note: route.dish.name,
  }],
}))

export function demoEvents(): FoodEvent[] {
  const { saturday, today } = upcomingWeekend()
  if (today > saturday) return []
  return [{
    id: 'mesa-plaza', name: 'Mañana de fritos en la plaza', starts_on: saturday, municipality: 'Barranquilla',
    venue: 'Plaza del centro', hours_text: '08:00–12:00',
  }]
}

type DemoStore = { products: Product[]; reports: Report[] }
const demoKey = 'mesa-caribe-mvp-v1'

function readDemo(): DemoStore {
  const saved = localStorage.getItem(demoKey)
  if (saved) {
    try {
      const parsed = JSON.parse(saved) as DemoStore
      if (Array.isArray(parsed.products) && Array.isArray(parsed.reports)) {
        if (!parsed.products.some(product => product.catalog_position != null)) {
          parsed.products = [...seedProducts(), ...parsed.products]
          writeDemo(parsed)
        }
        return parsed
      }
    } catch { /* Restore the demo from its original data. */ }
  }
  const initial = { products: seedProducts(), reports: [] }
  writeDemo(initial)
  return initial
}

function writeDemo(value: DemoStore) {
  localStorage.setItem(demoKey, JSON.stringify(value))
}

export function demoProducts() {
  return readDemo().products
}

export function demoMerchants() {
  return Array.from(new Map([...vendorList, ...readDemo().products.map(item => item.merchant)].map(merchant => [merchant.id, merchant])).values())
}

export function saveDemoProduct(merchantId: string, input: ProductInput, previous?: Product) {
  const model = readDemo()
  const current = model.products.find(product => product.id === previous?.id)
  if (previous && (!current || current.updated_at !== previous.updated_at)) {
    throw new Error('La ficha cambió en otra ventana. Reabre el panel e intenta nuevamente.')
  }
  const merchant = demoMerchants().find(item => item.id === merchantId)
  if (!merchant) throw new Error('Selecciona un negocio.')
  const product: Product = {
    ...input, id: current?.id ?? crypto.randomUUID(), merchant_id: merchant.id, merchant,
    photo_key: current?.photo_key ?? null, photo_path: current?.photo_path, catalog_position: current?.catalog_position, updated_at: new Date().toISOString(),
  }
  model.products = [...model.products.filter(item => item.id !== product.id), product]
  writeDemo(model)
}

export function submitDemoReport(input: ReportInput) {
  const model = readDemo()
  const route = demoRoutes.find(item => item.id === input.routeId)
  const product = model.products.find(item => item.id === input.productId && item.status !== 'paused')
  if ((!route && !product) || (route && product)) throw new Error('La ficha o ruta ya no está disponible.')
  const report: Report = {
    id: crypto.randomUUID(), route_id: route?.id ?? null, product_id: product?.id ?? null, kind: input.kind,
    details: input.details, status: 'pending', assigned_role: route?.steward ?? 'Equipo de verificación',
    created_at: new Date().toISOString(), first_response_at: null, resolved_at: null,
    resolution_note: null, route: route ? { name: route.name } : null,
    product: product ? { name: product.name, name_en: product.name_en, merchant: { name: product.merchant.name } } : null,
  }
  model.reports.unshift(report)
  writeDemo(model)
  return report.id
}

export function demoReports() {
  return readDemo().reports
}

export function reviewDemoReport(reportId: string, status: ReportStatus, resolutionNote: string | null) {
  const model = readDemo()
  const report = model.reports.find(item => item.id === reportId)
  if (!report) throw new Error('El reporte ya no está disponible.')
  if (report.status === 'resolved' || status === 'pending') throw new Error('El estado del reporte cambió.')
  const timestamp = new Date().toISOString()
  report.status = status
  report.first_response_at ??= timestamp
  if (status === 'resolved') {
    report.resolved_at = timestamp
    report.resolution_note = resolutionNote
  }
  writeDemo(model)
}
