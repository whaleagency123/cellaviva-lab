'use client'
import { useEffect, useState, FormEvent } from 'react'
import { MailCheck } from '@/components/admin/MailCheck'
import { PasswordCard } from '@/components/admin/PasswordCard'
import { LoginEmailCard } from '@/components/admin/LoginEmailCard'
import Link from 'next/link'
import { ShieldCheck, ShieldOff, Mail, Loader2, KeyRound, AlertTriangle, LogOut, Clock, ScrollText } from 'lucide-react'

interface Status { enabled: boolean; email: string; emailReady: boolean; switchedOff: boolean }

const INPUT = 'w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-[#4ade80]/50 focus:ring-1 focus:ring-[#4ade80]/30 transition-all'
const BTN = 'bg-[#4ade80] hover:bg-[#22c55e] disabled:opacity-60 disabled:cursor-not-allowed text-[#0b0d13] font-bold px-5 py-3 rounded-xl transition-colors text-sm flex items-center justify-center gap-2'

export default function SecurityPage() {
  const [status, setStatus] = useState<Status | null>(null)
  const [email, setEmail] = useState('')
  const [pending, setPending] = useState<{ token: string; sentTo: string } | null>(null)
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)

  async function load() {
    const res = await fetch('/api/admin/mfa', { cache: 'no-store' })
    if (!res.ok) return
    const s: Status = await res.json()
    setStatus(s)
    setEmail(s.email)
  }
  useEffect(() => { load() }, [])

  async function call(body: object) {
    setBusy(true)
    setError('')
    setDone('')
    try {
      const res = await fetch('/api/admin/mfa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setError(data.error || 'Something went wrong.'); return null }
      return data
    } catch {
      setError('Something went wrong. Please try again.')
      return null
    } finally {
      setBusy(false)
    }
  }

  async function sendCode(e: FormEvent) {
    e.preventDefault()
    const data = await call({ action: 'start', email })
    if (data) { setPending({ token: data.token, sentTo: data.sentTo }); setCode('') }
  }

  async function confirm(e: FormEvent) {
    e.preventDefault()
    if (!pending) return
    const data = await call({ action: 'confirm', token: pending.token, code })
    if (data) {
      setPending(null)
      setDone(`Login codes are on. From now on you sign in with ${data.email} and a code sent there.`)
      await load()
    }
  }

  async function disable(e: FormEvent) {
    e.preventDefault()
    const data = await call({ action: 'disable', password })
    if (data) {
      setPassword('')
      setDone('Login codes are off. You now sign in with your password only.')
      await load()
    }
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-7 min-h-screen bg-[#0f1117] max-w-2xl">
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-2.5">
          <ShieldCheck className="w-6 h-6 text-[#4ade80]" /> Login Security
        </h1>
        <p className="text-white/40 text-sm mt-1">
          Two-step login: after your password, a 6-digit code sent to your e-mail. A stolen password alone is then not enough to get in.
        </p>
      </div>

      {status && <MailCheck key={status.email} defaultTo={status.email} />}

      {!status ? (
        <div className="text-white/30 text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</div>
      ) : (
        <div className="bg-[#13161f] border border-white/5 rounded-2xl p-6 space-y-6">
          <div className="flex items-center gap-3">
            {status.enabled
              ? <span className="flex items-center gap-2 text-sm font-semibold text-[#4ade80]"><ShieldCheck className="w-4 h-4" /> Login codes are on</span>
              : <span className="flex items-center gap-2 text-sm font-semibold text-amber-400"><ShieldOff className="w-4 h-4" /> Login codes are off</span>}
          </div>

          {status.switchedOff && (
            <div className="flex gap-3 bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-3 text-sm text-amber-300">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              Login codes are switched off for all admins on this server (ADMIN_MFA_DISABLED=true in the hosting settings). Remove it to use them again.
            </div>
          )}

          {!status.enabled && !status.switchedOff && (
            <div className="flex gap-3 rounded-xl border border-[#C5A46D]/50 bg-[#F4ECD8] px-4 py-3 text-sm text-[#6f5426]">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span><b>Strongly recommended.</b> Your shop holds customer addresses, phone numbers and your payout details. With login codes on, a leaked or guessed password is not enough to get in. It takes one minute below.</span>
            </div>
          )}

          {!status.enabled && !status.switchedOff && (
            !pending ? (
              <form onSubmit={sendCode} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">E-mail for login codes</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25 pointer-events-none" />
                    <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className={`${INPUT} pl-10`} />
                  </div>
                  <p className="text-white/30 text-xs mt-2">
                    Use a mailbox you can open right now. Once confirmed, this address is also your admin login e-mail.
                  </p>
                </div>
                {!status.emailReady && (
                  <p className="text-amber-300 text-sm">E-mail sending is not set up yet, so no code can be sent. See “E-mail sending” above.</p>
                )}
                <button type="submit" disabled={busy || !status.emailReady} className={BTN}>
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null} Send confirmation code
                </button>
              </form>
            ) : (
              <form onSubmit={confirm} className="space-y-4">
                <p className="text-white/60 text-sm">We sent a code to <span className="text-white">{pending.sentTo}</span>. Enter it to turn login codes on.</p>
                <input
                  value={code}
                  onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric" autoComplete="one-time-code" autoFocus required placeholder="000000"
                  aria-label="Confirmation code"
                  className={`${INPUT} text-center text-2xl font-bold tracking-[0.5em] max-w-xs`}
                />
                <div className="flex gap-3">
                  <button type="submit" disabled={busy || code.length !== 6} className={BTN}>
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null} Turn on login codes
                  </button>
                  <button type="button" onClick={() => setPending(null)} className="text-white/40 hover:text-white/70 text-sm px-3">Cancel</button>
                </div>
              </form>
            )
          )}

          {status.enabled && (
            <form onSubmit={disable} className="space-y-4">
              <p className="text-white/60 text-sm">Codes are sent to <span className="text-white">{status.email}</span>.</p>
              <div>
                <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">Your password, to turn login codes off</label>
                <div className="relative max-w-sm">
                  <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25 pointer-events-none" />
                  <input type="password" required value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" className={`${INPUT} pl-10`} />
                </div>
              </div>
              <button type="submit" disabled={busy} className="bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 font-semibold px-5 py-3 rounded-xl text-sm flex items-center gap-2">
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldOff className="w-4 h-4" />} Turn off login codes
              </button>
            </form>
          )}

          {error && <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-sm text-red-400">{error}</div>}
          {done && <div className="bg-[#4ade80]/10 border border-[#4ade80]/20 rounded-xl px-4 py-3 text-sm text-[#4ade80]">{done}</div>}
        </div>
      )}

      {status && !status.enabled && <LoginEmailCard current={status.email} onChanged={load} />}

      <PasswordCard />

      <SessionsCard />
    </div>
  )
}

