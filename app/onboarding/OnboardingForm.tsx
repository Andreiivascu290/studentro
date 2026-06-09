'use client'

import { createClient } from '@/lib/supabase/client'
import { useEffect, useState } from 'react'
import { completeOnboarding } from '@/app/actions/profile'

type Institution = { id: string; name: string; city: string }
type Faculty = { id: string; name: string }
type Specialization = { id: string; name: string; level: string }
type Mode = 'consumer' | 'provider' | 'both'
type VerificationType = 'none' | 'student' | 'alumni'

const MODES = [
  {
    value: 'consumer' as Mode,
    label: 'Caut',
    description: 'Vreau să găsesc materiale, meditatii sau grupuri de studiu',
  },
  {
    value: 'provider' as Mode,
    label: 'Ofer',
    description: 'Vreau să pun materiale, să ofer meditatii sau să creez proiecte',
  },
  {
    value: 'both' as Mode,
    label: 'Ambele',
    description: 'Caut și ofer în același timp',
  },
]

const USER_TYPES = [
  { value: 'student' as VerificationType, label: 'Student activ' },
  { value: 'alumni' as VerificationType, label: 'Absolvent' },
  { value: 'none' as VerificationType, label: 'Altul' },
]

export default function OnboardingForm({ institutions }: { institutions: Institution[] }) {
  const [step, setStep] = useState(1)
  const [mode, setMode] = useState<Mode | null>(null)
  const [userType, setUserType] = useState<VerificationType | null>(null)
  const [institutionId, setInstitutionId] = useState('')
  const [faculties, setFaculties] = useState<Faculty[]>([])
  const [facultyId, setFacultyId] = useState('')
  const [specializations, setSpecializations] = useState<Specialization[]>([])
  const [specializationId, setSpecializationId] = useState('')
  const [year, setYear] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    if (!institutionId) return
    setFacultyId('')
    setSpecializationId('')
    supabase
      .from('faculties')
      .select('id, name')
      .eq('institution_id', institutionId)
      .order('name')
      .then(({ data }) => setFaculties(data ?? []))
  }, [institutionId])

  useEffect(() => {
    if (!facultyId) return
    setSpecializationId('')
    supabase
      .from('specializations')
      .select('id, name, level')
      .eq('faculty_id', facultyId)
      .order('level')
      .order('name')
      .then(({ data }) => setSpecializations(data ?? []))
  }, [facultyId])

  async function handleSubmit() {
    if (!mode || !userType || !institutionId || !facultyId || !specializationId) {
      setError('Completează toate câmpurile.')
      return
    }
    setError('')
    setLoading(true)

    const yearNum = year ? parseInt(year) : null

    await completeOnboarding({
      mode,
      verification_type: userType,
      institution_id: institutionId,
      faculty_id: facultyId,
      specialization_id: specializationId,
      year_of_study: userType === 'student' ? yearNum : null,
      graduation_year: userType === 'alumni' ? yearNum : null,
    })
  }

  return (
    <div className="w-full max-w-lg bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
      <div className="flex items-center gap-2 mb-6">
        {[1, 2].map(s => (
          <div
            key={s}
            className={`h-1.5 flex-1 rounded-full transition-colors ${s <= step ? 'bg-blue-600' : 'bg-gray-200'}`}
          />
        ))}
      </div>

      {step === 1 && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-1">Cum vrei să folosești platforma?</h2>
          <p className="text-sm text-gray-500 mb-6">Poți schimba asta oricând din profil</p>

          <div className="space-y-3 mb-8">
            {MODES.map(m => (
              <button
                key={m.value}
                onClick={() => setMode(m.value)}
                className={`w-full text-left p-4 rounded-xl border-2 transition-colors ${
                  mode === m.value
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="font-medium text-gray-900">{m.label}</div>
                <div className="text-sm text-gray-500 mt-0.5">{m.description}</div>
              </button>
            ))}
          </div>

          <button
            onClick={() => mode && setStep(2)}
            disabled={!mode}
            className="w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-40 transition-colors"
          >
            Continuă
          </button>
        </div>
      )}

      {step === 2 && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-1">Profilul tău academic</h2>
          <p className="text-sm text-gray-500 mb-6">Folosit pentru a personaliza conținutul</p>

          <div className="space-y-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ești</label>
              <div className="flex gap-2">
                {USER_TYPES.map(t => (
                  <button
                    key={t.value}
                    onClick={() => { setUserType(t.value); setYear('') }}
                    className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors ${
                      userType === t.value
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Universitate</label>
              <select
                value={institutionId}
                onChange={e => setInstitutionId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Selectează universitatea</option>
                {institutions.map(i => (
                  <option key={i.id} value={i.id}>{i.name} — {i.city}</option>
                ))}
              </select>
            </div>

            {faculties.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Facultate</label>
                <select
                  value={facultyId}
                  onChange={e => setFacultyId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selectează facultatea</option>
                  {faculties.map(f => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>
            )}

            {specializations.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Specializare</label>
                <select
                  value={specializationId}
                  onChange={e => setSpecializationId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selectează specializarea</option>
                  {specializations.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.level === 'bachelor' ? 'Licență' : s.level === 'master' ? 'Master' : 'Doctorat'})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {userType === 'student' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">An de studiu</label>
                <select
                  value={year}
                  onChange={e => setYear(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selectează anul</option>
                  {[1, 2, 3, 4, 5, 6].map(y => (
                    <option key={y} value={y}>Anul {y}</option>
                  ))}
                </select>
              </div>
            )}

            {userType === 'alumni' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">An absolvire</label>
                <select
                  value={year}
                  onChange={e => setYear(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selectează anul</option>
                  {Array.from({ length: 20 }, (_, i) => new Date().getFullYear() - i).map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {error && <p className="text-sm text-red-600 mb-4">{error}</p>}

          <div className="flex gap-3">
            <button
              onClick={() => setStep(1)}
              className="px-4 py-2.5 rounded-lg text-sm font-medium border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Înapoi
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="flex-1 bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-40 transition-colors"
            >
              {loading ? 'Se salvează...' : 'Finalizează'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
