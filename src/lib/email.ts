import nodemailer from 'nodemailer'

const BRAND_GREEN = '#2E5B41'
const BG_LIGHT    = '#E7EFE4'

function emailWrapper(body: string): string {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f5f0;font-family:system-ui,-apple-system,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">
<tr><td style="background:${BRAND_GREEN};border-radius:16px 16px 0 0;padding:24px 32px">
  <span style="font-size:22px;font-weight:900;color:${BG_LIGHT};letter-spacing:-1px">CELLAVIVA</span>
  <p style="margin:4px 0 0;font-size:11px;color:rgba(231,239,228,0.6);text-transform:uppercase;letter-spacing:0.15em">Plant-Based Hair Care</p>
</td></tr>
<tr><td style="background:#ffffff;padding:32px;border-left:1px solid #e8e8e8;border-right:1px solid #e8e8e8">
  ${body}
</td></tr>
<tr><td style="background:${BG_LIGHT};border-radius:0 0 16px 16px;padding:20px 32px;border:1px solid #d4e6d0;border-top:none">
  <p style="margin:0;font-size:11px;color:#52796F;text-align:center">
    CELLAVIVA LAB &middot; Saida, Lebanon &middot; info@cellavivalab.com<br>
    <a href="https://www.cellavivalab.com/privacy" style="color:${BRAND_GREEN}">Privacy Policy</a> &nbsp;&middot;&nbsp;
    <a href="https://www.cellavivalab.com/terms" style="color:${BRAND_GREEN}">Terms</a>
  </p>
</td></tr>
</table></td></tr></table></body></html>`
}

export async function sendOrderConfirmationEmail(opts: {
  to: string
  customerName: string
  orderId: string
  total: number
  items: Array<{ title: string; quantity: number; price: number }>
  shippingCity?: string | null
  shippingCountry?: string | null
}) {
  const { to, customerName, orderId, total, items, shippingCity, shippingCountry } = opts
  const transport = createTransport()
  const from = process.env.SMTP_FROM || 'CELLAVIVA <orders@cellavivalab.com>'
  const shortId = orderId.slice(0, 10).toUpperCase()

  const rows = items.map(i => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-size:14px;color:#142718">${i.title}</td>
      <td style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-size:14px;color:#142718;text-align:center">&times;${i.quantity}</td>
      <td style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-size:14px;font-weight:600;color:#142718;text-align:right">&euro;${(i.price * i.quantity).toFixed(2)}</td>
    </tr>`).join('')

  const body = `
<h2 style="margin:0 0 8px;font-size:24px;font-weight:900;color:#142718">Order Confirmed!</h2>
<p style="margin:0 0 24px;font-size:15px;color:#52796F">Hi <strong>${customerName}</strong>, thank you for your order. We are preparing it now.</p>
<div style="background:#E7EFE4;border-radius:12px;padding:16px 20px;margin-bottom:24px">
  <p style="margin:0;font-size:12px;color:#52796F;text-transform:uppercase;letter-spacing:0.1em">Order Number</p>
  <p style="margin:4px 0 0;font-size:20px;font-weight:900;color:#2E5B41;font-family:monospace">${shortId}</p>
</div>
<table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px">
  <thead><tr>
    <th style="text-align:left;font-size:11px;color:#52796F;text-transform:uppercase;padding-bottom:8px">Product</th>
    <th style="text-align:center;font-size:11px;color:#52796F;text-transform:uppercase;padding-bottom:8px">Qty</th>
    <th style="text-align:right;font-size:11px;color:#52796F;text-transform:uppercase;padding-bottom:8px">Price</th>
  </tr></thead>
  <tbody>${rows}</tbody>
  <tfoot><tr>
    <td colspan="2" style="padding-top:12px;font-size:15px;font-weight:700;color:#142718">Total</td>
    <td style="padding-top:12px;font-size:18px;font-weight:900;color:#2E5B41;text-align:right">&euro;${total.toFixed(2)}</td>
  </tr></tfoot>
</table>
${shippingCity ? `<p style="font-size:14px;color:#52796F;margin-bottom:24px">Shipping to: <strong>${shippingCity}${shippingCountry ? `, ${shippingCountry}` : ''}</strong></p>` : ''}
<div style="background:#f8f8f8;border-radius:12px;padding:16px 20px;margin-bottom:24px">
  <p style="margin:0 0 6px;font-size:13px;font-weight:700;color:#142718">What happens next?</p>
  <p style="margin:0;font-size:13px;color:#52796F;line-height:1.7">
    1. We pack your order within 1 business day<br>
    2. You will receive a shipping confirmation with tracking<br>
    3. Delivery in 3-7 business days
  </p>
</div>
<p style="font-size:13px;color:#52796F;margin:0">Questions? <a href="mailto:info@cellavivalab.com" style="color:#2E5B41;font-weight:600">Contact us</a> anytime.</p>`

  const info = await transport.sendMail({
    from, to,
    subject: `Your CELLAVIVA order is confirmed (${shortId})`,
    html: emailWrapper(body),
  })

  // Codes and links never go to production logs.
  if (!process.env.SMTP_HOST && process.env.NODE_ENV !== 'production') {
    console.log(`\n📧 [DEV] Order confirmation for ${to}: ${orderId}\n`)
  }

  return info
}

