import { beforeEach, describe, expect, it, vi } from 'vitest'
import AdminLayout from '@/app/admin/layout'
import { serverDb } from './helpers/supabase'

beforeEach(() => {
  vi.stubEnv('ADMIN_EMAILS', 'admin@example.com')
})

describe('admin layout', () => {
  it('redirects logged-out users to /feed', async () => {
    await expect(AdminLayout({ children: 'panel' })).rejects.toMatchObject({ url: '/feed' })
  })

  it('redirects users who are not listed in ADMIN_EMAILS', async () => {
    serverDb.setUser({ id: 'u', email: 'student@example.com' })
    await expect(AdminLayout({ children: 'panel' })).rejects.toMatchObject({ url: '/feed' })
  })

  it('renders the panel for a listed admin, ignoring case', async () => {
    serverDb.setUser({ id: 'a', email: 'Admin@Example.com' })
    await expect(AdminLayout({ children: 'panel' })).resolves.toBeTruthy()
  })

  it('redirects everyone when ADMIN_EMAILS is not set (fail closed)', async () => {
    vi.stubEnv('ADMIN_EMAILS', undefined)
    serverDb.setUser({ id: 'a', email: 'admin@example.com' })
    await expect(AdminLayout({ children: 'panel' })).rejects.toMatchObject({ url: '/feed' })
  })
})
