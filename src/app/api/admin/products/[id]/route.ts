import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'
import { checkStockLater } from '@/lib/stock-alerts'
import { productTextsChanged } from '@/lib/text-catalog'
import { revalidatePath, revalidateTag } from 'next/cache'

// PATCH — update product
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin(req, ['products'])
  if (!g.ok) return g.res
  const { id } = await params
  try {
    const body = await req.json()
    const { title, description, price, salePrice, stock, images, featured, status, comingSoon, isBundle, bundleProductIds } = body

    // PREORDER = buyable now, ships at launch (active + comingSoon)
    const active = status !== undefined ? (status === 'ACTIVE' || status === 'PREORDER') : undefined
    const isComing = status !== undefined ? (status === 'PREORDER' || (!active && status === 'DRAFT')) : undefined

    const before = await prisma.product.findUnique({ where: { id }, select: { slug: true, title: true, description: true } })
    const product = await prisma.product.update({
      where: { id },
      data: {
        title,
        description,
        price:      price != null ? Number(price) : undefined,
        salePrice:  salePrice !== undefined ? (salePrice ? Number(salePrice) : null) : undefined,
        stock:      stock  != null ? Number(stock)  : undefined,
        images:     images         ?? undefined,
        featured:   featured       != null ? Boolean(featured) : undefined,
        active,
        comingSoon: comingSoon     != null ? Boolean(comingSoon) : isComing,
        isBundle:         isBundle != null ? Boolean(isBundle) : undefined,
        bundleProductIds: Array.isArray(bundleProductIds) ? bundleProductIds : undefined,
      },
    })
    if (before) await productTextsChanged(before, product)
    revalidateTag('store-settings', { expire: 0 })
    revalidatePath('/', 'layout')
    if (stock != null) await checkStockLater()
    return NextResponse.json(product)
  } catch (err) {
    console.error('[admin-products PATCH]', err)
    return NextResponse.json({ error: 'Failed to update product' }, { status: 500 })
  }
}

// DELETE — delete product
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin(_req, ['products'])
  if (!g.ok) return g.res
  const { id } = await params
  try {
    await prisma.product.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[admin-products DELETE]', err)
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 })
  }
}
