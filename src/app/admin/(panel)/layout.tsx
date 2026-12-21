import { AdminSidebar } from '@/components/admin/AdminSidebar'
import { EscapeCloses } from '@/components/admin/EscapeCloses'
import '../admin-theme.css'

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-ui min-h-dvh md:flex">
      <AdminSidebar />
      <EscapeCloses />
      <main className="flex-1 min-w-0">{children}</main>
    </div>
  )
}
