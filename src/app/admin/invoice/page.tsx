import type { Metadata } from 'next'
import InvoiceSheet from './InvoiceSheet'

export const metadata: Metadata = { title: 'Invoices', robots: { index: false } }

/** Invoices for /admin/invoice?ids=a,b,c – printed or saved as PDF from the browser. */
export default async function InvoicePage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const raw = (await searchParams).ids
  const ids = (Array.isArray(raw) ? raw.join(',') : raw ?? '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 100)
  return <InvoiceSheet ids={ids} />
}
