export type ForeignCurrency = 'USD' | 'BRL' | 'EUR'
export type ExchangeRates = Record<ForeignCurrency, { rate: number; date: string }>

const currencies: ForeignCurrency[] = ['USD', 'BRL', 'EUR']
const cacheKey = 'mesa-caribe-exchange-rates-v1'
const hour = 60 * 60 * 1000
const maxAge = 7 * 24 * hour
let pending: Promise<ExchangeRates | null> | undefined

function parseRates(value: unknown): ExchangeRates {
  if (!Array.isArray(value)) throw new Error('Invalid exchange rates')
  const rates = {} as ExchangeRates
  for (const currency of currencies) {
    const row = value.find(item => item?.base === 'COP' && item.quote === currency)
    const timestamp = typeof row?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.date)
      ? Date.parse(row.date) : NaN
    if (!Number.isFinite(row?.rate) || row.rate <= 0 || !Number.isFinite(timestamp)
      || timestamp < Date.now() - maxAge || timestamp > Date.now() + 24 * hour) {
      throw new Error('Invalid exchange rate for ' + currency)
    }
    rates[currency] = { rate: row.rate, date: row.date }
  }
  return rates
}

function readCache() {
  try {
    const { data, savedAt } = JSON.parse(localStorage.getItem(cacheKey) ?? 'null')
    return { rates: parseRates(data), fresh: Date.now() - savedAt < 6 * hour }
  } catch {
    return null
  }
}

export function cachedRates() {
  return readCache()?.rates ?? null
}

export async function fetchRates() {
  const cache = readCache()
  if (cache?.fresh) return cache.rates

  pending ??= (async () => {
    const request = new AbortController()
    const timeout = setTimeout(() => request.abort(), 5000)
    try {
      const response = await fetch('https://api.frankfurter.dev/v2/rates?base=COP&quotes=USD,BRL,EUR', {
        signal: request.signal,
      })
      if (!response.ok) throw new Error('Exchange rates unavailable')
      const data: unknown = await response.json()
      const rates = parseRates(data)
      try {
        localStorage.setItem(cacheKey, JSON.stringify({ data, savedAt: Date.now() }))
      } catch {
        // The rates remain usable when browser storage is unavailable.
      }
      return rates
    } catch {
      return cache?.rates ?? null
    } finally {
      clearTimeout(timeout)
    }
  })().finally(() => { pending = undefined })

  return pending
}
