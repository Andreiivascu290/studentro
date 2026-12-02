import { describe, expect, it } from 'vitest'
import { isAdminEmail, parseAdminEmails } from '@/lib/admin-emails'

describe('parseAdminEmails', () => {
  it('splits a comma-separated list, trims and lowercases it', () => {
    expect(parseAdminEmails(' Admin@Example.com , second@example.com,')).toEqual([
      'admin@example.com',
      'second@example.com',
    ])
  })

  it('returns an empty list when the variable is missing or blank', () => {
    expect(parseAdminEmails(undefined)).toEqual([])
    expect(parseAdminEmails('')).toEqual([])
    expect(parseAdminEmails(' , ,')).toEqual([])
  })
})

describe('isAdminEmail', () => {
  const list = 'admin@example.com, Second@Example.com'

  it('accepts any listed email, ignoring case and surrounding spaces', () => {
    expect(isAdminEmail('admin@example.com', list)).toBe(true)
    expect(isAdminEmail('ADMIN@EXAMPLE.COM', list)).toBe(true)
    expect(isAdminEmail(' second@example.com ', list)).toBe(true)
  })

  it('rejects emails that are not listed', () => {
    expect(isAdminEmail('student@example.com', list)).toBe(false)
    expect(isAdminEmail('admin@example.com.evil.test', list)).toBe(false)
  })

  it('fails closed: nobody is admin when the variable is missing or blank', () => {
    expect(isAdminEmail('admin@example.com', undefined)).toBe(false)
    expect(isAdminEmail('admin@example.com', '')).toBe(false)
    expect(isAdminEmail('', ' , ')).toBe(false)
  })

  it('rejects a missing email', () => {
    expect(isAdminEmail(undefined, list)).toBe(false)
    expect(isAdminEmail(null, list)).toBe(false)
    expect(isAdminEmail('', list)).toBe(false)
  })

  it('reads process.env.ADMIN_EMAILS by default', () => {
    const previous = process.env.ADMIN_EMAILS
    process.env.ADMIN_EMAILS = 'env-admin@example.com'
    try {
      expect(isAdminEmail('env-admin@example.com')).toBe(true)
      expect(isAdminEmail('admin@example.com')).toBe(false)
    } finally {
      if (previous === undefined) delete process.env.ADMIN_EMAILS
      else process.env.ADMIN_EMAILS = previous
    }
  })
})