function createTransport() {
  const host = process.env.SMTP_HOST
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS

  // Development fallback: log to console
  if (!host || !user || !pass) {
    return nodemailer.createTransport({ jsonTransport: true })
  }

  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user, pass },
  })
}

export async function sendVerificationEmail(to: string, code: string, username: string) {
  const from = process.env.SMTP_FROM || 'CELLAVIVA Admin <noreply@cellavivalab.com>'
  const transport = createTransport()

  const info = await transport.sendMail({
    from,
    to,
    subject: 'CELLAVIVA Admin — Email Verification Code',
    html: `
      <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:32px">
        <h2 style="font-size:22px;font-weight:700;margin-bottom:8px">CELLA<span style="color:#4ade80">VIVA</span></h2>
        <p style="color:#555;margin-bottom:24px">Admin Panel — Email Verification</p>
        <p style="margin-bottom:16px">Hi <strong>${username}</strong>, your verification code is:</p>
        <div style="background:#f4f4f4;border-radius:12px;padding:24px;text-align:center;margin-bottom:24px">
          <span style="font-size:36px;font-weight:900;letter-spacing:12px;color:#111">${code}</span>
        </div>
        <p style="color:#888;font-size:13px">This code expires in 10 minutes. Do not share it with anyone.</p>
      </div>
    `,
  })

  // Dev mode: log code to console since no SMTP is configured
  // Codes and links never go to production logs.
  if (!process.env.SMTP_HOST && process.env.NODE_ENV !== 'production') {
    console.log(`\n📧 [DEV] Verification code for ${to}: ${code}\n`)
  }

  return info
}

export async function sendCustomerPasswordResetEmail(to: string, resetUrl: string) {
  const from = process.env.SMTP_FROM || 'CELLAVIVA <noreply@cellavivalab.com>'
  const transport = createTransport()

  const body = `
<h2 style="margin:0 0 8px;font-size:24px;font-weight:900;color:#142718">Reset your password</h2>
<p style="margin:0 0 24px;font-size:15px;color:#52796F">We received a request to reset the password for your CELLAVIVA account.</p>
<p style="margin:0 0 24px;font-size:15px;color:#52796F">Click the button below to choose a new password. This link expires in <strong>1 hour</strong>.</p>
<div style="text-align:center;margin-bottom:32px">
  <a href="${resetUrl}" style="display:inline-block;background:#2E5B41;color:#E7EFE4;font-size:15px;font-weight:700;padding:14px 32px;border-radius:9999px;text-decoration:none">Reset Password</a>
</div>
<p style="font-size:13px;color:#52796F;margin:0">If you did not request this, you can safely ignore this email. Your password will not change.</p>`

  const info = await transport.sendMail({
    from, to,
    subject: 'Reset your CELLAVIVA password',
    html: emailWrapper(body),
  })

  // Codes and links never go to production logs.
  if (!process.env.SMTP_HOST && process.env.NODE_ENV !== 'production') {
    console.log(`\n📧 [DEV] Customer password reset for ${to}: ${resetUrl}\n`)
  }

  return info
}

