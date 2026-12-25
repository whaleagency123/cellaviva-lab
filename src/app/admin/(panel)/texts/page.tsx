'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ExternalLink, Loader2, RotateCcw, Search } from 'lucide-react'
import { Badge, btn, Card, Page, PageHeader, Segmented } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

interface Row {
  id: string; group: string; label?: string
  en: string; ar: string; enDefault?: string; arDefault?: string
  enChanged: boolean; arChanged: boolean
}
interface Group { id: string; label: string; section: string }
type Edit = { en?: string; ar?: string }
type Filter = 'all' | 'missing' | 'changed'

const PAGE = 60
const placeholders = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])]

function Field({ lang, value, original, dirty, onChange, onReset }: {
  lang: 'en' | 'ar'; value: string; original?: string; dirty: boolean; onChange: (v: string) => void; onReset?: () => void
}) {
  const perLine = 36 // only for browsers without field-sizing
  const rows = Math.min(14, Math.max(1, value.split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(l.length / perLine)), 0)))
  const lost = value ? placeholders(original ?? '').filter((p) => !value.includes(p)) : []
  return (
    <div className="min-w-0">
      <div className="mb-1 flex items-center justify-between gap-2 text-[12px] text-[#616161]">
        <span>{lang === 'en' ? 'English' : 'العربية'}</span>
        {onReset && (
          <button type="button" onClick={onReset} className="inline-flex items-center gap-1 text-[#005BD3] hover:underline">
            <RotateCcw className="h-3 w-3" /> Original
          </button>
        )}
      </div>
      <textarea
        value={value}
        rows={rows}
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        lang={lang}
        aria-label={lang === 'en' ? 'English text' : 'Arabic text'}
        placeholder={lang === 'ar' ? 'اكتب النص العربي' : ''}
        onChange={(e) => onChange(e.target.value)}
        className={cn(btn.input, 'block resize-y [field-sizing:content] text-[16px] leading-relaxed sm:text-[14px]', dirty && 'border-[#B98900] bg-[#FFFBEB]')}
      />
      {lost.length > 0 && <p className="mt-1 text-[12px] text-[#8E1F0B]">Keep {lost.join(' ')} in the text: the website puts a price, number or name there.</p>}
    </div>
  )
}

