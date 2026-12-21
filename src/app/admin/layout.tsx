import type { Metadata, Viewport } from 'next'
import { LightOnly } from '@/components/admin/LightOnly'

export const metadata: Metadata = {
  title: { default: 'Admin Dashboard', template: '%s | Admin — CELLAVIVA' },
  // Installable on the phone's home screen as its own app ("CELLAVIVA Admin").
  manifest: '/cellaviva-admin.webmanifest',
  appleWebApp: { capable: true, title: 'CV Admin', statusBarStyle: 'default' },
  icons: { apple: '/icons/admin-apple-180.png' },
  robots: { index: false, follow: false },
}

export const viewport: Viewport = { themeColor: '#F1F1F1', viewportFit: 'cover', colorScheme: 'light' }

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <><LightOnly />{children}</>
}
