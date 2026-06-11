'use client'

import { updateProfile } from '@/app/actions/profile'
import { createClient } from '@/lib/supabase/client'
import { BANNER_COLORS } from '@/lib/constants'
import Link from 'next/link'
import { useRef, useState } from 'react'

type Mode = 'consumer' | 'provider' | 'both'
type Institution = { id: string; name: string; city: string }
type Faculty = { id: string; name: string }
type Specialization = { id: string; name: string; level: string }

const MODES = [
  { value: 'consumer' as Mode, label: 'Caut' },
  { value: 'provider' as Mode, label: 'Ofer' },
  { value: 'both' as Mode, label: 'Ambele' },
]

const LEVEL_LABELS: Record<string, string> = {
  bachelor: 'Licență',
  master: 'Master',
  phd: 'Doctorat',
}

type Profile = {
  full_name: string
  bio: string | null
  mode: string
  avatar_url: string | null
  banner_color: string
  banner_url: string | null
  institution_id: string | null
  faculty_id: string | null
  specialization_id: string | null
  year_of_study: number | null
  verification_type: string
}

type Props = {
  profile: Profile
  userId: string
  institutions: Institution[]
  initialFaculties: Faculty[]
  initialSpecializations: Specialization[]
}

function getInitials(name: string) {
  return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase()
}

const inputClass = 'w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white/70 text-slate-800 placeholder-slate-400 disabled:opacity-40 disabled:cursor-not-allowed'
const cardClass = 'bg-white/80 backdrop-blur-sm rounded-2xl border border-slate-100 p-5'

