import { createClient } from '@supabase/supabase-js'
import type { Session } from '@supabase/supabase-js'
import {
  demoEvents, demoMerchants, demoProducts, demoReports, demoRoutes,
  reviewDemoReport, saveDemoProduct, submitDemoReport,
} from './demo'
import { upcomingWeekend } from './model'
import type {
  FoodEvent, FoodRoute, Merchant, Product, ProductInput, Report, ReportInput, ReportStatus, ReportStatusData,
} from './model'

const projectUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const publicKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
const supabase = projectUrl && publicKey ? createClient(projectUrl, publicKey) : null
export const demoMode = supabase === null

function dataFrom<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(error.message)
  return data
}

const productsQuery = '*, merchant:mc_merchants!inner(*)'

export async function getCatalog() {
  if (!supabase) return {
    products: demoProducts().filter(item => item.status !== 'paused').sort((left, right) =>
      (left.catalog_position ?? Infinity) - (right.catalog_position ?? Infinity)
      || right.updated_at.localeCompare(left.updated_at)),
    routes: demoRoutes,
    events: demoEvents(),
  }

  const { today, sunday } = upcomingWeekend()
  const [products, routes, events] = await Promise.all([
    supabase.from('mc_products').select(productsQuery)
      .eq('merchant.is_published', true).neq('status', 'paused')
      .order('catalog_position', { ascending: true, nullsFirst: false }).order('updated_at', { ascending: false }),
    supabase.from('mc_routes').select('id, name, geography, duration, summary, steward, official_notice_url, reviewed_at, is_example, featured_product_id, catalog_position, stop_count_hint, stops:mc_route_stops(id, position, name, address, note)')
      .eq('is_published', true).order('catalog_position', { ascending: true, nullsFirst: false }).order('name'),
    supabase.from('mc_events').select('id, name, starts_on, municipality, venue, hours_text')
      .gte('starts_on', today).lte('starts_on', sunday).eq('is_published', true).order('starts_on'),
  ])
  return {
    products: dataFrom(products) as unknown as Product[],
    routes: dataFrom(routes) as FoodRoute[],
    events: dataFrom(events) as FoodEvent[],
  }
}

export function observeSession(listener: (session: Session | null) => void) {
  if (!supabase) {
    listener(null)
    return () => undefined
  }
  const { data } = supabase.auth.onAuthStateChange((_event, session) => listener(session))
  return () => data.subscription.unsubscribe()
}

export async function signIn(email: string, password: string) {
  if (!supabase) return
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    if (error.code === 'invalid_credentials') throw new Error('Revisa tu correo y contraseña.')
    throw new Error('No se pudo iniciar sesión. Intenta de nuevo.')
  }
}

export async function signOut() {
  if (!supabase) return
  const { error } = await supabase.auth.signOut({ scope: 'local' })
  if (error) throw error
}

export async function getSellerMerchants(userId: string) {
  if (!supabase) return demoMerchants()
  const members = await supabase.from('mc_merchant_members')
    .select('merchant:mc_merchants!inner(*)').eq('user_id', userId)
  return (dataFrom(members) ?? []).map(item => item.merchant) as unknown as Merchant[]
}

export async function getSellerProducts(merchantId: string) {
  if (!supabase) return demoProducts().filter(item => item.merchant_id === merchantId)
  return dataFrom(await supabase.from('mc_products').select(productsQuery)
    .eq('merchant_id', merchantId).order('name')) as unknown as Product[]
}

export async function saveProduct(merchantId: string, input: ProductInput, previous?: Product) {
  if (!supabase) return saveDemoProduct(merchantId, input, previous)
  if (!previous) {
    dataFrom(await supabase.from('mc_products').insert({ merchant_id: merchantId, ...input }))
    return
  }
  const saved = dataFrom(await supabase.from('mc_products').update(input)
    .eq('id', previous.id).eq('merchant_id', merchantId).eq('updated_at', previous.updated_at)
    .select('id').maybeSingle())
  if (!saved) throw new Error('El producto cambió en otra sesión o ya no tienes acceso. Recarga el panel.')
}

export async function submitReport(input: ReportInput) {
  if (!supabase) return submitDemoReport(input)
  const id = dataFrom(await supabase.rpc('mc_submit_report', {
    p_product_id: input.productId ?? null,
    p_route_id: input.routeId ?? null,
    p_kind: input.kind,
    p_details: input.details,
  }))
  return id as string
}

export async function getReport(id: string): Promise<ReportStatusData | null> {
  if (!supabase) {
    const item = demoReports().find(report => report.id === id)
    if (!item) return null
    const { status, assigned_role, created_at, first_response_at, resolved_at } = item
    return { id, status, assigned_role, created_at, first_response_at, resolved_at }
  }
  const rows = dataFrom(await supabase.rpc('mc_track_report', { p_report_id: id })) as ReportStatusData[]
  return rows[0] ?? null
}

export async function isOperator(userId: string) {
  if (!supabase) return true
  const operator = await supabase.from('mc_operators').select('user_id').eq('user_id', userId).maybeSingle()
  return dataFrom(operator) !== null
}

export async function getReports() {
  if (!supabase) return demoReports()
  return dataFrom(await supabase.from('mc_reports')
    .select('*, product:mc_products(name, name_en, merchant:mc_merchants(name)), route:mc_routes(name)')
    .order('created_at', { ascending: false }).limit(100)) as unknown as Report[]
}

export async function updateReport(report: Report, status: ReportStatus, resolutionNote: string | null = null) {
  if (!supabase) return reviewDemoReport(report.id, status, resolutionNote)
  const updated = dataFrom(await supabase.from('mc_reports').update({ status, resolution_note: resolutionNote })
    .eq('id', report.id).eq('status', report.status).select('id').maybeSingle())
  if (!updated) throw new Error('El estado cambió en otra sesión. Recarga la lista.')
}
