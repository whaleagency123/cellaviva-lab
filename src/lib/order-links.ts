import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { prisma } from '@/lib/prisma'

/**
 * Signed links a customer can open without an account: their invoice and their
 * review page. The secret lives in the private settings and is made on first use.
 */
export const SITE = 'https://www.cellavivalab.com'
const KEY = 'orderLink:secret'
let secret: Promise<string> | null = null

function getSecret(): Promise<string> {
  secret ??= (async () => {
    const row = await prisma.storeSettings.findUnique({ where: { key: KEY } })
    if (row?.value) return row.value
    const value = randomBytes(32).toString('hex')
    await prisma.storeSettings.upsert({ where: { key: KEY }, create: { key: KEY, value }, update: {} })
    return (await prisma.storeSettings.findUnique({ where: { key: KEY } }))?.value ?? value
  })().catch((e) => { secret = null; throw e })
  return secret
}

export type LinkKind = 'invoice' | 'review'

const mac = (s: string, kind: LinkKind, orderId: string) =>
  createHmac('sha256', s).update(`${kind}:${orderId}`).digest('base64url').slice(0, 27)

export async function orderToken(kind: LinkKind, orderId: string) {
  return `${Buffer.from(orderId).toString('base64url')}.${mac(await getSecret(), kind, orderId)}`
}

/** The order id a token was made for, or null if it was not made by this shop. */
export async function readOrderToken(kind: LinkKind, token: string): Promise<string | null> {
  const [idPart, sig] = String(token || '').split('.')
  if (!idPart || !sig || sig.length !== 27 || idPart.length > 200) return null
  const orderId = Buffer.from(idPart, 'base64url').toString()
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(orderId)) return null
  const want = Buffer.from(mac(await getSecret(), kind, orderId))
  const got = Buffer.from(sig)
  return want.length === got.length && timingSafeEqual(want, got) ? orderId : null
}

export async function orderLink(kind: LinkKind, orderId: string) {
  return `${SITE}/${kind}/${await orderToken(kind, orderId)}`
}
