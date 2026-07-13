import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 text-center bg-gradient-to-b from-blue-50 to-white dark:from-slate-950 dark:to-slate-900">
      <span className="text-7xl font-black text-slate-100 dark:text-slate-800 select-none">404</span>
      <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 -mt-4 mb-2">
        Pagina nu a fost găsită
      </h1>
      <p className="text-slate-400 dark:text-slate-500 text-sm mb-8 max-w-xs">
        Linkul pe care l-ai accesat nu există sau a fost mutat.
      </p>
      <Link
        href="/feed"
        className="bg-blue-500 hover:bg-blue-400 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm shadow-blue-200"
      >
        Înapoi la feed
      </Link>
    </main>
  )
}
