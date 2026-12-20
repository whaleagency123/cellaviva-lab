import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { unsubscribeCart } from '@/lib/abandoned-carts'

export const dynamic = 'force-dynamic'

const shell = (body: string, status = 200) => new NextResponse(
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>CELLAVIVA LAB</title></head>
<body style="margin:0;font-family:system-ui,sans-serif;background:#F7F4EC;color:#10231A;display:grid;place-items:center;min-height:100vh">
<div style="max-width:420px;padding:32px;text-align:center"><p style="letter-spacing:.2em;font-size:13px;color:#1F4D3A">CELLAVIVA LAB</p>${body}</div></body></html>`,
  { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
)

const page = (ok: boolean) => shell(
  `<h1 style="font-size:22px">${ok ? 'You will not get cart reminders anymore.' : 'This link is no longer valid.'}</h1>
<p style="color:#566A5D" dir="rtl">${ok ? 'لن تصلك تذكيرات السلة بعد الآن.' : 'هذا الرابط لم يعد صالحاً.'}</p>
<p><a href="/" style="color:#1F4D3A">cellavivalab.com</a></p>`, ok ? 200 : 404)

const cartId = (req: NextRequest) => z.string().uuid().safeParse(req.nextUrl.searchParams.get('c'))

/** The link in the e-mail only asks: mail scanners open links, and must not unsubscribe anyone. */
export async function GET(req: NextRequest) {
  const id = cartId(req)
  if (!id.success) return page(false)
  return shell(`<h1 style="font-size:22px">Stop cart reminders?</h1>
<p style="color:#566A5D" dir="rtl">هل تريد إيقاف تذكيرات السلة؟</p>
<form method="post" action="/api/cart/unsubscribe?c=${id.data}">
<button style="margin-top:12px;background:#1F4D3A;color:#fff;border:0;border-radius:10px;padding:12px 22px;font-size:15px;cursor:pointer">Yes, stop reminders · نعم، أوقفها</button></form>`)
}

/** The button above, and one-click unsubscribe from mail apps (List-Unsubscribe-Post). */
export async function POST(req: NextRequest) {
  const id = cartId(req)
  if (!id.success) return page(false)
  return page(await unsubscribeCart(id.data))
}
