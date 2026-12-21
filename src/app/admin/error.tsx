'use client'
import Link from 'next/link'

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="min-h-screen bg-[#F1F1F1] flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-xl border border-[#E3E3E3] bg-white p-6 text-center">
        <h1 className="text-lg font-semibold text-[#303030] mb-1">Something went wrong</h1>
        <p className="text-[#616161] text-sm mb-6">This page could not load. Try again, or go back to the dashboard.</p>
        <div className="flex flex-col sm:flex-row gap-2 justify-center">
          <button onClick={reset} className="inline-flex items-center justify-center rounded-lg bg-[#303030] px-4 py-2.5 text-sm font-semibold text-[#fff] hover:bg-[#1A1A1A]">
            Try again
          </button>
          <Link href="/admin" className="inline-flex items-center justify-center rounded-lg border border-[#E3E3E3] bg-white px-4 py-2.5 text-sm font-semibold text-[#303030] hover:bg-[#F7F7F7]">
            Dashboard
          </Link>
        </div>
        {error.digest && <p className="mt-5 text-xs text-[#8A8A8A]">Error ID: {error.digest}</p>}
      </div>
    </div>
  )
}
