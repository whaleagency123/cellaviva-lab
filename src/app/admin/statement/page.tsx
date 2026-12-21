import type { Metadata } from 'next'
import Statement from './Statement'

export const metadata: Metadata = { title: 'Courier statement', robots: { index: false } }

/** Settlement statement for /admin/statement?id=… – printed or saved as PDF from the browser. */
export default async function StatementPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const raw = (await searchParams).id
  return <Statement id={(Array.isArray(raw) ? raw[0] : raw ?? '').trim()} />
}
