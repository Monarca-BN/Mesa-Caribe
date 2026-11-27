import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { sortableDistance } from './catalog'
import type { Dish } from './catalog'
import { cachedRates, fetchRates } from './exchange'
import { translations } from './translations'

export const languages = ['ES', 'EN', 'PT', 'FR'] as const
export type Language = typeof languages[number]
export const languageNames: Record<Language, string> = {
  ES: 'Español', EN: 'English', PT: 'Português', FR: 'Français',
}
const settings = {
  ES: { locale: 'es-CO', currency: 'COP', index: -1 },
  EN: { locale: 'en-US', currency: 'USD', index: 0 },
  PT: { locale: 'pt-BR', currency: 'BRL', index: 1 },
  FR: { locale: 'fr-FR', currency: 'EUR', index: 2 },
} as const
export const languageLocales = Object.fromEntries(languages.map(code => [code, settings[code].locale])) as Record<Language, string>
const languageKey = 'mesa-caribe-language'
const formatters = Object.fromEntries(languages.map(lang => {
  const { locale, currency } = settings[lang]
  return [lang, new Intl.NumberFormat(locale, {
    style: 'currency', currency, currencyDisplay: 'symbol',
    ...(currency === 'COP' && { maximumFractionDigits: 0, minimumFractionDigits: 0 }),
  })]
})) as Record<Language, Intl.NumberFormat>

function readLanguage(): Language {
  try {
    const saved = localStorage.getItem(languageKey)
      ?? JSON.parse(localStorage.getItem('mesa-caribe-preferences') ?? 'null')?.language
    return languages.find(code => code === saved) ?? 'ES'
  } catch {
    return 'ES'
  }
}

function useLocaleState() {
  const [language, setLanguage] = useState(readLanguage)
  const [rates, setRates] = useState(cachedRates)
  const [loadingRates, setLoadingRates] = useState(false)
  const { index, locale, currency } = settings[language]

  useEffect(() => {
    document.documentElement.lang = locale
    try { localStorage.setItem(languageKey, language) } catch { /* Storage is optional. */ }
  }, [language, locale])

  useEffect(() => {
    if (currency === 'COP') return
    let active = true
    setLoadingRates(true)
    void fetchRates().then(value => {
      if (!active) return
      setRates(value)
      setLoadingRates(false)
    })
    return () => { active = false }
  }, [currency])

  function t(source: string) {
    return index === -1 ? source : translations.get(source)?.[index] ?? source
  }

  function interpolate(source: string, values: Record<string, string | number>) {
    return t(source).replace(/\{(\w+)\}/g, (token, key: string) => String(values[key] ?? token))
  }

  function productName({ name, name_en }: { name: string; name_en?: string }) {
    // Older catalog data used the description of a different dessert for this fixture.
    const obsoleteExample = name === 'Salvajada especial' && name_en === 'Loaded fruit and ice cream dessert'
    return language === 'EN' && name_en && !obsoleteExample ? name_en : t(name)
  }

  function dishName(dish: Dish) {
    return productName(dish.product)
  }

  function errorText(source: string) {
    return translations.has(source) ? t(source) : t('Ocurrió un error. Intenta de nuevo.')
  }

  function payment(text: string) {
    return text.split(/\s*([·,/+])\s*/).map((part, i) => i % 2 ? ' ' + part + ' ' : t(part.trim())).join('')
  }

  const exchange = currency === 'COP' ? null : rates?.[currency]
  function price(cop: number) {
    if (exchange) return '≈\u00a0' + formatters[language].format(cop * exchange.rate)
    const localPrice = formatters.ES.format(cop)
    return currency === 'COP' ? localPrice : localPrice + '\u00a0COP'
  }

  function distance(dish: Dish) {
    const km = sortableDistance(dish)
    return km === null ? t(dish.distance) : new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(km) + '\u00a0km'
  }

  return { language, setLanguage, locale, currency, t, errorText, interpolate, dishName, productName, price, payment, distance, exchange, loadingRates }
}

const LocaleContext = createContext<ReturnType<typeof useLocaleState> | null>(null)

export function LocaleProvider({ children }: { children: ReactNode }) {
  const value = useLocaleState()
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale() {
  const value = useContext(LocaleContext)
  if (!value) throw new Error('LocaleProvider is required')
  return value
}

export function CurrencyNote({ cop }: { cop?: number }) {
  const { currency, exchange, interpolate, t, locale, loadingRates } = useLocale()
  if (currency === 'COP') return null
  let note = loadingRates ? t('Consultando la tasa de cambio…') : t('Tasa de cambio no disponible. Precios en COP.')
  if (exchange) {
    const date = new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium', timeZone: 'UTC',
    }).format(new Date(exchange.date + 'T12:00:00Z'))
    note = interpolate('Conversión aproximada a {currency} · {date}', { currency, date })
    if (cop !== undefined) {
      note += ' · ' + interpolate('Precio local: {price} COP', { price: formatters.ES.format(cop) })
    }
  }
  return <p className="currency-note" role="status">{note}</p>
}
