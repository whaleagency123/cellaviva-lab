import { getAdminByUsername, getAdminByEmail, verifyPassword, createAdmin, getAllAdmins } from './admin-users'

/**
 * Create the first super admin from ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_USERNAME
 * when the database has no admins yet. There is deliberately no built-in fallback
 * password: without these variables no admin is created and nobody can log in.
 */
export async function ensureDefaultAdmin(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim()
  const password = process.env.ADMIN_PASSWORD
  const username = process.env.ADMIN_USERNAME?.trim() || 'Admin'
  if (!email || !password || password.length < 8) return

  const all = await getAllAdmins()
  if (all.length === 0) {
    await createAdmin(username, email, password, 'super_admin', [])
  }
}

export async function validateCredentials(username: string, password: string): Promise<boolean> {
  await ensureDefaultAdmin()
  const user = await getAdminByUsername(username)
  if (!user) return false
  return verifyPassword(password, user.passwordHash)
}

export async function validateCredentialsByEmail(email: string, password: string): Promise<boolean> {
  await ensureDefaultAdmin()
  const user = await getAdminByEmail(email)
  if (!user) return false
  return verifyPassword(password, user.passwordHash)
}
