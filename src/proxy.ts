import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { ADMIN_COOKIE, verifyAdminSessionToken } from '@/lib/admin-session'

export default async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl

  // ── Admin pages: signed session cookie ───────────────────────
  // (Admin API routes check the session themselves via @/lib/permissions.)
  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')) {
    const session = await verifyAdminSessionToken(req.cookies.get(ADMIN_COOKIE)?.value)
    if (!session) {
      const loginUrl = new URL('/admin/login', req.url)
      loginUrl.searchParams.set('from', pathname)
      return NextResponse.redirect(loginUrl)
    }
    return NextResponse.next()
  }

  // ── Storefront account routes: NextAuth JWT ───────────────────
  if (pathname.startsWith('/account')) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET })
    if (!token) {
      const loginUrl = new URL('/login', req.url)
      loginUrl.searchParams.set('callbackUrl', pathname)
      return NextResponse.redirect(loginUrl)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*', '/account/:path*'],
}
