'use client'

import { updateProfile } from '@/app/actions/profile'
import { createClient } from '@/lib/supabase/client'
import { BANNER_COLORS } from '@/lib/constants'
import Link from 'next/link'
import { useRef, useState } from 'react'

type Mode = 'consumer' | 'provider' | 'both'

const MODES = [
  { value: 'consumer' as Mode, label: 'Caut' },
  { value: 'provider' as Mode, label: 'Ofer' },
  { value: 'both' as Mode, label: 'Ambele' },
]

type Profile = {
  full_name: string
  bio: string | null
  mode: string
  avatar_url: string | null
  banner_color: string
  banner_url: string | null
}

function getInitials(name: string) {
  return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase()
}

export default function EditProfileForm({ profile, userId }: { profile: Profile; userId: string }) {
  const [fullName, setFullName] = useState(profile.full_name)
  const [bio, setBio] = useState(profile.bio ?? '')
  const [mode, setMode] = useState<Mode>(profile.mode as Mode)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatar_url)
  const [bannerColor, setBannerColor] = useState(profile.banner_color ?? 'blue')
  const [bannerUrl, setBannerUrl] = useState<string | null>(profile.banner_url)
  const [bannerTab, setBannerTab] = useState<'color' | 'image'>(profile.banner_url ? 'image' : 'color')
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [uploadingBanner, setUploadingBanner] = useState(false)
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
    setUploadingAvatar(true)
    setError('')
    try {
      const ext = file.name.split('.').pop()
      const url = await uploadFile(file, 'avatars', `${userId}/avatar.${ext}`)
      setAvatarUrl(url)
    } catch { setError('Eroare la upload avatar.') }
    setUploadingAvatar(false)
  }

  async function handleBannerChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { setError('Bannerul trebuie să fie sub 5MB.'); return }
    setUploadingBanner(true)
    setError('')
    try {
      const ext = file.name.split('.').pop()
      const url = await uploadFile(file, 'banners', `${userId}/banner.${ext}`)
      setBannerUrl(url)
    } catch { setError('Eroare la upload banner.') }
    setUploadingBanner(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!fullName.trim()) { setError('Numele nu poate fi gol.'); return }
    setSaving(true)
    setError('')
    await updateProfile({
      full_name: fullName.trim(),
      bio: bio.trim() || null,
      mode,
      avatar_url: avatarUrl,
      banner_color: bannerColor,
      banner_url: bannerTab === 'image' ? bannerUrl : null,
    })
  }

  const bannerStyle = bannerTab === 'image' && bannerUrl
    ? { backgroundImage: `url(${bannerUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { background: BANNER_COLORS[bannerColor] ?? BANNER_COLORS.blue }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">

      {/* Preview + upload avatar */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        {/* Banner preview */}
        <div className="h-24 relative" style={bannerStyle}>
          {uploadingBanner && (
            <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
              <span className="text-white text-sm">Se încarcă...</span>
            </div>
          )}
        </div>

        {/* Avatar */}
        <div className="px-5 pb-4">
          <div className="flex items-end gap-3 -mt-8 mb-3">
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="relative w-16 h-16 rounded-2xl border-4 border-white shadow-sm overflow-hidden group flex-shrink-0"
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-blue-700 flex items-center justify-center">
                  <span className="text-white font-bold text-xl">{getInitials(fullName || '?')}</span>
                </div>
              )}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                {uploadingAvatar
                  ? <span className="text-white text-xs">...</span>
                  : <span className="text-white text-lg">📷</span>
                }
              </div>
            </button>
            <span className="text-xs text-gray-400 pb-1">Click pe avatar pentru a schimba · max 2MB</span>
          </div>
          <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
        </div>
      </div>

      {/* Banner options */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5">
        <label className="block text-sm font-medium text-gray-700 mb-3">Banner</label>

        <div className="flex gap-2 mb-4">
          {(['color', 'image'] as const).map(tab => (
            <button
              key={tab}
              type="button"
              onClick={() => setBannerTab(tab)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                bannerTab === tab ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-600'
              }`}
            >
              {tab === 'color' ? 'Culori presetate' : 'Imagine personalizată'}
            </button>
          ))}
        </div>

        {bannerTab === 'color' && (
          <div className="flex gap-3">
            {Object.entries(BANNER_COLORS).map(([key, gradient]) => (
              <button
                key={key}
                type="button"
                onClick={() => setBannerColor(key)}
                className={`w-10 h-10 rounded-xl transition-transform ${bannerColor === key ? 'scale-110 ring-2 ring-offset-2 ring-blue-600' : 'hover:scale-105'}`}
                style={{ background: gradient }}
              />
            ))}
          </div>
        )}

        {bannerTab === 'image' && (
          <div>
            <input ref={bannerInputRef} type="file" accept="image/*" className="hidden" onChange={handleBannerChange} />
            <button
              type="button"
              onClick={() => bannerInputRef.current?.click()}
              className="w-full py-8 border-2 border-dashed border-gray-300 rounded-xl text-sm text-gray-500 hover:border-blue-400 hover:text-blue-600 transition-colors"
            >
              {uploadingBanner ? 'Se încarcă...' : bannerUrl ? '✓ Imagine încărcată — click pentru a schimba' : 'Click pentru a uploada o imagine · max 5MB'}
            </button>
          </div>
        )}
      </div>

      {/* Câmpuri text */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nume complet</label>
          <input
            type="text"
            required
            maxLength={80}
            value={fullName}
            onChange={e => setFullName(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Bio
            <span className="text-gray-400 font-normal ml-1">({bio.length}/200)</span>
          </label>
          <textarea
            rows={3}
            maxLength={200}
            value={bio}
            onChange={e => setBio(e.target.value)}
            placeholder="Câteva cuvinte despre tine..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Pe platformă</label>
          <div className="flex gap-2">
            {MODES.map(m => (
              <button
                key={m.value}
                type="button"
                onClick={() => setMode(m.value)}
                className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors ${
                  mode === m.value ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-600'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-3">
        <Link
          href="/profile"
          className="flex-1 text-center py-2.5 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Anulează
        </Link>
        <button
          type="submit"
          disabled={saving}
          className="flex-1 bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-40 transition-colors"
        >
          {saving ? 'Se salvează...' : 'Salvează modificările'}
        </button>
      </div>
    </form>
  )
}
