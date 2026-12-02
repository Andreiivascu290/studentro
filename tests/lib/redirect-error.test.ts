import { describe, expect, it } from 'vitest'
import { isRedirectError } from '@/lib/redirect-error'

describe('isRedirectError', () => {
  it('recognises the Next.js redirect error by its digest', () => {
    const err = Object.assign(new Error('NEXT_REDIRECT'), { digest: 'NEXT_REDIRECT;replace;/listing/1;307;' })
    expect(isRedirectError(err)).toBe(true)
  })

  it('returns false for ordinary errors', () => {
    expect(isRedirectError(new Error('insert failed'))).toBe(false)
    expect(isRedirectError(Object.assign(new Error('x'), { digest: '12345' }))).toBe(false)
  })

  it('returns false for non-objects and objects with a non-string digest', () => {
    expect(isRedirectError(null)).toBe(false)
    expect(isRedirectError('NEXT_REDIRECT')).toBe(false)
    expect(isRedirectError({ digest: 42 })).toBe(false)
  })
})