export async function sendPasswordResetEmail(to: string, code: string, username: string) {
  const from = process.env.SMTP_FROM || 'CELLAVIVA Admin <noreply@cellavivalab.com>'
  const transport = createTransport()

  const info = await transport.sendMail({
    from,
    to,
    subject: 'CELLAVIVA Admin — Password Reset Code',
    html: `
      <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:32px">
        <h2 style="font-size:22px;font-weight:700;margin-bottom:8px">CELLA<span style="color:#4ade80">VIVA</span></h2>
        <p style="color:#555;margin-bottom:24px">Admin Panel — Password Reset</p>
        <p style="margin-bottom:16px">Hi <strong>${username}</strong>, use this code to reset your password:</p>
        <div style="background:#f4f4f4;border-radius:12px;padding:24px;text-align:center;margin-bottom:24px">
          <span style="font-size:36px;font-weight:900;letter-spacing:12px;color:#111">${code}</span>
        </div>
        <p style="color:#888;font-size:13px">This code expires in 10 minutes. If you did not request a reset, ignore this email.</p>
      </div>
    `,
  })

  // Codes and links never go to production logs.
  if (!process.env.SMTP_HOST && process.env.NODE_ENV !== 'production') {
    console.log(`\n📧 [DEV] Password reset code for ${to}: ${code}\n`)
  }

  return info
}

/** True when real e-mail sending is set up (otherwise mails are only simulated). */
export function emailConfigured(): boolean {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
}

const escapeHtml = (v: string) =>
  v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** The 6-digit code for an admin login, or for turning the code step on. */
export async function sendAdminCodeEmail(to: string, code: string, username: string, purpose: 'login' | 'enroll') {
  const from = process.env.SMTP_FROM || 'CELLAVIVA Admin <noreply@cellavivalab.com>'
  const transport = createTransport()
  const subject = purpose === 'login'
    ? `CELLAVIVA Admin — Login code ${code}`
    : 'CELLAVIVA Admin — Confirm your e-mail for login codes'
  const intro = purpose === 'login'
    ? 'someone just entered your password on the CELLAVIVA admin login. If that was you, use this code to finish signing in:'
    : 'use this code to turn on login codes for your admin account:'

  const info = await transport.sendMail({
    from,
    to,
    subject,
    html: `
      <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:32px">
        <h2 style="font-size:22px;font-weight:700;margin-bottom:8px">CELLA<span style="color:#4ade80">VIVA</span></h2>
        <p style="color:#555;margin-bottom:24px">Admin Panel — Login Security</p>
        <p style="margin-bottom:16px">Hi <strong>${escapeHtml(username)}</strong>, ${intro}</p>
        <div style="background:#f4f4f4;border-radius:12px;padding:24px;text-align:center;margin-bottom:24px">
          <span style="font-size:36px;font-weight:900;letter-spacing:12px;color:#111">${code}</span>
        </div>
        <p style="color:#888;font-size:13px">The code expires in 10 minutes. Never share it with anyone.${purpose === 'login' ? ' If you did not try to sign in, change your admin password now.' : ''}</p>
      </div>
    `,
  })

  // Codes never go to production logs.
  if (!emailConfigured() && process.env.NODE_ENV !== 'production') {
    console.log(`\n📧 [DEV] Admin ${purpose} code for ${to}: ${code}\n`)
  }
  return info
}

