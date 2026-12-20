'use client'
import { useCallback, useEffect, useState } from 'react'
import { ScrollText, ShieldAlert, LogIn, Ban, RefreshCw, Loader2 } from 'lucide-react'
import { Page, PageHeader, Card, Segmented, Stat, Badge, btn } from '@/components/admin/ui'

type Kind = 'all' | 'security' | 'changes'
interface Entry { id: string; at: string; admin: string; action: string; target: string | null; detail: string | null; network: string | null }
interface Data { scope: 'all' | 'self'; failed24h: number; denied24h: number; entries: Entry[] }

function tone(action: string): 'red' | 'green' | 'gold' | 'blue' | 'neutral' {
  if (/failed|denied|refused/i.test(action)) return 'red'
  if (/^Signed in|turned on/i.test(action)) return 'green'
  if (/Deleted|turned off|Password|Sessions/i.test(action)) return 'gold'
  if (action.includes('·')) return 'blue'
  return 'neutral'
}

export default function ActivityPage() {
  const [kind, setKind] = useState<Kind>('all')
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    fetch(`/api/admin/audit?limit=200${kind === 'all' ? '' : `&kind=${kind}`}`, { cache: 'no-store' })
      .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error ?? 'Could not load'); setData(d); setError('') })
      .catch(e => setError(e.message))
  }, [kind])
  useEffect(() => { load() }, [load])

  const logins = data?.entries.filter(e => e.action === 'Signed in').length ?? 0

  return (
    <Page>
      <PageHeader
        eyebrow="Admin & security"
        title="Activity log"
        subtitle={data?.scope === 'self' ? 'Your own sign-ins and changes. Super admins see every admin.' : 'Every sign-in and every change made in the admin, newest first. Kept for 180 days.'}
        actions={<>
          <Segmented value={kind} onChange={setKind} options={[{ value: 'all', label: 'All' }, { value: 'security', label: 'Sign-ins & security' }, { value: 'changes', label: 'Changes' }]} />
          <button onClick={load} className={btn.ghost} aria-label="Refresh"><RefreshCw className="w-4 h-4" /></button>
        </>}
      />
      {error && <p className="rounded-xl border border-[#F3C9C4] bg-[#FBE9E7] px-4 py-3 text-sm text-[#B3261E]">{error}</p>}

      {data?.scope === 'all' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat label="Failed sign-ins (24 h)" value={data.failed24h} icon={ShieldAlert} tone={data.failed24h > 5 ? 'red' : 'green'} hint={data.failed24h > 5 ? 'Unusually many — check below' : 'Normal'} />
          <Stat label="Blocked requests (24 h)" value={data.denied24h} icon={Ban} tone={data.denied24h ? 'gold' : 'green'} hint="Admins trying pages they may not use" />
          <Stat label="Sign-ins shown" value={logins} icon={LogIn} tone="blue" />
        </div>
      )}

      <Card className="p-0 overflow-hidden">
        {!data ? (
          <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-[#1F4D3A]" /></div>
        ) : data.entries.length === 0 ? (
          <p className="py-14 text-center text-sm text-[#8e9a90]"><ScrollText className="mx-auto mb-2 h-6 w-6" />No entries yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#FBF9F3] text-left text-[11.5px] uppercase tracking-[0.12em] text-[#64766a]">
                <tr><th className="px-4 py-3 font-semibold">When</th><th className="px-4 py-3 font-semibold">Who</th><th className="px-4 py-3 font-semibold">What</th><th className="px-4 py-3 font-semibold">Details</th><th className="px-4 py-3 font-semibold">Network</th></tr>
              </thead>
              <tbody className="divide-y divide-[#F1ECE0]">
                {data.entries.map(e => (
                  <tr key={e.id} className="hover:bg-[#FBF9F3]">
                    <td className="whitespace-nowrap px-4 py-2.5 tabular-nums text-[#53675a]">{new Date(e.at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                    <td className="px-4 py-2.5 font-medium text-[#10231A]">{e.admin}</td>
                    <td className="px-4 py-2.5"><Badge tone={tone(e.action)}>{e.action}</Badge></td>
                    <td className="px-4 py-2.5 text-[#53675a]">{[e.target, e.detail].filter(Boolean).join(' — ') || '—'}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[12px] text-[#8e9a90]">{e.network ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <p className="text-[12px] text-[#8e9a90]">Only the network part of an address is kept (e.g. 203.0.113.x), enough to spot a sign-in from somewhere unusual.</p>
    </Page>
  )
}
