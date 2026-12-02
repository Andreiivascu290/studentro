import { describe, expect, it } from 'vitest'
import { verificationBadge } from '@/lib/verification'

describe('verificationBadge', () => {
  it('says "verificat" only when the admin has verified the profile', () => {
    expect(verificationBadge('student', 'verified')).toEqual({ label: 'Student verificat', verified: true })
    expect(verificationBadge('alumni', 'verified')).toEqual({ label: 'Absolvent verificat', verified: true })
  })

  it.each(['unverified', 'pending', null, undefined])(
    'shows only the self-declared type when the status is %s',
    status => {
      expect(verificationBadge('student', status)).toEqual({ label: 'Student', verified: false })
      expect(verificationBadge('alumni', status)).toEqual({ label: 'Absolvent', verified: false })
    },
  )

  it('shows no badge for type "none" or an unknown type', () => {
    expect(verificationBadge('none', 'verified')).toBeNull()
    expect(verificationBadge(null, 'verified')).toBeNull()
    expect(verificationBadge('admin', 'verified')).toBeNull()
  })
})
