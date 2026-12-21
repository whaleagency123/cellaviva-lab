'use client'

import { useEffect, useState } from 'react'
import { CheckCircle2, Loader2, Mail, XCircle } from 'lucide-react'

type Setup = { ready: boolean; missing: string[]; host: string | null; port: number; secure: boolean; from: string }

/** Shows whether the shop can send e-mail, sends a test, and explains how to set it up. */
export function MailCheck({ defaultTo }: { defaultTo: string }) {
  const [setup, setSetup] = useState<Setup | null>(null)
  const [to, setTo] = useState(defaultTo)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => { fetch('/api/admin/email-test', { cache: 'no-store' }).then((r) => r.ok ? r.json() : null).then(setSetup).catch(() => {}) }, [])

  async function test() {
    setBusy(true); setResult(null)
    const r = await fetch('/api/admin/email-test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to }) })
    const d = await r.json().catch(() => ({}))
    setBusy(false)
    setResult(r.ok ? { ok: true, text: `Sent to ${to}. If it is not in the inbox within a minute, look in spam.` } : { ok: false, text: d.error ?? 'Sending failed.' })
  }

  if (!setup) return null
  return (
    <div className="rounded-xl border border-[#E3E3E3] bg-white p-5 space-y-4">
      <div className="flex items-start gap-3">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${setup.ready ? 'bg-[#CDFEE1] text-[#0C5132]' : 'bg-[#FEE9E8] text-[#8E0B21]'}`}><Mail className="h-4 w-4" /></span>
        <div className="min-w-0">
          <p className="text-[14px] font-semibold text-[#303030]">E-mail sending {setup.ready ? 'is set up' : 'is not set up'}</p>
          <p className="text-[13px] text-[#616161]">
            {setup.ready
              ? <>Server {setup.host}:{setup.port}, sender {setup.from}. Login codes, order e-mails and the daily report go out this way.</>
              : <>Login codes, order confirmations and the daily report cannot be sent until it is. Missing in Vercel: <b>{setup.missing.join(', ')}</b>.</>}
          </p>
        </div>
      </div>

      {setup.ready && (
        <div className="flex flex-wrap items-center gap-2">
          <input type="email" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Send test e-mail to"
            className="h-9 min-w-0 flex-1 rounded-lg border border-[#8A8A8A] bg-white px-3 text-[16px] sm:text-sm text-[#303030] focus:outline-none focus:ring-2 focus:ring-[#005BD3]/30" />
          <button onClick={test} disabled={busy || !to} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#303030] px-3 text-sm font-semibold text-[#fff] hover:bg-[#1A1A1A] disabled:opacity-60">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}Send test e-mail
          </button>
        </div>
      )}
      {result && (
        <p className={`flex gap-2 text-[13px] ${result.ok ? 'text-[#0C5132]' : 'text-[#8E0B21]'}`}>
          {result.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}<span className="break-words">{result.text}</span>
        </p>
      )}

      {(!setup.ready || (result && !result.ok)) && (
        <details className="rounded-lg bg-[#F7F7F7] p-3 text-[13px] text-[#303030]" open={!setup.ready}>
          <summary className="cursor-pointer font-medium">How to set it up (5 minutes)</summary>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[#4A4A4A]">
            <li>Vercel → project <b>cellaviva-lab</b> → Settings → Environment Variables.</li>
            <li>With a Gmail or Google Workspace mailbox: turn on 2-step verification in the Google account, then create an <b>app password</b> (myaccount.google.com → Security → App passwords).</li>
            <li>Add: <code>SMTP_HOST</code> = smtp.gmail.com, <code>SMTP_PORT</code> = 587, <code>SMTP_USER</code> = the full mailbox address, <code>SMTP_PASS</code> = the 16-letter app password, <code>SMTP_FROM</code> = CELLAVIVA &lt;that same address&gt;.</li>
            <li>Another provider (Brevo, Zoho, Outlook…): use the SMTP server, port, user and password it gives you.</li>
            <li>Redeploy in Vercel (Deployments → ⋯ → Redeploy), reload this page and press “Send test e-mail”.</li>
          </ol>
        </details>
      )}
    </div>
  )
}
