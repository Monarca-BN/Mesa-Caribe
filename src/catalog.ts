import { availableText } from './model'
import type { Product } from './model'
import { referenceDishes } from './prototype'

export interface Origin { latitude: number; longitude: number }
export interface Dish {
  id: string
  themePosition?: number | null
  name: string
  en: string
  business: string
  city: string
  price: number
  hours: string
  barrio: string
  distance: string
  distanceKm: number | null
  color: string
  available: string
  access: string
  payment: string
  image: string
  businessType: string
  product: Product
}

const references = new Map(referenceDishes.map(dish => [dish.id, dish]))
const legacyPhotos: Record<string, string> = {
  arepa: '/dishes/real/arepa-huevo-real.jpg',
  butifarra: '/dishes/real/butifarra-real.jpg',
  chicharron: '/dishes/real/chicharron.jpg',
}
const liveColors = ['#16AEE8', '#F6B800', '#54C936', '#D72645', '#0F766E', '#EA580C']

function distanceBetween(origin: Origin | null, latitude?: number | null, longitude?: number | null) {
  if (!origin || latitude == null || longitude == null) return null
  const rad = (degrees: number) => degrees * Math.PI / 180
  const lat = rad(latitude - origin.latitude)
  const lng = rad(longitude - origin.longitude)
  const chord = Math.sin(lat / 2) ** 2
    + Math.cos(rad(origin.latitude)) * Math.cos(rad(latitude)) * Math.sin(lng / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, chord)))
}

export function toDish(product: Product, origin: Origin | null): Dish {
  const merchant = product.merchant
  const fixture = product.catalog_position == null ? undefined : references.get(product.catalog_position)
  const distanceKm = distanceBetween(origin, merchant.latitude, merchant.longitude)
  const image = product.photo_path ?? (product.photo_key ? legacyPhotos[product.photo_key] : undefined)
  return {
    id: product.id,
    themePosition: product.catalog_position,
    name: product.name, en: product.name_en || product.name,
    business: merchant.name, city: merchant.municipality, price: product.price_cop,
    hours: product.hours_text, barrio: merchant.neighborhood, businessType: merchant.kind,
    distanceKm, distance: distanceKm == null ? fixture?.distance ?? 'Sin distancia' : `${distanceKm.toLocaleString('es-CO', { maximumFractionDigits: 1 })} km`,
    color: fixture?.color ?? liveColors[product.name.length % liveColors.length],
    available: product.status === 'available' ? fixture?.available ?? availableText.available : availableText[product.status],
    access: merchant.access, payment: merchant.payment, image: image ?? '',
    product,
  }
}

const colombianClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/Bogota', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

export function isOpenNow(dish: Dish, now = new Date()) {
  if (dish.product.status !== 'available') return false
  const minutes = (clock: string) => {
    const [hour, minute] = clock.split(':').map(Number)
    return hour * 60 + minute
  }
  const current = minutes(colombianClock.format(now))
  return Array.from(dish.hours.matchAll(/([01]\d|2[0-3]):[0-5]\d\s*[–—-]\s*(?:[01]\d|2[0-3]):[0-5]\d/g))
    .some(([slot]) => {
      const [start, end] = slot.split(/[–—-]/).map(value => minutes(value.trim()))
      return start <= end ? current >= start && current < end : current >= start || current < end
    })
}

export function directionsUrl(dish: Dish, origin: Origin | null, location: string) {
  const merchant = dish.product.merchant
  const destination = merchant.latitude != null && merchant.longitude != null
    ? `${merchant.latitude},${merchant.longitude}`
    : [merchant.address, merchant.municipality, 'Atlántico'].filter(Boolean).join(', ')
  const query = new URLSearchParams({ api: '1', destination })
  if (origin) query.set('origin', `${origin.latitude},${origin.longitude}`)
  else if (location && location !== 'Atlántico') query.set('origin', location)
  return `https://www.google.com/maps/dir/?${query}`
}
