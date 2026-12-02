import { afterEach, beforeEach, vi } from 'vitest'
import { adminDb, serverDb } from './helpers/supabase'

// ── Module boundaries ──────────────────────────────────────────────────────
// Supabase is mocked at lib/supabase/*, so the server actions run unchanged
// against an in-memory fake (tests/helpers/supabase.ts).
vi.mock('@/lib/supabase/server', async () => {
  const { serverDb } = await import('./helpers/supabase')
  return { createClient: vi.fn(async () => serverDb.client) }
})

vi.mock('@/lib/supabase/admin', async () => {
  const { adminDb } = await import('./helpers/supabase')
  return { createAdminClient: vi.fn(() => adminDb.client) }
})

// Email provider: never send real emails.
vi.mock('@/lib/resend', () => ({
  FROM: '"StudentRO" <test@example.com>',
  resend: { emails: { send: vi.fn(async () => ({ data: { id: 'email-id' }, error: null })) } },
}))

vi.mock('next/navigation', async () => {
  const { RedirectError } = await import('./helpers/next')
  return {
    redirect: vi.fn((url: string) => {
      throw new RedirectError(url)
    }),
  }
})

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

// ── No network ─────────────────────────────────────────────────────────────
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => {
    throw new Error('Network access is disabled in tests')
  }))
})

afterEach(() => {
  serverDb.reset()
  adminDb.reset()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.useRealTimers()
})
