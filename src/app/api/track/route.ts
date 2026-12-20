import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { ensureAdminTables } from '@/lib/admin-tables'
import { runCartJobLater } from '@/lib/abandoned-carts'

/**
 * Visit events from the shop (see src/lib/visit-tracking.ts). The browser only
 * sends them after the visitor allowed analytics cookies. Stored: a daily-salted
 * hash of a per-tab id, the page path, the referring site's name, device type,
 * country (from the hosting provider, no IP) and language. No IP, no user agent.
 */

const Body = z.object({
  sid: z.string().min(8).max(64),
  type: z.enum(['pageview', 'add_to_cart', 'checkout', 'purchase']),
  path: z.string().max(300).regex(/^\//),
  ref: z.string().max(200).optional().default(''),
  utm: z.string().max(60).optional().default(''),
  lang: z.string().max(8).optional().default(''),
  value: z.number().finite().min(0).max(100000).optional(),
  w: z.number().int().min(0).max(10000).optional(),
})

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|whatsapp|monitor|curl|wget|python|axios/i
const KEEP_DAYS = 90

// Soft limit per network per minute (per server instance; no IP is stored).
const hits = new Map<string, { n: number; reset: number }>()
function tooMany(key: string): boolean {
  const now = Date.now()
  const h = hits.get(key)
  if (!h || h.reset < now) {
    hits.set(key, { n: 1, reset: now + 60_000 })
    if (hits.size > 5000) hits.clear()
    return false
  }
  h.n++
  return h.n > 60
}

function device(ua: string, width?: number): string {
  if (/ipad|tablet/i.test(ua) || (width && width >= 600 && width < 1024 && /android|mobile/i.test(ua))) return 'tablet'
  if (/mobi|android|iphone/i.test(ua)) return 'mobile'
  return 'desktop'
}

function source(ref: string, utm: string): string {
  const u = utm.trim().toLowerCase()
  if (u) return u.slice(0, 40)
  const h = ref.trim().toLowerCase().replace(/^www\./, '')
  if (!h) return 'direct'
  if (/google\./.test(h)) return 'google'
  if (/(^|\.)instagram\.com$|^l\.instagram/.test(h)) return 'instagram'
  if (/facebook\.com$|fb\.com$|^l\.facebook|^lm\.facebook|^m\.facebook/.test(h)) return 'facebook'
  if (/tiktok\.com$/.test(h)) return 'tiktok'
  if (/whatsapp|wa\.me/.test(h)) return 'whatsapp'
  if (/bing\.com$|duckduckgo|yahoo\./.test(h)) return 'search (other)'
  return h.slice(0, 60)
}

function dailySalt(): string {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.NEXTAUTH_SECRET || 'cellaviva'
  return `${secret}:${new Date().toISOString().slice(0, 10)}`
}

export async function POST(req: NextRequest) {
  const ua = req.headers.get('user-agent') ?? ''
  if (!ua || BOT.test(ua)) return new NextResponse(null, { status: 204 })

  const net = (req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local').trim()
  const netKey = createHash('sha256').update(dailySalt() + net).digest('hex').slice(0, 16)
  if (tooMany(netKey)) return new NextResponse(null, { status: 429 })

  const parsed = Body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid' }, { status: 400 })
  const b = parsed.data
  if (b.path.startsWith('/admin') || b.path.startsWith('/api')) return new NextResponse(null, { status: 204 })

  try {
    if (!(await ensureAdminTables())) return new NextResponse(null, { status: 204 })
    const country = (req.headers.get('x-vercel-ip-country') ?? '').slice(0, 2).toUpperCase() || null
    await prisma.analyticsEvent.create({
      data: {
        visitor: createHash('sha256').update(dailySalt() + b.sid).digest('hex').slice(0, 20),
        type: b.type,
        path: b.path.split('?')[0].slice(0, 200),
        referrer: source(b.ref, b.utm),
        device: device(ua, b.w),
        country,
        lang: b.lang === 'ar' ? 'ar' : 'en',
        value: b.value ?? null,
      },
    })
    if (Math.random() < 0.01) {
      await prisma.analyticsEvent.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - KEEP_DAYS * 864e5) } } })
    }
  } catch (err) {
    console.error('[track] could not store event', err)
  }
  // Shop traffic also sends due cart reminders (throttled to every 10 minutes).
  await runCartJobLater()
  return new NextResponse(null, { status: 204 })
}