/** Alert to the shop team: products that are running low or are sold out. */
export async function sendLowStockEmail(
  to: string[],
  items: { title: string; stock: number; level: 'low' | 'out'; daysLeft: number | null }[],
) {
  const from = process.env.SMTP_FROM || 'CELLAVIVA Admin <noreply@cellavivalab.com>'
  const out = items.filter((i) => i.level === 'out').length
  const subject = out
    ? `CELLAVIVA — ${out} product${out > 1 ? 's' : ''} sold out`
    : `CELLAVIVA — Low stock: ${items.map((i) => i.title).join(', ')}`.slice(0, 140)
  const rows = items.map((i) => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #eee">${escapeHtml(i.title)}</td>
      <td style="padding:10px 0;border-bottom:1px solid #eee;text-align:right;font-weight:700;color:${i.level === 'out' ? '#B3261E' : '#9A7A43'}">
        ${i.level === 'out' ? 'Sold out' : `${i.stock} left`}
      </td>
      <td style="padding:10px 0 10px 16px;border-bottom:1px solid #eee;text-align:right;color:#777;font-size:13px">
        ${i.level === 'out' ? '' : i.daysLeft != null ? `≈ ${i.daysLeft} day${i.daysLeft === 1 ? '' : 's'} at the current pace` : ''}
      </td>
    </tr>`).join('')
  const info = await createTransport().sendMail({
    from,
    to: to.join(', '),
    subject,
    html: emailWrapper(`
      <h2 style="margin:0 0 8px;font-size:20px;color:#10231A">Time to restock</h2>
      <p style="margin:0 0 20px;color:#555">These products just fell below your stock alert level:</p>
      <table width="100%" cellpadding="0" cellspacing="0" style="font-size:15px;color:#10231A">${rows}</table>
      <p style="margin:24px 0 0">
        <a href="https://www.cellavivalab.com/admin/stock" style="display:inline-block;background:${BRAND_GREEN};color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:600">Open stock in the admin</a>
      </p>
      <p style="margin:16px 0 0;color:#999;font-size:12px">You get this e-mail once per product until it is restocked. Change the alert level in Admin → Stock.</p>
    `),
  })
  if (!emailConfigured() && process.env.NODE_ENV !== 'production') {
    console.log(`[DEV] Low stock e-mail to ${to.join(', ')}: ${items.map((i) => `${i.title}=${i.level}/${i.stock}`).join('; ')}`)
  }
  return info
}

/** One friendly reminder for a checkout that was not finished. English or Arabic. */
export async function sendCartReminderEmail(to: string, opts: {
  name: string
  lang: 'en' | 'ar'
  lines: { title: string; quantity: number; price: number; image: string | null }[]
  total: number
  restoreUrl: string
  unsubscribeUrl: string
  discountCode: string | null
}) {
  const ar = opts.lang === 'ar'
  const from = process.env.SMTP_FROM || 'CELLAVIVA LAB <noreply@cellavivalab.com>'
  const site = 'https://www.cellavivalab.com'
  const t = ar
    ? {
        subject: 'سلتك بانتظارك في CELLAVIVA LAB',
        hi: opts.name ? `مرحباً ${escapeHtml(opts.name)}،` : 'مرحباً،',
        intro: 'لاحظنا أنك لم تكمل طلبك. حفظنا لك المنتجات التي اخترتها:',
        total: 'المجموع',
        cta: 'إكمال الطلب',
        code: (c: string) => `استخدم الرمز <b>${escapeHtml(c)}</b> عند الدفع للحصول على خصم.`,
        help: 'لديك سؤال؟ رد على هذه الرسالة أو راسلنا على واتساب.',
        unsub: 'لا أريد تذكيرات بعد الآن',
      }
    : {
        subject: 'Your cart is waiting at CELLAVIVA LAB',
        hi: opts.name ? `Hi ${escapeHtml(opts.name)},` : 'Hi,',
        intro: "We noticed you didn't finish your order. We saved the products you picked:",
        total: 'Total',
        cta: 'Complete my order',
        code: (c: string) => `Use the code <b>${escapeHtml(c)}</b> at checkout for a discount.`,
        help: 'Questions? Just reply to this e-mail or message us on WhatsApp.',
        unsub: "I don't want reminders",
      }
  const dir = ar ? 'rtl' : 'ltr'
  const align = ar ? 'right' : 'left'
  const money = (n: number) => `$${n.toFixed(2)}`
  const img = (src: string | null) => !src ? '' : `<img src="${escapeHtml(src.startsWith('http') ? src : site + src)}" width="56" height="56" alt="" style="border-radius:10px;object-fit:cover;display:block">`
  const rows = opts.lines.map((l) => `
    <tr>
      <td style="padding:10px 0;width:64px">${img(l.image)}</td>
      <td style="padding:10px 8px;text-align:${align}">${escapeHtml(l.title)} <span style="color:#888">× ${l.quantity}</span></td>
      <td style="padding:10px 0;text-align:${ar ? 'left' : 'right'};white-space:nowrap" dir="ltr">${money(l.price * l.quantity)}</td>
    </tr>`).join('')

  const info = await createTransport().sendMail({
    from,
    to,
    subject: t.subject,
    headers: { 'List-Unsubscribe': `<${opts.unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    html: emailWrapper(`
      <div dir="${dir}" style="text-align:${align}">
        <p style="margin:0 0 8px;font-size:16px;color:#10231A">${t.hi}</p>
        <p style="margin:0 0 16px;color:#555">${t.intro}</p>
        <table width="100%" cellpadding="0" cellspacing="0" style="font-size:15px;color:#10231A;border-top:1px solid #eee;border-bottom:1px solid #eee">${rows}</table>
        <p style="margin:12px 0 20px;font-size:16px;font-weight:700;color:#10231A">${t.total}: <span dir="ltr">${money(opts.total)}</span></p>
        ${opts.discountCode ? `<p style="margin:0 0 20px;padding:12px 14px;background:#F4ECD8;border-radius:10px;color:#6b5428">${t.code(opts.discountCode)}</p>` : ''}
        <p style="margin:0 0 24px"><a href="${escapeHtml(opts.restoreUrl)}" style="display:inline-block;background:${BRAND_GREEN};color:#fff;text-decoration:none;padding:13px 22px;border-radius:10px;font-weight:600">${t.cta}</a></p>
        <p style="margin:0 0 6px;color:#777;font-size:13px">${t.help}</p>
        <p style="margin:0;font-size:12px"><a href="${escapeHtml(opts.unsubscribeUrl)}" style="color:#999">${t.unsub}</a></p>
      </div>
    `),
  })
  if (!emailConfigured() && process.env.NODE_ENV !== 'production') {
    console.log(`[DEV] Cart reminder (${opts.lang}) to ${to}: ${opts.lines.map((l) => `${l.title}×${l.quantity}`).join(', ')} = ${money(opts.total)}${opts.discountCode ? ` code ${opts.discountCode}` : ''} · ${opts.restoreUrl}`)
  }
  return info
}

