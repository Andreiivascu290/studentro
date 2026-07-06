'use client'

import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import Link from 'next/link'
import { useRef, useState } from 'react'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  function startCooldown(seconds = 60) {
    setCooldown(seconds)
    timerRef.current = setInterval(() => {
      setCooldown(prev => {
        if (prev <= 1) { clearInterval(timerRef.current!); return 0 }
        return prev - 1
      })
    }, 1000)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (cooldown > 0) return
    setError('')
    setLoading(true)

    // @supabase/ssr hardcodează flowType: 'pkce' și nu poate fi suprascris.
    // Folosim @supabase/supabase-js direct cu implicit flow pentru a primi
    // #access_token în hash (nu ?code= PKCE), astfel linkul merge din orice browser.
    const supabase = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { flowType: 'implicit' } }
    )
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}/auth/reset-password`,
    })

    setLoading(false)
    if (error) {
      if (error.status === 429 || error.message?.toLowerCase().includes('rate') || error.message?.toLowerCase().includes('security purposes')) {
        setError('Limita de emailuri a fost atinsă. Verifică spam-ul sau încearcă din nou peste câteva minute.')
        startCooldown(120)
      } else {
        setError('A apărut o eroare. Încearcă din nou.')
      }
      return
    }
    setSent(true)
    startCooldown(60)
  }

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950">
      <video autoPlay muted loop playsInline className="absolute inset-0 w-full h-full object-cover">
        <source src="/videos/background.mp4" type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[2px]" />
      <div className="absolute -top-48 -left-48 w-[600px] h-[600px] rounded-full bg-blue-600 opacity-15 blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-48 -right-48 w-[600px] h-[600px] rounded-full bg-indigo-600 opacity-15 blur-[120px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-sm mx-4">
        <div className="text-center mb-8">
          <p className="text-4xl font-black text-white tracking-tight">
            Student<span className="text-blue-400">RO</span>
          </p>
          <p className="text-blue-300/80 text-sm mt-2">Comunitatea studenților din România</p>
        </div>

        <div className="bg-white/10 backdrop-blur-2xl rounded-2xl border border-white/15 shadow-2xl p-8">
          {sent ? (
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-blue-500/20 flex items-center justify-center mx-auto mb-5">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-7 h-7 text-blue-400">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-white mb-2">Email trimis!</h2>
              <p className="text-sm text-blue-300/80 mb-6">
                Verifică inbox-ul pentru <span className="text-white font-medium">{email}</span>. Link-ul expiră în 1 oră.
              </p>
              <p className="text-xs text-blue-300/50">
                Nu ai primit nimic?{' '}
                {cooldown > 0 ? (
                  <span className="text-blue-300/40">Retrimite ({cooldown}s)</span>
                ) : (
                  <button
                    onClick={() => setSent(false)}
                    className="text-blue-400 hover:text-white transition-colors"
                  >
                    Încearcă din nou
                  </button>
                )}
              </p>
            </div>
          ) : (
            <>
              <h1 className="text-xl font-bold text-white mb-1">Resetează parola</h1>
              <p className="text-sm text-blue-300/80 mb-6">
                Introdu emailul contului și îți trimitem un link de resetare.
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-blue-200 mb-1.5">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white/10 border border-white/20 rounded-xl text-sm text-white placeholder:text-blue-300/40 focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-blue-400/60 transition"
                    placeholder="email@exemplu.com"
                  />
                </div>

                {error && (
                  <p className="text-sm text-red-300 bg-red-500/15 border border-red-400/25 rounded-xl px-3.5 py-2.5">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading || cooldown > 0}
                  className="w-full bg-blue-500 hover:bg-blue-400 active:bg-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-blue-500/30 mt-1"
                >
                  {loading ? 'Se trimite...' : cooldown > 0 ? `Așteaptă (${cooldown}s)` : 'Trimite link de resetare'}
                </button>
              </form>

              <p className="text-sm text-center text-blue-300/70 mt-6">
                <Link href="/auth/login" className="text-blue-400 hover:text-white font-medium transition-colors">
                  ← Înapoi la login
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
