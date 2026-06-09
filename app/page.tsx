import Link from 'next/link'

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4">
      <div className="text-center max-w-md">
        <h1 className="text-4xl font-bold text-gray-900 mb-3">StudentRO</h1>
        <p className="text-gray-500 mb-8">
          Platforma comunității studențești din România — materiale, meditatii, grupuri de studiu și proiecte.
        </p>
        <div className="flex gap-3 justify-center">
          <Link
            href="/auth/register"
            className="bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            Creează cont
          </Link>
          <Link
            href="/auth/login"
            className="bg-white text-gray-700 px-6 py-2.5 rounded-lg text-sm font-medium border border-gray-300 hover:bg-gray-50 transition-colors"
          >
            Intră în cont
          </Link>
        </div>
      </div>
    </main>
  )
}