/** A plain admin e-mail in the shop's frame (body is already escaped HTML). */
export async function sendAdminEmail(to: string[], subject: string, body: string) {
  const from = process.env.SMTP_FROM || 'CELLAVIVA Admin <noreply@cellavivalab.com>'
  const info = await createTransport().sendMail({ from, to: to.join(', '), subject, html: emailWrapper(body) })
  if (!emailConfigured() && process.env.NODE_ENV !== 'production') console.log(`[DEV] Admin e-mail to ${to.join(', ')}: ${subject}`)
  return info
}

export { emailWrapper as wrapAdminEmail, escapeHtml }

// ── Mail setup check (Admin → Login Security) ────────────────────────────────
const SMTP_VARS = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS'] as const

/** What is set up for sending, without any secret: names of missing settings, host, port, sender. */
export function emailSetupStatus() {
  return {
    ready: emailConfigured(),
    missing: SMTP_VARS.filter((k) => !process.env[k]),
    host: process.env.SMTP_HOST || null,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    from: process.env.SMTP_FROM || 'CELLAVIVA Admin <noreply@cellavivalab.com>',
  }
}

/** A plain explanation of why the mail server refused, never containing the password. */
export function explainMailError(err: unknown): string {
  const e = err as { code?: string; responseCode?: number; command?: string; message?: string }
  const raw = (e?.message || String(err)).replace(/\s+/g, ' ').slice(0, 180)
  if (e?.code === 'EAUTH' || e?.responseCode === 535 || e?.responseCode === 534)
    return 'The mail server refused the login (SMTP_USER / SMTP_PASS). With Gmail you need an app password, not your normal password. Server said: ' + raw
  if (['ECONNECTION', 'ETIMEDOUT', 'ESOCKET', 'EDNS', 'ECONNREFUSED'].includes(e?.code || ''))
    return 'Could not reach the mail server. Check SMTP_HOST and SMTP_PORT (587 with SMTP_SECURE=false, or 465 with SMTP_SECURE=true). Server said: ' + raw
  if (e?.code === 'EENVELOPE' || (e?.responseCode && e.responseCode >= 550))
    return 'The mail server refused the sender or the address. Set SMTP_FROM to an address of the same mail account. Server said: ' + raw
  return 'Sending failed: ' + raw
}

