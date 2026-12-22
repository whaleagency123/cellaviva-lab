'use client'
import { useState, FormEvent } from 'react'
import { KeyRound, Loader2, ArrowLeft } from 'lucide-react'

const INPUT = 'w-full bg-white border border-[#8A8A8A] rounded-lg px-4 py-3 text-[16px] sm:text-sm text-[#303030] placeholder-[#B5B5B5] focus:outline-none focus:border-[#303030] focus:ring-2 focus:ring-[#005BD3]/30 transition-all'
const LABEL = 'block text-[13px] font-medium text-[#303030] mb-1.5'
const MIN = 10

/** Reset by e-mail code: address first, then the code with the new password. */
export function ForgotPassword({ initialEmail, onBack, onDone }: {
  initialEmail: string
  onBack: () => void
  onDone: (email: string) => void
}) {
  const [email, setEmail] = useState(initialEmail)
  const [token, setToken] = useState('')
  const [code, setCode] = useState('')
  const [next, setNext] = useState('')
  const [repeat, setRepeat] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  async function post(url: string, body: object) {
    setError('')
    setNotice('')
    setBusy(true)
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setError(data.error || 'Something went wrong. Please try again.'); return null }
      return data
    } catch {
      setError('Something went wrong. Please try again.')
      return null
    } finally {
      setBusy(false)
    }
  }

  async function sendCode(again = false) {
    const data = await post('/api/admin/send-code', { email: email.trim(), purpose: 'reset' })
    if (!data) return
    setToken(data.token)
    setCode('')
    if (again) setNotice('A new code is on its way.')
  }

  async function reset(e: FormEvent) {
    e.preventDefault()
    if (next.length < MIN) { setError(`The new password must be at least ${MIN} characters.`); return }
    if (next !== repeat) { setError('The two passwords are not the same.'); return }
    const data = await post('/api/admin/reset-password', { token, code, newPassword: next })
    if (data) onDone(email.trim())
  }

  const submitClass = 'w-full bg-[#303030] hover:bg-[#1A1A1A] disabled:opacity-60 disabled:cursor-not-allowed text-[#fff] font-semibold py-3 rounded-lg transition-colors duration-150 flex items-center justify-center gap-2 text-sm'

  return (
    <div className="bg-white border border-[#E3E3E3] rounded-xl p-6 sm:p-8 shadow-[0_1px_0_rgba(0,0,0,.05)]">
      <div className="w-11 h-11 rounded-xl bg-[#F1F1F1] flex items-center justify-center mb-5">
        <KeyRound className="w-5 h-5 text-[#303030]" />
      </div>
      <h1 className="text-[#303030] font-semibold text-xl mb-1">{token ? 'Choose a new password' : 'Forgot your password?'}</h1>
      <p className="text-[#616161] text-sm mb-6">
        {token
          ? <>If <span className="text-[#303030] font-medium break-all">{email.trim()}</span> belongs to an admin, a 6-digit code is on its way. It expires in 10 minutes. Check the spam folder too.</>
          : 'Enter your admin e-mail. We send you a code to set a new password.'}
      </p>

      {!token ? (
        <form onSubmit={e => { e.preventDefault(); sendCode() }} className="space-y-5">
          <div>
            <label htmlFor="reset-email" className={LABEL}>Email</label>
            <input id="reset-email" type="email" required autoFocus value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" className={INPUT} />
          </div>
          {error && <div role="alert" className="bg-[#FEE9E8] border border-[#FEDAD9] rounded-lg px-4 py-3 text-sm text-[#8E0B21]">{error}</div>}
          <button type="submit" disabled={busy} className={submitClass}>
            {busy ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending…</> : 'Send code'}
          </button>
        </form>
      ) : (
        <form onSubmit={reset} className="space-y-5">
          <div>
            <label htmlFor="reset-code" className={LABEL}>Code from the e-mail</label>
            <input
              id="reset-code" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              inputMode="numeric" autoComplete="one-time-code" autoFocus required placeholder="000000"
              className={`${INPUT} tracking-[0.3em]`}
            />
          </div>
          <div>
            <label htmlFor="reset-new" className={LABEL}>New password (at least {MIN} characters)</label>
            <input id="reset-new" type="password" required value={next} onChange={e => setNext(e.target.value)} autoComplete="new-password" className={INPUT} />
          </div>
          <div>
            <label htmlFor="reset-repeat" className={LABEL}>New password again</label>
            <input id="reset-repeat" type="password" required value={repeat} onChange={e => setRepeat(e.target.value)} autoComplete="new-password" className={INPUT} />
          </div>
          {error && <div role="alert" className="bg-[#FEE9E8] border border-[#FEDAD9] rounded-lg px-4 py-3 text-sm text-[#8E0B21]">{error}</div>}
          {notice && !error && <div className="bg-[#CDFEE1] border border-[#B4FED2] rounded-lg px-4 py-3 text-sm text-[#0C5132]">{notice}</div>}
          <button type="submit" disabled={busy || code.length !== 6} className={submitClass}>
            {busy ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</> : 'Set new password'}
          </button>
        </form>
      )}

      <div className="flex items-center justify-between mt-6 text-xs">
        <button type="button" onClick={onBack} className="flex items-center gap-1.5 text-[#616161] hover:text-[#303030]">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
        </button>
        {token && (
          <button type="button" onClick={() => sendCode(true)} disabled={busy} className="text-[#005BD3] hover:underline disabled:opacity-50">
            Send a new code
          </button>
        )}
      </div>
    </div>
  )
}
