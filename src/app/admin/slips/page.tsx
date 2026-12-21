import type { Metadata } from 'next'
import SlipSheet from './SlipSheet'

export const metadata: Metadata = { title: 'Packing slips', robots: { index: false } }

/** Packing slips for /admin/slips?ids=a,b,c – printed or saved as PDF from the browser. */
export default async function SlipsPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const raw = (await searchParams).ids
  const ids = (Array.isArray(raw) ? raw.join(',') : raw ?? '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 100)
  return <SlipSheet ids={ids} />
}
