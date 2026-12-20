import { NextResponse, NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/admin-guard'

export async function GET(req: NextRequest) {
  const g = await requireAdmin(req, ['blog'])
  if (!g.ok) return g.res
  const posts = await prisma.blogPost.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json(posts)
}

export async function POST(req: NextRequest) {
  const g = await requireAdmin(req, ['blog'])
  if (!g.ok) return g.res
  const body = await req.json()
  const { title, slug, excerpt, body: postBody, coverEmoji, category, published } = body

  if (!title?.trim() || !slug?.trim()) {
    return NextResponse.json({ error: 'Title and slug are required' }, { status: 400 })
  }

  const existing = await prisma.blogPost.findUnique({ where: { slug } })
  if (existing) return NextResponse.json({ error: 'Slug already exists' }, { status: 409 })

  const post = await prisma.blogPost.create({
    data: {
      title: title.trim(),
      slug: slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-'),
      excerpt: excerpt ?? '',
      body: postBody ?? '',
      coverEmoji: coverEmoji ?? '🌿',
      category: category ?? 'Hair Care',
      published: published ?? false,
    },
  })
  return NextResponse.json(post, { status: 201 })
}
