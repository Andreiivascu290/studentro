import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { redirect } from 'next/navigation'

export default async function VerifiedPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next = '/onboarding' } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Dacă sesiunea există pe acest dispozitiv, redirecționăm direct
  if (user) {
    redirect(next)
  }

  // Cross-device: emailul a fost verificat pe alt dispozitiv.
  // Arătăm pagina de succes cu opțiunea de a continua.
  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950">
      <video autoPlay muted loop playsInline className="absolute inset-0 w-full h-full object-cover">
        <source src="/videos/background.mp4" type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[2px]" />
      <div className="absolute -top-48 -left-48 w-[600px] h-[600px] rounded-full bg-green-600 opacity-15 blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-48 -right-48 w-[600px] h-[600px] rounded-full bg-blue-600 opacity-15 blur-[120px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-sm mx-4">
        <div className="text-center mb-8">
          <p className="text-4xl font-black text-white tracking-tight">
            Student<span className="text-blue-400">RO</span>
          </p>
        </div>

        <div className="bg-white/10 backdrop-blur-2xl rounded-2xl border border-white/15 shadow-2xl p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-5">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8 text-green-400">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
          </div>

          <h2 className="text-xl font-bold text-white mb-2">Email verificat!</h2>
          <p className="text-sm text-blue-300/80 mb-6">
            Contul tău a fost activat cu succes. Continuă pentru a-ți completa profilul.
          </p>

          <Link href={next}
            className="block w-full bg-blue-500 hover:bg-blue-400 text-white py-2.5 rounded-xl text-sm font-semibold transition-all shadow-lg shadow-blue-500/30 mb-3">
            Continuă →
          </Link>

          <p className="text-xs text-blue-300/50">
            Dacă ești pe alt dispozitiv,{' '}
            <Link href="/auth/login" className="text-blue-400 hover:text-white transition-colors">
              intră în cont
            </Link>
            {' '}de pe dispozitivul principal.
          </p>
        </div>
      </div>
    </div>
  )
}
