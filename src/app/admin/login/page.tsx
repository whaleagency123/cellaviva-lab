'use client'
import { Suspense, useState, FormEvent } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Eye, EyeOff, Lock, Mail, Loader2, ShieldCheck, ArrowLeft } from 'lucide-react'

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
  const [notice, setNotice] = useState('')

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
      <div className="bg-[#13161f] border border-white/5 rounded-2xl p-8">
        <div className="w-11 h-11 rounded-xl bg-[#4ade80]/10 flex items-center justify-center mb-5">
          <ShieldCheck className="w-5 h-5 text-[#4ade80]" />
        </div>
        <h1 className="text-white font-bold text-xl mb-1">Enter your login code</h1>
        <p className="text-white/40 text-sm mb-8">
          We sent a 6-digit code to <span className="text-white/70">{challenge.sentTo}</span>. It expires in 10 minutes.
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
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-center text-2xl font-bold tracking-[0.5em] text-white placeholder-white/15 focus:outline-none focus:border-[#4ade80]/50 focus:ring-1 focus:ring-[#4ade80]/30 transition-all"
          />

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-sm text-red-400">{error}</div>
          )}
          {notice && !error && (
            <div className="bg-[#4ade80]/10 border border-[#4ade80]/20 rounded-xl px-4 py-3 text-sm text-[#4ade80]">{notice}</div>
          )}

          <button
            type="submit"
            disabled={loading || code.length !== 6}
            className="w-full bg-[#4ade80] hover:bg-[#22c55e] disabled:opacity-60 disabled:cursor-not-allowed text-[#0b0d13] font-bold py-3 rounded-xl transition-colors duration-150 flex items-center justify-center gap-2 text-sm"
          >
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Checking…</> : 'Verify & Sign In'}
          </button>
        </form>

        <div className="flex items-center justify-between mt-6 text-xs">
          <button type="button" onClick={() => { setChallenge(null); setError(''); setNotice('') }} className="flex items-center gap-1.5 text-white/40 hover:text-white/70">
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </button>
          <button type="button" onClick={resend} disabled={loading} className="text-[#4ade80]/80 hover:text-[#4ade80] disabled:opacity-50">
            Send a new code
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-[#13161f] border border-white/5 rounded-2xl p-8">
      <h1 className="text-white font-bold text-xl mb-1">Sign in</h1>
      <p className="text-white/40 text-sm mb-8">Enter your email and password to access the dashboard.</p>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Email */}
        <div>
          <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">
            Email
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25 pointer-events-none" />
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="admin@cellavivalab.com"
              required
              autoComplete="email"
              className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-[#4ade80]/50 focus:ring-1 focus:ring-[#4ade80]/30 transition-all"
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">
            Password
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25 pointer-events-none" />
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter password"
              required
              autoComplete="current-password"
              className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-12 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-[#4ade80]/50 focus:ring-1 focus:ring-[#4ade80]/30 transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword(v => !v)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/25 hover:text-white/60 transition-colors"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#4ade80] hover:bg-[#22c55e] disabled:opacity-60 disabled:cursor-not-allowed text-[#0b0d13] font-bold py-3 rounded-xl transition-colors duration-150 flex items-center justify-center gap-2 text-sm mt-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Signing in…
            </>
          ) : (
            'Sign In'
          )}
        </button>
      </form>
    </div>
  )
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen bg-[#0b0d13] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-10">
          <span className="text-3xl font-black tracking-tight">
            <span className="text-white">CELLA</span>
            <span className="text-[#4ade80]">VIVA</span>
          </span>
          <p className="text-white/30 text-xs font-semibold uppercase tracking-[0.2em] mt-1.5">
            Admin Panel
          </p>
        </div>

        <Suspense fallback={<div className="bg-[#13161f] border border-white/5 rounded-2xl p-8 text-white/30 text-sm text-center">Loading…</div>}>
          <LoginForm />
        </Suspense>

        <p className="text-center text-white/15 text-xs mt-6">
          CELLAVIVA Admin · Protected Area
        </p>
      </div>
    </div>
  )
}
