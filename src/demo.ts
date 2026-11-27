import { upcomingWeekend } from './model'
import type { FoodEvent, FoodRoute, Merchant, Product, ProductInput, Report, ReportInput, ReportStatus } from './model'

const vendorList: Merchant[] = [
  {
    id: 'plaza', name: 'Fritos de la Plaza', municipality: 'Barranquilla', neighborhood: 'Centro',
    address: 'Centro, Barranquilla', kind: 'Puesto de plaza', access: 'A nivel de calle',
    payment: 'Efectivo · Nequi', is_published: true,
  },
  {
    id: 'sole', name: 'Fogón Soledeño', municipality: 'Soledad', neighborhood: 'Centro',
    address: 'Centro, Soledad', kind: 'Cocina familiar', access: 'Entrada sin escalón',
    payment: 'Efectivo', is_published: true,
  },
  {
    id: 'patio', name: 'El Patio del Sabor', municipality: 'Barranquilla', neighborhood: 'Barrio Abajo',
    address: 'Barrio Abajo, Barranquilla', kind: 'Cocina familiar', access: 'Por confirmar',
    payment: 'Efectivo · tarjeta', is_published: true,
  },
]

function seedProducts(): Product[] {
  const { saturday } = upcomingWeekend()
  const updated = new Date().toISOString()
  return [
    {
      id: 'arepa', merchant_id: 'plaza', merchant: vendorList[0], name: 'Arepa de huevo', name_en: 'Fried egg arepa',
      description: 'Masa de maíz dorada y crujiente, con huevo en el centro.',
      description_en: 'A crispy fried corn arepa with an egg inside.',
      price_cop: 6000, hours_text: '07:00–11:30', status: 'available', weekend_date: saturday,
      weekend_days: 'sat', photo_key: 'arepa', updated_at: updated,
    },
    {
      id: 'butifarra', merchant_id: 'sole', merchant: vendorList[1], name: 'Butifarra soledeña', name_en: 'Soledad-style sausages',
      description: 'Butifarras con limón y bollo de yuca para acompañar.',
      description_en: 'Small local sausages with lime and steamed cassava.',
      price_cop: 12000, hours_text: '09:00–14:00', status: 'available', weekend_date: saturday,
      weekend_days: 'both', photo_key: 'butifarra', updated_at: updated,
    },
    {
      id: 'chicharron', merchant_id: 'patio', merchant: vendorList[2], name: 'Chicharrón con yuca', name_en: 'Crispy pork belly with yuca',
      description: 'Chicharrón recién hecho con yuca cocida y limón.',
      description_en: 'Fresh crispy pork belly with boiled cassava and lime.',
      price_cop: 18000, hours_text: '12:00–16:00', status: 'available', weekend_date: saturday,
      weekend_days: 'sun', photo_key: 'chicharron', updated_at: updated,
    },
    {
      id: 'chicharron-sole', merchant_id: 'sole', merchant: vendorList[1], name: 'Chicharrón con yuca', name_en: 'Crispy pork belly with yuca',
      description: 'Porción de chicharrón con yuca y suero costeño.',
      description_en: 'Crispy pork belly with cassava and a local cultured cream.',
      price_cop: 16000, hours_text: '12:00–15:00', status: 'available', weekend_date: null,
      weekend_days: null, photo_key: 'chicharron', updated_at: updated,
    },
  ]
}

export const demoRoutes: FoodRoute[] = [
  {
    id: 'ruta-piloto', name: 'De la plaza a Soledad', geography: 'Barranquilla · Soledad',
    duration: '2 h 30 min estimadas',
    summary: 'Dos paradas para probar fritos de plaza y la tradición soledeña.',
    steward: 'Equipo de la ruta piloto', reviewed_at: null, official_notice_url: null,
    stops: [
      { id: 'plaza', position: 1, name: 'Fritos de la Plaza', address: 'Centro, Barranquilla', note: 'Arepa de huevo en la mañana.' },
      { id: 'sole', position: 2, name: 'Fogón Soledeño', address: 'Centro, Soledad', note: 'Butifarra y bollo de yuca.' },
    ],
  },
]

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
      if (Array.isArray(parsed.products) && Array.isArray(parsed.reports)) return parsed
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
  return vendorList
}

export function saveDemoProduct(merchantId: string, input: ProductInput, previous?: Product) {
  const model = readDemo()
  const current = model.products.find(product => product.id === previous?.id)
  if (previous && (!current || current.updated_at !== previous.updated_at)) {
    throw new Error('La ficha cambió en otra ventana. Reabre el panel e intenta nuevamente.')
  }
  const merchant = vendorList.find(item => item.id === merchantId)
  if (!merchant) throw new Error('Selecciona un negocio.')
  const product: Product = {
    ...input, id: current?.id ?? crypto.randomUUID(), merchant_id: merchant.id, merchant,
    photo_key: current?.photo_key ?? null, updated_at: new Date().toISOString(),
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
    product: product ? { name: product.name, merchant: { name: product.merchant.name } } : null,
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
