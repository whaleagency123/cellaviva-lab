'use client'
import { Children, isValidElement, type ReactNode } from 'react'
import { useLanguage, useTr } from '@/lib/i18n'
import { hasOverride, ovText } from '@/lib/i18n/texts'

/** Plain text of simple markup: <>Pure <em>Plant</em></> → "Pure Plant". Must match scripts/build-text-catalog.cjs. */
export function plainText(node: ReactNode): string {
  let out = ''
  Children.forEach(node, (c) => {
    if (typeof c === 'string' || typeof c === 'number') out += c
    else if (isValidElement<{ children?: ReactNode }>(c)) out += c.type === 'br' ? ' ' : plainText(c.props.children)
  })
  return out.replace(/\s+/g, ' ').trim()
}

/** English heading with markup. Once changed in Admin → Texts it shows as plain text. */
export function En({ children }: { children: ReactNode }) {
  const text = plainText(children)
  return <>{hasOverride('en', text) ? ovText('en', text) : children}</>
}

/**
 * Translatable text for server components, which cannot call useTr() themselves.
 *   <T>{'Plain English string'}</T>      → looked up in AR_DICT
 *   <T ar="نص عربي">Rich <em>JSX</em></T> → explicit Arabic for mixed markup
 */
export function T({ children, ar }: { children: ReactNode; ar?: string }) {
  const { locale } = useLanguage()
  const tr = useTr()
  if (locale !== 'ar') return typeof children === 'string' ? <>{tr(children)}</> : <En>{children}</En>
  if (ar !== undefined) return <>{ovText('ar', ar)}</>
  return <>{typeof children === 'string' ? tr(children) : children}</>
}

/** A date formatted in the visitor's language (Arabic or Irish English). */
export function LocalDate({ iso }: { iso: string }) {
  const { locale } = useLanguage()
  return <>{new Date(iso).toLocaleDateString(locale === 'ar' ? 'ar' : 'en-IE', { day: 'numeric', month: 'long', year: 'numeric' })}</>
}

/** **bold** and *italic* as React elements, so article text is never injected as HTML. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*.+?\*\*|\*.+?\*)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return <em key={i}>{part.slice(1, -1)}</em>
    return part
  })
}

/** Renders the article's lightweight markdown (## / ### / - / **bold** / *italic*). */
function renderMarkdown(body: string) {
  return body.split('\n').map((line, k) => {
    if (line.startsWith('## ')) return <h2 key={k} className="text-2xl font-black text-gray-900 mt-10 mb-4">{line.slice(3)}</h2>
    if (line.startsWith('### ')) return <h3 key={k} className="text-xl font-bold text-gray-800 mt-7 mb-3">{line.slice(4)}</h3>
    if (line.startsWith('- ')) return <li key={k} className="ms-5 list-disc text-gray-700 leading-relaxed mb-1">{inline(line.slice(2))}</li>
    if (line.trim() === '') return <div key={k} className="h-2" />
    return <p key={k} className="text-gray-700 leading-relaxed mb-2">{inline(line)}</p>
  })
}

/**
 * Article body in the visitor's language. Arabic visitors get `ar` when it exists;
 * otherwise the English text, left-to-right, with a short notice above it.
 */
export function ArticleBody({ en, ar }: { en: string; ar?: string }) {
  const { locale } = useLanguage()
  // Posts written in the admin have no Arabic body in the code; it can be added in Admin → Texts.
  if (locale === 'ar' && !ar && hasOverride('ar', en)) ar = en
  if (locale === 'ar' && ar) return <div className="prose max-w-none">{renderMarkdown(ovText('ar', ar))}</div>
  return (
    <>
      {locale === 'ar' && (
        <p className="mb-6 rounded-xl border border-[var(--sf-gold)]/30 bg-[var(--sf-gold)]/10 px-4 py-3 text-sm text-[var(--sf-text-muted)]">
          هذه المقالة متاحة حاليًا باللغة الإنجليزية فقط.
        </p>
      )}
      <div className="prose max-w-none" dir="ltr" lang="en">{renderMarkdown(ovText('en', en))}</div>
    </>
  )
}
