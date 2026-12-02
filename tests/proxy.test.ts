import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// proxy.ts builds its own Supabase client with @supabase/ssr (it does not go
// through lib/supabase/*), so that package is the boundary mocked here.
const ssr = vi.hoisted(() => ({
  getUser: vi.fn(),
  cookiesToSet: [] as Array<{ name: string; value: string; options?: object }>,
  createServerClient: vi.fn(),
}))

vi.mock('@supabase/ssr', () => ({ createServerClient: ssr.createServerClient }))

type ProxyModule = typeof import('@/proxy')
let proxy: ProxyModule['proxy']

type CookieAdapter = {
  getAll: () => Array<{ name: string; value: string }>
  setAll: (cookies: Array<{ name: string; value: string; options?: object }>) => void
}

beforeEach(async () => {
  ssr.cookiesToSet = []
  ssr.createServerClient.mockImplementation((_url: string, _key: string, opts: { cookies: CookieAdapter }) => ({
    auth: {
      getUser: async () => {
        ssr.getUser(opts.cookies.getAll())
        if (ssr.cookiesToSet.length) opts.cookies.setAll(ssr.cookiesToSet)
        return { data: { user: null }, error: null }
      },
    },
  }))
  // The rate-limit store is module state: load a fresh copy for every test.
  vi.resetModules()
  ;({ proxy } = await import('@/proxy'))
})

function req(path: string, { method = 'POST', ip = '10.0.0.1', headers = {} as Record<string, string> } = {}) {
  return new NextRequest(`https://app.test${path}`, {
    method,
    headers: { 'x-forwarded-for': ip, ...headers },
  })
}

async function hit(times: number, path: string, opts?: Parameters<typeof req>[1]) {
  const statuses: number[] = []
  for (let i = 0; i < times; i++) statuses.push((await proxy(req(path, opts))).status)
  return statuses
}

describe('proxy: rate limiting on auth routes', () => {
  it.each(['/auth/login', '/auth/register', '/auth/forgot-password'])(
    'allows 5 POSTs to %s per IP, then answers 429',
    async path => {
      const statuses = await hit(6, path)
      expect(statuses.slice(0, 5)).toEqual([200, 200, 200, 200, 200])
      expect(statuses[5]).toBe(429)
    },
  )

  it('returns a JSON error message with the 429', async () => {
    await hit(5, '/auth/login')
    const res = await proxy(req('/auth/login'))

    expect(res.status).toBe(429)
    await expect(res.json()).resolves.toEqual({ error: 'Prea multe încercări. Încearcă din nou mai târziu.' })
  })

  it('counts each auth path separately', async () => {
    await hit(5, '/auth/login')
    expect((await proxy(req('/auth/register'))).status).toBe(200)
  })

  it('allows requests again after the 15-minute window', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2027-01-01T10:00:00Z'))
    await hit(5, '/auth/login')
    expect((await proxy(req('/auth/login'))).status).toBe(429)

    vi.setSystemTime(new Date('2027-01-01T10:15:00.001Z'))
    expect((await proxy(req('/auth/login'))).status).toBe(200)
  })

  it('does not reset the counter before the window ends', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2027-01-01T10:00:00Z'))
    await hit(5, '/auth/login')

    vi.setSystemTime(new Date('2027-01-01T10:14:59Z'))
    expect((await proxy(req('/auth/login'))).status).toBe(429)
  })
})

describe('proxy: general rate limiting', () => {
  it('allows 30 POSTs per minute to other paths, then answers 429', async () => {
    const statuses = await hit(31, '/listing/new')
    expect(statuses.filter(s => s === 200)).toHaveLength(30)
    expect(statuses[30]).toBe(429)
  })

  it('allows requests again after one minute', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2027-01-01T10:00:00Z'))
    await hit(30, '/feed')
    expect((await proxy(req('/feed'))).status).toBe(429)

    vi.setSystemTime(new Date('2027-01-01T10:01:00.001Z'))
    expect((await proxy(req('/feed'))).status).toBe(200)
  })

  it('never rate-limits GET requests', async () => {
    const statuses = await hit(40, '/auth/login', { method: 'GET' })
    expect(statuses.every(s => s === 200)).toBe(true)
  })

  it('keeps separate counters per IP', async () => {
    await hit(5, '/auth/login', { ip: '1.1.1.1' })
    expect((await proxy(req('/auth/login', { ip: '1.1.1.1' }))).status).toBe(429)
    expect((await proxy(req('/auth/login', { ip: '2.2.2.2' }))).status).toBe(200)
  })

  it('uses the first address of x-forwarded-for as the client IP', async () => {
    await hit(5, '/auth/login', { ip: '1.1.1.1, 10.0.0.1' })
    expect((await proxy(req('/auth/login', { ip: ' 1.1.1.1 , 10.0.0.2' }))).status).toBe(429)
  })

  it('falls back to x-real-ip when x-forwarded-for is missing', async () => {
    const viaRealIp = (ip: string) =>
      new NextRequest('https://app.test/auth/login', { method: 'POST', headers: { 'x-real-ip': ip } })
    for (let i = 0; i < 5; i++) expect((await proxy(viaRealIp('3.3.3.3'))).status).toBe(200)
    expect((await proxy(viaRealIp('3.3.3.3'))).status).toBe(429)
    expect((await proxy(viaRealIp('4.4.4.4'))).status).toBe(200)
  })

  it('does not refresh the Supabase session for a rate-limited request', async () => {
    await hit(5, '/auth/login')
    ssr.getUser.mockClear()

    await proxy(req('/auth/login'))
    expect(ssr.getUser).not.toHaveBeenCalled()
  })
})

describe('proxy: Supabase session refresh', () => {
  it('creates the client from the public env vars and refreshes the user on every request', async () => {
    await proxy(req('/feed', { method: 'GET' }))

    expect(ssr.createServerClient).toHaveBeenCalledWith(
      'http://supabase.test',
      'test-anon-key',
      expect.objectContaining({ cookies: expect.any(Object) }),
    )
    expect(ssr.getUser).toHaveBeenCalledTimes(1)
  })

  it('passes the request cookies to Supabase', async () => {
    await proxy(req('/feed', { method: 'GET', headers: { cookie: 'sb-access=abc; theme=dark' } }))

    expect(ssr.getUser).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ name: 'sb-access', value: 'abc' }),
        expect.objectContaining({ name: 'theme', value: 'dark' }),
      ]),
    )
  })

  it('writes refreshed auth cookies to the response', async () => {
    ssr.cookiesToSet = [{ name: 'sb-access', value: 'new-token', options: { path: '/', httpOnly: true } }]

    const res = await proxy(req('/feed', { method: 'GET' }))

    expect(res.status).toBe(200)
    expect(res.cookies.get('sb-access')).toMatchObject({ value: 'new-token', path: '/', httpOnly: true })
  })

  it('does not redirect logged-out users (route protection happens in the pages)', async () => {
    const res = await proxy(req('/profile', { method: 'GET' }))

    expect(res.status).toBe(200)
    expect(res.headers.get('location')).toBeNull()
  })
})

describe('proxy: matcher', () => {
  it('excludes Next static assets and images', async () => {
    const { config } = await import('@/proxy')
    expect(config.matcher).toEqual([
      '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ])
  })
})
