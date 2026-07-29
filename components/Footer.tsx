import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-100 dark:border-slate-800 py-8 px-4">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400 dark:text-slate-500">
        <span>© {new Date().getFullYear()} StudentRO. Toate drepturile rezervate.</span>
        <div className="flex items-center gap-5">
          <Link href="/terms" className="hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
            Termeni și condiții
          </Link>
          <Link href="/privacy" className="hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
            Confidențialitate
          </Link>
        </div>
      </div>
    </footer>
  )
}
