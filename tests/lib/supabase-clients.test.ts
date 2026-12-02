import { beforeEach, describe, expect, it, vi } from 'vitest'

// tests/setup.ts mocks lib/supabase/* for the server actions. Here we load the
// real modules and mock the packages below them instead.
const mocks = vi.hoisted(() => ({
  createServerClient: vi.fn(() => ({ kind: 'server' })),
  createBrowserClient: vi.fn(() => ({ kind: 'browser' })),
  createClient: vi.fn(() => ({ kind: 'admin' })),
  cookieStore: {
    getAll: vi.fn(() => [{ name: 'sb', value: '1' }]),
    set: vi.fn(),
  },
}))

vi.mock('@supabase/ssr', () => ({
  createServerClient: mocks.createServerClient,
  createBrowserClient: mocks.createBrowserClient,
}))
vi.mock('@supabase/supabase-js', () => ({ createClient: mocks.createClient }))
vi.mock('next/headers', () => ({ cookies: async () => mocks.cookieStore }))

type CookieAdapter = {
  getAll: () => unknown
  setAll: (c: Array<{ name: string; value: string; options?: object }>) => void
}

beforeEach(() => {
  mocks.cookieStore.set.mockReset()
})

describe('lib/supabase/server', () => {
  async function load() {
    const mod = await vi.importActual<typeof import('@/lib/supabase/server')>('@/lib/supabase/server')
    await mod.createClient()
    const calls = mocks.createServerClient.mock.calls as unknown as Array<[string, string, { cookies: CookieAdapter }]>
    return calls[calls.length - 1]
  }

  it('uses the public URL and anon key', async () => {
    const [url, key] = await load()
    expect(url).toBe('http://supabase.test')
    expect(key).toBe('test-anon-key')
  })

  it('reads cookies from the Next cookie store', async () => {
    const [, , { cookies }] = await load()
    expect(cookies.getAll()).toEqual([{ name: 'sb', value: '1' }])
  })

  it('writes cookies to the Next cookie store', async () => {
    const [, , { cookies }] = await load()
    cookies.setAll([{ name: 'a', value: 'b', options: { path: '/' } }])
    expect(mocks.cookieStore.set).toHaveBeenCalledWith('a', 'b', { path: '/' })
  })

  it('ignores cookie write errors (Server Components cannot set cookies)', async () => {
    mocks.cookieStore.set.mockImplementation(() => {
      throw new Error('Cookies can only be modified in a Server Action or Route Handler')
    })
    const [, , { cookies }] = await load()
    expect(() => cookies.setAll([{ name: 'a', value: 'b' }])).not.toThrow()
  })
})

describe('lib/supabase/admin', () => {
  it('uses the service role key without persisting a session', async () => {
    const { createAdminClient } = await vi.importActual<typeof import('@/lib/supabase/admin')>(
      '@/lib/supabase/admin',
    )
    createAdminClient()

    expect(mocks.createClient).toHaveBeenCalledWith('http://supabase.test', 'test-service-role-key', {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  })
})

describe('lib/supabase/client', () => {
  it('creates a browser client with the public URL and anon key', async () => {
    const { createClient } = await import('@/lib/supabase/client')
    createClient()

    expect(mocks.createBrowserClient).toHaveBeenCalledWith('http://supabase.test', 'test-anon-key')
  })
})
