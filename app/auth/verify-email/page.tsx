'use client'

import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState, Suspense } from 'react'

function VerifyEmailContent() {
  const router = useRouter()
  const params = useSearchParams()
  const email = params.get('email') ?? ''

  const [resending, setResending] = useState(false)
  const [resent, setResent] = useState(false)
  const [resendError, setResendError] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    const supabase = createClient()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        router.push('/onboarding')
      }
    })
    return () => subscription.unsubscribe()
  }, [router])

  useEffect(() => {
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [])

  function startCooldown() {
    setCooldown(60)
    timerRef.current = setInterval(() => {
      setCooldown(prev => {
        if (prev <= 1) { clearInterval(timerRef.current!); return 0 }
        return prev - 1
      })
    }, 1000)
  }

  async function handleResend() {
    if (!email || cooldown > 0) return
    setResending(true)
    setResendError('')
    setResent(false)
    const supabase = createClient()
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: `${location.origin}/auth/callback?next=/onboarding` },
    })
    setResending(false)
    if (error) {
      setResendError('Nu am putut retrimite emailul. Încearcă din nou.')
      return
    }
    setResent(true)
    startCooldown()
  }

  const videoBackground = (
    <>
      <video autoPlay muted loop playsInline className="absolute inset-0 w-full h-full object-cover">
        <source src="/videos/background.mp4" type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[2px]" />
      <div className="absolute -top-48 -left-48 w-[600px] h-[600px] rounded-full bg-blue-600 opacity-15 blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-48 -right-48 w-[600px] h-[600px] rounded-full bg-indigo-600 opacity-15 blur-[120px] pointer-events-none" />
    </>
  )

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950">
      {videoBackground}

      <div className="relative z-10 w-full max-w-sm mx-4">
        <div className="text-center mb-8">
          <p className="text-4xl font-black text-white tracking-tight">
            Student<span className="text-blue-400">RO</span>
          </p>
        </div>

        <div className="bg-white/10 backdrop-blur-2xl rounded-2xl border border-white/15 shadow-2xl p-8">
          {/* Icon animat */}
          <div className="flex items-center justify-center mb-5">
            <div className="relative">
              <div className="w-16 h-16 rounded-full bg-blue-500/20 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-blue-400">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                </svg>
              </div>
              <div className="absolute inset-0 rounded-full border-2 border-blue-400/40 animate-ping" />
            </div>
          </div>

          <h2 className="text-xl font-bold text-white text-center mb-2">Verifică emailul</h2>

          <p className="text-sm text-blue-300/80 text-center mb-6">
            {email ? (
              <>Am trimis un link la <span className="text-white font-medium">{email}</span>. Accesează-l pentru a-ți activa contul.</>
            ) : (
              'Caută emailul de confirmare în inbox și accesează linkul primit.'
            )}
          </p>

          {/* Status așteptare */}
          <div className="flex items-center justify-center gap-2 bg-white/5 border border-white/10 rounded-xl px-4 py-3 mb-5">
            <svg className="animate-spin w-4 h-4 text-blue-400 flex-shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <span className="text-sm text-blue-300/70">Se actualizează automat după confirmare</span>
          </div>

          {/* Retrimite email */}
          {email && (
            <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-4 mb-4">
              <p className="text-xs text-blue-300/60 mb-3 text-center">Nu ai primit emailul?</p>

              {resent && (
                <p className="text-sm text-green-400 text-center mb-2 font-medium">
                  ✓ Email retrimis cu succes!
                </p>
              )}
              {resendError && (
                <p className="text-xs text-red-400 text-center mb-2">{resendError}</p>
              )}

              <button
                onClick={handleResend}
                disabled={resending || cooldown > 0}
                className="w-full py-2 rounded-xl border border-blue-400/30 text-sm font-medium transition-all disabled:opacity-50
                  text-blue-400 hover:bg-blue-400/10 hover:border-blue-400/60 disabled:cursor-not-allowed"
              >
                {resending
                  ? 'Se trimite...'
                  : cooldown > 0
                  ? `Retrimite (${cooldown}s)`
                  : 'Retrimite emailul de confirmare'}
              </button>

              <p className="text-xs text-blue-300/40 text-center mt-2">
                Verifică și folderul de spam
              </p>
            </div>
          )}

          {/* Cross-device */}
          <div className="border-t border-white/10 pt-4 text-center">
            <p className="text-xs text-blue-300/50 mb-2">Ai verificat pe alt dispozitiv?</p>
            <Link href="/auth/login" className="text-sm text-blue-400 hover:text-white font-medium transition-colors">
              Intră în cont →
            </Link>
          </div>
        </div>

        <p className="text-center text-sm text-blue-300/50 mt-5">
          <Link href="/auth/register" className="hover:text-blue-300 transition-colors">
            ← Înapoi la înregistrare
          </Link>
        </p>
      </div>
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmailContent />
    </Suspense>
  )
}
