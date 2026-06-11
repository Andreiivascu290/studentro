import Link from 'next/link'
import SearchPanel from '@/components/SearchPanel'

export default function HomePage() {
  return (
    <main className="min-h-screen relative overflow-hidden flex flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 px-4">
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

      {/* Overlay întunecat semi-transparent */}
      <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px]" />

      {/* Orbe decorative */}
      <div className="absolute -top-48 -left-48 w-[600px] h-[600px] rounded-full bg-blue-600 opacity-15 blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-48 -right-48 w-[600px] h-[600px] rounded-full bg-indigo-600 opacity-15 blur-[120px] pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 w-[400px] h-[400px] rounded-full bg-violet-700 opacity-10 blur-[100px] pointer-events-none" />

      {/* Continut */}
      <div className="relative z-10 text-center max-w-xl w-full flex flex-col items-center gap-6">
        <p className="text-6xl font-black text-white tracking-tight">
          Student<span className="text-blue-400">RO</span>
        </p>
        <p className="text-blue-200/80 text-lg leading-relaxed">
          Platforma comunității studențești din România —<br />
          materiale, meditații, grupuri de studiu și proiecte.
        </p>

        <SearchPanel />

        <div className="flex gap-3 justify-center">
          <Link
            href="/auth/register"
            className="bg-blue-500 hover:bg-blue-400 active:bg-blue-600 text-white px-7 py-3 rounded-xl text-sm font-semibold transition-all shadow-lg shadow-blue-500/30"
          >
            Creează cont
          </Link>
          <Link
            href="/auth/login"
            className="bg-white/10 hover:bg-white/20 text-white px-7 py-3 rounded-xl text-sm font-semibold border border-white/20 transition-all backdrop-blur-sm"
          >
            Intră în cont
          </Link>
        </div>
      </div>
    </main>
  )
}
