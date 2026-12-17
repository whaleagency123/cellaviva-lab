import type { Metadata } from 'next'
import { LegalDocument } from '@/components/storefront/LegalDocument'
import { getStoreSettings } from '@/lib/settings'
import { returnsDoc } from '@/lib/legal'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Returns & Right of Withdrawal',
  description: 'Return unopened Stemuvita products with their hygiene seal intact within 14 days. How withdrawal, refunds, damaged items and the hygiene seal work.',
}

export default async function ReturnsPage() {
  const s = await getStoreSettings()
  return <LegalDocument doc={returnsDoc({ email: s.storeEmail, phone: s.storeWhatsapp || s.storePhone, address: s.storeAddress })} />
}
