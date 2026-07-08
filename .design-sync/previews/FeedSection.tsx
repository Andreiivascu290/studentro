import { FeedSection } from 'studentro'

const ts = new Date(Date.now() - 7200000).toISOString()

const tutoring = [
  { id: 't1', title: 'Matematică — Analiză + Algebră', type: 'tutoring' as const, description: 'Pregătire examene', price: 60, author: { full_name: 'Andrei Ionescu' }, faculty: { name: 'Facultatea de Matematică și Informatică' }, created_at: ts },
  { id: 't2', title: 'Fizică — Mecanică și Termodinamică', type: 'tutoring' as const, description: 'Curs personalizat', price: 50, author: { full_name: 'Elena Constantin' }, faculty: { name: 'Facultatea de Fizică' }, created_at: ts },
  { id: 't3', title: 'Programare C++ și Structuri de Date', type: 'tutoring' as const, description: 'De la zero la avansat', price: 55, author: { full_name: 'Mihai Rusu' }, faculty: { name: 'Facultatea de Matematică și Informatică' }, created_at: ts },
]

export function MeditatiileMele() {
  return (
    <div style={{ padding: 24, background: '#f8fafc', minWidth: 900 }}>
      <FeedSection
        id="tutoring"
        title="Meditații"
        listings={tutoring}
        badgeClass="bg-green-100 text-green-700"
        favoriteIds={['t1']}
      />
    </div>
  )
}