/** Checks the login to the mail server and sends a short test e-mail. */
export async function sendTestEmail(to: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const st = emailSetupStatus()
  if (!st.ready) return { ok: false, error: `E-mail sending is not set up: ${st.missing.join(', ')} missing in Vercel.` }
  const transport = createTransport()
  try {
    await transport.verify()
    await transport.sendMail({
      from: st.from,
      to,
      subject: 'CELLAVIVA Admin: test e-mail',
      text: 'E-mail sending works. Login codes, order e-mails and the daily report can be delivered.',
    })
    return { ok: true }
  } catch (err) {
    console.error('[email] test failed:', explainMailError(err))
    return { ok: false, error: explainMailError(err) }
  }
}

/** The customer's invoice as a link they can open, print or save as PDF. */
export async function sendInvoiceEmail(to: string, opts: { name: string; lang: 'en' | 'ar'; orderNo: string; invoiceNo: string; total: number; link: string }) {
  const ar = opts.lang === 'ar'
  const from = process.env.SMTP_FROM || 'CELLAVIVA LAB <noreply@cellavivalab.com>'
  const first = escapeHtml(opts.name.split(/\s+/)[0] || opts.name)
  const t = ar
    ? { subject: `فاتورتك ${opts.invoiceNo} من CELLAVIVA LAB`, hi: `مرحباً ${first}،`, body: `مرفق رابط فاتورة طلبك <b dir="ltr">${escapeHtml(opts.orderNo)}</b>. يمكنك فتحها وطباعتها أو حفظها كملف PDF.`, cta: 'عرض الفاتورة', total: 'المجموع' }
    : { subject: `Your invoice ${opts.invoiceNo} from CELLAVIVA LAB`, hi: `Hi ${first},`, body: `Here is the invoice for your order <b>${escapeHtml(opts.orderNo)}</b>. You can open it, print it or save it as a PDF.`, cta: 'View invoice', total: 'Total' }
  const info = await createTransport().sendMail({
    from, to, subject: t.subject,
    html: emailWrapper(`
      <div dir="${ar ? 'rtl' : 'ltr'}" style="text-align:${ar ? 'right' : 'left'}">
        <p style="margin:0 0 8px;font-size:16px;color:#10231A">${t.hi}</p>
        <p style="margin:0 0 16px;color:#555">${t.body}</p>
        <p style="margin:0 0 20px;font-size:16px;font-weight:700;color:#10231A">${t.total}: <span dir="ltr">$${opts.total.toFixed(2)}</span></p>
        <p style="margin:0"><a href="${escapeHtml(opts.link)}" style="display:inline-block;background:${BRAND_GREEN};color:#fff;text-decoration:none;padding:13px 22px;border-radius:10px;font-weight:600">${t.cta}</a></p>
      </div>`),
  })
  if (!emailConfigured() && process.env.NODE_ENV !== 'production') console.log(`[DEV] Invoice ${opts.invoiceNo} (${opts.lang}) to ${to}: ${opts.link}`)
  return info
}

