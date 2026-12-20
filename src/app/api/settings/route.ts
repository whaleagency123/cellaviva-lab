import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import type { StoreSettings } from '@/types'
import { DEFAULT_SETTINGS } from '@/lib/defaults'
import { isAdminSession as isAdmin } from '@/lib/permissions'

/** Settings that only the admin may read (bank details for payouts, login security). */
function isPrivateKey(key: string) {
  return key.startsWith('payout') || key.startsWith('adminMfa:')
}

export async function GET() {
  // Public endpoint — storefront components read settings without auth
  try {
    const rows = await prisma.storeSettings.findMany()
    const map: Record<string, string> = {}
    // Public endpoint: never expose payout bank details or other private keys.
    for (const r of rows) if (!isPrivateKey(r.key)) map[r.key] = r.value
    // Contact details fall back to the defaults until they are saved in the admin.
    for (const k of ['storePhone', 'storeWhatsapp', 'storeEmail', 'storeAddress'] as const) {
      if (!map[k]) map[k] = DEFAULT_SETTINGS[k]
    }
    return NextResponse.json(map)
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const settings: Partial<StoreSettings> = await req.json()

    // Use Promise.all instead of $transaction — pgBouncer transaction mode
    // does not support Prisma interactive transactions
    // Login-security switches are changed only under Admin → Login Security.
    const upserts = Object.entries(settings).filter(([key]) => !key.startsWith('adminMfa:')).map(([key, value]) =>
      prisma.storeSettings.upsert({
        where: { key },
        create: { key, value: typeof value === 'string' ? value : JSON.stringify(value) },
        update: { value: typeof value === 'string' ? value : JSON.stringify(value) },
      })
    )

    await Promise.all(upserts)
    revalidatePath('/')
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
