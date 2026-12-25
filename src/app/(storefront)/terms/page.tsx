import type { Metadata } from 'next'
import { LegalDocument } from '@/components/storefront/LegalDocument'
import { getStoreSettings } from '@/lib/settings'
import { LEGAL_PLACEHOLDERS, legalVars, termsDoc } from '@/lib/legal'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'The terms that apply to orders placed with CELLAVIVA LAB: payment by Whish Money, cash on delivery or card, pre-orders, delivery and returns.',
}

export default async function TermsPage() {
  const s = await getStoreSettings()
  const contact = { email: s.storeEmail, phone: s.storeWhatsapp || s.storePhone, address: s.storeAddress, register: s.storeCommercialRegister }
  return <LegalDocument doc={termsDoc({ ...LEGAL_PLACEHOLDERS, register: s.storeCommercialRegister ? LEGAL_PLACEHOLDERS.register : undefined })} vars={legalVars(contact)} />
}
