import { PermissionGuard } from '@/components/admin/PermissionGuard'
export default function Layout({ children }: { children: React.ReactNode }) {
  return <PermissionGuard permission={['analytics', 'dashboard']}>{children}</PermissionGuard>
}