export default function EditProfileForm({ profile, userId, institutions, initialFaculties, initialSpecializations }: Props) {
  const [fullName, setFullName] = useState(profile.full_name)
  const [bio, setBio] = useState(profile.bio ?? '')
  const [mode, setMode] = useState<Mode>(profile.mode as Mode)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatar_url)
  const [bannerColor, setBannerColor] = useState(profile.banner_color ?? 'blue')
  const [bannerUrl, setBannerUrl] = useState<string | null>(profile.banner_url)
  const [bannerTab, setBannerTab] = useState<'color' | 'image'>(profile.banner_url ? 'image' : 'color')
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [uploadingBanner, setUploadingBanner] = useState(false)

  const [institutionId, setInstitutionId] = useState(profile.institution_id ?? '')
  const [facultyId, setFacultyId] = useState(profile.faculty_id ?? '')
  const [specializationId, setSpecializationId] = useState(profile.specialization_id ?? '')
  const [yearOfStudy, setYearOfStudy] = useState(profile.year_of_study ? String(profile.year_of_study) : '')
  const [faculties, setFaculties] = useState<Faculty[]>(initialFaculties)
  const [specializations, setSpecializations] = useState<Specialization[]>(initialSpecializations)
  const [loadingFaculties, setLoadingFaculties] = useState(false)
  const [loadingSpecs, setLoadingSpecs] = useState(false)

  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const avatarInputRef = useRef<HTMLInputElement>(null)
  const bannerInputRef = useRef<HTMLInputElement>(null)
  const supabase = createClient()

  async function uploadFile(file: File, bucket: string, path: string): Promise<string> {
    const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true })
    if (error) throw new Error(error.message)
    const { data } = supabase.storage.from(bucket).getPublicUrl(path)
    return data.publicUrl
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) { setError('Poza de profil trebuie să fie sub 2MB.'); return }
    setUploadingAvatar(true); setError('')
    try {
      const url = await uploadFile(file, 'avatars', `${userId}/avatar.${file.name.split('.').pop()}`)
      setAvatarUrl(url)
    } catch { setError('Eroare la upload avatar.') }
    setUploadingAvatar(false)
  }

  async function handleBannerChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { setError('Bannerul trebuie să fie sub 5MB.'); return }
    setUploadingBanner(true); setError('')
    try {
      const url = await uploadFile(file, 'banners', `${userId}/banner.${file.name.split('.').pop()}`)
      setBannerUrl(url)
    } catch { setError('Eroare la upload banner.') }
    setUploadingBanner(false)
  }

  async function handleInstitutionChange(id: string) {
    setInstitutionId(id)
    setFacultyId('')
    setSpecializationId('')
    setFaculties([])
    setSpecializations([])
    if (!id) return
    setLoadingFaculties(true)
    const { data } = await supabase.from('faculties').select('id, name').eq('institution_id', id).order('name')
    setFaculties(data ?? [])
    setLoadingFaculties(false)
  }

  async function handleFacultyChange(id: string) {
    setFacultyId(id)
    setSpecializationId('')
    setSpecializations([])
    if (!id) return
    setLoadingSpecs(true)
    const { data } = await supabase.from('specializations').select('id, name, level').eq('faculty_id', id).order('name')
    setSpecializations(data ?? [])
    setLoadingSpecs(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!fullName.trim()) { setError('Numele nu poate fi gol.'); return }
    setSaving(true); setError('')
    await updateProfile({
      full_name: fullName.trim(),
      bio: bio.trim() || null,
      mode,
      avatar_url: avatarUrl,
      banner_color: bannerColor,
      banner_url: bannerTab === 'image' ? bannerUrl : null,
      institution_id: institutionId || null,
      faculty_id: facultyId || null,
      specialization_id: specializationId || null,
      year_of_study: yearOfStudy ? parseInt(yearOfStudy) : null,
    })
  }

  const bannerStyle = bannerTab === 'image' && bannerUrl
    ? { backgroundImage: `url(${bannerUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { background: BANNER_COLORS[bannerColor] ?? BANNER_COLORS.blue }

  const isStudent = profile.verification_type === 'student'

  return (
    <form onSubmit={handleSubmit} className="space-y-5">

      {/* Preview + upload avatar & banner */}
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-slate-100 overflow-hidden">
        <div className="h-24 relative" style={bannerStyle}>
          {uploadingBanner && (
            <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
              <span className="text-white text-sm">Se încarcă...</span>
            </div>
          )}
        </div>
        <div className="px-5 pb-4">
          <div className="flex items-end gap-3 -mt-8 mb-3">
            <button type="button" onClick={() => avatarInputRef.current?.click()}
              className="relative w-16 h-16 rounded-2xl border-4 border-white shadow-sm overflow-hidden group flex-shrink-0">
              {avatarUrl
                ? <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                : <div className="w-full h-full bg-blue-600 flex items-center justify-center">
                    <span className="text-white font-bold text-xl">{getInitials(fullName || '?')}</span>
                  </div>
              }
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <span className="text-white text-xs">{uploadingAvatar ? '...' : '📷'}</span>
              </div>
            </button>
            <span className="text-xs text-slate-400 pb-1">Click pe avatar pentru a schimba · max 2MB</span>
          </div>
          <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
        </div>
      </div>

      {/* Banner */}
      <div className={cardClass}>
        <label className="block text-sm font-medium text-slate-700 mb-3">Banner</label>
        <div className="flex gap-2 mb-4">
          {(['color', 'image'] as const).map(tab => (
            <button key={tab} type="button" onClick={() => setBannerTab(tab)}
              className={`px-4 py-1.5 rounded-xl text-sm font-medium border transition-colors ${
                bannerTab === tab ? 'border-blue-500 bg-blue-50 text-blue-600' : 'border-slate-200 text-slate-600'
              }`}>
              {tab === 'color' ? 'Culori presetate' : 'Imagine personalizată'}
            </button>
          ))}
        </div>
        {bannerTab === 'color' && (
          <div className="flex gap-3">
            {Object.entries(BANNER_COLORS).map(([key, gradient]) => (
              <button key={key} type="button" onClick={() => setBannerColor(key)}
                className={`w-10 h-10 rounded-xl transition-transform ${bannerColor === key ? 'scale-110 ring-2 ring-offset-2 ring-blue-500' : 'hover:scale-105'}`}
                style={{ background: gradient }} />
            ))}
          </div>
        )}
        {bannerTab === 'image' && (
          <>
            <input ref={bannerInputRef} type="file" accept="image/*" className="hidden" onChange={handleBannerChange} />
            <button type="button" onClick={() => bannerInputRef.current?.click()}
              className="w-full py-8 border-2 border-dashed border-slate-200 rounded-xl text-sm text-slate-500 hover:border-blue-400 hover:text-blue-500 transition-colors">
              {uploadingBanner ? 'Se încarcă...' : bannerUrl ? '✓ Imagine încărcată — click pentru a schimba' : 'Click pentru a uploada o imagine · max 5MB'}
            </button>
          </>
        )}
      </div>

      {/* Informații personale */}
      <div className={`${cardClass} space-y-4`}>
        <p className="text-sm font-semibold text-slate-700">Informații personale</p>

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1.5">Nume complet</label>
          <input type="text" required maxLength={80} value={fullName} onChange={e => setFullName(e.target.value)} className={inputClass} />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1.5">
            Bio <span className="text-slate-300">({bio.length}/200)</span>
          </label>
          <textarea rows={3} maxLength={200} value={bio} onChange={e => setBio(e.target.value)}
            placeholder="Câteva cuvinte despre tine..."
            className={`${inputClass} resize-none`} />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1.5">Pe platformă</label>
          <div className="flex gap-2">
            {MODES.map(m => (
              <button key={m.value} type="button" onClick={() => setMode(m.value)}
                className={`flex-1 py-2 rounded-xl border text-sm font-medium transition-colors ${
                  mode === m.value ? 'border-blue-500 bg-blue-50 text-blue-600' : 'border-slate-200 text-slate-600'
                }`}>
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Informații academice */}
      <div className={`${cardClass} space-y-4`}>
        <p className="text-sm font-semibold text-slate-700">Informații academice</p>

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1.5">Universitate</label>
          <select value={institutionId} onChange={e => handleInstitutionChange(e.target.value)} className={inputClass}>
            <option value="">Alege universitatea</option>
            {institutions.map(i => (
              <option key={i.id} value={i.id}>{i.name} — {i.city}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1.5">Facultate</label>
          <select value={facultyId} onChange={e => handleFacultyChange(e.target.value)}
            disabled={!institutionId || loadingFaculties} className={inputClass}>
            <option value="">
              {!institutionId ? 'Selectează mai întâi universitatea' : loadingFaculties ? 'Se încarcă...' : 'Alege facultatea'}
            </option>
            {faculties.map(f => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1.5">Specializare</label>
          <select value={specializationId} onChange={e => setSpecializationId(e.target.value)}
            disabled={!facultyId || loadingSpecs} className={inputClass}>
            <option value="">
              {!facultyId ? 'Selectează mai întâi facultatea' : loadingSpecs ? 'Se încarcă...' : 'Alege specializarea'}
            </option>
            {specializations.map(s => (
              <option key={s.id} value={s.id}>{s.name} · {LEVEL_LABELS[s.level] ?? s.level}</option>
            ))}
          </select>
        </div>

        {isStudent && (
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">An de studiu</label>
            <select value={yearOfStudy} onChange={e => setYearOfStudy(e.target.value)} className={inputClass}>
              <option value="">—</option>
              {[1, 2, 3, 4, 5, 6].map(y => (
                <option key={y} value={y}>Anul {y}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {error && <p className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{error}</p>}

      <div className="flex gap-3 pb-4">
        <Link href="/profile"
          className="flex-1 text-center py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
          Anulează
        </Link>
        <button type="submit" disabled={saving}
          className="flex-1 bg-blue-500 hover:bg-blue-400 disabled:opacity-40 text-white py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm shadow-blue-200">
          {saving ? 'Se salvează...' : 'Salvează modificările'}
        </button>
      </div>
    </form>
  )
}