export default function TextsPage() {
  const [groups, setGroups] = useState<Group[]>([])
  const [rows, setRows] = useState<Row[] | null>(null)
  const [edits, setEdits] = useState<Record<string, Edit>>({})
  const [group, setGroup] = useState('hero')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [limit, setLimit] = useState(PAGE)
  const [saving, setSaving] = useState(false)
  const [note, setNote] = useState<{ ok: boolean; text: string; login?: boolean } | null>(null)

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('group')
    fetch('/api/admin/texts')
      .then(async (r) => { if (!r.ok) throw new Error(); return r.json() })
      .then((d: { groups: Group[]; rows: Row[] }) => {
        setGroups(d.groups.filter((g) => d.rows.some((r) => r.group === g.id)))
        setRows(d.rows)
        if (wanted) setGroup(d.rows.some((r) => r.group === wanted) ? wanted : wanted.startsWith('product:') ? 'products' : 'hero')
      })
      .catch(() => { setRows([]); setNote({ ok: false, text: 'The texts could not be loaded. Please reload the page.' }) })
  }, [])

  const dirty = Object.keys(edits).length
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const missing = useMemo(() => {
    const n: Record<string, number> = {}
    for (const r of rows ?? []) if (!r.ar) n[r.group] = (n[r.group] ?? 0) + 1
    return n
  }, [rows])

  const q = query.trim().toLowerCase()
  const everywhere = Boolean(q) || filter !== 'all'
  const list = useMemo(() => {
    const once = new Set<string>()
    return (rows ?? []).filter((r) => {
      if (!everywhere && r.group !== group) return false
      if (filter === 'missing' && r.ar) return false
      if (filter === 'changed' && !r.enChanged && !r.arChanged) return false
      if (q && !`${r.en}\n${r.ar}\n${r.label ?? ''}`.toLowerCase().includes(q)) return false
      if (once.has(r.id)) return false
      once.add(r.id)
      return true
    })
  }, [rows, group, q, filter, everywhere])

  const change = useCallback((r: Row, lang: 'en' | 'ar', value: string) => {
    setNote(null)
    setEdits((prev) => {
      const next = { ...prev }
      const e: Edit = { ...next[r.id], [lang]: value }
      if (e[lang] === r[lang]) delete e[lang]
      if (e.en === undefined && e.ar === undefined) delete next[r.id]
      else next[r.id] = e
      return next
    })
  }, [])

  async function save() {
    setSaving(true); setNote(null)
    try {
      const res = await fetch('/api/admin/texts', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ changes: Object.entries(edits).map(([id, e]) => ({ id, ...e })) }),
      })
      if (res.status === 401) {
        // The login ended while the page was open. Keep the edits and let the admin sign in next to it.
        setNote({ ok: false, login: true, text: 'You have been signed out. Sign in in a new tab, then come back here and press Save. Your changes stay on this page.' })
        return
      }
      const d = await res.json()
      if (!res.ok) throw new Error(d.error)
      setRows(d.rows); setEdits({})
      setNote({ ok: true, text: 'Saved. The website shows the new texts.' })
    } catch (e) {
      setNote({ ok: false, text: e instanceof Error && e.message ? e.message : 'Could not save. Please try again.' })
    } finally { setSaving(false) }
  }

  const pick = (id: string) => { setGroup(id); setQuery(''); setFilter('all'); setLimit(PAGE) }
  const labelOf = (id: string) => groups.find((g) => g.id === id)?.label ?? id
  const sections = [...new Set(groups.map((g) => g.section))]

  return (
    <Page className="pb-28">
      <PageHeader
        title="Texts"
        subtitle="Every text of the website in English and Arabic. Empty a field to go back to the original."
        actions={<a href="/" target="_blank" rel="noreferrer" className={btn.ghost}><ExternalLink className="h-3.5 w-3.5" /> Open website</a>}
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8A8A]" />
          <input
            type="search" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(PAGE) }}
            placeholder="Search in all texts, English or Arabic" aria-label="Search texts"
            className={cn(btn.input, 'text-[16px] sm:text-[13px]')} style={{ paddingLeft: 34 }}
          />
        </label>
        <Segmented<Filter> value={filter} onChange={(v) => { setFilter(v); setLimit(PAGE) }} options={[
          { value: 'all', label: 'All' }, { value: 'missing', label: 'Arabic missing' }, { value: 'changed', label: 'Changed' },
        ]} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[210px_minmax(0,1fr)]">
        <div className="lg:hidden">
          <select aria-label="Area" value={everywhere ? '' : group} onChange={(e) => pick(e.target.value)} className={cn(btn.input, 'text-[16px]')}>
            {everywhere && <option value="">All areas</option>}
            {sections.map((s) => (
              <optgroup key={s} label={s}>{groups.filter((g) => g.section === s).map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}</optgroup>
            ))}
          </select>
        </div>
        <nav aria-label="Areas" className="hidden self-start lg:block">
          {sections.map((s) => (
            <div key={s} className="mb-3">
              <p className="px-2 pb-1 text-[12px] font-semibold text-[#8A8A8A]">{s}</p>
              {groups.filter((g) => g.section === s).map((g) => (
                <button
                  key={g.id} type="button" onClick={() => pick(g.id)} aria-current={!everywhere && group === g.id ? 'true' : undefined}
                  className={cn('flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] text-[#303030] hover:bg-[#EBEBEB]', !everywhere && group === g.id && 'bg-white font-semibold shadow-[0_0_0_1px_rgba(26,26,26,.07)]')}
                >
                  <span className="min-w-0 truncate">{g.label}</span>
                  {missing[g.id] ? <span title="Arabic missing" className="text-[11px] tabular-nums text-[#8E6A00]">{missing[g.id]}</span> : null}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <Card className="min-w-0 !p-0" >
          {rows === null ? (
            <p className="flex items-center gap-2 p-6 text-[13px] text-[#616161]"><Loader2 className="h-4 w-4 animate-spin" /> Loading texts…</p>
          ) : list.length === 0 ? (
            <p className="p-6 text-[13px] text-[#616161]">{filter === 'missing' && !q ? 'No Arabic text is missing.' : 'No texts found.'}</p>
          ) : (
            <ul className="divide-y divide-[#EBEBEB]">
              {list.slice(0, limit).map((r) => {
                const e = edits[r.id] ?? {}
                const en = e.en ?? r.en
                const ar = e.ar ?? r.ar
                return (
                  <li key={r.id} className="p-4">
                    {(r.label || everywhere || !r.ar) && (
                      <p className="mb-2 flex flex-wrap items-center gap-2 text-[12px] font-medium text-[#303030]">
                        {everywhere && <button type="button" onClick={() => pick(r.group)} className="text-[#005BD3] hover:underline">{labelOf(r.group)}</button>}
                        {r.label}
                        {!r.ar && <Badge tone="gold">Arabic missing</Badge>}
                      </p>
                    )}
                    <div className="grid gap-3 md:grid-cols-2">
                      <Field lang="en" value={en} original={r.enDefault ?? r.en} dirty={e.en !== undefined} onChange={(v) => change(r, 'en', v)}
                        onReset={r.enDefault !== undefined && en !== r.enDefault ? () => change(r, 'en', r.enDefault!) : undefined} />
                      <Field lang="ar" value={ar} original={r.arDefault ?? r.ar} dirty={e.ar !== undefined} onChange={(v) => change(r, 'ar', v)}
                        onReset={r.arDefault !== undefined && ar !== r.arDefault ? () => change(r, 'ar', r.arDefault!) : undefined} />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          {list.length > limit && (
            <div className="border-t border-[#EBEBEB] p-4 text-center">
              <button type="button" className={btn.ghost} onClick={() => setLimit(limit + PAGE)}>Show more ({list.length - limit})</button>
            </div>
          )}
        </Card>
      </div>

      {(dirty > 0 || note) && (
        <div role="status" className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-xl items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 shadow-[0_4px_24px_rgba(0,0,0,.18),0_0_0_1px_rgba(26,26,26,.1)]">
          <p className={cn('text-[13px] font-medium', note && !note.ok ? 'text-[#8E1F0B]' : 'text-[#303030]')}>
            {note ? note.text : `${dirty} ${dirty === 1 ? 'text' : 'texts'} not saved yet`}
          </p>
          {dirty > 0 ? (
            <div className="flex shrink-0 gap-2">
              <button type="button" className={btn.ghost} disabled={saving} onClick={() => { setEdits({}); setNote(null) }}>Discard</button>
              {note?.login && <a href="/admin/login" target="_blank" rel="noreferrer" className={btn.ghost}>Sign in</a>}
              <button type="button" className={btn.primary} disabled={saving} onClick={save}>{saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save</button>
            </div>
          ) : (
            <button type="button" className={btn.ghost} onClick={() => setNote(null)}>OK</button>
          )}
        </div>
      )}
    </Page>
  )
}