interface Me { sessionExpiresAt: string; sessionStartedAt: string | null }

function SessionsCard() {
  const [me, setMe] = useState<Me | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { fetch('/api/admin/me', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(setMe).catch(() => {}) }, [])

  async function signOutEverywhere() {
    if (!window.confirm('Sign out on every device, this one included? You will need to sign in again.')) return
    setBusy(true)
    await fetch('/api/admin/sessions', { method: 'DELETE' }).catch(() => {})
    window.location.href = '/admin/login'
  }

  const fmt = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '—')
  return (
    <div className="bg-[#13161f] border border-white/5 rounded-2xl p-6 space-y-4">
      <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-[#4ade80] flex items-center gap-2"><Clock className="w-4 h-4" /> Sessions</h2>
      <p className="text-white/50 text-sm">
        A sign-in lasts 3 days, then you sign in again. Changing your password or the button below ends every session at once,
        for example if you lost a phone or used a shared computer.
      </p>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div><dt className="text-white/40 text-xs">This session started</dt><dd className="text-white font-medium">{fmt(me?.sessionStartedAt)}</dd></div>
        <div><dt className="text-white/40 text-xs">Ends automatically</dt><dd className="text-white font-medium">{fmt(me?.sessionExpiresAt)}</dd></div>
      </dl>
      <div className="flex flex-wrap gap-2">
        <button onClick={signOutEverywhere} disabled={busy} className={BTN}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />} Sign out everywhere
        </button>
        <Link href="/admin/activity" className="flex items-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm text-white/70 hover:bg-white/5">
          <ScrollText className="w-4 h-4" /> Activity log
        </Link>
      </div>
    </div>
  )
}
