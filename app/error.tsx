'use client'

import { useEffect } from 'react'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 text-center bg-gradient-to-b from-red-50 to-white dark:from-slate-950 dark:to-slate-900">
      <span className="text-6xl mb-4">⚠️</span>
      <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">
        Ceva nu a mers bine
      </h1>
      <p className="text-slate-400 dark:text-slate-500 text-sm mb-8 max-w-xs">
        A apărut o eroare neașteptată. Încearcă din nou sau revino mai târziu.
      </p>
      <div className="flex gap-3">
        <button
          onClick={reset}
          className="bg-blue-500 hover:bg-blue-400 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm shadow-blue-200"
        >
          Încearcă din nou
        </button>
        {/* Full page load on purpose: leaves the errored client state behind. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          href="/feed"
          className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 px-6 py-2.5 rounded-xl text-sm font-semibold hover:border-slate-300 transition-colors"
        >
          Înapoi la feed
        </a>
      </div>
    </main>
  )
}