/** A few days after delivery: ask the customer how they like their products. */
export async function sendReviewRequestEmail(to: string, opts: { name: string; lang: 'en' | 'ar'; products: { title: string; image: string | null }[]; link: string }) {
  const ar = opts.lang === 'ar'
  const from = process.env.SMTP_FROM || 'CELLAVIVA LAB <noreply@cellavivalab.com>'
  const site = 'https://www.cellavivalab.com'
  const first = escapeHtml(opts.name.split(/\s+/)[0] || opts.name)
  const t = ar
    ? { subject: 'كيف وجدت منتجات CELLAVIVA؟', hi: `مرحباً ${first}،`, body: 'نأمل أن تكون منتجاتك قد أعجبتك. هل تشاركنا رأيك؟ يستغرق الأمر دقيقة واحدة ويساعد زبائن آخرين على الاختيار.', cta: 'اكتب تقييمك', stop: 'لا أريد طلبات تقييم بعد الآن' }
    : { subject: 'How do you like your CELLAVIVA products?', hi: `Hi ${first},`, body: 'We hope you love your products. Would you share your opinion? It takes one minute and helps other customers choose.', cta: 'Write a review', stop: "Don't ask me again" }
  const img = (src: string | null) => !src ? '' : `<img src="${escapeHtml(src.startsWith('http') ? src : site + src)}" width="56" height="56" alt="" style="border-radius:10px;object-fit:cover;display:block">`
  const rows = opts.products.slice(0, 6).map((p) => `<tr><td style="padding:8px 0;width:64px">${img(p.image)}</td><td style="padding:8px;text-align:${ar ? 'right' : 'left'}">${escapeHtml(p.title)}</td></tr>`).join('')
  const info = await createTransport().sendMail({
    from, to, subject: t.subject,
    html: emailWrapper(`
      <div dir="${ar ? 'rtl' : 'ltr'}" style="text-align:${ar ? 'right' : 'left'}">
        <p style="margin:0 0 8px;font-size:16px;color:#10231A">${t.hi}</p>
        <p style="margin:0 0 16px;color:#555">${t.body}</p>
        <table width="100%" cellpadding="0" cellspacing="0" style="font-size:15px;color:#10231A;margin-bottom:18px">${rows}</table>
        <p style="margin:0 0 24px"><a href="${escapeHtml(opts.link)}" style="display:inline-block;background:${BRAND_GREEN};color:#fff;text-decoration:none;padding:13px 22px;border-radius:10px;font-weight:600">${t.cta} ★★★★★</a></p>
        <p style="margin:0;font-size:12px"><a href="${escapeHtml(opts.link)}?stop=1" style="color:#999">${t.stop}</a></p>
      </div>`),
  })
  if (!emailConfigured() && process.env.NODE_ENV !== 'production') console.log(`[DEV] Review request (${opts.lang}) to ${to}: ${opts.link}`)
  return info
}

/** The weekly backup as an attachment (gzip JSON). */
export async function sendBackupEmail(to: string[], opts: { fileName: string; data: Buffer; summary: string }) {
  const from = process.env.SMTP_FROM || 'CELLAVIVA Admin <noreply@cellavivalab.com>'
  const info = await createTransport().sendMail({
    from, to: to.join(', '), subject: `CELLAVIVA backup ${opts.fileName.replace(/^cellaviva-backup-|\.json\.gz$/g, '')}`,
    html: emailWrapper(`<p style="margin:0 0 10px;color:#10231A;font-size:15px">Your automatic backup is attached.</p>
      <p style="margin:0 0 10px;color:#555;font-size:14px">${opts.summary}</p>
      <p style="margin:0;color:#777;font-size:13px">It holds orders, customers, products and settings (no passwords). Keep this e-mail private. To restore, send the file to your developer.</p>`),
    attachments: [{ filename: opts.fileName, content: opts.data, contentType: 'application/gzip' }],
  })
  if (!emailConfigured() && process.env.NODE_ENV !== 'production') console.log(`[DEV] Backup e-mail to ${to.join(', ')}: ${opts.fileName} (${opts.data.length} bytes)`)
  return info
}
