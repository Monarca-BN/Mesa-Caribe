import { openingStatus, sortableDistance } from './catalog'
import type { Dish } from './catalog'
import type { FoodCategory } from './culinary'
import { searchable } from './model'

export type SortOrder = 'catalog' | 'price' | 'distance'
export interface DishFilters {
  maxPrice?: number
  openNow?: boolean
  category?: FoodCategory | 'Sin categoría'
  businessType?: string
  city?: string
  stepFree?: boolean
}

export interface SearchResults {
  query: string
  filters: DishFilters
  sort: SortOrder
  selected: string[]
}

export const priceLimits = [10000, 20000, 35000] as const

export function filterDishes(
  dishes: Dish[],
  { query, filters, sort }: SearchResults,
  now: Date,
  translate: (text: string) => string,
  dishName: (dish: Dish) => string,
) {
  const terms = searchable(query).split(/\s+/).filter(Boolean)
  const visible = dishes.map(dish => ({ dish, status: openingStatus(dish, now) })).filter(({ dish, status }) => {
    const category = dish.profile?.category ?? 'Sin categoría'
    if (filters.maxPrice !== undefined && dish.price > filters.maxPrice) return false
    if (filters.openNow && status !== 'Abierto ahora') return false
    if (filters.category && category !== filters.category) return false
    if (filters.businessType && dish.businessType !== filters.businessType) return false
    if (filters.city && dish.city !== filters.city) return false
    if (filters.stepFree && !stepFreeLocations.has(searchable(dish.access))) return false
    if (!terms.length) return true

    const text = searchable([
      dish.name, dish.en, dishName(dish), dish.business, dish.businessType, translate(dish.businessType),
      dish.city, dish.barrio, dish.product.merchant.address, category, translate(category),
      dish.profile?.origin ?? '', translate(dish.profile?.origin ?? ''),
    ].join(' '))
    return terms.every(term => text.includes(term))
  })

  if (sort === 'price') visible.sort((a, b) => a.dish.price - b.dish.price)
  if (sort === 'distance') {
    visible.sort((a, b) => (sortableDistance(a.dish) ?? Infinity) - (sortableDistance(b.dish) ?? Infinity) || 0)
  }
  return visible
}

// Use explicit catalog accessibility descriptions. Free-form notes can contain negations.
const stepFreeLocations = new Set([
  'acceso con rampa', 'entrada sin escalones', 'acceso con silla de ruedas',
  'puesto a nivel de calle', 'atencion a nivel de calle',
])
