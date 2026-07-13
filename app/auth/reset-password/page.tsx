'use client'

import { createClient } from '@/lib/supabase/client'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState, Suspense } from 'react'

type Stage = 'verifying' | 'ready' | 'error'

function ResetPasswordInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [stage, setStage] = useState<Stage>('verifying')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const supabase = createClient()
    let resolved = false

    function resolve(ok: boolean) {
      if (resolved) return
      resolved = true
      setStage(ok ? 'ready' : 'error')
    }

    // Calea principală: hash fragment (#access_token&type=recovery)
    // createBrowserClient îl procesează automat și emite PASSWORD_RECOVERY
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') resolve(true)
    })

    async function tryVerify() {
      // 1. Query params: token_hash (unele config Supabase)
      const token_hash = searchParams.get('token_hash')
      const qtype = searchParams.get('type')
      if (token_hash && qtype) {
        const { error } = await supabase.auth.verifyOtp({ token_hash, type: qtype as 'recovery' })
        resolve(!error)
        return
      }

      // 2. Query params: code (PKCE — același browser; crossbrowser va eșua)
      const code = searchParams.get('code')
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        resolve(!error)
        return
      }

      // 3. Hash fragment: implicit flow (#access_token=xxx&type=recovery)
      // useSearchParams nu vede hash-ul — trebuie citit direct din window.location
      const rawHash = typeof window !== 'undefined' ? window.location.hash.slice(1) : ''
      const hashParams = new URLSearchParams(rawHash)
      const accessToken = hashParams.get('access_token')
      const refreshToken = hashParams.get('refresh_token')
      const hashType = hashParams.get('type')

      if (accessToken && hashType === 'recovery') {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken ?? '',
        })
        resolve(!error)
        return
      }

      // 4. Sesiune existentă: clientul a procesat hash-ul înainte să ne abonăm
      const { data: { session } } = await supabase.auth.getSession()
      if (session) { resolve(true); return }

      // altfel așteptăm onAuthStateChange (PASSWORD_RECOVERY) sau timeout
    }

    tryVerify()

    // Timeout: dacă în 5s nu s-a rezolvat nimic → eroare
    const timeout = setTimeout(() => resolve(false), 5000)

    return () => {
      subscription.unsubscribe()
      clearTimeout(timeout)
    }
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (password.length < 8) {
      setError('Parola trebuie să aibă cel puțin 8 caractere.')
      return
    }
    if (password !== confirm) {
      setError('Parolele nu se potrivesc.')
      return
    }

    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.updateUser({ password })
    setLoading(false)

    if (error) {
      setError('Nu s-a putut salva parola. Solicită un link nou.')
      return
    }

    router.push('/feed')
    router.refresh()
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
          {stage === 'verifying' && (
            <div className="text-center py-4">
              <div className="w-10 h-10 border-2 border-blue-400/40 border-t-blue-400 rounded-full animate-spin mx-auto mb-4" />
              <p className="text-sm text-blue-300/70">Se verifică link-ul...</p>
            </div>
          )}

          {stage === 'error' && (
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-5">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-7 h-7 text-red-400">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-white mb-2">Link invalid sau expirat</h2>
              <p className="text-sm text-blue-300/80 mb-6">
                Link-ul de resetare nu mai este valid. Solicită unul nou.
              </p>
              <a
                href="/auth/forgot-password"
                className="block w-full bg-blue-500 hover:bg-blue-400 text-white py-2.5 rounded-xl text-sm font-semibold text-center transition-all shadow-lg shadow-blue-500/30"
              >
                Solicită link nou
              </a>
            </div>
          )}

          {stage === 'ready' && (
            <>
              <h1 className="text-xl font-bold text-white mb-1">Parolă nouă</h1>
              <p className="text-sm text-blue-300/80 mb-6">Alege o parolă sigură pentru contul tău.</p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-blue-200 mb-1.5">Parolă nouă</label>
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

                <div>
                  <label className="block text-sm font-medium text-blue-200 mb-1.5">Confirmă parola</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirm}
                    onChange={e => setConfirm(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white/10 border border-white/20 rounded-xl text-sm text-white placeholder:text-blue-300/40 focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-blue-400/60 transition"
                    placeholder="Repetă parola"
                  />
                </div>

                {error && (
                  <p className="text-sm text-red-300 bg-red-500/15 border border-red-400/25 rounded-xl px-3.5 py-2.5">
                    {error}
                  </p>
                )}

                {password.length > 0 && (
                  <div className="space-y-1">
                    <div className="flex gap-1">
                      {[...Array(4)].map((_, i) => (
                        <div
                          key={i}
                          className={`h-1 flex-1 rounded-full transition-colors ${
                            i < strengthScore(password) ? strengthColor(password) : 'bg-white/10'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-blue-300/50">{strengthLabel(password)}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-500 hover:bg-blue-400 active:bg-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 transition-all shadow-lg shadow-blue-500/30 mt-1"
                >
                  {loading ? 'Se salvează...' : 'Salvează parola nouă'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function strengthScore(p: string): number {
  let s = 0
  if (p.length >= 8) s++
  if (p.length >= 12) s++
  if (/[A-Z]/.test(p) && /[0-9]/.test(p)) s++
  if (/[^A-Za-z0-9]/.test(p)) s++
  return Math.max(1, s)
}

function strengthColor(p: string): string {
  const s = strengthScore(p)
  if (s <= 1) return 'bg-red-500'
  if (s === 2) return 'bg-orange-400'
  if (s === 3) return 'bg-yellow-400'
  return 'bg-green-400'
}

function strengthLabel(p: string): string {
  const s = strengthScore(p)
  if (s <= 1) return 'Parolă slabă'
  if (s === 2) return 'Parolă acceptabilă'
  if (s === 3) return 'Parolă bună'
  return 'Parolă puternică'
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordInner />
    </Suspense>
  )
}
