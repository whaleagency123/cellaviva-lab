import type { Metadata } from 'next'
import { LegalDocument } from '@/components/storefront/LegalDocument'
import { getStoreSettings } from '@/lib/settings'
import { LEGAL_PLACEHOLDERS, legalVars, privacyDoc } from '@/lib/legal'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How CELLAVIVA LAB collects, uses and protects your personal data when you shop Stemuvita.',
}

export default async function PrivacyPage() {
  const s = await getStoreSettings()
  const contact = { email: s.storeEmail, phone: s.storeWhatsapp || s.storePhone, address: s.storeAddress }
  return <LegalDocument doc={privacyDoc(LEGAL_PLACEHOLDERS)} vars={legalVars(contact)} />
}
