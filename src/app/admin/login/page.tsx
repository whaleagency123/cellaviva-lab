'use client'
import { Suspense, useState, FormEvent } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Eye, EyeOff, Lock, Mail, Loader2, ShieldCheck, ArrowLeft } from 'lucide-react'
import { ForgotPassword } from './ForgotPassword'

function LoginForm() {
  const router = useRouter()
  const params = useSearchParams()
  const from = params.get('from') || '/admin'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  // Second step, when login codes are on for this account
  const [challenge, setChallenge] = useState<{ token: string; sentTo: string } | null>(null)
  const [code, setCode] = useState('')
  const [notice, setNotice] = useState(params.get('changed') ? 'Password changed. Sign in with your new password.' : '')
  const [forgot, setForgot] = useState(false)

  // Only paths inside the admin are used after login (no redirect to other sites).
  const target = from.startsWith('/admin') && !from.startsWith('//') ? from : '/admin'

  async function requestLogin() {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      setError(data.error || 'Invalid credentials')
      return
    }
    if (data.mfaRequired) {
      setChallenge({ token: data.token, sentTo: data.sentTo })
      setCode('')
      return
    }
    router.replace(target)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setNotice('')
    setLoading(true)
    try {
      await requestLogin()
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleCode(e: FormEvent) {
    e.preventDefault()
    if (!challenge) return
    setError('')
    setNotice('')
    setLoading(true)
    try {
      const res = await fetch('/api/admin/login/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: challenge.token, code }),
      })
      if (res.ok) {
        router.replace(target)
        return
      }
      const data = await res.json().catch(() => ({}))
      setError(data.error || 'Wrong or expired code.')
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function resend() {
    setError('')
    setLoading(true)
    try {
      await requestLogin()
      setNotice('A new code is on its way.')
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (challenge) {
    return (
      <div className="bg-white border border-[#E3E3E3] rounded-xl p-6 sm:p-8 shadow-[0_1px_0_rgba(0,0,0,.05)]">
        <div className="w-11 h-11 rounded-xl bg-[#F1F1F1] flex items-center justify-center mb-5">
          <ShieldCheck className="w-5 h-5 text-[#303030]" />
        </div>
        <h1 className="text-[#303030] font-semibold text-xl mb-1">Enter your login code</h1>
        <p className="text-[#616161] text-sm mb-6">
          We sent a 6-digit code to <span className="text-[#303030] font-medium">{challenge.sentTo}</span>. It expires in 10 minutes.
        </p>

        <form onSubmit={handleCode} className="space-y-5">
          <input
            value={code}
            onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            required
            pattern="\d{6}"
            placeholder="000000"
            aria-label="Login code"
            className="w-full bg-white border border-[#8A8A8A] rounded-lg px-4 py-3 text-center text-2xl font-semibold tracking-[0.5em] text-[#303030] placeholder-[#B5B5B5] focus:outline-none focus:border-[#303030] focus:ring-2 focus:ring-[#005BD3]/30 transition-all"
          />

          {error && (
            <div className="bg-[#FEE9E8] border border-[#FEDAD9] rounded-lg px-4 py-3 text-sm text-[#8E0B21]">{error}</div>
          )}
          {notice && !error && (
            <div className="bg-[#CDFEE1] border border-[#B4FED2] rounded-lg px-4 py-3 text-sm text-[#0C5132]">{notice}</div>
          )}

          <button
            type="submit"
            disabled={loading || code.length !== 6}
            className="w-full bg-[#303030] hover:bg-[#1A1A1A] disabled:opacity-60 disabled:cursor-not-allowed text-[#fff] font-semibold py-3 rounded-lg transition-colors duration-150 flex items-center justify-center gap-2 text-sm"
          >
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Checking…</> : 'Verify and sign in'}
          </button>
        </form>

        <div className="flex items-center justify-between mt-6 text-xs">
          <button type="button" onClick={() => { setChallenge(null); setError(''); setNotice('') }} className="flex items-center gap-1.5 text-[#616161] hover:text-[#303030]">
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </button>
          <button type="button" onClick={resend} disabled={loading} className="text-[#005BD3] hover:underline disabled:opacity-50">
            Send a new code
          </button>
        </div>
      </div>
    )
  }

  if (forgot) {
    return (
      <ForgotPassword
        initialEmail={email}
        onBack={() => setForgot(false)}
        onDone={address => {
          setEmail(address)
          setPassword('')
          setError('')
          setNotice('Password changed. Sign in with your new password.')
          setForgot(false)
        }}
      />
    )
  }

  return (
    <div className="bg-white border border-[#E3E3E3] rounded-xl p-6 sm:p-8 shadow-[0_1px_0_rgba(0,0,0,.05)]">
      <h1 className="text-[#303030] font-semibold text-xl mb-1">Sign in</h1>
      <p className="text-[#616161] text-sm mb-6">Enter your email and password to access the dashboard.</p>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Email */}
        <div>
          <label className="block text-[13px] font-medium text-[#303030] mb-1.5">
            Email
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8A8A8A] pointer-events-none" />
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="admin@cellavivalab.com"
              required
              autoComplete="email"
              className="w-full bg-white border border-[#8A8A8A] rounded-lg pl-10 pr-4 py-3 text-[16px] sm:text-sm text-[#303030] placeholder-[#B5B5B5] focus:outline-none focus:border-[#303030] focus:ring-2 focus:ring-[#005BD3]/30 transition-all"
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-[13px] font-medium text-[#303030]">Password</label>
            <button type="button" onClick={() => { setForgot(true); setError(''); setNotice('') }} className="text-[13px] text-[#005BD3] hover:underline">
              Forgot password?
            </button>
          </div>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8A8A8A] pointer-events-none" />
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter password"
              required
              autoComplete="current-password"
              className="w-full bg-white border border-[#8A8A8A] rounded-lg pl-10 pr-12 py-3 text-[16px] sm:text-sm text-[#303030] placeholder-[#B5B5B5] focus:outline-none focus:border-[#303030] focus:ring-2 focus:ring-[#005BD3]/30 transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword(v => !v)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8A8A8A] hover:text-[#303030] transition-colors"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-[#FEE9E8] border border-[#FEDAD9] rounded-lg px-4 py-3 text-sm text-[#8E0B21]">
            {error}
          </div>
        )}
        {notice && !error && (
          <div className="bg-[#CDFEE1] border border-[#B4FED2] rounded-lg px-4 py-3 text-sm text-[#0C5132]">{notice}</div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#303030] hover:bg-[#1A1A1A] disabled:opacity-60 disabled:cursor-not-allowed text-[#fff] font-semibold py-3 rounded-lg transition-colors duration-150 flex items-center justify-center gap-2 text-sm mt-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Signing in…
            </>
          ) : (
            'Sign in'
          )}
        </button>
      </form>
    </div>
  )
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen bg-[#F1F1F1] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-6">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#1A1A1A] text-[#fff] text-lg font-semibold">C</span>
          <p className="mt-3 text-lg font-semibold text-[#303030]">CELLAVIVA</p>
          <p className="text-[#616161] text-sm mt-0.5">
            Admin
          </p>
        </div>

        <Suspense fallback={<div className="bg-white border border-[#E3E3E3] rounded-xl p-6 sm:p-8 shadow-[0_1px_0_rgba(0,0,0,.05)] text-[#616161] text-sm text-center">Loading…</div>}>
          <LoginForm />
        </Suspense>

        <p className="text-center text-[#8A8A8A] text-xs mt-6">
          CELLAVIVA Admin · Protected Area
        </p>
      </div>
    </div>
  )
}
