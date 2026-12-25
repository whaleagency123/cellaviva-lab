/**
 * Texts changed in Admin → Texts.
 *
 * Every visible text has a default in the code, in English and Arabic. The
 * admin saves replacements as { default text → new text } per language in the
 * store setting `textOverrides`. LanguageProvider hands them to this module
 * before anything below it renders. They are the same for all visitors, so a
 * module variable is safe on the server too.
 */
export type TextLocale = 'en' | 'ar'
export type TextOverrides = Record<TextLocale, Record<string, string>>

export const NO_OVERRIDES: TextOverrides = { en: {}, ar: {} }

let current: TextOverrides = NO_OVERRIDES

export function setTextOverrides(o: TextOverrides | undefined) {
  current = o ?? NO_OVERRIDES
}

function lookup(locale: TextLocale, text: string): string | undefined {
  const map = current[locale]
  return Object.prototype.hasOwnProperty.call(map, text) ? map[text] : undefined
}

/** The text to show for a default text. */
export function ovText(locale: TextLocale, text: string): string {
  return lookup(locale, text) ?? text
}

export function hasOverride(locale: TextLocale, text: string): boolean {
  return lookup(locale, text) !== undefined
}

/**
 * English or Arabic. Values that change go in as {0}, {1} …:
 * bi(ar, 'Save {0}', 'وفّر {0}', [price], [price])
 */
export function bi(ar: boolean, en: string, arText: string, enArgs: unknown[] = [], arArgs: unknown[] = enArgs): string {
  const text = ar ? ovText('ar', arText) : ovText('en', en)
  const args = ar ? arArgs : enArgs
  return args.length ? text.replace(/\{(\d+)\}/g, (m, i) => (Number(i) in args ? String(args[Number(i)]) : m)) : text
}

function deep<T>(value: T, locale: TextLocale): T {
  if (typeof value === 'string') return ovText(locale, value) as T
  if (Array.isArray(value)) return value.map(v => deep(v, locale)) as T
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, deep(v, locale)])) as T
  }
  return value
}

/** loc({ en, ar }, locale): the entry for the language, with admin changes applied to all strings in it. */
export function loc<T>(value: Record<TextLocale, T>, locale: TextLocale): T
export function loc<T>(value: Record<TextLocale, T> | undefined, locale: TextLocale): T | undefined
export function loc<T>(value: Record<TextLocale, T> | undefined, locale: TextLocale): T | undefined {
  return value ? deep(value[locale], locale) : undefined
}
