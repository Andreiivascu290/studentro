'use client'

import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { useState } from 'react'

export default function RegisterPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  async function handleSubmit(e: { preventDefault(): void }) {
    e.preventDefault()
    setError('')

    if (password.length < 8) {
      setError('Parola trebuie să aibă minim 8 caractere.')
      return
    }

    setLoading(true)
    const supabase = createClient()

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${location.origin}/auth/callback`,
      },
    })

    if (error) {
      setError(error.message === 'User already registered'
        ? 'Există deja un cont cu acest email.'
        : 'A apărut o eroare. Încearcă din nou.')
      setLoading(false)
      return
    }

    setSuccess(true)
  }

  const videoBackground = (
    <>
      <video
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
      >
        <source src="/videos/background.mp4" type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[2px]" />
      <div className="absolute -top-48 -left-48 w-[600px] h-[600px] rounded-full bg-blue-600 opacity-15 blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-48 -right-48 w-[600px] h-[600px] rounded-full bg-indigo-600 opacity-15 blur-[120px] pointer-events-none" />
    </>
  )

  if (success) {
    return (
      <div className="min-h-screen relative overflow-hidden flex items-center justify-center bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950">
        {videoBackground}
        <div className="relative z-10 w-full max-w-sm mx-4">
          <div className="text-center mb-8">
            <p className="text-4xl font-black text-white tracking-tight">
              Student<span className="text-blue-400">RO</span>
            </p>
          </div>
          <div className="bg-white/10 backdrop-blur-2xl rounded-2xl border border-white/15 shadow-2xl p-8 text-center">
            <div className="text-4xl mb-4">📬</div>
            <h2 className="text-xl font-bold text-white mb-2">Verifică emailul</h2>
            <p className="text-sm text-blue-300/80">
              Am trimis un link de confirmare la{' '}
              <strong className="text-white">{email}</strong>.{' '}
              Accesează-l pentru a-ți activa contul.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950">
      {videoBackground}

      <div className="relative z-10 w-full max-w-sm mx-4 py-8">
        {/* Brand */}
        <div className="text-center mb-8">
          <p className="text-4xl font-black text-white tracking-tight">
            Student<span className="text-blue-400">RO</span>
          </p>
          <p className="text-blue-300/80 text-sm mt-2">Comunitatea studenților din România</p>
        </div>

        {/* Card glassmorphism */}
        <div className="bg-white/10 backdrop-blur-2xl rounded-2xl border border-white/15 shadow-2xl p-8">
          <h1 className="text-xl font-bold text-white mb-1">Creează cont</h1>
          <p className="text-sm text-blue-300/80 mb-6">Alătură-te comunității StudentRO</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-blue-200 mb-1.5">Nume complet</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white/10 border border-white/20 rounded-xl text-sm text-white placeholder:text-blue-300/40 focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-blue-400/60 transition"
                placeholder="Ion Popescu"
              />
            </div>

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
              <label className="block text-sm font-medium text-blue-200 mb-1.5">Parolă</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-11 bg-white/10 border border-white/20 rounded-xl text-sm text-white placeholder:text-blue-300/40 focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-blue-400/60 transition"
                  placeholder="Minim 8 caractere"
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

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-500 hover:bg-blue-400 active:bg-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 transition-all shadow-lg shadow-blue-500/30 mt-1"
            >
              {loading ? 'Se creează contul...' : 'Creează cont'}
            </button>
          </form>

          <p className="text-sm text-center text-blue-300/70 mt-6">
            Ai deja cont?{' '}
            <Link href="/auth/login" className="text-blue-400 hover:text-white font-medium transition-colors">
              Intră în cont
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
