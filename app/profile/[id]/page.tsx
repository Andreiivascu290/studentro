import type { Metadata } from 'next'
import ContactButton from '@/components/ContactButton'
import ListingCard from '@/components/ListingCard'
import Navbar from '@/components/Navbar'
import ReportButton from '@/components/ReportButton'
import StarDisplay from '@/components/StarDisplay'
import { BANNER_COLORS } from '@/lib/constants'
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { verificationBadge } from '@/lib/verification'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('profiles').select('full_name').eq('id', id).single()
  return { title: data?.full_name ?? 'Profil' }
}

const MODE_LABELS = {
  consumer: 'Caut',
  provider: 'Ofer',
  both: 'Caut & Ofer',
}

const LEVEL_LABELS = {
  bachelor: 'Licență',
  master: 'Master',
  phd: 'Doctorat',
}

function getInitials(name: string) {
  return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase()
}

export default async function PublicProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const [
    { data: { user } },
    { data: profile },
  ] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from('profiles')
      .select(`*, institution:institutions(name, city), faculty:faculties(name), specialization:specializations(name, level)`)
      .eq('id', id)
      .single(),
  ])

  if (!profile) notFound()

  // Redirect to own profile page if viewing self
  if (user?.id === id) {
    const { redirect } = await import('next/navigation')
    redirect('/profile')
  }

  const [{ data: listings }, { data: reviewsData }] = await Promise.all([
    supabase
      .from('listings')
      .select(`*, author:profiles!author_id(full_name), faculty:faculties!faculty_id(name)`)
      .eq('author_id', id)
      .eq('is_active', true)
      .order('created_at', { ascending: false }),
    supabase
      .from('reviews')
      .select('rating, comment, created_at, reviewer:profiles!reviewer_id(full_name, avatar_url)')
      .eq('reviewee_id', id)
      .order('created_at', { ascending: false })
      .limit(20),
  ])

  const reviews = reviewsData ?? []
  const avgRating = reviews.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : null
  const listingCount = listings?.length ?? 0
  const badge = verificationBadge(profile.verification_type, profile.verification_status)

  const bannerStyle = profile.banner_url
    ? { backgroundImage: `url(${profile.banner_url})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { background: BANNER_COLORS[profile.banner_color ?? 'blue'] ?? BANNER_COLORS.blue }

  const facultyShort = profile.faculty?.name
    ?.replace('Facultatea de ', '')
    ?.replace('Facultatea ', '')

  const isOwnProfile = user?.id === id

  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-8 space-y-5">

        {/* Card profil */}
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="h-24" style={bannerStyle} />

          <div className="px-6 pb-6">
            <div className="flex items-end justify-between -mt-8 mb-4">
              <div className="w-16 h-16 rounded-2xl border-4 border-white shadow-sm overflow-hidden flex-shrink-0">
                {profile.avatar_url
                  ? <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                  : <div className="w-full h-full bg-blue-600 flex items-center justify-center">
                      <span className="text-white font-bold text-xl">{getInitials(profile.full_name)}</span>
                    </div>
                }
              </div>

              {/* Butoane contact + raportare */}
              {!isOwnProfile && (
                <div className="flex flex-col items-end gap-2">
                  <div className="w-44">
                    <ContactButton authorId={id} isLoggedIn={!!user} />
                  </div>
                  {user && <ReportButton reportedUserId={id} />}
                </div>
              )}
            </div>

            {/* Nume + badge */}
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">{profile.full_name}</h1>
              {badge && (
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${badge.verified ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
                  {badge.label}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 mb-5 flex-wrap">
              <span className="text-sm font-medium text-blue-500 bg-blue-50 px-2.5 py-0.5 rounded-full">
                {MODE_LABELS[profile.mode as keyof typeof MODE_LABELS]}
              </span>
              {profile.bio && <span className="text-sm text-slate-500">{profile.bio}</span>}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3 mb-5">
              <div className="bg-slate-50/80 dark:bg-slate-800/80 rounded-xl px-4 py-3 text-center border border-slate-100 dark:border-slate-700">
                <div className="text-xl font-bold text-slate-800 dark:text-slate-100">{listingCount}</div>
                <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Anunțuri</div>
              </div>
              {avgRating !== null ? (
                <a href="#reviews" className="bg-slate-50/80 rounded-xl px-4 py-3 text-center border border-slate-100 hover:border-amber-200 hover:bg-amber-50/50 transition-colors block">
                  <div className="flex items-center justify-center gap-1">
                    <span className="text-xl font-bold text-amber-500">{avgRating.toFixed(1)}</span>
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-amber-400">
                      <path fillRule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.433c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.433 2.082-5.006z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{reviews.length} review{reviews.length !== 1 ? 'uri' : ''}</div>
                </a>
              ) : (
                <div className="bg-slate-50/80 dark:bg-slate-800/80 rounded-xl px-4 py-3 text-center border border-slate-100 dark:border-slate-700">
                  <div className="text-xl font-bold text-slate-300">—</div>
                  <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Reviews</div>
                </div>
              )}
              <div className="bg-slate-50/80 dark:bg-slate-800/80 rounded-xl px-4 py-3 text-center border border-slate-100 dark:border-slate-700">
                <div className="text-xl font-bold text-slate-800 dark:text-slate-100">{profile.institution?.city ?? '—'}</div>
                <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Oraș</div>
              </div>
            </div>

            {/* Info academic */}
            <div className="space-y-2.5">
              {profile.institution?.name && (
                <InfoRow icon="🏛" label="Universitate" value={profile.institution.name} />
              )}
              {facultyShort && (
                <InfoRow icon="📚" label="Facultate" value={facultyShort} />
              )}
              {profile.specialization && (
                <InfoRow
                  icon="🎓"
                  label="Specializare"
                  value={`${profile.specialization.name} · ${LEVEL_LABELS[profile.specialization.level as keyof typeof LEVEL_LABELS] ?? profile.specialization.level}`}
                />
              )}
            </div>
          </div>
        </div>

        {/* Anunțuri */}
        {listings && listings.length > 0 && (
          <div>
            <h2 className="text-lg font-bold text-slate-800 mb-4">
              Anunțuri
              <span className="ml-2 text-sm font-normal text-slate-400">({listingCount})</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {listings.map(listing => (
                <ListingCard key={listing.id} {...listing} />
              ))}
            </div>
          </div>
        )}

        {/* Reviews primite */}
        {reviews.length > 0 && (
          <div id="reviews">
            <div className="flex items-center gap-3 mb-4">
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Reviews</h2>
              {avgRating !== null && (
                <div className="flex items-center gap-1.5">
                  <StarDisplay rating={avgRating} size="sm" />
                  <span className="text-sm font-semibold text-amber-500">{avgRating.toFixed(1)}</span>
                  <span className="text-sm text-slate-400 dark:text-slate-500">({reviews.length})</span>
                </div>
              )}
            </div>

            <div className="space-y-3">
              {reviews.map((r: any, i: number) => (
                <div key={i} className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm p-4">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full overflow-hidden ring-1 ring-slate-100 flex-shrink-0">
                        {r.reviewer?.avatar_url ? (
                          <img src={r.reviewer.avatar_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-blue-600 flex items-center justify-center">
                            <span className="text-white text-[10px] font-bold">
                              {r.reviewer?.full_name?.split(' ').slice(0, 2).map((n: string) => n[0]).join('').toUpperCase() ?? '?'}
                            </span>
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-tight">{r.reviewer?.full_name ?? 'Anonim'}</p>
                        <StarDisplay rating={r.rating} size="sm" />
                      </div>
                    </div>
                    <span className="text-xs text-slate-400 dark:text-slate-500 flex-shrink-0">
                      {new Date(r.created_at).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                  {r.comment && (
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{r.comment}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {listings?.length === 0 && reviews.length === 0 && (
          <div className="bg-white/80 rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center py-16 text-center px-6">
            <p className="text-slate-400">Niciun anunț sau review încă.</p>
          </div>
        )}

      </main>
    </>
  )
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-base w-5 text-center">{icon}</span>
      <span className="text-xs text-slate-400 dark:text-slate-500 w-20 shrink-0">{label}</span>
      <span className="text-sm text-slate-700 dark:text-slate-300 font-medium">{value}</span>
    </div>
  )
}
