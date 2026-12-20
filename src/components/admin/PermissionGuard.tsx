import { getAdminUser } from '@/lib/permissions'
import { allows, type Need } from '@/lib/admin-guard'
import { Shield } from 'lucide-react'

interface Props {
  permission: Need
  children: React.ReactNode
}

export async function PermissionGuard({ permission, children }: Props) {
  const admin = await getAdminUser()
  if (!admin || !allows(admin, permission)) {
    return (
      <div className="p-8 min-h-[70vh] flex items-center justify-center">
        <div className="text-center max-w-sm">
          <div className="w-14 h-14 rounded-2xl bg-red-500/10 flex items-center justify-center mx-auto mb-4">
            <Shield className="w-7 h-7 text-red-400" />
          </div>
          <h2 className="text-lg font-bold text-white mb-2">Access denied</h2>
          <p className="text-white/40 text-sm">
            You don&apos;t have permission to view this page. Ask a super admin for access.
          </p>
        </div>
      </div>
    )
  }
  return <>{children}</>
}
