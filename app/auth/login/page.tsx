'use client'

import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useRef, useState, useEffect, Suspense } from 'react'

function LoginPageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [linkExpiredError, setLinkExpiredError] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const isExpiredFromQuery = searchParams.get('error') === 'link_expirat'
    const isExpiredFromHash = typeof window !== 'undefined' &&
      (window.location.hash.includes('otp_expired') || window.location.hash.includes('access_denied'))
    if (isExpiredFromQuery || isExpiredFromHash) {
      setLinkExpiredError(true)
    }
  }, [searchParams])
  const [showPassword, setShowPassword] = useState(false)
  const [emailUnconfirmed, setEmailUnconfirmed] = useState(false)
  const [resending, setResending] = useState(false)
  const [resent, setResent] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  function startCooldown() {
    setCooldown(60)
    timerRef.current = setInterval(() => {
      setCooldown(prev => {
        if (prev <= 1) { clearInterval(timerRef.current!); return 0 }
        return prev - 1
      })
    }, 1000)
  }

  async function handleSubmit(e: { preventDefault(): void }) {
    e.preventDefault()
    setError('')
    setEmailUnconfirmed(false)
    setLoading(true)

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      if (error.message?.toLowerCase().includes('email not confirmed')) {
        setEmailUnconfirmed(true)
      } else {
        setError('Email sau parolă incorectă.')
      }
      setLoading(false)
      return
    }

    router.push('/feed')
    router.refresh()
  }

  async function handleResend() {
    if (cooldown > 0 || !email) return
    setResending(true)
    setResent(false)
    const supabase = createClient()
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: `${location.origin}/auth/callback?next=/onboarding` },
    })
    setResending(false)
    if (!error) { setResent(true); startCooldown() }
  }

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950">
      {/* Video fundal */}
      <video
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
      >
        <source src="/videos/background.mp4" type="video/mp4" />
      </video>

      {/* Overlay întunecat semi-transparent peste video */}
      <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[2px]" />

      {/* Orbe decorative */}
      <div className="absolute -top-48 -left-48 w-[600px] h-[600px] rounded-full bg-blue-600 opacity-15 blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-48 -right-48 w-[600px] h-[600px] rounded-full bg-indigo-600 opacity-15 blur-[120px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-sm mx-4">
        {/* Brand */}
        <div className="text-center mb-8">
          <p className="text-4xl font-black text-white tracking-tight">
            Student<span className="text-blue-400">RO</span>
          </p>
          <p className="text-blue-300/80 text-sm mt-2">Comunitatea studenților din România</p>
        </div>

        {/* Card glassmorphism */}
        <div className="bg-white/10 backdrop-blur-2xl rounded-2xl border border-white/15 shadow-2xl p-8">
          <h1 className="text-xl font-bold text-white mb-1">Bine ai revenit</h1>
          <p className="text-sm text-blue-300/80 mb-6">Intră în contul tău StudentRO</p>

          {linkExpiredError && (
            <div className="bg-amber-500/10 border border-amber-400/25 rounded-xl px-3.5 py-3.5 mb-4 space-y-1.5">
              <p className="text-sm text-amber-300 font-medium">Link-ul de resetare a expirat.</p>
              <p className="text-xs text-amber-300/70">Link-urile de resetare sunt valabile 1 oră. Solicită unul nou.</p>
              <Link
                href="/auth/forgot-password"
                className="inline-block text-xs font-medium text-amber-300 underline underline-offset-2 hover:text-white transition-colors"
              >
                Solicită un link nou →
              </Link>
            </div>
          )}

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

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-medium text-blue-200">Parolă</label>
                <Link href="/auth/forgot-password" className="text-xs text-blue-400 hover:text-white transition-colors">
                  Ai uitat parola?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-11 bg-white/10 border border-white/20 rounded-xl text-sm text-white placeholder:text-blue-300/40 focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-blue-400/60 transition"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-300/60 hover:text-blue-200 transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-sm text-red-300 bg-red-500/15 border border-red-400/25 rounded-xl px-3.5 py-2.5">
                {error}
              </p>
            )}

            {emailUnconfirmed && (
              <div className="bg-amber-500/10 border border-amber-400/25 rounded-xl px-3.5 py-3.5 space-y-2.5">
                <p className="text-sm text-amber-300 font-medium">Emailul nu a fost confirmat încă.</p>
                <p className="text-xs text-amber-300/70">
                  Verifică inbox-ul pentru emailul de activare. Dacă nu l-ai primit, îl poți retrimite.
                </p>
                {resent && (
                  <p className="text-xs text-green-400 font-medium">✓ Email retrimis! Verifică inbox-ul.</p>
                )}
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending || cooldown > 0}
                  className="w-full py-2 rounded-lg border border-amber-400/30 text-sm font-medium text-amber-300 hover:bg-amber-400/10 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {resending ? 'Se trimite...' : cooldown > 0 ? `Retrimite (${cooldown}s)` : 'Retrimite emailul de confirmare'}
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-500 hover:bg-blue-400 active:bg-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 transition-all shadow-lg shadow-blue-500/30 mt-1"
            >
              {loading ? 'Se încarcă...' : 'Intră în cont'}
            </button>
          </form>

          <p className="text-sm text-center text-blue-300/70 mt-6">
            Nu ai cont?{' '}
            <Link href="/auth/register" className="text-blue-400 hover:text-white font-medium transition-colors">
              Înregistrează-te
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginPageInner />
    </Suspense>
  )
}
