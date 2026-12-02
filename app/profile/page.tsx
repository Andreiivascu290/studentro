import type { Metadata } from 'next'
import HeartButton from '@/components/HeartButton'

export const metadata: Metadata = { title: 'Profilul meu' }
import ListingCard from '@/components/ListingCard'
import Navbar from '@/components/Navbar'
import StarDisplay from '@/components/StarDisplay'
import { BANNER_COLORS } from '@/lib/constants'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { verificationBadge } from '@/lib/verification'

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

export default async function ProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select(`*, institution:institutions(name, city), faculty:faculties(name), specialization:specializations(name, level)`)
    .eq('id', user.id)
    .single()

  if (!profile?.institution_id) redirect('/onboarding')

  const bannerStyle = profile?.banner_url
    ? { backgroundImage: `url(${profile.banner_url})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { background: BANNER_COLORS[profile?.banner_color ?? 'blue'] ?? BANNER_COLORS.blue }

  const [{ data: listings }, { data: favRows }, { data: reviewsData }] = await Promise.all([
    supabase
      .from('listings')
      .select(`*, author:profiles!author_id(full_name), faculty:faculties!faculty_id(name)`)
      .eq('author_id', user.id)
      .eq('is_active', true)
      .order('created_at', { ascending: false }),
    supabase
      .from('favorites')
      .select('listing_id')
      .eq('user_id', user.id),
    supabase
      .from('reviews')
      .select('rating, comment, created_at, reviewer:profiles!reviewer_id(full_name, avatar_url)')
      .eq('reviewee_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20),
  ])

  const reviews = reviewsData ?? []
  const avgRating = reviews.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : null

  const favoriteIds = favRows?.map(r => r.listing_id) ?? []
  const listingCount = listings?.length ?? 0
  const badge = verificationBadge(profile.verification_type, profile.verification_status)
  const facultyShort = profile.faculty?.name
    .replace('Facultatea de ', '')
    .replace('Facultatea ', '')

  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-8 space-y-5">

        {/* Card profil */}
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden shadow-sm">

          {/* Banner */}
          <div className="h-24" style={bannerStyle} />

          <div className="px-6 pb-6">
            {/* Avatar + buton edit */}
            <div className="flex items-end justify-between -mt-8 mb-4">
              <div className="w-16 h-16 rounded-2xl border-4 border-white shadow-sm overflow-hidden flex-shrink-0">
                {profile.avatar_url
                  ? <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                  : <div className="w-full h-full bg-blue-600 flex items-center justify-center">
                      <span className="text-white font-bold text-xl">{getInitials(profile.full_name)}</span>
                    </div>
                }
              </div>
              <Link href="/profile/edit"
                className="text-sm text-blue-500 border border-blue-200 px-3 py-1.5 rounded-xl hover:bg-blue-50 transition-colors font-medium">
                Editează profilul
              </Link>
            </div>

            {/* Nume + badge */}
            <div className="flex items-center gap-2 mb-1">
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
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
              {[
                { value: listingCount, label: 'Anunțuri' },
                { value: profile.contribution_score, label: 'Puncte' },
                { value: profile.institution?.city ?? '—', label: 'Oraș' },
              ].map(stat => (
                <div key={stat.label} className="bg-slate-50/80 dark:bg-slate-800/80 rounded-xl px-4 py-3 text-center border border-slate-100 dark:border-slate-700">
                  <div className="text-xl font-bold text-slate-800 dark:text-slate-100">{stat.value}</div>
                  <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{stat.label}</div>
                </div>
              ))}
              <div className="bg-slate-50/80 dark:bg-slate-800/80 rounded-xl px-4 py-3 text-center border border-slate-100 dark:border-slate-700">
                {avgRating !== null ? (
                  <>
                    <div className="text-xl font-bold text-amber-500">{avgRating.toFixed(1)}</div>
                    <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{reviews.length} review{reviews.length !== 1 ? 'uri' : ''}</div>
                  </>
                ) : (
                  <>
                    <div className="text-xl font-bold text-slate-300">—</div>
                    <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Reviews</div>
                  </>
                )}
              </div>
            </div>

            {/* Info academic */}
            <div className="space-y-2.5">
              <InfoRow icon="🏛" label="Universitate" value={profile.institution?.name ?? '—'} />
              {facultyShort && <InfoRow icon="📚" label="Facultate" value={facultyShort} />}
              {profile.specialization && (
                <InfoRow
                  icon="🎓"
                  label="Specializare"
                  value={`${profile.specialization.name} · ${LEVEL_LABELS[profile.specialization.level as keyof typeof LEVEL_LABELS] ?? profile.specialization.level}`}
                />
              )}
              {profile.verification_type === 'student' && profile.year_of_study && (
                <InfoRow icon="📅" label="An de studiu" value={`Anul ${profile.year_of_study}`} />
              )}
              {profile.verification_type === 'alumni' && profile.graduation_year && (
                <InfoRow icon="📅" label="Promoție" value={String(profile.graduation_year)} />
              )}
            </div>
          </div>
        </div>

        {/* Anunțuri */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
              Anunțurile mele
              <span className="ml-2 text-sm font-normal text-slate-400">({listingCount})</span>
            </h2>
            <Link href="/listing/new"
              className="bg-blue-500 hover:bg-blue-400 text-white px-4 py-1.5 rounded-xl text-sm font-medium transition-colors shadow-sm shadow-blue-200">
              + Anunț nou
            </Link>
          </div>

          {listings && listings.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {listings.map(listing => (
                <div key={listing.id} className="relative group">
                  <ListingCard {...listing} />
                  {listing.blocked_by_admin && (
                    <span className="absolute -top-2 left-3 z-[2] text-[11px] font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-600 border border-red-200 shadow-sm">
                      Blocat de admin
                    </span>
                  )}
                  <HeartButton listingId={listing.id} isFavorited={favoriteIds.includes(listing.id)} />
                  <div className="absolute bottom-3 right-10 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Link href={`/listing/${listing.id}/edit`}
                      className="text-xs bg-white/90 border border-slate-200 px-2.5 py-1 rounded-lg text-slate-600 hover:border-blue-300 shadow-sm backdrop-blur-sm">
                      Editează
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-14 bg-white/80 backdrop-blur-sm rounded-2xl border border-dashed border-slate-200">
              <p className="text-slate-400 mb-3">Nu ai niciun anunț publicat încă</p>
              <Link href="/listing/new" className="text-sm text-blue-500 font-medium hover:underline">
                Publică primul tău anunț →
              </Link>
            </div>
          )}
        </div>

        {/* Reviews primite */}
        {reviews.length > 0 && (
          <div>
            <div className="flex items-center gap-3 mb-4">
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Reviews primite</h2>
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

        {/* Legal */}
        <div className="flex items-center justify-center gap-5 pb-2">
          <Link href="/terms" className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
            Termeni și condiții
          </Link>
          <span className="text-slate-200 dark:text-slate-700">·</span>
          <Link href="/privacy" className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
            Confidențialitate
          </Link>
        </div>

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
