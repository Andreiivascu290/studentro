import FeedSection from '@/components/FeedSection'
import Navbar from '@/components/Navbar'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

const TYPE_SECTIONS = [
  { value: 'material',    label: 'Materiale',        id: 'materiale', badgeClass: 'bg-blue-100 text-blue-700',     dotClass: 'bg-blue-500' },
  { value: 'tutoring',    label: 'Meditații',         id: 'meditatii', badgeClass: 'bg-green-100 text-green-700',   dotClass: 'bg-green-500' },
  { value: 'study_group', label: 'Grupuri de studiu', id: 'grupuri',   badgeClass: 'bg-purple-100 text-purple-700', dotClass: 'bg-purple-500' },
  { value: 'project',     label: 'Proiecte',          id: 'proiecte',  badgeClass: 'bg-orange-100 text-orange-700', dotClass: 'bg-orange-500' },
]

export default async function FeedPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, institution_id')
    .eq('id', user.id)
    .single()

  if (!profile?.institution_id) redirect('/onboarding')

  const [{ data: listings, error: listingsError }, { data: favRows }] = await Promise.all([
    supabase
      .from('listings')
      .select(`*, author:profiles!author_id(full_name), faculty:faculties!faculty_id(name)`)
      .eq('is_active', true)
      .order('created_at', { ascending: false }),
    supabase
      .from('favorites')
      .select('listing_id')
      .eq('user_id', user.id),
  ])

  if (listingsError) console.error('[feed]', listingsError.message)

  const favoriteIds = favRows?.map(r => r.listing_id) ?? []
  const grouped = Object.fromEntries(
    TYPE_SECTIONS.map(s => [s.value, listings?.filter(l => l.type === s.value) ?? []])
  )

  return (
    <>
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-7">
          <h1 className="text-2xl font-bold text-slate-800">
            Bine ai venit, <span className="text-blue-500">{profile.full_name}</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">Descoperă ce au postat colegii tăi</p>
        </div>

        {/* Navigatie sectiuni */}
        <div className="flex gap-3 mb-10 overflow-x-auto pb-1">
          {TYPE_SECTIONS.map(s => (
            <a
              key={s.value}
              href={`#${s.id}`}
              className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap bg-white/90 border border-slate-200 text-slate-700 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50/60 hover:shadow-sm transition-all"
            >
              <span className={`w-2 h-2 rounded-full ${s.dotClass}`} />
              {s.label}
            </a>
          ))}
        </div>

        {/* Sectiuni */}
        <div className="space-y-12">
          {TYPE_SECTIONS.map(s => (
            <FeedSection
              key={s.value}
              id={s.id}
              title={s.label}
              listings={grouped[s.value] as any}
              badgeClass={s.badgeClass}
              favoriteIds={favoriteIds}
            />
          ))}
        </div>
      </main>
    </>
  )
}
