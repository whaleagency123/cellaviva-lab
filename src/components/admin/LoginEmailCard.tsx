'use client'
import { useState, FormEvent } from 'react'
import { Mail, Loader2 } from 'lucide-react'

const INPUT = 'w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-[#4ade80]/50 focus:ring-1 focus:ring-[#4ade80]/30 transition-all'
const LABEL = 'block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2'

/** The signed-in admin changes the e-mail they sign in with. */
export function LoginEmailCard({ current, onChanged }: { current: string; onChanged: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setDone('')
    setBusy(true)
    try {
      const res = await fetch('/api/admin/login-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, currentPassword: password }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setDone(`Saved. From now on you sign in with ${data.email}. Your password stays the same.`)
        setEmail('')
        setPassword('')
        onChanged()
      } else {
        setError(data.error || 'Something went wrong. Please try again.')
      }
    } catch {
      setError('Something went wrong. Please try again.')
    }
    setBusy(false)
  }

  return (
    <form onSubmit={submit} className="bg-[#13161f] border border-white/5 rounded-2xl p-6 space-y-4">
      <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-[#4ade80] flex items-center gap-2"><Mail className="w-4 h-4" /> Change login e-mail</h2>
      <p className="text-white/60 text-sm">You sign in with <span className="text-white font-medium break-all">{current}</span>.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="le-email" className={LABEL}>New e-mail</label>
          <input id="le-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="off" className={INPUT} />
        </div>
        <div>
          <label htmlFor="le-password" className={LABEL}>Your current password</label>
          <input id="le-password" type="password" required value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" className={INPUT} />
        </div>
      </div>
      <p className="text-white/40 text-xs">Use a mailbox that belongs to you: codes for “Forgot password?” go there.</p>
      {error && <div role="alert" className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-sm text-red-400">{error}</div>}
      {done && <div role="status" className="bg-[#4ade80]/10 border border-[#4ade80]/20 rounded-xl px-4 py-3 text-sm text-[#4ade80]">{done}</div>}
      <button type="submit" disabled={busy} className="bg-[#4ade80] hover:bg-[#22c55e] disabled:opacity-60 disabled:cursor-not-allowed text-[#0b0d13] font-bold px-5 py-3 rounded-xl transition-colors text-sm flex items-center justify-center gap-2">
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null} Change e-mail
      </button>
    </form>
  )
}
