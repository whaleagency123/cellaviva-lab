import { prisma } from '@/lib/prisma'
import { checkStockLater } from '@/lib/stock-alerts'

type StockLine = { productId: string; quantity: number }

/**
 * Takes order items out of stock (`decrement`) or puts them back (`increment`).
 * A bundle moves the stock of the products it contains, not a stock of its own.
 */
export async function adjustStock(lines: StockLine[], direction: 'decrement' | 'increment') {
  if (lines.length === 0) return
  const products = await prisma.product.findMany({
    where: { id: { in: lines.map((l) => l.productId) } },
    select: { id: true, isBundle: true, bundleProductIds: true },
  })
  const byId = new Map(products.map((p) => [p.id, p]))

  const amounts = new Map<string, number>()
  for (const l of lines) {
    const p = byId.get(l.productId)
    const targets = p?.isBundle && p.bundleProductIds.length > 0 ? p.bundleProductIds : [l.productId]
    for (const id of targets) amounts.set(id, (amounts.get(id) ?? 0) + l.quantity)
  }

  await Promise.all(
    [...amounts.entries()].map(([id, qty]) =>
      prisma.product.update({ where: { id }, data: { stock: { [direction]: qty } } }).catch(() => {}),
    ),
  )
  // Warn the team when a product drops below its alert level (after the response).
  await checkStockLater()
}
