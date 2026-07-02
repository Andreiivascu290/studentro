import { CalendarClient } from 'studentro'

const sessions = [
  {
    id: 's1',
    scheduled_at: new Date(new Date().getFullYear(), new Date().getMonth(), 15, 14, 0).toISOString(),
    status: 'confirmed',
    tutor_id: 'tutor-1',
    student_id: 'student-demo',
    listing: { id: 'l1', title: 'Matematică — Analiză', type: 'tutoring' },
    tutor: { full_name: 'Andrei Ionescu' },
    student: { full_name: 'Demo Student' },
  },
  {
    id: 's2',
    scheduled_at: new Date(new Date().getFullYear(), new Date().getMonth(), 15, 16, 30).toISOString(),
    status: 'confirmed',
    tutor_id: 'tutor-2',
    student_id: 'student-demo',
    listing: { id: 'l2', title: 'Grup pregătire Algoritmi', type: 'study_group' },
    tutor: { full_name: 'Elena Constantin' },
    student: { full_name: 'Demo Student' },
  },
  {
    id: 's3',
    scheduled_at: new Date(new Date().getFullYear(), new Date().getMonth(), 22, 10, 0).toISOString(),
    status: 'confirmed',
    tutor_id: 'tutor-3',
    student_id: 'student-demo',
    listing: { id: 'l3', title: 'Fizică — Mecanică', type: 'tutoring' },
    tutor: { full_name: 'Mihai Rusu' },
    student: { full_name: 'Demo Student' },
  },
]

export function CalendarLunaAcasta() {
  return (
    <div style={{ padding: 24, background: '#f8fafc' }}>
      <CalendarClient sessions={sessions as any} userId="student-demo" />
    </div>
  )
}
