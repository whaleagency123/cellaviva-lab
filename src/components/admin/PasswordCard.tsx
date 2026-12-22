'use client'
import { useState, FormEvent } from 'react'
import { KeyRound, Loader2, Eye, EyeOff } from 'lucide-react'

const INPUT = 'w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-[#4ade80]/50 focus:ring-1 focus:ring-[#4ade80]/30 transition-all'
const LABEL = 'block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2'
const MIN = 10

/** The signed-in admin changes their own password. */
export function PasswordCard() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [repeat, setRepeat] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (next.length < MIN) { setError(`The new password must be at least ${MIN} characters.`); return }
    if (next !== repeat) { setError('The two new passwords are not the same.'); return }
    setBusy(true)
    try {
      const res = await fetch('/api/admin/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      })
      if (res.ok) {
        // Every session has ended, so the next page is the sign-in.
        window.location.href = '/admin/login?changed=1'
        return
      }
      const data = await res.json().catch(() => ({}))
      setError(data.error || 'Something went wrong. Please try again.')
    } catch {
      setError('Something went wrong. Please try again.')
    }
    setBusy(false)
  }

  const type = show ? 'text' : 'password'
  return (
    <form onSubmit={submit} className="bg-[#13161f] border border-white/5 rounded-2xl p-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-[#4ade80] flex items-center gap-2"><KeyRound className="w-4 h-4" /> Change password</h2>
        <button type="button" onClick={() => setShow(v => !v)} className="flex items-center gap-1.5 text-xs text-white/50 hover:text-white/80">
          {show ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />} {show ? 'Hide' : 'Show'}
        </button>
      </div>
      <div>
        <label htmlFor="pw-current" className={LABEL}>Current password</label>
        <input id="pw-current" type={type} required value={current} onChange={e => setCurrent(e.target.value)} autoComplete="current-password" className={INPUT} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pw-new" className={LABEL}>New password</label>
          <input id="pw-new" type={type} required value={next} onChange={e => setNext(e.target.value)} autoComplete="new-password" className={INPUT} />
        </div>
        <div>
          <label htmlFor="pw-repeat" className={LABEL}>New password again</label>
          <input id="pw-repeat" type={type} required value={repeat} onChange={e => setRepeat(e.target.value)} autoComplete="new-password" className={INPUT} />
        </div>
      </div>
      <p className="text-white/40 text-xs">At least {MIN} characters. You are then signed out on every device and sign in with the new password.</p>
      {error && <div role="alert" className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-sm text-red-400">{error}</div>}
      <button type="submit" disabled={busy} className="bg-[#4ade80] hover:bg-[#22c55e] disabled:opacity-60 disabled:cursor-not-allowed text-[#0b0d13] font-bold px-5 py-3 rounded-xl transition-colors text-sm flex items-center justify-center gap-2">
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null} Change password
      </button>
    </form>
  )
}
