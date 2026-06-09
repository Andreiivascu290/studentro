import ListingCard from '@/components/ListingCard'
import Navbar from '@/components/Navbar'
import { BANNER_COLORS } from '@/lib/constants'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { redirect } from 'next/navigation'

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
    .select(`
      *,
      institution:institutions(name, city),
      faculty:faculties(name),
      specialization:specializations(name, level)
    `)
    .eq('id', user.id)
    .single()

  const bannerStyle = profile?.banner_url
    ? { backgroundImage: `url(${profile.banner_url})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { background: BANNER_COLORS[profile?.banner_color ?? 'blue'] ?? BANNER_COLORS.blue }

  if (!profile?.institution_id) redirect('/onboarding')

  const { data: listings } = await supabase
    .from('listings')
    .select(`*, author:profiles!author_id(full_name), faculty:faculties!faculty_id(name)`)
    .eq('author_id', user.id)
    .order('created_at', { ascending: false })

  const listingCount = listings?.length ?? 0
  const facultyShort = profile.faculty?.name
    .replace('Facultatea de ', '')
    .replace('Facultatea ', '')

  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">

        {/* ── Secțiunea profil ── */}
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">

          {/* Banner */}
          <div className="h-20" style={bannerStyle} />

          <div className="px-6 pb-6">
            {/* Avatar + buton edit */}
            <div className="flex items-end justify-between -mt-8 mb-4">
              <div className="w-16 h-16 rounded-2xl border-4 border-white shadow-sm overflow-hidden flex-shrink-0">
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-blue-700 flex items-center justify-center">
                    <span className="text-white font-bold text-xl">{getInitials(profile.full_name)}</span>
                  </div>
                )}
              </div>
              <Link
                href="/profile/edit"
                className="text-sm text-blue-600 border border-blue-200 px-3 py-1.5 rounded-lg hover:bg-blue-50 transition-colors font-medium"
              >
                Editează profilul
              </Link>
            </div>

            {/* Nume + badge */}
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-2xl font-bold text-gray-900">{profile.full_name}</h1>
              {profile.verification_type !== 'none' && (
                <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                  {profile.verification_type === 'student' ? 'Student verificat' : 'Absolvent'}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 mb-5">
              <span className="text-sm font-medium text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full">
                {MODE_LABELS[profile.mode as keyof typeof MODE_LABELS]}
              </span>
              {profile.bio && (
                <span className="text-sm text-gray-500">{profile.bio}</span>
              )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3 mb-5">
              {[
                { value: listingCount, label: 'Anunțuri' },
                { value: profile.contribution_score, label: 'Puncte' },
                { value: profile.institution?.city ?? '—', label: 'Oraș' },
              ].map(stat => (
                <div key={stat.label} className="bg-gray-50 rounded-xl px-4 py-3 text-center">
                  <div className="text-xl font-bold text-gray-900">{stat.value}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{stat.label}</div>
                </div>
              ))}
            </div>

            {/* Info academic */}
            <div className="space-y-2.5">
              <InfoRow
                icon="🏛"
                label="Universitate"
                value={profile.institution?.name ?? '—'}
              />
              {facultyShort && (
                <InfoRow icon="📚" label="Facultate" value={facultyShort} />
              )}
              {profile.specialization && (
                <InfoRow
                  icon="🎓"
                  label="Specializare"
                  value={`${profile.specialization.name} · ${LEVEL_LABELS[profile.specialization.level as keyof typeof LEVEL_LABELS]}`}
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

        {/* ── Secțiunea anunțuri ── */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">
              Anunțurile mele
              <span className="ml-2 text-sm font-normal text-gray-400">({listingCount})</span>
            </h2>
            <Link
              href="/listing/new"
              className="bg-blue-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              + Anunț nou
            </Link>
          </div>

          {listings && listings.length > 0 ? (
            <div className="space-y-3">
              {listings.map(listing => (
                <div key={listing.id} className="relative group">
                  <ListingCard {...listing} />
                  <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                    <Link
                      href={`/listing/${listing.id}/edit`}
                      className="text-xs bg-white border border-gray-200 px-2.5 py-1 rounded-lg text-gray-600 hover:border-blue-300 shadow-sm"
                    >
                      Editează
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-14 bg-white rounded-2xl border border-dashed border-gray-300">
              <p className="text-gray-400 mb-3">Nu ai niciun anunț publicat încă</p>
              <Link
                href="/listing/new"
                className="text-sm text-blue-600 font-medium hover:underline"
              >
                Publică primul tău anunț →
              </Link>
            </div>
          )}
        </div>

      </main>
    </>
  )
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-base w-5 text-center">{icon}</span>
      <span className="text-xs text-gray-400 w-20 shrink-0">{label}</span>
      <span className="text-sm text-gray-700 font-medium">{value}</span>
    </div>
  )
}
